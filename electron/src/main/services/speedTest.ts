import type { MirrorStation, SpeedTestResult } from '../../shared/types'
import { buildMirrorUrl } from './mirror'
import { loadSettings } from './settings'

const DEFAULT_TEST_CONCURRENCY = 128
const DEFAULT_TIMEOUT_MS = 12_000
const THROUGHPUT_CANDIDATES = 5
const THROUGHPUT_SAMPLE_BYTES = 256 * 1024
const THROUGHPUT_SAMPLE_MS = 2500

function testTimeoutMs(): number {
  const settings = loadSettings()
  const ms = settings.mirrorTestTimeoutMs ?? DEFAULT_TIMEOUT_MS
  return Math.min(120_000, Math.max(3_000, ms))
}

export function sortSpeedTestResults(results: SpeedTestResult[]): SpeedTestResult[] {
  return [...results].sort((a, b) => {
    if (a.success !== b.success) return a.success ? -1 : 1
    const aRate = a.throughputBps ?? 0
    const bRate = b.throughputBps ?? 0
    if (aRate > 0 || bRate > 0) {
      if (aRate !== bRate) return bRate - aRate
    }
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
  if (!signal?.aborted) {
    await sampleTopThroughput(results, signal)
  }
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
  const response = await fetch(resolvedUrl, {
    method,
    signal,
    headers,
  })
  try {
    await response.body?.cancel()
  } catch {
    /* ignore */
  }
  return { ok: response.ok || response.status === 206, status: response.status }
}

async function sampleThroughput(resolvedUrl: string, parentSignal?: AbortSignal): Promise<number> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), THROUGHPUT_SAMPLE_MS)
  const onParentAbort = (): void => controller.abort()
  parentSignal?.addEventListener('abort', onParentAbort)
  const start = performance.now()
  let received = 0

  try {
    const response = await fetch(resolvedUrl, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'User-Agent': 'GitQuickly-Electron/1.2',
        Range: `bytes=0-${THROUGHPUT_SAMPLE_BYTES - 1}`,
      },
    })
    if (!response.ok && response.status !== 206) return 0
    if (!response.body) return 0
    const reader = response.body.getReader()
    try {
      while (received < THROUGHPUT_SAMPLE_BYTES) {
        const { done, value } = await reader.read()
        if (done) break
        received += value.byteLength
      }
    } finally {
      try {
        await reader.cancel()
      } catch {
        /* ignore */
      }
    }
  } catch {
    if (received <= 0) return 0
  } finally {
    clearTimeout(timer)
    parentSignal?.removeEventListener('abort', onParentAbort)
  }

  const seconds = Math.max(0.001, (performance.now() - start) / 1000)
  return received / seconds
}

async function sampleTopThroughput(results: SpeedTestResult[], signal?: AbortSignal): Promise<void> {
  const top = sortSpeedTestResults(results.filter((item) => item.success)).slice(0, THROUGHPUT_CANDIDATES)
  await Promise.all(
    top.map(async (item) => {
      if (signal?.aborted) return
      item.throughputBps = await sampleThroughput(item.resolvedUrl, signal)
    }),
  )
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
