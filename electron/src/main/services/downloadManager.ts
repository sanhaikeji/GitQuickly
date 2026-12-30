import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { DownloadTask, MirrorFallback } from '../../shared/types'
import { downloadTask } from './download'
import { listAllStations } from './mirror'
import { getDataDir, loadSettings } from './settings'
import { testAll } from './speedTest'

type Listener = (tasks: DownloadTask[]) => void

const MAX_MIRROR_ATTEMPTS = 6

function uniqueFallbacks(items: MirrorFallback[] | undefined, currentUrl: string): MirrorFallback[] {
  const seen = new Set<string>([currentUrl])
  const out: MirrorFallback[] = []
  for (const item of items ?? []) {
    const url = item.resolvedUrl?.trim()
    if (!url || seen.has(url)) continue
    seen.add(url)
    out.push({ resolvedUrl: url, name: item.name?.trim() || url })
  }
  return out
}

export class DownloadManager {
  private tasks: DownloadTask[] = []
  private readonly statePath: string
  private readonly tokens = new Map<string, AbortController>()
  private readonly queue = new Set<string>()
  private readonly maxConcurrent = 3
  private listeners = new Set<Listener>()

  constructor() {
    this.statePath = join(getDataDir(), 'tasks-electron.json')
    this.load()
    this.pumpQueue()
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn)
    fn(this.snapshot())
    return () => this.listeners.delete(fn)
  }

  private emit(): void {
    const snap = this.snapshot()
    for (const fn of this.listeners) fn(snap)
  }

  snapshot(): DownloadTask[] {
    return this.tasks.map((t) => ({
      ...t,
      segments: t.segments.map((s) => ({ ...s })),
      fallbackMirrors: t.fallbackMirrors?.map((item) => ({ ...item })),
      triedMirrorUrls: t.triedMirrorUrls ? [...t.triedMirrorUrls] : undefined,
    }))
  }

  createTask(
    originalUrl: string,
    resolvedUrl: string,
    fileName: string,
    saveFolder: string,
    threadCount: number,
    mirrorName?: string,
    fallbackMirrors?: MirrorFallback[],
  ): DownloadTask {
    const task: DownloadTask = {
      id: randomUUID().replace(/-/g, ''),
      originalUrl,
      resolvedUrl,
      mirrorName: mirrorName?.trim() || undefined,
      fileName,
      saveFolder,
      savePath: join(saveFolder, fileName),
      totalBytes: 0,
      downloadedBytes: 0,
      progress: 0,
      status: 'pending',
      statusMessage: '',
      createdAt: new Date().toISOString(),
      threadCount: Math.min(128, Math.max(1, threadCount)),
      supportsRange: false,
      segments: [],
      fallbackMirrors: uniqueFallbacks(fallbackMirrors, resolvedUrl),
      triedMirrorUrls: [],
    }
    this.tasks.unshift(task)
    this.persist()
    this.emit()
    void this.run(task.id)
    return task
  }

  pauseTask(id: string): void {
    const task = this.byId(id)
    if (!task || task.status !== 'running') return
    const cts = this.tokens.get(id)
    cts?.abort()
    task.status = 'paused'
    task.statusMessage = '已暂停'
    this.persist()
    this.emit()
  }

  resumeTask(id: string): void {
    const task = this.byId(id)
    if (!task || (task.status !== 'paused' && task.status !== 'failed')) return
    task.status = 'pending'
    task.statusMessage = ''
    this.persist()
    this.emit()
    void this.run(id)
  }

  retryTask(id: string): void {
    const task = this.byId(id)
    if (!task) return
    task.status = 'pending'
    task.downloadedBytes = 0
    task.progress = 0
    task.statusMessage = ''
    task.segments = []
    task.triedMirrorUrls = []
    this.persist()
    this.emit()
    void this.run(id)
  }

  removeTask(id: string): void {
    this.pauseTask(id)
    this.tasks = this.tasks.filter((t) => t.id !== id)
    this.persist()
    this.emit()
  }

  clearCompleted(): void {
    this.tasks = this.tasks.filter((t) => t.status !== 'completed')
    this.persist()
    this.emit()
  }

  private byId(id: string): DownloadTask | undefined {
    return this.tasks.find((t) => t.id === id)
  }

  private run(id: string): void {
    void this.runTask(id)
  }

  private async fillFallbacks(task: DownloadTask): Promise<void> {
    if ((task.fallbackMirrors?.length ?? 0) > 0) return
    if (!task.originalUrl?.trim()) return
    try {
      const stations = await listAllStations()
      const results = await testAll(stations, task.originalUrl)
      task.fallbackMirrors = uniqueFallbacks(
        results.filter((item) => item.success).map((item) => ({
          resolvedUrl: item.resolvedUrl,
          name: item.station.name,
        })),
        task.resolvedUrl,
      )
    } catch {
      task.fallbackMirrors = task.fallbackMirrors ?? []
    }
  }

  private switchToNextMirror(task: DownloadTask, reason: string): boolean {
    const tried = new Set(task.triedMirrorUrls ?? [])
    tried.add(task.resolvedUrl)
    task.triedMirrorUrls = [...tried]
    if (tried.size >= MAX_MIRROR_ATTEMPTS) return false

    const next = (task.fallbackMirrors ?? []).find((item) => !tried.has(item.resolvedUrl))
    if (!next) return false

    try {
      unlinkSync(`${task.savePath}.tmp`)
    } catch {
      /* ignore */
    }

    task.resolvedUrl = next.resolvedUrl
    task.mirrorName = next.name
    task.downloadedBytes = 0
    task.progress = 0
    task.totalBytes = 0
    task.supportsRange = false
    task.segments = []
    task.status = 'pending'
    task.statusMessage = `镜像失败（${reason}），改用 ${next.name}`
    return true
  }

  private async runTask(id: string): Promise<void> {
    const task = this.byId(id)
    if (!task || task.status !== 'pending') return
    if (this.queue.has(id)) return

    while (this.queue.size >= this.maxConcurrent) {
      await new Promise((r) => setTimeout(r, 200))
    }
    this.queue.add(id)

    const controller = new AbortController()
    this.tokens.set(id, controller)

    let lastBytes = task.downloadedBytes
    let lastAt = Date.now()

    try {
      task.status = 'running'
      this.emit()
      await downloadTask(
        task,
        () => {
          const now = Date.now()
          const dt = (now - lastAt) / 1000
          if (dt >= 0.4) {
            task.downloadSpeedBps = Math.max(0, (task.downloadedBytes - lastBytes) / dt)
            lastBytes = task.downloadedBytes
            lastAt = now
          }
          this.persist()
          this.emit()
        },
        controller.signal,
      )
      if (controller.signal.aborted || task.status === 'paused' || task.status === 'canceled') {
        if (task.status !== 'canceled') {
          task.status = 'paused'
          task.statusMessage = '已暂停'
        }
      }
    } catch (e) {
      if (controller.signal.aborted) {
        if (task.status !== 'canceled') {
          task.status = 'paused'
          task.statusMessage = '已暂停'
        }
      } else {
        const message = e instanceof Error ? e.message : String(e)
        await this.fillFallbacks(task)
        const current = this.byId(id)
        if (!current || current.status === 'paused' || current.status === 'canceled' || controller.signal.aborted) {
          if (current && current.status !== 'canceled') {
            current.status = 'paused'
            current.statusMessage = current.statusMessage || '已暂停'
          }
        } else if (this.switchToNextMirror(task, message)) {
          this.persist()
          this.emit()
        } else {
          task.status = 'failed'
          task.statusMessage = message
        }
      }
    } finally {
      this.tokens.delete(id)
      this.queue.delete(id)
      this.persist()
      this.emit()
      this.pumpQueue()
    }
  }

  private pumpQueue(): void {
    for (const task of this.tasks) {
      if (task.status === 'pending' && !this.queue.has(task.id)) {
        void this.runTask(task.id)
      }
    }
  }

  private load(): void {
    if (!existsSync(this.statePath)) return
    try {
      const parsed = JSON.parse(readFileSync(this.statePath, 'utf8')) as DownloadTask[]
      this.tasks = parsed.map((t) => {
        if (t.status === 'running') {
          t.status = 'paused'
          t.statusMessage = '程序重启后暂停'
        }
        return t
      })
    } catch {
      this.tasks = []
    }
  }

  private persist(): void {
    try {
      writeFileSync(this.statePath, JSON.stringify(this.tasks, null, 2), 'utf8')
    } catch {
      /* ignore */
    }
  }

  getDefaultFolder(): string {
    return loadSettings().defaultDownloadFolder
  }
}

export const downloadManager = new DownloadManager()
