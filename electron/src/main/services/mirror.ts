import type { MirrorStation } from '../../shared/types'
import builtinCatalog from '../../shared/builtin-mirrors.json'
import { loadSettings, saveSettings } from './settings'

const BUILT_IN: MirrorStation[] = builtinCatalog.relays.map((item) => ({
  name: item.name,
  urlPrefix: item.urlPrefix,
  format: item.format === '{prefix}{path}' ? '{prefix}{path}' : '{prefix}{url}',
  enabled: item.enabled !== false,
  source: 'builtin',
}))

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

export function mirrorPrefixKey(urlPrefix: string): string {
  return normalizePrefix(urlPrefix).replace(/\/+$/, '').toLowerCase()
}

function applyDisabledPrefixes(stations: MirrorStation[]): MirrorStation[] {
  const disabled = new Set((loadSettings().disabledPrefixes ?? []).map((prefix) => mirrorPrefixKey(prefix)))
  return stations.map((station) => ({
    ...station,
    enabled: station.enabled !== false && !disabled.has(mirrorPrefixKey(station.urlPrefix)),
  }))
}

export function setMirrorPrefixEnabled(urlPrefix: string, enabled: boolean): void {
  const settings = loadSettings()
  const key = mirrorPrefixKey(urlPrefix)
  let disabled = [...(settings.disabledPrefixes ?? [])]
  const keys = new Set(disabled.map((prefix) => mirrorPrefixKey(prefix)))
  if (!enabled) {
    if (!keys.has(key)) disabled.push(normalizePrefix(urlPrefix))
  } else {
    disabled = disabled.filter((prefix) => mirrorPrefixKey(prefix) !== key)
  }
  saveSettings({ disabledPrefixes: disabled })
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

type CatalogCache = { url: string; stations: MirrorStation[] }

let catalogCache: CatalogCache | null = null

async function fetchCatalog(catalogUrl: string, force = false): Promise<MirrorStation[]> {
  if (!catalogUrl?.trim()) return []
  const normalizedUrl = catalogUrl.trim().replace(/\/+$/, '')
  if (!force && catalogCache?.url === normalizedUrl) {
    return catalogCache.stations.map((station) => ({ ...station }))
  }
  const base = normalizedUrl
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 4000)
  try {
    let response = await fetch(`${base}/relays.json`, { signal: controller.signal })
    if (!response.ok) response = await fetch(`${base}/relays`, { signal: controller.signal })
    if (!response.ok) {
      return catalogCache?.url === normalizedUrl ? catalogCache.stations.map((station) => ({ ...station })) : []
    }
    const body = (await response.json()) as { relays?: MirrorStation[] }
    const stations = (body.relays ?? []).map((item) => ({
      name: item.name,
      urlPrefix: normalizePrefix(item.urlPrefix),
      format: item.format === '{prefix}{path}' ? '{prefix}{path}' : '{prefix}{url}',
      enabled: item.enabled !== false,
      source: 'community' as const,
      id: item.id,
    }))
    catalogCache = { url: normalizedUrl, stations }
    return stations.map((station) => ({ ...station }))
  } catch {
    return catalogCache?.url === normalizedUrl ? catalogCache.stations.map((station) => ({ ...station })) : []
  } finally {
    clearTimeout(timer)
  }
}

export function mirrorPoolStats(stations: MirrorStation[]): { total: number; enabled: number; community: number } {
  return {
    total: stations.length,
    enabled: stations.filter((station) => station.enabled).length,
    community: stations.filter((station) => station.source === 'community').length,
  }
}

export async function listAllStations(options?: { refreshCatalog?: boolean }): Promise<MirrorStation[]> {
  const settings = loadSettings()
  const catalog = await fetchCatalog(settings.relayCatalogUrl, options?.refreshCatalog === true)
  return applyDisabledPrefixes(mergeStations(getBuiltInStations(), settings.customRelays ?? [], catalog))
}

export async function refreshRelayCatalog(): Promise<MirrorStation[]> {
  return listAllStations({ refreshCatalog: true })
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

const GH_PROXY_FAMILY = /gh-?proxy|ghproxy/i

export function isGhProxyFamilyStation(station: MirrorStation): boolean {
  return GH_PROXY_FAMILY.test(station.urlPrefix) || GH_PROXY_FAMILY.test(station.name)
}

/** 批量启用名称/域名含 gh-proxy 系的镜像（从 disabledPrefixes 移除） */
export async function enableGhProxyFamily(): Promise<MirrorStation[]> {
  const stations = await listAllStations()
  const settings = loadSettings()
  const disabledPrefixes = (settings.disabledPrefixes ?? []).filter((prefix) => {
    const station = stations.find((item) => mirrorPrefixKey(item.urlPrefix) === mirrorPrefixKey(prefix))
    if (station && isGhProxyFamilyStation(station)) return false
    return true
  })
  saveSettings({ disabledPrefixes })
  return listAllStations()
}
