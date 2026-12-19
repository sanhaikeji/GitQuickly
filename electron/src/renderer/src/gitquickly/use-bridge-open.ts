import { useEffect } from 'react'
import type { BridgeOpenPayload } from '../../../../shared/bridge'

export function useBridgeOpen(onOpen: (payload: BridgeOpenPayload) => void): void {
  useEffect(() => {
  void window.gitQuickly.takePendingBridgeOpen().then((pending) => {
      if (pending) onOpen(pending)
    })
    return window.gitQuickly.subscribeBridgeOpen(onOpen)
  }, [onOpen])
}