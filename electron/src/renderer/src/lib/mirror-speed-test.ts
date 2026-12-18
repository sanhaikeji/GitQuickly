import type { SpeedTestResult } from '../../../shared/types'

export function sortMirrorSpeedResults(results: SpeedTestResult[]): SpeedTestResult[] {
  return [...results].sort((a, b) => {
    if (a.success !== b.success) return a.success ? -1 : 1
    return a.latencyMs - b.latencyMs
  })
}

export function appendMirrorSpeedResult(prev: SpeedTestResult[], result: SpeedTestResult): SpeedTestResult[] {
  const key = result.station.urlPrefix.replace(/\/+$/, '')
  const without = prev.filter((item) => item.station.urlPrefix.replace(/\/+$/, '') !== key)
  return sortMirrorSpeedResults([...without, result])
}