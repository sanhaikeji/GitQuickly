import type { PlatformServices } from '@renderer/platform/services'
import { transport } from '@renderer/lib/transport'

export const electronServices: PlatformServices = {
  kind: 'electron',

  getPathForFile(file) {
    return window.motrix?.getPathForFile?.(file) ?? null
  },

  async pickSaveDir(defaultPath) {
    const res = await transport.invoke('command:pickSaveDir', { defaultPath })
    if (res && typeof res === 'object' && 'path' in res) {
      return (res as { path: string }).path
    }
    return null
  },

  async closeHost() {
    await transport.invoke('command:closeCurrentWindow')
  },

  async readClipboard() {
    try {
      return await navigator.clipboard.readText()
    } catch {
      return ''
    }
  },

  async openExternal(url) {
    await transport.invoke('command:openExternal', url)
  },

  notify(kind, messageKey) {
    console.log(`[${kind}] ${messageKey}`)
  },
}