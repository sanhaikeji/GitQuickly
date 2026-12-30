import { app, dialog, ipcMain, shell } from 'electron'
import { GITQUICKLY_BRIDGE_ORIGIN } from '../shared/bridge'
import { buildDeepLink } from './services/deeplink'
import { takePendingBridgeOpen } from './services/bridgeServer'
import type { AppSettings } from '../shared/types'
import { downloadManager } from './services/downloadManager'
import {
  addRelay,
  communityIssueUrl,
  enableGhProxyFamily,
  listAllStations,
  mirrorPoolStats,
  refreshRelayCatalog,
  removeRelay,
  setMirrorPrefixEnabled,
} from './services/mirror'
import { loadSettings, saveSettings } from './services/settings'
import {
  cancelAppUpdateDownload,
  checkForAppUpdate,
  downloadAppUpdate,
  getAppUpdateSnapshot,
  installAppUpdate,
} from './services/appUpdate'
import { formatPathForDisplay } from './path-format'
import { bindBrowserExtension, getExtensionInstallInfo } from './services/browserExtension'
import { listGithubReleases } from './services/githubReleases'
import { testAll } from './services/speedTest'

let activeMirrorTest: AbortController | null = null

export function registerIpc(): void {
  ipcMain.handle('settings:get', () => {
    const settings = loadSettings()
    return {
      ...settings,
      defaultDownloadFolder: formatPathForDisplay(settings.defaultDownloadFolder),
    }
  })
  ipcMain.handle('settings:set', (_e, patch: Partial<AppSettings>) => saveSettings(patch))

  ipcMain.handle('mirrors:list', () => listAllStations())
  ipcMain.handle('mirrors:stats', async () => mirrorPoolStats(await listAllStations()))
  ipcMain.handle('mirrors:refreshCatalog', async () => {
    const stations = await refreshRelayCatalog()
    return { stations, stats: mirrorPoolStats(stations) }
  })
  ipcMain.handle('mirrors:test', async (event, url: string) => {
    activeMirrorTest?.abort()
    const controller = new AbortController()
    activeMirrorTest = controller
  const stations = await listAllStations()
    const wc = event.sender
    try {
      return await testAll(
        stations,
        url,
        (result) => {
          if (!wc.isDestroyed()) wc.send('mirrors:testProgress', result)
        },
        controller.signal,
      )
    } finally {
      if (activeMirrorTest === controller) activeMirrorTest = null
    }
  })
  ipcMain.handle('mirrors:testCancel', () => {
    activeMirrorTest?.abort()
  })
  ipcMain.handle(
    'mirrors:add',
    async (_e, payload: { name: string; urlPrefix: string; format?: string; share?: boolean }) => {
      const station = await addRelay(payload)
      if (payload.share !== false) {
        await shell.openExternal(communityIssueUrl(station))
      }
      return station
    },
  )
  ipcMain.handle('mirrors:remove', (_e, urlPrefix: string) => removeRelay(urlPrefix))
  ipcMain.handle('mirrors:setEnabled', (_e, urlPrefix: string, enabled: boolean) => {
    setMirrorPrefixEnabled(urlPrefix, enabled)
    return listAllStations()
  })
  ipcMain.handle('mirrors:enableGhProxyFamily', async () => enableGhProxyFamily())
  ipcMain.handle('mirrors:openCommunityIssue', (_e, station: import('../shared/types').MirrorStation) => {
    return shell.openExternal(communityIssueUrl(station))
  })

  ipcMain.handle('tasks:list', () => downloadManager.snapshot())
  ipcMain.on('tasks:subscribe', (event) => {
    const wc = event.sender
    const unsub = downloadManager.subscribe((tasks) => {
      if (!wc.isDestroyed()) wc.send('tasks:updated', tasks)
    })
    wc.once('destroyed', unsub)
  })

  ipcMain.handle(
    'tasks:create',
    (
      _e,
      payload: {
        originalUrl: string
        resolvedUrl: string
        fileName: string
        saveFolder: string
        threadCount: number
        mirrorName?: string
        fallbackMirrors?: import('../shared/types').MirrorFallback[]
      },
    ) => {
      return downloadManager.createTask(
        payload.originalUrl,
        payload.resolvedUrl,
        payload.fileName,
        payload.saveFolder,
        payload.threadCount,
        payload.mirrorName,
        payload.fallbackMirrors,
      )
    },
  )
  ipcMain.handle('tasks:pause', (_e, id: string) => downloadManager.pauseTask(id))
  ipcMain.handle('tasks:resume', (_e, id: string) => downloadManager.resumeTask(id))
  ipcMain.handle('tasks:retry', (_e, id: string) => downloadManager.retryTask(id))
  ipcMain.handle('tasks:remove', (_e, id: string) => downloadManager.removeTask(id))
  ipcMain.handle('tasks:clearCompleted', () => downloadManager.clearCompleted())

  ipcMain.handle('dialog:pickFolder', async (_e, defaultPath?: string) => {
    const result = await dialog.showOpenDialog({ defaultPath, properties: ['openDirectory'] })
    const picked = result.canceled ? null : result.filePaths[0] ?? null
    return picked ? formatPathForDisplay(picked) : null
  })

  ipcMain.handle('shell:showItem', (_e, filePath: string) => {
    shell.showItemInFolder(filePath)
  })
  ipcMain.handle('shell:openPath', (_e, targetPath: string) => shell.openPath(targetPath))
  ipcMain.handle('shell:openExternal', (_e, url: string) => {
    const target = String(url ?? '').trim()
    if (!/^https?:\/\//i.test(target)) return
    return shell.openExternal(target)
  })

  ipcMain.handle('github:listReleases', (_e, input: string) => listGithubReleases(input))

  ipcMain.handle('app:version', () => app.getVersion())
  ipcMain.handle('update:getSnapshot', () => getAppUpdateSnapshot())
  ipcMain.handle('update:check', () => checkForAppUpdate())
  ipcMain.handle('update:download', () => downloadAppUpdate())
  ipcMain.handle('update:install', () => installAppUpdate())
  ipcMain.handle('update:cancelDownload', () => cancelAppUpdateDownload())
  ipcMain.handle('bridge:takePending', () => takePendingBridgeOpen())
  ipcMain.handle('bridge:info', () => ({
    origin: GITQUICKLY_BRIDGE_ORIGIN,
    protocol: 'gitquickly',
  }))
  ipcMain.handle('bridge:buildDeepLink', (_e, payload: { url: string; target: 'add' | 'github-speed' }) =>
    buildDeepLink(payload),
  )
  ipcMain.handle('extension:bind', () => bindBrowserExtension())
  ipcMain.handle('extension:info', () => getExtensionInstallInfo())

  ipcMain.on('update:subscribe', (event) => {
    const wc = event.sender
    wc.send('update:state', getAppUpdateSnapshot())
    wc.once('destroyed', () => undefined)
  })
}