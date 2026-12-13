import type { EventChannel } from '@shared/protocol/events'
import type {
  AnyChannel,
  EventListener,
  Transport,
} from '../../../../../motrix/src/renderer/lib/transport/types'

function motrix() {
  if (window.motrix) return window.motrix
  return {
    platform: 'win32' as const,
    invoke: async () => null,
    on: () => () => {},
  }
}

export class GitQuicklyMotrixTransport implements Transport {
  private subs = new Map<EventListener, Map<EventChannel, () => void>>()

  get platform(): NodeJS.Platform | 'web' {
    return window.motrix?.platform ?? 'win32'
  }

  async invoke(channel: AnyChannel, ...args: unknown[]): Promise<unknown> {
    return motrix().invoke(channel, ...args)
  }

  on(channel: EventChannel, cb: EventListener): void {
    let channels = this.subs.get(cb)
    if (channels?.has(channel)) return
    const off = motrix().on(channel, cb)
    if (!channels) {
      channels = new Map()
      this.subs.set(cb, channels)
    }
    channels.set(channel, off)
  }

  off(channel: EventChannel, cb: EventListener): void {
    const channels = this.subs.get(cb)
    channels?.get(channel)?.()
    channels?.delete(channel)
    if (!channels?.size) this.subs.delete(cb)
  }
}

export const transport: Transport = new GitQuicklyMotrixTransport()
export type { Transport } from '../../../../../motrix/src/renderer/lib/transport/types'