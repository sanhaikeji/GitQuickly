import { app, BrowserWindow } from 'electron'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const AGENT_DEBUG = !app.isPackaged && process.env.GITQUICKLY_AGENT_DEBUG === '1'

function agentLogMain(
  location: string,
  message: string,
  data: Record<string, unknown>,
  hypothesisId: string,
): void {
  if (!AGENT_DEBUG) return
  console.debug('[GitQuickly agent]', location, message, data, hypothesisId)
}
import { initAppUpdater } from './services/appUpdate'
import { registerIpc } from './ipc'
import { registerMotrixBridge } from './motrix-bridge'

let mainWindow: BrowserWindow | null = null

function resolvePreloadScript(): string {
  const dir = join(__dirname, '../preload')
  for (const name of ['index.mjs', 'index.js', 'preload.cjs']) {
    const candidate = join(dir, name)
    if (existsSync(candidate)) return candidate
  }
  return join(dir, 'index.mjs')
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    show: false,
    backgroundColor: '#1a1d24',
    title: 'GitQuickly',
    frame: false,
    webPreferences: {
      preload: resolvePreloadScript(),
      contextIsolation: true,
      sandbox: false,
    },
  })

  mainWindow.on('ready-to-show', () => mainWindow?.show())

  const wc = mainWindow.webContents
  wc.on('did-fail-load', (_e, code, desc, url) => {
    agentLogMain('main/index.ts:did-fail-load', 'page load failed', { code, desc, url }, 'D')
  })
  wc.on('preload-error', (_e, path, error) => {
    agentLogMain('main/index.ts:preload-error', 'preload failed', {
      path,
      error: error instanceof Error ? error.message : String(error),
    }, 'D')
  })
  wc.on('console-message', (_e, level, message, line, sourceId) => {
    if (level >= 2) {
      agentLogMain('main/index.ts:console', 'renderer console', { level, message, line, sourceId }, 'A')
    }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    agentLogMain('main/index.ts:load', 'loading dev URL', {
      url: process.env.ELECTRON_RENDERER_URL,
      preload: resolvePreloadScript(),
    }, 'D')
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  registerIpc()
  registerMotrixBridge()
  createWindow()
  initAppUpdater(() => mainWindow)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})