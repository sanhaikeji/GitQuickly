import { app, type BrowserWindow } from 'electron'
import type { BridgeOpenPayload } from '../../shared/bridge'
import { queueBridgeOpen } from './bridgeServer'

const PROTOCOL = 'gitquickly'

function parseDeepLink(raw: string): BridgeOpenPayload | null {
  try {
    const url = new URL(raw)
    if (url.protocol !== `${PROTOCOL}:`) return null
    const target = url.searchParams.get('target') === 'github-speed' ? 'github-speed' : 'add'
    const link = url.searchParams.get('url')?.trim()
    if (!link) return null
    return { url: link, target }
  } catch {
    return null
  }
}

export function registerGitQuicklyProtocol(
  getMainWindow: () => BrowserWindow | null,
  onOpen: (payload: BridgeOpenPayload) => void,
): void {
  if (process.defaultApp) {
    if (process.argv.length >= 2) {
      app.setAsDefaultProtocolClient(PROTOCOL, process.execPath, [process.argv[1]])
    }
  } else {
    app.setAsDefaultProtocolClient(PROTOCOL)
  }

  app.on('open-url', (event, url) => {
    event.preventDefault()
    const payload = parseDeepLink(url)
    if (payload) queueBridgeOpen(payload, onOpen)
  })

  if (app.isPackaged) {
    const gotLock = app.requestSingleInstanceLock()
    if (!gotLock) {
      app.quit()
      return
    }
    app.on('second-instance', (_event, argv) => {
      const deep = argv.find((arg) => arg.startsWith(`${PROTOCOL}://`))
      if (deep) {
        const payload = parseDeepLink(deep)
        if (payload) queueBridgeOpen(payload, onOpen)
      }
      const win = getMainWindow()
      if (win) {
        if (win.isMinimized()) win.restore()
        win.focus()
      }
    })
  }

  if (process.platform === 'win32') {
    const deep = process.argv.find((arg) => arg.startsWith(`${PROTOCOL}://`))
    if (deep) {
      const payload = parseDeepLink(deep)
      if (payload) queueBridgeOpen(payload, onOpen)
    }
  }
}

export function buildDeepLink(payload: BridgeOpenPayload): string {
  const u = new URL(`${PROTOCOL}://open`)
  u.searchParams.set('target', payload.target)
  u.searchParams.set('url', payload.url)
  return u.toString()
}