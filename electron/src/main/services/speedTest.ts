import { Agent, fetch as undiciFetch } from 'undici'
import type { MirrorStation, SpeedTestResult } from '../../shared/types'
import { buildMirrorUrl } from './mirror'
import { loadSettings } from './settings'

const DEFAULT_TEST_CONCURRENCY = 128
const DEFAULT_TIMEOUT_MS = 12_000

const speedTestAgent = new Agent({
  connect: { timeout: 60_000 },
  connections: 256,
  pipelining: 1,
})

function testTimeoutMs(): number {
  const settings = loadSettings()
  const ms = settings.mirrorTestTimeoutMs ?? DEFAULT_TIMEOUT_MS
  return Math.min(120_000, Math.max(3_000, ms))
}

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

function shouldRetryWithGet(status: number | null, headError: boolean): boolean {
  if (headError) return true
  if (status === null) return false
  return status === 405 || status === 501 || status === 403 || status === 400
}

async function probe(
  resolvedUrl: string,
  method: 'HEAD' | 'GET',
  signal: AbortSignal,
): Promise<{ ok: boolean; status: number }> {
  const headers: Record<string, string> = { 'User-Agent': 'GitQuickly-Electron/1.1' }
  if (method === 'GET') headers.Range = 'bytes=0-0'
  const response = await undiciFetch(resolvedUrl, {
    method,
    signal,
    headers,
    dispatcher: speedTestAgent,
  })
  return { ok: response.ok, status: response.status }
}

export async function testSingle(
  station: MirrorStation,
  originalUrl: string,
  parentSignal?: AbortSignal,
): Promise<SpeedTestResult> {
  const resolvedUrl = buildMirrorUrl(station, originalUrl)
  const start = performance.now()
  const timeoutMs = testTimeoutMs()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const onParentAbort = (): void => controller.abort()
  parentSignal?.addEventListener('abort', onParentAbort)

  const finish = (): void => {
    clearTimeout(timer)
    parentSignal?.removeEventListener('abort', onParentAbort)
  }

  try {
    let headStatus: number | null = null
    let headFailed = false
    try {
      const head = await probe(resolvedUrl, 'HEAD', controller.signal)
      headStatus = head.status
      if (head.ok) {
        const latencyMs = performance.now() - start
        return { station, resolvedUrl, latencyMs, success: true, error: '' }
      }
    } catch {
      headFailed = true
    }

    if (shouldRetryWithGet(headStatus, headFailed)) {
      const get = await probe(resolvedUrl, 'GET', controller.signal)
      const latencyMs = performance.now() - start
      if (get.ok) {
        return { station, resolvedUrl, latencyMs, success: true, error: '' }
      }
      return {
        station,
        resolvedUrl,
        latencyMs: 0,
        success: false,
        error: `HTTP ${get.status}`,
      }
    }

    return {
      station,
      resolvedUrl,
      latencyMs: 0,
      success: false,
      error: headStatus !== null ? `HTTP ${headStatus}` : 'HEAD 失败',
    }
  } catch (e) {
    if (parentSignal?.aborted) {
      return { station, resolvedUrl, latencyMs: 0, success: false, error: '已取消' }
    }
    const message = e instanceof Error && e.name === 'AbortError' ? '超时' : e instanceof Error ? e.message : String(e)
    return { station, resolvedUrl, latencyMs: 0, success: false, error: message }
  } finally {
    finish()
  }
}