import type { SpeedTestResult } from '../../../shared/types'

export function sortMirrorSpeedResults(results: SpeedTestResult[]): SpeedTestResult[] {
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

export function formatMirrorSpeedLabel(result: SpeedTestResult): string {
  if (!result.success) return result.error
  const latency = `${result.latencyMs.toFixed(1)} ms`
  if (result.throughputBps && result.throughputBps > 0) {
    const mb = result.throughputBps / (1024 * 1024)
    const speed = mb >= 0.1 ? `${mb.toFixed(1)} MB/s` : `${Math.max(1, Math.round(result.throughputBps / 1024))} KB/s`
    return `${speed} · ${latency}`
  }
  return latency
}

export function fallbackMirrorsFromResults(
  results: SpeedTestResult[],
): { resolvedUrl: string; name: string }[] {
  return results
    .filter((item) => item.success)
    .map((item) => ({ resolvedUrl: item.resolvedUrl, name: item.station.name }))
}

export function appendMirrorSpeedResult(prev: SpeedTestResult[], result: SpeedTestResult): SpeedTestResult[] {
  const key = result.station.urlPrefix.replace(/\/+$/, '')
  const without = prev.filter((item) => item.station.urlPrefix.replace(/\/+$/, '') !== key)
  return sortMirrorSpeedResults([...without, result])
}