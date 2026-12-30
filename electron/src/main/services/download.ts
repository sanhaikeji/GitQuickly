import { createHash } from 'node:crypto'
import {
  closeSync,
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  openSync,
  renameSync,
  statSync,
  unlinkSync,
  writeSync,
  ftruncateSync,
} from 'node:fs'
import { join } from 'node:path'
import type { DownloadSegment, DownloadTask } from '../../shared/types'
import { fetchOfficialReleaseSha256 } from './githubDigest'

const UA = 'GitQuickly-Electron/1.2'

function downloadHeaders(extra?: Record<string, string>): Record<string, string> {
  return { 'User-Agent': UA, 'Accept-Encoding': 'identity', ...extra }
}

function contentEncoding(response: Response): string {
  return (response.headers.get('content-encoding') || 'identity').trim().toLowerCase()
}

function isEncodedResponse(response: Response): boolean {
  const encoding = contentEncoding(response)
  return encoding !== '' && encoding !== 'identity'
}

function throwIfAborted(signal: AbortSignal): void {
  if (!signal.aborted) return
  const error = new Error('已取消')
  error.name = 'AbortError'
  throw error
}

export class RangeNotHonoredError extends Error {
  constructor() {
    super('镜像未按 Range 返回分段内容')
    this.name = 'RangeNotHonoredError'
  }
}

export class DownloadVerifyError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DownloadVerifyError'
  }
}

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

function parseContentRangeTotal(header: string | null): number {
  if (!header) return 0
  const match = header.match(/\/(\d+)\s*$/)
  return match ? Number.parseInt(match[1], 10) : 0
}

