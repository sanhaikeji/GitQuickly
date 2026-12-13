import {
  closeSync,
  createWriteStream,
  existsSync,
  mkdirSync,
  openSync,
  renameSync,
  writeSync,
  ftruncateSync,
} from 'node:fs'
import { join } from 'node:path'
import type { DownloadSegment, DownloadTask } from '../../shared/types'

const UA = 'GitQuickly-Electron/1.0'

function buildSegments(task: DownloadTask): void {
  task.segments = []
  if (!task.supportsRange || task.totalBytes <= 0) {
    task.segments.push({
      index: 0,
      start: 0,
      end: task.totalBytes > 0 ? task.totalBytes - 1 : 0,
      downloaded: 0,
      status: 'Pending',
      isCompleted: false,
    })
    return
  }

  let chunkSize = Math.floor(task.totalBytes / task.threadCount)
  if (chunkSize < 64 * 1024) chunkSize = 64 * 1024

  let index = 0
  for (let start = 0; start < task.totalBytes; start += chunkSize) {
    const end = Math.min(start + chunkSize - 1, task.totalBytes - 1)
    task.segments.push({
      index: index++,
      start,
      end,
      downloaded: 0,
      status: 'Pending',
      isCompleted: false,
    })
    if (index >= task.threadCount && end < task.totalBytes - 1) {
      task.segments[task.segments.length - 1].end = task.totalBytes - 1
      break
    }
  }
}

async function prepare(task: DownloadTask): Promise<void> {
  task.status = 'running'
  task.statusMessage = '探测资源...'

  const head = await fetch(task.resolvedUrl, {
    method: 'HEAD',
    headers: { 'User-Agent': UA },
  })
  if (!head.ok) throw new Error(`HEAD ${head.status}`)

  const len = head.headers.get('content-length')
  task.totalBytes = len ? Number.parseInt(len, 10) : 0
  const acceptRanges = head.headers.get('accept-ranges')
  task.supportsRange = acceptRanges?.includes('bytes') === true && task.totalBytes > 0
  buildSegments(task)
}

async function downloadSegment(
  url: string,
  segment: DownloadSegment,
  tempPath: string,
  onDelta: (n: number) => void,
  signal: AbortSignal,
): Promise<void> {
  segment.status = 'Running'
  let resumeFrom = segment.start + segment.downloaded
  if (resumeFrom > segment.end) {
    segment.isCompleted = true
    segment.status = 'Completed'
    return
  }

  const response = await fetch(url, {
    headers: {
      'User-Agent': UA,
      Range: `bytes=${resumeFrom}-${segment.end}`,
    },
    signal,
  })
  if (!response.ok) throw new Error(`GET ${response.status}`)
  if (!response.body) throw new Error('无响应体')

  const fileHandle = openSync(tempPath, 'r+')
  try {
    const reader = response.body.getReader()
    let lastReported = segment.downloaded
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      const buffer = Buffer.from(value)
      const written = writeSync(fileHandle, buffer, 0, buffer.length, resumeFrom)
      resumeFrom += written
      segment.downloaded += written
      const delta = segment.downloaded - lastReported
      if (delta >= 64 * 1024 || segment.downloaded >= segment.end - segment.start + 1) {
        onDelta(delta)
        lastReported = segment.downloaded
      }
    }
  } finally {
    closeSync(fileHandle)
  }
  segment.isCompleted = true
  segment.status = 'Completed'
}

async function downloadSingle(
  task: DownloadTask,
  tempPath: string,
  onDelta: (n: number) => void,
  signal: AbortSignal,
): Promise<void> {
  const response = await fetch(task.resolvedUrl, { headers: { 'User-Agent': UA }, signal })
  if (!response.ok) throw new Error(`GET ${response.status}`)
  if (!response.body) throw new Error('无响应体')

  const segment = task.segments[0]
  segment.status = 'Running'
  const ws = createWriteStream(tempPath, { flags: 'w' })
  const reader = response.body.getReader()
  let lastReported = 0

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      const chunk = Buffer.from(value)
      await new Promise<void>((resolve, reject) => {
        ws.write(chunk, (err) => (err ? reject(err) : resolve()))
      })
      segment.downloaded += chunk.length
      task.totalBytes = Math.max(task.totalBytes, segment.downloaded)
      const delta = segment.downloaded - lastReported
      if (delta >= 64 * 1024) {
        onDelta(delta)
        lastReported = segment.downloaded
      }
    }
  } finally {
    ws.end()
  }
  segment.isCompleted = true
  segment.status = 'Completed'
}

export async function downloadTask(
  task: DownloadTask,
  onProgress: (downloaded: number, total: number) => void,
  signal: AbortSignal,
): Promise<void> {
  const isResuming = task.segments.length > 0 && task.downloadedBytes > 0
  if (!isResuming) await prepare(task)

  task.status = 'running'
  task.statusMessage = isResuming ? '恢复下载中...' : '下载中...'

  const tempPath = `${task.savePath}.tmp`
  mkdirSync(join(task.saveFolder), { recursive: true })

  const fd = openSync(tempPath, existsSync(tempPath) ? 'r+' : 'w')
  if (task.totalBytes > 0) ftruncateSync(fd, task.totalBytes)
  closeSync(fd)

  const report = (delta: number) => {
    task.downloadedBytes += delta
    task.progress = task.totalBytes > 0 ? (task.downloadedBytes / task.totalBytes) * 100 : 0
    onProgress(task.downloadedBytes, task.totalBytes)
  }

  if (task.supportsRange && task.segments.length > 1) {
    await Promise.all(
      task.segments.map((s) => downloadSegment(task.resolvedUrl, s, tempPath, report, signal)),
    )
  } else {
    await downloadSingle(task, tempPath, report, signal)
  }

  renameSync(tempPath, task.savePath)
  task.status = 'completed'
  task.statusMessage = ''
  task.progress = 100
  task.completedAt = new Date().toISOString()
}