import type { MirrorStation } from '../../shared/types'

const BUILT_IN: MirrorStation[] = [
  { name: 'GH-Proxy', urlPrefix: 'https://gh-proxy.com/', format: '{prefix}{url}', enabled: true },
  { name: 'GHProxy (net)', urlPrefix: 'https://ghproxy.net/', format: '{prefix}{url}', enabled: true },
  { name: 'GitProxy API', urlPrefix: 'https://api.gitproxy.dev/', format: '{prefix}{path}', enabled: true },
  { name: 'GitHub Akams', urlPrefix: 'https://github.akams.cn/', format: '{prefix}{url}', enabled: true },
  { name: 'HomeBoyC GHProxy', urlPrefix: 'https://ghproxy.homeboyc.cn/', format: '{prefix}{url}', enabled: true },
  { name: 'Moeyy GH-Proxy', urlPrefix: 'https://ghproxy.moeyy.cn/', format: '{prefix}{url}', enabled: true },
]

export function getBuiltInStations(): MirrorStation[] {
  return BUILT_IN.map((s) => ({ ...s }))
}

export function buildMirrorUrl(station: MirrorStation, originalUrl: string): string {
  if (station.format === '{prefix}{path}') {
    const path = originalUrl.replace(/^https?:\/\//, '')
    return station.urlPrefix + path
  }
  return station.urlPrefix + originalUrl
}

export function extractFileName(url: string): string {
  if (!url?.trim()) return 'download'
  const clean = url.split('?')[0]
  const parts = clean.split('/')
  const name = parts[parts.length - 1]
  return name?.trim() ? name : 'download'
}