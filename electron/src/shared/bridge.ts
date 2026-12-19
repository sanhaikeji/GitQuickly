/** 浏览器扩展 ↔ 桌面端本地桥接（仅 loopback） */
export const GITQUICKLY_BRIDGE_HOST = '127.0.0.1'
export const GITQUICKLY_BRIDGE_PORT = 39231
export const GITQUICKLY_BRIDGE_ORIGIN = `http://${GITQUICKLY_BRIDGE_HOST}:${GITQUICKLY_BRIDGE_PORT}`

export type BridgeOpenTarget = 'add' | 'github-speed'

export interface BridgeOpenPayload {
  url: string
  target: BridgeOpenTarget
}

export interface BridgePendingOpen extends BridgeOpenPayload {
  at: string
}

export interface BridgeOpenBatchPayload {
  urls: string[]
  releasePage?: string
}

export interface BridgeBatchResult {
  queued: number
  skipped: number
  failed?: number
  releasePage?: string
  testing?: boolean
  total?: number
}

export interface BridgeBatchProgress {
  done: number
  total: number
  fileName: string
  phase: 'testing' | 'queued' | 'failed'
}