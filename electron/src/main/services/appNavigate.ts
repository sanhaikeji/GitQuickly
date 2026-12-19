import type { BrowserWindow } from 'electron'
import type { BridgeBatchResult, BridgeOpenPayload } from '../../shared/bridge'

export function focusMainWindow(win: BrowserWindow | null): void {
  if (!win) return
  if (win.isMinimized()) win.restore()
  if (!win.isVisible()) win.show()
  win.focus()
}

export function dispatchBridgeOpen(win: BrowserWindow | null, payload: BridgeOpenPayload): void {
  focusMainWindow(win)
  if (!win || win.isDestroyed()) return
  const path = payload.target === 'github-speed' ? '/github' : '/add'
  win.webContents.send('event:navigateTo', path)
  win.webContents.send('gq:bridgeOpen', payload)
}

export function dispatchBridgeBatch(win: BrowserWindow | null, result: BridgeBatchResult): void {
  focusMainWindow(win)
  if (!win || win.isDestroyed()) return
  win.webContents.send('event:navigateTo', '/downloads/all')
  win.webContents.send('gq:bridgeBatch', result)
}