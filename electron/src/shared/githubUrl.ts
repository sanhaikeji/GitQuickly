export function isAllowedGithubDownloadUrl(raw: string): boolean {
  try {
    const url = new URL(raw)
    if (url.protocol !== 'https:') return false
    const host = url.hostname.toLowerCase()
    if (host === 'github.com' || host.endsWith('.github.com')) return true
    if (host.endsWith('.githubusercontent.com')) return true
    return false
  } catch {
    return false
  }
}