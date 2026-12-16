import { createServer } from 'node:http'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const PORT = Number(process.env.GITQUICKLY_RELAY_PORT || 3780)
const ROOT = dirname(fileURLToPath(import.meta.url))
const DATA_PATH = join(ROOT, 'data', 'relays.json')
const MAX_RELAYS = 200

mkdirSync(dirname(DATA_PATH), { recursive: true })

function load() {
  try {
    const parsed = JSON.parse(readFileSync(DATA_PATH, 'utf8'))
    return Array.isArray(parsed.relays) ? parsed.relays : []
  } catch {
    return []
  }
}

function save(relays) {
  writeFileSync(DATA_PATH, JSON.stringify({ relays, updatedAt: new Date().toISOString() }, null, 2), 'utf8')
}

function json(res, status, body) {
  const data = JSON.stringify(body)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Length': Buffer.byteLength(data),
  })
  res.end(data)
}

export function validateRelay(input) {
  const name = String(input?.name ?? '').trim()
  let urlPrefix = String(input?.urlPrefix ?? '').trim()
  const format = String(input?.format ?? '{prefix}{url}').trim()
  if (name.length < 2 || name.length > 40) {
    return { error: '名称需要 2–40 个字符' }
  }
  if (!urlPrefix.endsWith('/')) urlPrefix += '/'
  let parsed
  try {
    parsed = new URL(urlPrefix)
  } catch {
    return { error: '中转链接不是合法 URL' }
  }
  if (parsed.protocol !== 'https:') {
    return { error: '中转链接必须使用 https' }
  }
  if (urlPrefix.length > 200) {
    return { error: '中转链接过长' }
  }
  if (format !== '{prefix}{url}' && format !== '{prefix}{path}') {
    return { error: 'format 只能是 {prefix}{url} 或 {prefix}{path}' }
  }
  return {
    relay: {
      id: `${parsed.host}-${Date.now().toString(36)}`,
      name,
      urlPrefix,
      format,
      enabled: true,
      source: 'community',
      createdAt: new Date().toISOString(),
    },
  }
}

const server = createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    })
    res.end()
    return
  }

  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`)

  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/health')) {
    json(res, 200, { ok: true, service: 'gitquickly-relay-catalog', port: PORT })
    return
  }

  if (req.method === 'GET' && (url.pathname === '/relays' || url.pathname === '/mirrors')) {
    json(res, 200, { relays: load() })
    return
  }

  if (req.method === 'POST' && (url.pathname === '/relays' || url.pathname === '/mirrors')) {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    let body
    try {
      body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
    } catch {
      json(res, 400, { error: 'JSON 无效' })
      return
    }
    const checked = validateRelay(body)
    if (checked.error) {
      json(res, 400, { error: checked.error })
      return
    }
    const relays = load()
    if (relays.some((item) => item.urlPrefix === checked.relay.urlPrefix)) {
      json(res, 200, { relay: relays.find((item) => item.urlPrefix === checked.relay.urlPrefix), duplicate: true })
      return
    }
    if (relays.length >= MAX_RELAYS) {
      json(res, 429, { error: '中转目录已满' })
      return
    }
    relays.push(checked.relay)
    save(relays)
    json(res, 201, { relay: checked.relay })
    return
  }

  json(res, 404, { error: 'not found' })
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`GitQuickly relay catalog http://127.0.0.1:${PORT}`)
})
