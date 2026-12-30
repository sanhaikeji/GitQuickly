import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { AddressInfo } from 'node:net'

export type MockRoute = (
  req: IncomingMessage,
  res: ServerResponse,
  url: URL,
) => boolean | Promise<boolean>

export async function startMockServer(handler: MockRoute): Promise<{
  origin: string
  close: () => Promise<void>
}> {
  const server = createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1')
    Promise.resolve()
      .then(() => handler(req, res, url))
      .catch((error) => {
        if (!res.headersSent) {
          res.statusCode = 500
          res.end(String(error))
        }
      })
  })

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address() as AddressInfo
  return {
    origin: `http://127.0.0.1:${address.port}`,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()))
      }),
  }
}

export function sha256Hex(data: Buffer): string {
  return createHash('sha256').update(data).digest('hex')
}

export function sendBuffer(
  req: IncomingMessage,
  res: ServerResponse,
  body: Buffer,
  options?: {
    ignoreRange?: boolean
    delayMs?: number
    failHead?: boolean
    advertiseRange?: boolean
    headLength?: number
    truncateRange?: boolean
    chunkDelayMs?: number
  },
): void {
  const method = req.method || 'GET'
  if (method === 'HEAD') {
    if (options?.failHead) {
      res.statusCode = 405
      res.end()
      return
    }
    res.statusCode = 200
    res.setHeader('Content-Length', String(options?.headLength ?? body.length))
    res.setHeader('Accept-Ranges', options?.advertiseRange === false ? 'none' : 'bytes')
    res.end()
    return
  }

  const range = req.headers.range
  const writeBody = (payload: Buffer, status: number, extra?: Record<string, string>) => {
    const send = () => {
      res.statusCode = status
      res.setHeader('Content-Length', String(payload.length))
      res.setHeader('Accept-Ranges', options?.ignoreRange ? 'none' : 'bytes')
      if (extra) {
        for (const [key, value] of Object.entries(extra)) res.setHeader(key, value)
      }
      res.end(payload)
    }
    if (options?.delayMs) setTimeout(send, options.delayMs)
    else send()
  }

  if (!options?.ignoreRange && range) {
    const match = String(range).match(/bytes=(\d+)-(\d*)/)
    if (match) {
      const start = Number.parseInt(match[1], 10)
      const end = match[2] ? Number.parseInt(match[2], 10) : body.length - 1
      let slice = body.subarray(start, Math.min(end, body.length - 1) + 1)
      if (options?.truncateRange && slice.length > 16) slice = slice.subarray(0, slice.length - 16)
      writeBody(slice, 206, {
        'Content-Range': `bytes ${start}-${start + slice.length - 1}/${options?.headLength ?? body.length}`,
      })
      return
    }
  }

  writeBody(body, 200)
}