function parseContentRangeStart(header: string | null): number | null {
  if (!header) return null
  const match = header.match(/bytes\s+(\d+)-(\d+)\//i)
  return match ? Number.parseInt(match[1], 10) : null
}

async function probeWithGet(url: string, signal?: AbortSignal): Promise<void> {
  const response = await fetch(url, {
    method: 'GET',
    headers: downloadHeaders({ Range: 'bytes=0-0' }),
    signal,
  })
  try {
    await response.body?.cancel()
  } catch {
    /* ignore */
  }
  if (!response.ok && response.status !== 206) {
    throw new Error(`GET ${response.status}`)
  }
}

async function prepare(task: DownloadTask, signal: AbortSignal): Promise<void> {
  task.status = 'running'
  task.statusMessage = '探测资源...'

  let totalBytes = 0
  let supportsRange = false
  let probed = false

  try {
    const head = await fetch(task.resolvedUrl, {
      method: 'HEAD',
      headers: downloadHeaders(),
      signal,
    })
    if (head.ok) {
      const encoded = isEncodedResponse(head)
      const len = head.headers.get('content-length')
      totalBytes = !encoded && len ? Number.parseInt(len, 10) : 0
      const acceptRanges = head.headers.get('accept-ranges')
      supportsRange = !encoded && acceptRanges?.includes('bytes') === true && totalBytes > 0
      probed = true
    }
  } catch (error) {
    if (signal.aborted) throw error
    /* HEAD is optional: many mirrors reject it while GET still works */
  }

  if (!probed || totalBytes <= 0) {
    try {
      const response = await fetch(task.resolvedUrl, {
        method: 'GET',
        headers: downloadHeaders({ Range: 'bytes=0-0' }),
        signal,
      })
      const encoded = isEncodedResponse(response)
      const contentRange = response.headers.get('content-range')
      const rangeTotal = parseContentRangeTotal(contentRange)
      if (!encoded && response.status === 206 && rangeTotal > 0) {
        totalBytes = rangeTotal
        supportsRange = true
        probed = true
      } else if (response.ok) {
        const len = response.headers.get('content-length')
        totalBytes = !encoded && len ? Number.parseInt(len, 10) : 0
        supportsRange = false
        probed = true
      }
      try {
        await response.body?.cancel()
      } catch {
        /* ignore */
      }
    } catch (error) {
      if (signal.aborted) throw error
    }
  }

  if (!probed) {
    // Last resort: confirm the URL answers GET so a failed HEAD alone cannot abort the task.
    await probeWithGet(task.resolvedUrl, signal)
  }

  task.totalBytes = Number.isFinite(totalBytes) && totalBytes > 0 ? totalBytes : 0
  task.supportsRange = supportsRange && task.totalBytes > 0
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
    headers: downloadHeaders({
      Range: `bytes=${resumeFrom}-${segment.end}`,
    }),
    signal,
  })

  if (response.status === 200 || isEncodedResponse(response)) {
    try {
      await response.body?.cancel()
    } catch {
      /* ignore */
    }
    throw new RangeNotHonoredError()
  }
  if (response.status !== 206) throw new Error(`GET ${response.status}`)
  if (!response.body) throw new Error('无响应体')

  const rangeStart = parseContentRangeStart(response.headers.get('content-range'))
  if (rangeStart !== null && rangeStart !== resumeFrom) {
    try {
      await response.body.cancel()
    } catch {
      /* ignore */
    }
    throw new RangeNotHonoredError()
  }

  const expected = segment.end - resumeFrom + 1
  const fileHandle = openSync(tempPath, 'r+')
  try {
    const reader = response.body.getReader()
    let lastReported = segment.downloaded
    let received = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      throwIfAborted(signal)
      const buffer = Buffer.from(value)
      const remaining = expected - received
      if (remaining <= 0) break
      const slice = buffer.length > remaining ? buffer.subarray(0, remaining) : buffer
      const written = writeSync(fileHandle, slice, 0, slice.length, resumeFrom)
      resumeFrom += written
      received += written
      segment.downloaded += written
      const delta = segment.downloaded - lastReported
      if (delta >= 64 * 1024 || segment.downloaded >= segment.end - segment.start + 1) {
        onDelta(delta)
        lastReported = segment.downloaded
      }
    }
    if (segment.downloaded < segment.end - segment.start + 1) {
      throw new Error('分段下载不完整')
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
  const response = await fetch(task.resolvedUrl, { headers: downloadHeaders(), signal })
  if (!response.ok) throw new Error(`GET ${response.status}`)
  if (!response.body) throw new Error('无响应体')

  const encoded = isEncodedResponse(response)
  const probedBytes = encoded ? 0 : task.totalBytes
  if (encoded) task.totalBytes = 0
  const len = response.headers.get('content-length')
  if (!encoded && len) {
    const parsed = Number.parseInt(len, 10)
    if (Number.isFinite(parsed) && parsed > 0 && task.totalBytes <= 0) task.totalBytes = parsed
  }

  const segment = task.segments[0] ?? {
    index: 0,
    start: 0,
    end: task.totalBytes > 0 ? task.totalBytes - 1 : 0,
    downloaded: 0,
    status: 'Pending',
    isCompleted: false,
  }
  task.segments = [segment]
  segment.status = 'Running'
  segment.downloaded = 0
  const ws = createWriteStream(tempPath, { flags: 'w' })
  const reader = response.body.getReader()
  let lastReported = 0

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      throwIfAborted(signal)
      const chunk = Buffer.from(value)
      await new Promise<void>((resolve, reject) => {
        ws.write(chunk, (err) => (err ? reject(err) : resolve()))
      })
      segment.downloaded += chunk.length
      if (probedBytes <= 0) task.totalBytes = Math.max(task.totalBytes, segment.downloaded)
      const delta = segment.downloaded - lastReported
      if (delta >= 64 * 1024) {
        onDelta(delta)
        lastReported = segment.downloaded
      }
    }
    if (segment.downloaded > lastReported) {
      onDelta(segment.downloaded - lastReported)
    }
  } finally {
    await new Promise<void>((resolve, reject) => {
      ws.end((err?: Error | null) => (err ? reject(err) : resolve()))
    })
  }
  segment.isCompleted = true
  segment.status = 'Completed'
}

