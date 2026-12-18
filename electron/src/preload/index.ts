import { contextBridge, ipcRenderer } from 'electron'
import type { AppSettings, DownloadTask, SpeedTestResult } from '../shared/types'

const eventHandlers = new Map<string, Map<(...args: unknown[]) => void, () => void>>()

const gitQuickly = {
  getSettings: (): Promise<AppSettings> => ipcRenderer.invoke('settings:get'),
  setSettings: (patch: Partial<AppSettings>): Promise<AppSettings> => ipcRenderer.invoke('settings:set', patch),

  listMirrors: () => ipcRenderer.invoke('mirrors:list'),
  testMirrors: (url: string, onProgress?: (result: SpeedTestResult) => void): Promise<SpeedTestResult[]> => {
    const handler = (_: unknown, result: SpeedTestResult) => onProgress?.(result)
    if (onProgress) ipcRenderer.on('mirrors:testProgress', handler)
    return ipcRenderer.invoke('mirrors:test', url).finally(() => {
      if (onProgress) ipcRenderer.removeListener('mirrors:testProgress', handler)
    })
  },
  addMirror: (payload: { name: string; urlPrefix: string; format?: string; share?: boolean }) =>
    ipcRenderer.invoke('mirrors:add', payload),
  removeMirror: (urlPrefix: string) => ipcRenderer.invoke('mirrors:remove', urlPrefix),

  listTasks: (): Promise<DownloadTask[]> => ipcRenderer.invoke('tasks:list'),
  subscribeTasks: (cb: (tasks: DownloadTask[]) => void) => {
    const handler = (_: unknown, tasks: DownloadTask[]) => cb(tasks)
    ipcRenderer.on('tasks:updated', handler)
    ipcRenderer.send('tasks:subscribe')
    return () => ipcRenderer.removeListener('tasks:updated', handler)
  },
  createTask: (payload: {
    originalUrl: string
    resolvedUrl: string
    fileName: string
    saveFolder: string
    threadCount: number
  }) => ipcRenderer.invoke('tasks:create', payload),
  pauseTask: (id: string) => ipcRenderer.invoke('tasks:pause', id),
  resumeTask: (id: string) => ipcRenderer.invoke('tasks:resume', id),
  retryTask: (id: string) => ipcRenderer.invoke('tasks:retry', id),
  removeTask: (id: string) => ipcRenderer.invoke('tasks:remove', id),
  clearCompleted: () => ipcRenderer.invoke('tasks:clearCompleted'),

  pickFolder: (defaultPath?: string) => ipcRenderer.invoke('dialog:pickFolder', defaultPath),
  showInFolder: (path: string) => ipcRenderer.invoke('shell:showItem', path),
}

const motrix = {
  invoke: (channel: string, ...args: unknown[]) => ipcRenderer.invoke('motrix:invoke', channel, ...args),
  on: (channel: string, callback: (...args: unknown[]) => void) => {
    const handler = (_: unknown, ...payload: unknown[]) => callback(...payload)
    ipcRenderer.on(channel, handler)
    let chans = eventHandlers.get(callback)
    if (!chans) {
      chans = new Map()
      eventHandlers.set(callback, chans)
    }
    chans.set(channel, () => ipcRenderer.removeListener(channel, handler))
    return () => ipcRenderer.removeListener(channel, handler)
  },
  platform: process.platform,
  getPathForFile: (_file: File) => '',
}

contextBridge.exposeInMainWorld('gitQuickly', gitQuickly)
contextBridge.exposeInMainWorld('motrix', motrix)

// #region agent log
fetch('http://127.0.0.1:7724/ingest/e1aceedf-3336-4d1d-a31d-581fcc2968ef', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-Debug-Session-Id': 'c1afc8' },
  body: JSON.stringify({
    sessionId: 'c1afc8',
    location: 'preload/index.ts',
    message: 'preload exposed gitQuickly and motrix',
    data: { platform: process.platform },
    timestamp: Date.now(),
    hypothesisId: 'B',
    runId: 'pre-fix',
  }),
}).catch(() => {})
// #endregion

export type GitQuicklyApi = typeof gitQuickly