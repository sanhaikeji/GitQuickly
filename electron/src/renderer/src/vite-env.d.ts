/// <reference types="vite/client" />

import type { GitQuicklyApi } from '../../preload/index'

interface MotrixPreload {
  invoke(channel: string, ...args: unknown[]): Promise<unknown>
  on(channel: string, callback: (...args: unknown[]) => void): () => void
  platform: NodeJS.Platform
  getPathForFile(file: File): string
}

declare global {
  interface Window {
    gitQuickly: GitQuicklyApi
    motrix: MotrixPreload
  }

  const __MOTRIX_TARGET__: 'electron' | 'web'
  const __MOTRIX_FNOS__: boolean
  const __MOTRIX_PREVIEW_MAC_MENU__: boolean
  const __MOTRIX_APP_METADATA__: {
    name: string
    version: string
    author: { name: string }
    license: string
  }
}

export {}