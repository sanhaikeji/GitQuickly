import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, describe, it } from 'node:test'
import { sendBuffer, startMockServer } from './mockServer'

describe('mirror fallback', () => {
  const payload = Buffer.alloc(80 * 1024, 9)
  let origin = ''
  let close: () => Promise<void> = async () => undefined
  let dataDir = ''

  before(async () => {
    dataDir = mkdtempSync(join(tmpdir(), 'gq-data-'))
    process.env.LOCALAPPDATA = dataDir
    const server = await startMockServer((req, res, url) => {
      if (url.pathname === '/bad/payload.bin') {
        res.statusCode = 502
        res.end('bad mirror')
        return true
      }
      if (url.pathname === '/good/payload.bin') {
        sendBuffer(req, res, payload)
        return true
      }
      res.statusCode = 404
      res.end()
      return true
    })
    origin = server.origin
    close = server.close
  })

  after(async () => {
    await close()
    rmSync(dataDir, { recursive: true, force: true })
  })

  it('switches to the next mirror when the first one fails', async () => {
    const { downloadManager } = await import('../downloadManager')
    const saveFolder = mkdtempSync(join(tmpdir(), 'gq-save-'))
    try {
      const task = downloadManager.createTask(
        `${origin}/good/payload.bin`,
        `${origin}/bad/payload.bin`,
        'payload.bin',
        saveFolder,
        2,
        'bad',
        [{ resolvedUrl: `${origin}/good/payload.bin`, name: 'good' }],
      )

      const finished = await new Promise<string>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('fallback timed out')), 8000)
        const unsub = downloadManager.subscribe((tasks) => {
          const current = tasks.find((item) => item.id === task.id)
          if (!current) return
          if (current.status === 'completed' || current.status === 'failed') {
            clearTimeout(timer)
            unsub()
            resolve(current.status)
          }
        })
      })

      const snap = downloadManager.snapshot().find((item) => item.id === task.id)
      assert.equal(finished, 'completed')
      assert.equal(snap?.mirrorName, 'good')
      assert.deepEqual(readFileSync(join(saveFolder, 'payload.bin')), payload)
    } finally {
      rmSync(saveFolder, { recursive: true, force: true })
    }
  })
})