async function sha256File(filePath: string, signal: AbortSignal): Promise<string> {
  const hash = createHash('sha256')
  const stream = createReadStream(filePath)
  try {
    for await (const chunk of stream) {
      throwIfAborted(signal)
      hash.update(chunk as Buffer)
    }
  } finally {
    stream.destroy()
  }
  return hash.digest('hex')
}

async function verifyCompletedFile(task: DownloadTask, tempPath: string, signal: AbortSignal): Promise<void> {
  throwIfAborted(signal)
  const size = statSync(tempPath).size
  if (size <= 0) {
    throw new DownloadVerifyError('下载结果为空文件')
  }

  task.statusMessage = '正在校验 SHA-256...'
  const expected =
    task.expectedSha256 || (await fetchOfficialReleaseSha256(task.originalUrl, fetch, signal))
  throwIfAborted(signal)

  if (task.totalBytes > 0 && size !== task.totalBytes) {
    // fetch may decode gzip while Content-Length still describes the compressed body.
    if (expected) {
      const actual = await sha256File(tempPath, signal)
      throwIfAborted(signal)
      if (actual === expected.toLowerCase()) {
        task.expectedSha256 = expected
        task.totalBytes = size
        return
      }
      throw new DownloadVerifyError(
        `SHA-256 校验失败：GitHub 官方摘要为 ${expected.toLowerCase()}，实际为 ${actual}`,
      )
    }
    throw new DownloadVerifyError(`文件大小不符：期望 ${task.totalBytes} 字节，实际 ${size} 字节`)
  }
  if (task.totalBytes <= 0) task.totalBytes = size

  if (expected) {
    task.expectedSha256 = expected
    const actual = await sha256File(tempPath, signal)
    throwIfAborted(signal)
    if (actual !== expected.toLowerCase()) {
      throw new DownloadVerifyError(
        `SHA-256 校验失败：GitHub 官方摘要为 ${expected.toLowerCase()}，实际为 ${actual}`,
      )
    }
  }
}

function resetTempFile(tempPath: string, totalBytes: number): void {
  if (existsSync(tempPath)) {
    try {
      unlinkSync(tempPath)
    } catch {
      /* ignore */
    }
  }
  const fd = openSync(tempPath, 'w')
  if (totalBytes > 0) ftruncateSync(fd, totalBytes)
  closeSync(fd)
}

export async function downloadTask(
  task: DownloadTask,
  onProgress: (downloaded: number, total: number) => void,
  signal: AbortSignal,
): Promise<void> {
  const isResuming = task.segments.length > 0 && task.downloadedBytes > 0
  if (!isResuming) await prepare(task, signal)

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

  const runSingle = async () => {
    task.supportsRange = false
    task.downloadedBytes = 0
    task.progress = 0
    task.segments = [
      {
        index: 0,
        start: 0,
        end: task.totalBytes > 0 ? task.totalBytes - 1 : 0,
        downloaded: 0,
        status: 'Pending',
        isCompleted: false,
      },
    ]
    resetTempFile(tempPath, 0)
    await downloadSingle(task, tempPath, report, signal)
  }

  if (task.supportsRange && task.segments.length > 1) {
    const inner = new AbortController()
    const onParentAbort = () => inner.abort()
    signal.addEventListener('abort', onParentAbort)
    const pending = task.segments.map((s) =>
      downloadSegment(task.resolvedUrl, s, tempPath, report, inner.signal),
    )
    try {
      await Promise.all(pending)
    } catch (error) {
      inner.abort()
      await Promise.allSettled(pending)
      if (error instanceof RangeNotHonoredError && !signal.aborted) {
        task.statusMessage = '镜像忽略 Range，改为单连接下载...'
        await runSingle()
      } else {
        throw error
      }
    } finally {
      signal.removeEventListener('abort', onParentAbort)
    }
  } else {
    await downloadSingle(task, tempPath, report, signal)
  }

  await verifyCompletedFile(task, tempPath, signal)
  throwIfAborted(signal)
  renameSync(tempPath, task.savePath)
  task.status = 'completed'
  task.statusMessage = ''
  task.progress = 100
  task.completedAt = new Date().toISOString()
}
