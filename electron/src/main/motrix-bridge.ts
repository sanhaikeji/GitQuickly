import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { downloadManager } from './services/downloadManager'
import { loadSettings, saveSettings } from './services/settings'
import type { AppSettings as GqSettings } from '../shared/types'

const GENERATION = 1

function getWindow(event: Electron.IpcMainInvokeEvent): BrowserWindow | null {
  return BrowserWindow.fromWebContents(event.sender)
}

function mapSidebarColor(c: GqSettings['sidebarColor']): string {
  return c
}

function resolvedLanguage(preference: string): string {
  const raw = preference && preference !== 'system' ? preference : app.getLocale() || 'zh-CN'
  const lower = raw.toLowerCase().replace(/_/g, '-')
  if (lower.startsWith('zh-tw') || lower.startsWith('zh-hant')) return 'zh-TW'
  if (lower.startsWith('zh')) return 'zh-CN'
  if (lower.startsWith('en')) return 'en-US'
  return raw || 'zh-CN'
}

function buildMotrixSettings(gq: GqSettings) {
  return {
    resolvedLanguage: resolvedLanguage(gq.language),
    app: {
      theme: gq.theme || 'light',
      sidebarColor: mapSidebarColor(gq.sidebarColor),
      defaultSaveDir: gq.defaultDownloadFolder,
      reduceMotion: false,
      language: gq.language || 'zh-CN',
    },
    downloads: {
      maxConcurrentDownloads: 3,
      threadCount: gq.defaultThreadCount,
    },
  }
}

function bulkOk(ids: string[]) {
  return { succeeded: ids, failed: [] as Array<{ taskId: string; reason: string }> }
}

function asTaskIds(args: unknown[]): string[] {
  const first = args[0]
  return Array.isArray(first) ? first.filter((x): x is string => typeof x === 'string') : []
}

function computeStats() {
  const tasks = downloadManager.snapshot()
  let totalDownloadSpeed = 0
  let activeTasks = 0
  let waitingTasks = 0
  let stoppedTasks = 0
  for (const t of tasks) {
    if (t.status === 'running') {
      activeTasks++
      totalDownloadSpeed += t.downloadSpeedBps ?? 0
    } else if (t.status === 'pending') waitingTasks++
    else if (t.status === 'completed' || t.status === 'failed' || t.status === 'canceled')
      stoppedTasks++
  }
  return {
    totalDownloadSpeed,
    totalUploadSpeed: 0,
    activeTasks,
    waitingTasks,
    stoppedTasks,
  }
}

