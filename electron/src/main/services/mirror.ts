import type { MirrorStation } from '../../shared/types'
import { loadSettings, saveSettings } from './settings'

const BUILT_IN: MirrorStation[] = [
  { name: 'GH-Proxy', urlPrefix: 'https://gh-proxy.com/', format: '{prefix}{url}', enabled: true, source: 'builtin' },
  { name: 'GHProxy (net)', urlPrefix: 'https://ghproxy.net/', format: '{prefix}{url}', enabled: true, source: 'builtin' },
  { name: 'GitProxy API', urlPrefix: 'https://api.gitproxy.dev/', format: '{prefix}{path}', enabled: true, source: 'builtin' },
  { name: 'GitHub Akams', urlPrefix: 'https://github.akams.cn/', format: '{prefix}{url}', enabled: true, source: 'builtin' },
  { name: 'HomeBoyC GHProxy', urlPrefix: 'https://ghproxy.homeboyc.cn/', format: '{prefix}{url}', enabled: true, source: 'builtin' },
  { name: 'Moeyy GH-Proxy', urlPrefix: 'https://ghproxy.moeyy.cn/', format: '{prefix}{url}', enabled: true, source: 'builtin' },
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

function normalizePrefix(urlPrefix: string): string {
  const trimmed = urlPrefix.trim()
  return trimmed.endsWith('/') ? trimmed : `${trimmed}/`
}

export function validateRelayInput(input: { name?: string; urlPrefix?: string; format?: string }): MirrorStation {
  const name = String(input.name ?? '').trim()
  const urlPrefix = normalizePrefix(String(input.urlPrefix ?? ''))
  const format = String(input.format ?? '{prefix}{url}').trim() || '{prefix}{url}'
  if (name.length < 2 || name.length > 40) {
    throw new Error('名称需要 2–40 个字符')
  }
  const parsed = new URL(urlPrefix)
  if (parsed.protocol !== 'https:') {
    throw new Error('中转链接必须使用 https')
  }
  if (format !== '{prefix}{url}' && format !== '{prefix}{path}') {
    throw new Error('format 无效')
  }
  return {
    id: `local-${parsed.host}-${Date.now().toString(36)}`,
    name,
    urlPrefix,
    format,
    enabled: true,
    source: 'local',
  }
}

function mergeStations(...groups: MirrorStation[][]): MirrorStation[] {
  const seen = new Set<string>()
  const out: MirrorStation[] = []
  for (const group of groups) {
    for (const station of group) {
      const key = station.urlPrefix.replace(/\/+$/, '')
      if (seen.has(key)) continue
      seen.add(key)
      out.push(station)
    }
  }
  return out
}

const ISSUE_REPO = 'sanhaikeji/GitQuickly'

export function communityIssueUrl(station: MirrorStation): string {
  const body = ['### name', station.name, '', '### urlPrefix', station.urlPrefix, '', '### format', station.format].join(
    '\n',
  )
  return (
    `https://github.com/${ISSUE_REPO}/issues/new?title=${encodeURIComponent(`[relay] ${station.name}`)}` +
    `&body=${encodeURIComponent(body)}&labels=${encodeURIComponent('relay')}`
  )
}

async function fetchCatalog(catalogUrl: string): Promise<MirrorStation[]> {
  if (!catalogUrl?.trim()) return []
  const base = catalogUrl.replace(/\/+$/, '')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 4000)
  try {
    let response = await fetch(`${base}/relays.json`, { signal: controller.signal })
    if (!response.ok) response = await fetch(`${base}/relays`, { signal: controller.signal })
    if (!response.ok) return []
    const body = (await response.json()) as { relays?: MirrorStation[] }
    return (body.relays ?? []).map((item) => ({
      name: item.name,
      urlPrefix: normalizePrefix(item.urlPrefix),
      format: item.format === '{prefix}{path}' ? '{prefix}{path}' : '{prefix}{url}',
      enabled: item.enabled !== false,
      source: 'community',
      id: item.id,
    }))
  } catch {
    return []
  } finally {
    clearTimeout(timer)
  }
}

export async function listAllStations(): Promise<MirrorStation[]> {
  const settings = loadSettings()
  const catalog = await fetchCatalog(settings.relayCatalogUrl)
  return mergeStations(getBuiltInStations(), settings.customRelays ?? [], catalog)
}

export async function addRelay(input: { name: string; urlPrefix: string; format?: string; share?: boolean }): Promise<MirrorStation> {
  const station = validateRelayInput(input)
  const settings = loadSettings()
  const next = [...(settings.customRelays ?? [])]
  if (next.some((item) => item.urlPrefix === station.urlPrefix)) {
    throw new Error('这条中转已经添加过')
  }
  next.push(station)
  saveSettings({ customRelays: next })

  return station
}

export function removeRelay(urlPrefix: string): MirrorStation[] {
  const settings = loadSettings()
  const next = (settings.customRelays ?? []).filter((item) => item.urlPrefix !== urlPrefix)
  saveSettings({ customRelays: next })
  return next
}
