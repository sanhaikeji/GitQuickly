import type { PlatformServices } from '@renderer/platform/services'

export const __webPathPickerBus = {
  subscribe: () => () => {},
  request: async () => null,
  resolve: () => {},
  canRestoreFocus: () => false,
}

export function __setWebCloseHandler(): void {}

export const webServices: PlatformServices = {
  kind: 'web',
  async pickSaveDir() {
    return null
  },
  async readClipboard() {
    return ''
  },
  async openExternal() {},
  notify() {},
}