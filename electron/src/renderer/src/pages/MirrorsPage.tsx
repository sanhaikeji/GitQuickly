import { PanelShell } from '@renderer/components/desktop-kit/panel/panel-shell'
import { Button } from '@renderer/components/ui/button'
import { Input } from '@renderer/components/ui/input'
import { appendMirrorSpeedResult, sortMirrorSpeedResults } from '../lib/mirror-speed-test'
import { useState } from 'react'
import type { SpeedTestResult } from '../../../../shared/types'

export function MirrorsPage() {
  const [url, setUrl] = useState('')
  const [results, setResults] = useState<SpeedTestResult[]>([])
  const [status, setStatus] = useState('输入 GitHub 链接，检测各加速镜像延迟')
  const [loading, setLoading] = useState(false)

  const test = async () => {
    if (!url.trim()) {
      setStatus('请输入链接')
      return
    }
    setLoading(true)
    setResults([])
    const stations = await window.gitQuickly.listMirrors()
    setStatus(`并发测速 0/${stations.length}`)
    let done = 0
    try {
      const list = await window.gitQuickly.testMirrors(url.trim(), (item) => {
        done += 1
        setResults((prev) => appendMirrorSpeedResult(prev, item))
        setStatus(`并发测速 ${done}/${stations.length}`)
      })
      setResults(sortMirrorSpeedResults(list))
      const best = list.find((r) => r.success)
      setStatus(best ? `最佳 ${best.station.name} · ${best.latencyMs.toFixed(1)} ms` : '全部失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <PanelShell
      title="GitHub 加速"
      actions={
        <Button size="sm" disabled={loading} onClick={() => void test()}>
          测速
        </Button>
      }
    >
      <div className="max-w-2xl space-y-4">
        <p className="text-sm text-muted-foreground">{status}</p>
        <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://github.com/..." />
        <div className="divide-y rounded-lg border border-border">
          {results.map((r) => (
            <div key={r.station.name} className="flex justify-between gap-4 px-3 py-2 text-sm">
              <span>
                <strong>{r.station.name}</strong>
                <div className="break-all text-xs text-muted-foreground">{r.resolvedUrl}</div>
              </span>
              <span className="shrink-0">{r.success ? `${r.latencyMs.toFixed(1)} ms` : r.error}</span>
            </div>
          ))}
        </div>
      </div>
    </PanelShell>
  )
}