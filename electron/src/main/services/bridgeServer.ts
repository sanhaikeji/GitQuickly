import { app } from 'electron'
import http from 'node:http'
import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  GITQUICKLY_BRIDGE_HOST,
  GITQUICKLY_BRIDGE_PORT,
  type BridgeOpenBatchPayload,
  type BridgeOpenPayload,
  type BridgePendingOpen,
} from '../../shared/bridge'
import { isAllowedGithubDownloadUrl } from '../../shared/githubUrl'

type OpenHandler = (payload: BridgeOpenPayload) => void
type OpenBatchHandler = (payload: BridgeOpenBatchPayload) => void

let server: http.Server | null = null
let pendingOpen: BridgePendingOpen | null = null

export function takePendingBridgeOpen(): BridgePendingOpen | null {
  const item = pendingOpen
  pendingOpen = null
  return item
}

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8') || '{}'
        resolve(JSON.parse(text))
      } catch (e) {
        reject(e)
      }
    })
    req.on('error', reject)
  })
}

function sendJson(res: ServerResponse, code: number, body: unknown): void {
  const json = JSON.stringify(body)
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  })
  res.end(json)
}

export function queueBridgeOpen(payload: BridgeOpenPayload, onOpen: OpenHandler): void {
  if (!isAllowedGithubDownloadUrl(payload.url)) return
  pendingOpen = { ...payload, at: new Date().toISOString() }
  onOpen(payload)
}

export function startBridgeServer(onOpen: OpenHandler, onOpenBatch?: OpenBatchHandler): void {
  if (server) return

  server = http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      sendJson(res, 204, {})
      return
    }

    const path = req.url?.split('?')[0] ?? ''

    if (req.method === 'GET' && path === '/api/v1/ping') {
      sendJson(res, 200, { ok: true, product: 'GitQuickly', version: app.getVersion() })
      return
    }

    if (req.method === 'POST' && path === '/api/v1/open') {
      try {
        const body = (await readJsonBody(req)) as Partial<BridgeOpenPayload>
        const url = String(body.url ?? '').trim()
        const target = body.target === 'github-speed' ? 'github-speed' : 'add'
        if (!isAllowedGithubDownloadUrl(url)) {
          sendJson(res, 400, { ok: false, error: 'url_not_allowed' })
          return
        }
        queueBridgeOpen({ url, target }, onOpen)
        sendJson(res, 200, { ok: true })
      } catch {
        sendJson(res, 400, { ok: false, error: 'bad_json' })
      }
      return
    }

    if (req.method === 'POST' && path === '/api/v1/open-batch' && onOpenBatch) {
      try {
        const body = (await readJsonBody(req)) as Partial<BridgeOpenBatchPayload>
        const urls = Array.isArray(body.urls) ? body.urls.map((u) => String(u).trim()).filter(Boolean) : []
        if (!urls.length) {
          sendJson(res, 400, { ok: false, error: 'empty_batch' })
          return
        }
        const payload: BridgeOpenBatchPayload = {
          urls,
          releasePage: body.releasePage ? String(body.releasePage) : undefined,
        }
        onOpenBatch(payload)
        sendJson(res, 200, { ok: true, count: urls.length })
      } catch {
        sendJson(res, 400, { ok: false, error: 'bad_json' })
      }
      return
    }

    sendJson(res, 404, { ok: false, error: 'not_found' })
  })

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(
        `[GitQuickly] bridge port ${GITQUICKLY_BRIDGE_PORT} in use; extension bridge disabled for this process`,
      )
      server = null
      return
    }
    console.error('[GitQuickly] bridge server error', err)
  })

  server.listen(GITQUICKLY_BRIDGE_PORT, GITQUICKLY_BRIDGE_HOST)
}

export function stopBridgeServer(): void {
  server?.close()
  server = null
}