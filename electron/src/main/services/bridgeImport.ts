import type { BridgeBatchProgress } from '../../shared/bridge'
import { isAllowedGithubDownloadUrl } from '../../shared/githubUrl'
import { downloadManager } from './downloadManager'
import { extractFileName, listAllStations } from './mirror'
import { loadSettings } from './settings'
import { testAll } from './speedTest'

export async function importGithubReleaseAssets(
  urls: string[],
  onProgress?: (progress: BridgeBatchProgress) => void,
): Promise<{ queued: number; skipped: number; failed: number }> {
  const settings = loadSettings()
  const folder = settings.defaultDownloadFolder
  const threads = settings.defaultThreadCount
  const stations = await listAllStations()

  const unique: string[] = []
  const seen = new Set<string>()
  let skipped = 0

  for (const raw of urls) {
    const url = String(raw ?? '').trim()
    if (!url || seen.has(url)) {
      skipped += 1
      continue
    }
    if (!isAllowedGithubDownloadUrl(url)) {
      skipped += 1
      continue
    }
    seen.add(url)
    unique.push(url)
  }

  const total = unique.length
  let queued = 0
  let failed = 0
  let done = 0

  for (const url of unique) {
    const fileName = extractFileName(url)
    onProgress?.({ done, total, fileName, phase: 'testing' })

    const results = await testAll(stations, url)
    const best = results.find((item) => item.success)
    done += 1

    if (!best) {
      failed += 1
      onProgress?.({ done, total, fileName, phase: 'failed' })
      continue
    }

    downloadManager.createTask(
      url,
      best.resolvedUrl,
      fileName,
      folder,
      threads,
      best.station.name,
      results
        .filter((item) => item.success)
        .map((item) => ({ resolvedUrl: item.resolvedUrl, name: item.station.name })),
    )
    queued += 1
    onProgress?.({ done, total, fileName, phase: 'queued' })
  }

  return { queued, skipped, failed }
}