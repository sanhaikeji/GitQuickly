import assert from 'node:assert/strict'
import { describe, it, before, after } from 'node:test'
import type { MirrorStation } from '../../../shared/types'
import { sortSpeedTestResults, testAll } from '../speedTest'
import { sendBuffer, startMockServer } from './mockServer'

describe('speedTest ranking', () => {
  const payload = Buffer.alloc(400 * 1024, 7)
  let origin = ''
  let close: () => Promise<void> = async () => undefined

  before(async () => {
    const server = await startMockServer((req, res, url) => {
      if (url.pathname === '/fast/file.bin') {
        sendBuffer(req, res, payload, { delayMs: 40 })
        return true
      }
      if (url.pathname === '/slow/file.bin') {
        // HEAD is fast (low latency) but GET is delayed so throughput is worse.
        if ((req.method || 'GET') === 'HEAD') {
          sendBuffer(req, res, payload)
        } else {
          sendBuffer(req, res, payload, { delayMs: 220 })
        }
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
  })

  it('ranks a faster mirror above a lower-latency but slower one after the throughput sample', async () => {
    const stations: MirrorStation[] = [
      {
        name: 'slow-low-latency',
        urlPrefix: `${origin}/slow/`,
        format: '{prefix}{url}',
        enabled: true,
      },
      {
        name: 'fast',
        urlPrefix: `${origin}/fast/`,
        format: '{prefix}{url}',
        enabled: true,
      },
    ]

    const results = await testAll(stations, 'file.bin')
    const ranked = sortSpeedTestResults(results)
    assert.equal(ranked[0]?.station.name, 'fast')
    assert.ok((ranked[0]?.throughputBps ?? 0) > (ranked[1]?.throughputBps ?? 0))
  })
})
