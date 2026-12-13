import type { MirrorStation, SpeedTestResult } from '../../shared/types'
import { buildMirrorUrl } from './mirror'

const TIMEOUT_MS = 8000

export async function testAll(stations: MirrorStation[], originalUrl: string): Promise<SpeedTestResult[]> {
  const results = await Promise.all(stations.filter((s) => s.enabled).map((s) => testSingle(s, originalUrl)))
  return results.sort((a, b) => {
    if (a.success !== b.success) return a.success ? -1 : 1
    return a.latencyMs - b.latencyMs
  })
}

export async function testSingle(station: MirrorStation, originalUrl: string): Promise<SpeedTestResult> {
  const resolvedUrl = buildMirrorUrl(station, originalUrl)
  const start = performance.now()
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
    const response = await fetch(resolvedUrl, {
      method: 'HEAD',
      signal: controller.signal,
      headers: { 'User-Agent': 'GitQuickly-Electron/1.0' },
    })
    clearTimeout(timer)
    const latencyMs = performance.now() - start
    if (response.ok) {
      return { station, resolvedUrl, latencyMs, success: true, error: '' }
    }
    return { station, resolvedUrl, latencyMs: 0, success: false, error: `HTTP ${response.status}` }
  } catch (e) {
    const message = e instanceof Error && e.name === 'AbortError' ? '超时' : e instanceof Error ? e.message : String(e)
    return { station, resolvedUrl, latencyMs: 0, success: false, error: message }
  }
}