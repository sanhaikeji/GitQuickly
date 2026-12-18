import { fetch } from 'undici'
import type { GithubReleaseCatalog, GithubReleaseItem, ReleaseChannel } from '../../shared/types'

const GITHUB_API = 'https://api.github.com'
const USER_AGENT = 'GitQuickly-Electron'

type GhApiAsset = {
  id: number
  name: string
  size: number
  content_type?: string
  browser_download_url?: string
}

type GhApiRelease = {
  id: number
  tag_name?: string
  name?: string
  draft?: boolean
  prerelease?: boolean
  published_at?: string | null
  html_url?: string
  body?: string | null
  assets?: GhApiAsset[]
}

export function parseGithubRepoInput(raw: string): { owner: string; repo: string } {
  const input = raw.trim()
  if (!input) throw new Error('请输入 GitHub 仓库或链接')

  const direct = input.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/)
  if (direct) {
    return { owner: direct[1], repo: direct[2].replace(/\.git$/i, '') }
  }

  let url: URL
  try {
    url = new URL(input.includes('://') ? input : `https://${input}`)
  } catch {
    throw new Error('无法解析仓库地址')
  }

  const host = url.hostname.replace(/^www\./, '').toLowerCase()
  if (host !== 'github.com') throw new Error('目前仅支持 github.com 仓库')

  const parts = url.pathname.split('/').filter(Boolean)
  if (parts.length < 2) throw new Error('请使用形如 https://github.com/owner/repo 的链接')

  return {
    owner: parts[0],
    repo: parts[1].replace(/\.git$/i, ''),
  }
}

export function releaseChannelFromTag(tag: string): ReleaseChannel {
  const lower = String(tag || '')
    .replace(/^[vV]/, '')
    .toLowerCase()
  if (lower.includes('beta')) return 'beta'
  if (lower.includes('rc')) return 'rc'
  if (lower.includes('alpha')) return 'alpha'
  return 'stable'
}

function mapRelease(rel: GhApiRelease, owner: string, repo: string): GithubReleaseItem | null {
  if (rel.draft) return null
  const tagName = rel.tag_name || ''
  const version = tagName.replace(/^[vV]/, '')
  const assets = (rel.assets ?? [])
    .filter((a) => a.browser_download_url && a.name)
    .map((a) => ({
      id: a.id,
      name: a.name,
      size: a.size ?? 0,
      contentType: a.content_type ?? 'application/octet-stream',
      downloadUrl: a.browser_download_url as string,
    }))

  return {
    id: rel.id,
    tagName,
    version,
    name: rel.name?.trim() || tagName || version,
    publishedAt: rel.published_at ?? null,
    isPrerelease: Boolean(rel.prerelease),
    channel: releaseChannelFromTag(tagName),
    releaseUrl: rel.html_url || `https://github.com/${owner}/${repo}/releases/tag/${encodeURIComponent(tagName)}`,
    bodyPreview: rel.body ? String(rel.body).slice(0, 1200) : '',
    assets,
  }
}

export async function listGithubReleases(input: string, perPage = 30): Promise<GithubReleaseCatalog> {
  const { owner, repo } = parseGithubRepoInput(input)
  const url = `${GITHUB_API}/repos/${owner}/${repo}/releases?per_page=${Math.min(100, Math.max(1, perPage))}`

  const res = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': USER_AGENT,
    },
  })

  if (!res.ok) {
    if (res.status === 403) {
      throw new Error('GitHub API 访问受限，请稍后重试或在浏览器打开 Release 页')
    }
    if (res.status === 404) {
      throw new Error('仓库不存在或未公开')
    }
    throw new Error(`拉取 Release 失败 (HTTP ${res.status})`)
  }

  const releasesRaw = (await res.json()) as GhApiRelease[]
  const releases = releasesRaw
    .map((rel) => mapRelease(rel, owner, repo))
    .filter((item): item is GithubReleaseItem => item !== null)

  return {
    owner,
    repo,
    fullName: `${owner}/${repo}`,
    releases,
  }
}