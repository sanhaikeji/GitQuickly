import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { after, before, describe, it } from 'node:test'
import type { DownloadTask } from '../../../shared/types'
import { downloadTask, DownloadVerifyError } from '../download'
import { sendBuffer, sha256Hex, startMockServer } from './mockServer'

function makePayload(size: number): Buffer {
  const buf = Buffer.alloc(size)
  for (let i = 0; i < size; i += 1) buf[i] = i % 251
  return buf
}

function makeTask(dir: string, resolvedUrl: string, originalUrl: string, threads = 4): DownloadTask {
  return {
    id: 't1',
    originalUrl,
    resolvedUrl,
    fileName: 'payload.bin',
    saveFolder: dir,
    savePath: join(dir, 'payload.bin'),
    totalBytes: 0,
    downloadedBytes: 0,
    progress: 0,
    status: 'pending',
    statusMessage: '',
    createdAt: new Date().toISOString(),
    threadCount: threads,
    supportsRange: false,
    segments: [],
  }
}

describe('downloadTask', () => {
  const payload = makePayload(300 * 1024)
  const digest = sha256Hex(payload)
  let origin = ''
  let close: () => Promise<void> = async () => undefined
  let githubApiHits = 0
  let fileHitsFromGithubHost = 0

  before(async () => {
    const server = await startMockServer((req, res, url) => {
      if (url.pathname.startsWith('/repos/')) {
        githubApiHits += 1
        if (url.pathname.includes('/hang/')) {
          return true
        }
        const digestValue =
          url.pathname.includes('/mismatch/') ? `sha256:${'0'.repeat(64)}` : `sha256:${digest}`
        res.setHeader('Content-Type', 'application/json')
        res.end(
          JSON.stringify({
            assets: [{ name: 'payload.bin', digest: digestValue }],
          }),
        )
        return true
      }

      if (url.pathname === '/head-fail/payload.bin') {
        sendBuffer(req, res, payload, { failHead: true })
        return true
      }
      if (url.pathname === '/ignore-range/payload.bin') {
        sendBuffer(req, res, payload, { ignoreRange: true, advertiseRange: true })
        return true
      }
      if (url.pathname === '/short/payload.bin') {
        sendBuffer(req, res, payload, { headLength: payload.length, truncateRange: true })
        return true
      }
      if (url.pathname === '/ok/payload.bin') {
        sendBuffer(req, res, payload)
        return true
      }
      if (url.pathname === '/gzip/payload.bin') {
        const gz = gzipSync(payload)
        if ((req.method || 'GET') === 'HEAD') {
          res.statusCode = 200
          res.setHeader('Content-Length', String(gz.length))
          res.setHeader('Content-Encoding', 'gzip')
          res.setHeader('Accept-Ranges', 'none')
          res.end()
          return true
        }
        res.statusCode = 200
        res.setHeader('Content-Length', String(gz.length))
        res.setHeader('Content-Encoding', 'gzip')
        res.end(gz)
        return true
      }
      if (url.pathname === '/hang-digest/payload.bin') {
        sendBuffer(req, res, payload)
        return true
      }
      if (url.pathname === '/github-host-should-not-serve-file') {
        fileHitsFromGithubHost += 1
        res.statusCode = 500
        res.end('digest must not be read from the mirror')
        return true
      }
      res.statusCode = 404
      res.end('missing')
      return true
    })
    origin = server.origin
    close = server.close
    process.env.GITQUICKLY_GITHUB_API = origin
  })

  after(async () => {
    await close()
    delete process.env.GITQUICKLY_GITHUB_API
  })

  it('continues when HEAD fails but GET works', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'gq-dl-'))
    try {
      const task = makeTask(dir, `${origin}/head-fail/payload.bin`, `${origin}/head-fail/payload.bin`)
      await downloadTask(task, () => undefined, new AbortController().signal)
      assert.equal(task.status, 'completed')
      assert.deepEqual(readFileSync(task.savePath), payload)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('does not corrupt the file when a mirror ignores Range', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'gq-dl-'))
    try {
      const task = makeTask(
        dir,
        `${origin}/ignore-range/payload.bin`,
        `${origin}/ignore-range/payload.bin`,
        4,
      )
      await downloadTask(task, () => undefined, new AbortController().signal)
      const saved = readFileSync(task.savePath)
      assert.equal(saved.length, payload.length)
      assert.deepEqual(saved, payload)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('fails clearly when the final file size does not match', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'gq-dl-'))
    try {
      const task = makeTask(dir, `${origin}/short/payload.bin`, `${origin}/short/payload.bin`, 4)
      await assert.rejects(
        () => downloadTask(task, () => undefined, new AbortController().signal),
        (error: unknown) => {
          assert.ok(error instanceof Error)
          assert.match(error.message, /大小|不完整|SHA-256|GET/)
          return true
        },
      )
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('verifies the official GitHub SHA-256 from the API, not the mirror', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'gq-dl-'))
    githubApiHits = 0
    try {
      const originalUrl = 'https://github.com/demo/app/releases/download/v1.0.0/payload.bin'
      const task = makeTask(dir, `${origin}/ok/payload.bin`, originalUrl)
      await downloadTask(task, () => undefined, new AbortController().signal)
      assert.equal(task.status, 'completed')
      assert.equal(task.expectedSha256, digest)
      assert.ok(githubApiHits >= 1)
      assert.equal(fileHitsFromGithubHost, 0)
      assert.deepEqual(readFileSync(task.savePath), payload)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('accepts a decoded gzip body when Content-Length is the compressed size', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'gq-dl-'))
    try {
      const task = makeTask(dir, `${origin}/gzip/payload.bin`, `${origin}/gzip/payload.bin`, 1)
      await downloadTask(task, () => undefined, new AbortController().signal)
      assert.equal(task.status, 'completed')
      assert.deepEqual(readFileSync(task.savePath), payload)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('does not mark a task completed when aborted during digest lookup', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'gq-dl-'))
    try {
      const originalUrl = 'https://github.com/demo/hang/releases/download/v1.0.0/payload.bin'
      const task = makeTask(dir, `${origin}/hang-digest/payload.bin`, originalUrl, 1)
      const controller = new AbortController()
      const pending = downloadTask(task, () => undefined, controller.signal)
      await new Promise((resolve) => setTimeout(resolve, 80))
      controller.abort()
      await assert.rejects(pending, (error: unknown) => {
        assert.ok(error instanceof Error)
        return true
      })
      assert.notEqual(task.status, 'completed')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('fails clearly when the GitHub SHA-256 does not match', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'gq-dl-'))
    try {
      const originalUrl = 'https://github.com/demo/mismatch/releases/download/v1.0.0/payload.bin'
      const task = makeTask(dir, `${origin}/ok/payload.bin`, originalUrl)
      await assert.rejects(
        () => downloadTask(task, () => undefined, new AbortController().signal),
        (error: unknown) => {
          assert.ok(error instanceof DownloadVerifyError)
          assert.match((error as Error).message, /SHA-256 校验失败/)
          return true
        },
      )
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
