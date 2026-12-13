import type { OperatorStatus } from '@shared/schemas/operator-auth'
import { create } from 'zustand'

type SessionState = 'checking' | 'authenticated' | 'locked' | 'unavailable' | 'logging-out'

interface OperatorSession {
  state: SessionState
  status: OperatorStatus | null
  epoch: number
}

const desktopStatus: OperatorStatus = {
  mode: 'unrestricted',
  authed: true,
  canLogout: false,
  nasCapabilities: {
    settings: false,
    fileActions: false,
    torrentPicker: false,
    clientGateway: false,
  },
}

export const useOperatorSession = create<OperatorSession>(() => ({
  state: 'authenticated',
  status: desktopStatus,
  epoch: 0,
}))

export function onOperatorSessionLost(_reset: () => void): () => void {
  return () => {}
}

export async function refreshOperatorSession(): Promise<void> {}
export function watchOperatorSession(): () => void {
  return () => {}
}
export async function getOperatorStatus(): Promise<boolean> {
  return true
}
export async function operatorLogin(): Promise<boolean> {
  return true
}
export async function operatorLogout(): Promise<void> {}
export async function changeOperatorToken(): Promise<{ ok: true }> {
  return { ok: true }
}