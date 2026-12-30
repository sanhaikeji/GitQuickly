import { contextBridge, ipcRenderer } from 'electron'
import type {
  AppSettings,
  AppUpdateSnapshot,
  BridgeOpenPayload,
  BridgeBatchProgress,
  BridgeBatchResult,
  BridgePendingOpen,
  DownloadTask,
  ExtensionBindResult,
  ExtensionInstallInfo,
  GithubReleaseCatalog,
  SpeedTestResult,
} from '../shared/types'

const eventHandlers = new Map<string, Map<(...args: unknown[]) => void, () => void>>()

const gitQuickly = {
  getSettings: (): Promise<AppSettings> => ipcRenderer.invoke('settings:get'),
  setSettings: (patch: Partial<AppSettings>): Promise<AppSettings> => ipcRenderer.invoke('settings:set', patch),

  listMirrors: () => ipcRenderer.invoke('mirrors:list'),
  mirrorStats: () => ipcRenderer.invoke('mirrors:stats') as Promise<{ total: number; enabled: number; community: number }>,
  refreshRelayCatalog: () =>
    ipcRenderer.invoke('mirrors:refreshCatalog') as Promise<{
      stations: import('../shared/types').MirrorStation[]
      stats: { total: number; enabled: number; community: number }
    }>,
  cancelMirrorTest: () => ipcRenderer.invoke('mirrors:testCancel'),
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
  setMirrorEnabled: (urlPrefix: string, enabled: boolean) =>
    ipcRenderer.invoke('mirrors:setEnabled', urlPrefix, enabled) as Promise<import('../shared/types').MirrorStation[]>,
  openMirrorCommunityIssue: (station: import('../shared/types').MirrorStation) =>
    ipcRenderer.invoke('mirrors:openCommunityIssue', station),
  enableGhProxyFamily: () =>
    ipcRenderer.invoke('mirrors:enableGhProxyFamily') as Promise<import('../shared/types').MirrorStation[]>,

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
    mirrorName?: string
    fallbackMirrors?: import('../shared/types').MirrorFallback[]
  }) => ipcRenderer.invoke('tasks:create', payload),
  pauseTask: (id: string) => ipcRenderer.invoke('tasks:pause', id),
  resumeTask: (id: string) => ipcRenderer.invoke('tasks:resume', id),
  retryTask: (id: string) => ipcRenderer.invoke('tasks:retry', id),
  removeTask: (id: string) => ipcRenderer.invoke('tasks:remove', id),
  clearCompleted: () => ipcRenderer.invoke('tasks:clearCompleted'),

  pickFolder: (defaultPath?: string) => ipcRenderer.invoke('dialog:pickFolder', defaultPath),
  showInFolder: (path: string) => ipcRenderer.invoke('shell:showItem', path),
  openPath: (path: string) => ipcRenderer.invoke('shell:openPath', path) as Promise<string>,
  openExternal: (url: string) => ipcRenderer.invoke('shell:openExternal', url),
  listGithubReleases: (input: string) =>
    ipcRenderer.invoke('github:listReleases', input) as Promise<GithubReleaseCatalog>,

  getAppVersion: () => ipcRenderer.invoke('app:version') as Promise<string>,
  getAppUpdateSnapshot: () => ipcRenderer.invoke('update:getSnapshot') as Promise<AppUpdateSnapshot>,
  checkAppUpdate: () => ipcRenderer.invoke('update:check') as Promise<AppUpdateSnapshot>,
  downloadAppUpdate: () => ipcRenderer.invoke('update:download') as Promise<AppUpdateSnapshot>,
  installAppUpdate: () => ipcRenderer.invoke('update:install'),
  cancelAppUpdateDownload: () => ipcRenderer.invoke('update:cancelDownload'),
  takePendingBridgeOpen: () =>
    ipcRenderer.invoke('bridge:takePending') as Promise<BridgePendingOpen | null>,
  getBridgeInfo: () =>
    ipcRenderer.invoke('bridge:info') as Promise<{ origin: string; protocol: string }>,
  getExtensionInstallInfo: () =>
    ipcRenderer.invoke('extension:info') as Promise<ExtensionInstallInfo>,
  bindBrowserExtension: () => ipcRenderer.invoke('extension:bind') as Promise<ExtensionBindResult>,
  buildBridgeDeepLink: (payload: BridgeOpenPayload) =>
    ipcRenderer.invoke('bridge:buildDeepLink', payload) as Promise<string>,
  subscribeBridgeOpen: (cb: (payload: BridgeOpenPayload) => void) => {
    const handler = (_: unknown, payload: BridgeOpenPayload) => cb(payload)
    ipcRenderer.on('gq:bridgeOpen', handler)
    return () => ipcRenderer.removeListener('gq:bridgeOpen', handler)
  },
  subscribeBridgeBatch: (cb: (result: BridgeBatchResult) => void) => {
    const handler = (_: unknown, result: BridgeBatchResult) => cb(result)
    ipcRenderer.on('gq:bridgeBatch', handler)
    return () => ipcRenderer.removeListener('gq:bridgeBatch', handler)
  },
  subscribeBridgeBatchProgress: (cb: (progress: BridgeBatchProgress) => void) => {
    const handler = (_: unknown, progress: BridgeBatchProgress) => cb(progress)
    ipcRenderer.on('gq:bridgeBatchProgress', handler)
    return () => ipcRenderer.removeListener('gq:bridgeBatchProgress', handler)
  },

  subscribeAppUpdate: (cb: (snap: AppUpdateSnapshot) => void) => {
    const handler = (_: unknown, snap: AppUpdateSnapshot) => cb(snap)
    ipcRenderer.on('update:state', handler)
    ipcRenderer.send('update:subscribe')
    return () => ipcRenderer.removeListener('update:state', handler)
  },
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

export type GitQuicklyApi = typeof gitQuickly