import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { DownloadTask } from '../../shared/types'
import { downloadTask } from './download'
import { getDataDir, loadSettings } from './settings'

type Listener = (tasks: DownloadTask[]) => void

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
    return this.tasks.map((t) => ({ ...t, segments: t.segments.map((s) => ({ ...s })) }))
  }

  createTask(
    originalUrl: string,
    resolvedUrl: string,
    fileName: string,
    saveFolder: string,
    threadCount: number,
    mirrorName?: string,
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
    } catch (e) {
      if (controller.signal.aborted) {
        if (task.status !== 'canceled') {
          task.status = 'paused'
          task.statusMessage = '已暂停'
        }
      } else {
        task.status = 'failed'
        task.statusMessage = e instanceof Error ? e.message : String(e)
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