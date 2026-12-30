const DEFAULT_GITHUB_API = 'https://api.github.com'
const USER_AGENT = 'GitQuickly-Electron'

export type GithubReleaseAssetRef = {
  owner: string
  repo: string
  tag: string
  fileName: string
}

export function githubApiBase(): string {
  const raw = process.env.GITQUICKLY_GITHUB_API?.trim()
  return (raw || DEFAULT_GITHUB_API).replace(/\/+$/, '')
}

/** Parse a github.com Release asset URL. Digest lookup always uses this original URL, never a mirror. */
export function parseGithubReleaseAssetUrl(raw: string): GithubReleaseAssetRef | null {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return null
  }
  const host = url.hostname.replace(/^www\./, '').toLowerCase()
  if (host !== 'github.com') return null

  const parts = url.pathname.split('/').filter(Boolean).map((part) => decodeURIComponent(part))
  // /owner/repo/releases/download/<tag>/filename
  if (parts.length < 6) return null
  if (parts[2] !== 'releases' || parts[3] !== 'download') return null

  const owner = parts[0]
  const repo = parts[1]
  const fileName = parts[parts.length - 1]
  const tag = parts.slice(4, -1).join('/')
  if (!owner || !repo || !tag || !fileName) return null
  return { owner, repo, tag, fileName }
}

function parseSha256Digest(digest: unknown): string | null {
  if (typeof digest !== 'string') return null
  const match = digest.trim().match(/^sha256:([0-9a-fA-F]{64})$/)
  return match ? match[1].toLowerCase() : null
}

const DIGEST_TIMEOUT_MS = 8000

function abortError(): Error {
  const error = new Error('已取消')
  error.name = 'AbortError'
  return error
}

/**
 * Fetch the official SHA-256 for a GitHub Release asset from api.github.com.
 * Returns null when the URL is not a release asset, GitHub has no digest, or the API call fails.
 * Throws AbortError when the caller aborts.
 */
export async function fetchOfficialReleaseSha256(
  originalUrl: string,
  fetchFn: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<string | null> {
  const parsed = parseGithubReleaseAssetUrl(originalUrl)
  if (!parsed) return null
  if (signal?.aborted) throw abortError()

  const apiUrl =
    `${githubApiBase()}/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}` +
    `/releases/tags/${encodeURIComponent(parsed.tag)}`

  const timeout = new AbortController()
  const timer = setTimeout(() => timeout.abort(), DIGEST_TIMEOUT_MS)
  const onParentAbort = (): void => timeout.abort()
  signal?.addEventListener('abort', onParentAbort)

  try {
    const response = await fetchFn(apiUrl, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': USER_AGENT,
      },
      signal: timeout.signal,
    })
    if (!response.ok) return null
    const body = (await response.json()) as {
      assets?: Array<{ name?: string; digest?: string | null }>
    }
    const asset = (body.assets ?? []).find((item) => item.name === parsed.fileName)
    return parseSha256Digest(asset?.digest)
  } catch (error) {
    if (signal?.aborted) throw abortError()
    return null
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onParentAbort)
  }
}