export function registerMotrixBridge(): void {
  ipcMain.handle('motrix:invoke', async (event, channel: string, ...args: unknown[]) => {
    const win = getWindow(event)

    switch (channel) {
      case 'query:getSettings':
        return buildMotrixSettings(loadSettings())

      case 'query:getStats':
        return computeStats()

      case 'query:getEngineStatus':
        return { state: 'ready', version: 'gitquickly', session: null }

      case 'query:getCompletionShutdownState':
        return null

      case 'query:getSystemAccentColor':
        return null

      case 'query:getRendererSession':
        return {
          generation: GENERATION,
          windowId: 'main',
          recovered: false,
          submissionNeedsReview: false,
          strings: {
            title: 'GitQuickly',
            body: '',
            retry: '重试',
            openDownloads: '打开下载',
          },
        }

      case 'query:getLegacyImportNavigation':
        return { visible: false }

      case 'query:getTaskInspectorActivity':
        return null

      case 'command:minimizeCurrentWindow':
        win?.minimize()
        return

      case 'command:toggleMaximizeCurrentWindow':
        if (win?.isMaximized()) win.unmaximize()
        else win?.maximize()
        return

      case 'command:closeCurrentWindow':
        win?.close()
        return

      case 'command:showAddTaskWindow':
        win?.show()
        win?.focus()
        event.sender.send('event:navigateTo', '/add')
        return

      case 'command:showMainWindow':
        win?.show()
        win?.focus()
        return

      case 'command:openExternal':
        if (typeof args[0] === 'string') await shell.openExternal(args[0])
        return

      case 'command:pauseTasks': {
        const ids = asTaskIds(args)
        for (const id of ids) downloadManager.pauseTask(id)
        return bulkOk(ids)
      }

      case 'command:resumeTasks': {
        const ids = asTaskIds(args)
        for (const id of ids) downloadManager.resumeTask(id)
        return bulkOk(ids)
      }

      case 'command:retryTasks': {
        const ids = asTaskIds(args)
        for (const id of ids) downloadManager.retryTask(id)
        return bulkOk(ids)
      }

      case 'command:removeTasks': {
        const ids = asTaskIds(args)
        for (const id of ids) downloadManager.removeTask(id)
        return bulkOk(ids)
      }

      case 'command:pauseAllTasks': {
        const ids: string[] = []
        for (const t of downloadManager.snapshot()) {
          if (t.status === 'running') {
            downloadManager.pauseTask(t.id)
            ids.push(t.id)
          }
        }
        return bulkOk(ids)
      }

      case 'command:resumeAllTasks': {
        const ids: string[] = []
        for (const t of downloadManager.snapshot()) {
          if (t.status === 'paused' || t.status === 'failed') {
            downloadManager.resumeTask(t.id)
            ids.push(t.id)
          }
        }
        return bulkOk(ids)
      }

      case 'command:clearStoppedTasks':
        downloadManager.clearCompleted()
        return bulkOk([])

      case 'command:openTaskFile': {
        const payload = args[0] as { taskId?: string } | undefined
        const task = downloadManager.snapshot().find((t) => t.id === payload?.taskId)
        if (task?.savePath) await shell.openPath(task.savePath)
        return
      }

      case 'command:revealInFolder': {
        const payload = args[0] as { taskId?: string } | undefined
        const task = downloadManager.snapshot().find((t) => t.id === payload?.taskId)
        if (task?.savePath) shell.showItemInFolder(task.savePath)
        return
      }

      case 'command:pickSaveDir': {
        const defaultPath =
          typeof args[0] === 'object' &&
          args[0] &&
          'defaultPath' in (args[0] as object) &&
          typeof (args[0] as { defaultPath?: string }).defaultPath === 'string'
            ? (args[0] as { defaultPath: string }).defaultPath
            : loadSettings().defaultDownloadFolder
        const picked = await dialog.showOpenDialog(win!, {
          properties: ['openDirectory'],
          defaultPath,
        })
        return picked.canceled || !picked.filePaths[0] ? null : { path: picked.filePaths[0] }
      }

      case 'command:updateSettings': {
        const patch = args[0]
        if (patch && typeof patch === 'object' && 'app' in patch) {
          const app = (patch as { app?: Record<string, unknown> }).app
          const gqPatch: Partial<GqSettings> = {}
          if (app?.sidebarColor && typeof app.sidebarColor === 'string') {
            gqPatch.sidebarColor = app.sidebarColor as GqSettings['sidebarColor']
          }
          if (app?.defaultSaveDir && typeof app.defaultSaveDir === 'string') {
            gqPatch.defaultDownloadFolder = app.defaultSaveDir
          }
          if (typeof app?.language === 'string') gqPatch.language = app.language
          if (app?.theme === 'light' || app?.theme === 'dark' || app?.theme === 'system') {
            gqPatch.theme = app.theme
          }
          if (Object.keys(gqPatch).length) saveSettings(gqPatch)
        }
        if (patch && typeof patch === 'object' && 'downloads' in patch) {
          const downloads = (patch as { downloads?: Record<string, unknown> }).downloads
          const gqPatch: Partial<GqSettings> = {}
          if (typeof downloads?.threadCount === 'number') {
            gqPatch.defaultThreadCount = downloads.threadCount
          }
          if (Object.keys(gqPatch).length) saveSettings(gqPatch)
        }
        return { saved: true }
      }

      case 'command:saveDownloadsSettings': {
        const payload = args[0] as { defaultSaveDir?: string; connections?: number } | undefined
        const gqPatch: Partial<GqSettings> = {}
        if (payload?.defaultSaveDir) gqPatch.defaultDownloadFolder = payload.defaultSaveDir
        if (typeof payload?.connections === 'number') gqPatch.defaultThreadCount = payload.connections
        if (Object.keys(gqPatch).length) saveSettings(gqPatch)
        return { saved: true, update: { saved: true } }
      }

      default:
        if (channel.startsWith('query:') || channel.startsWith('command:')) {
          return null
        }
        return undefined
    }
  })
}