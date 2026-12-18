import { Agent, fetch as undiciFetch } from 'undici'
import type { MirrorStation, SpeedTestResult } from '../../shared/types'
import { buildMirrorUrl } from './mirror'
import { loadSettings } from './settings'

const TIMEOUT_MS = 12_000
const DEFAULT_TEST_CONCURRENCY = 128

const speedTestAgent = new Agent({
  connect: { timeout: TIMEOUT_MS },
  connections: 256,
  pipelining: 1,
})

export function sortSpeedTestResults(results: SpeedTestResult[]): SpeedTestResult[] {
  return [...results].sort((a, b) => {
    if (a.success !== b.success) return a.success ? -1 : 1
    return a.latencyMs - b.latencyMs
  })
}

export async function testAll(
  stations: MirrorStation[],
  originalUrl: string,
  onResult?: (result: SpeedTestResult) => void,
  signal?: AbortSignal,
): Promise<SpeedTestResult[]> {
  const enabled = stations.filter((s) => s.enabled)
  const settings = loadSettings()
  const concurrency = Math.max(
    1,
    Math.min(enabled.length || 1, settings.mirrorTestConcurrency ?? DEFAULT_TEST_CONCURRENCY),
  )

  const results: SpeedTestResult[] = []
  let nextIndex = 0

  async function worker(): Promise<void> {
    for (;;) {
      if (signal?.aborted) return
      const index = nextIndex
      nextIndex += 1
      if (index >= enabled.length) return
      const result = await testSingle(enabled[index], originalUrl, signal)
      if (signal?.aborted) return
      results.push(result)
      onResult?.(result)
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()))
  return sortSpeedTestResults(results)
}

export async function testSingle(
  station: MirrorStation,
  originalUrl: string,
  parentSignal?: AbortSignal,
): Promise<SpeedTestResult> {
  const resolvedUrl = buildMirrorUrl(station, originalUrl)
  const start = performance.now()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  const onParentAbort = (): void => controller.abort()
  parentSignal?.addEventListener('abort', onParentAbort)
  try {
    const response = await undiciFetch(resolvedUrl, {
      method: 'HEAD',
      signal: controller.signal,
      headers: { 'User-Agent': 'GitQuickly-Electron/1.0' },
      dispatcher: speedTestAgent,
    })
    const latencyMs = performance.now() - start
    if (response.ok) {
      return { station, resolvedUrl, latencyMs, success: true, error: '' }
    }
    return { station, resolvedUrl, latencyMs: 0, success: false, error: `HTTP ${response.status}` }
  } catch (e) {
    if (parentSignal?.aborted) {
      return { station, resolvedUrl, latencyMs: 0, success: false, error: '已取消' }
    }
    const message = e instanceof Error && e.name === 'AbortError' ? '超时' : e instanceof Error ? e.message : String(e)
    return { station, resolvedUrl, latencyMs: 0, success: false, error: message }
  } finally {
    clearTimeout(timer)
    parentSignal?.removeEventListener('abort', onParentAbort)
  }
}
