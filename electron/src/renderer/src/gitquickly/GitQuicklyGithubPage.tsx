import { FooterActions } from '@renderer/components/add-task/footer-actions'
import { taskFormFooter } from '@renderer/components/task-form-layout'
import { PanelShell } from '@renderer/components/desktop-kit/panel/panel-shell'
import { Button } from '@renderer/components/ui/button'
import { Input } from '@renderer/components/ui/input'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupText,
  InputGroupTextarea,
} from '@renderer/components/ui/input-group'
import { ScrollArea, ScrollAreaContent, ScrollAreaViewport } from '@renderer/components/ui/scroll-area'
import { cn } from '@renderer/lib/utils'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { appendMirrorSpeedResult, sortMirrorSpeedResults } from '../lib/mirror-speed-test'
import type { SpeedTestResult } from '../../../../shared/types'

export function GitQuicklyGithubPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [url, setUrl] = useState('')
  const [results, setResults] = useState<SpeedTestResult[]>([])
  const [picked, setPicked] = useState<SpeedTestResult | null>(null)
  const [status, setStatus] = useState(t('gitquickly.github.hint'))
  const [loading, setLoading] = useState(false)
  const [relayName, setRelayName] = useState('')
  const [relayUrl, setRelayUrl] = useState('')
  const [sharing, setSharing] = useState(false)

  const test = async () => {
    const target = url.trim()
    if (!target) {
      setStatus(t('gitquickly.github.needUrl'))
      return
    }
    setLoading(true)
    setPicked(null)
    setResults([])
    const stations = await window.gitQuickly.listMirrors()
    setStatus(t('gitquickly.github.testingProgress', { done: 0, total: stations.length }))
    let done = 0
    try {
      const list = await window.gitQuickly.testMirrors(target, (item) => {
        done += 1
        setResults((prev) => {
          const next = appendMirrorSpeedResult(prev, item)
          const bestSoFar = next.find((row) => row.success)
          if (bestSoFar) setPicked(bestSoFar)
          return next
        })
        setStatus(t('gitquickly.github.testingProgress', { done, total: stations.length }))
      })
      setResults(sortMirrorSpeedResults(list))
      const best = list.find((item) => item.success) ?? null
      setPicked(best)
      setStatus(
        best
          ? t('gitquickly.github.best', { name: best.station.name, ms: best.latencyMs.toFixed(1) })
          : t('gitquickly.github.allFailed'),
      )
    } catch (error) {
      setStatus(error instanceof Error ? error.message : t('gitquickly.github.failed'))
    } finally {
      setLoading(false)
    }
  }

  const addRelay = async () => {
    const name = relayName.trim()
    const urlPrefix = relayUrl.trim()
    if (!name || !urlPrefix) {
      setStatus(t('gitquickly.github.relayNeed'))
      return
    }
    setSharing(true)
    try {
      await window.gitQuickly.addMirror({ name, urlPrefix, share: true })
      setStatus(t('gitquickly.github.relayAdded', { name }))
      setRelayName('')
      setRelayUrl('')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : t('gitquickly.github.failed'))
    } finally {
      setSharing(false)
    }
  }

  return (
    <PanelShell title={t('gitquickly.github.title')} contentClassName="flex min-h-0 flex-col px-6">
      <ScrollArea className="min-h-0 flex-1">
        <ScrollAreaViewport>
          <ScrollAreaContent className="mx-auto flex max-w-3xl flex-col gap-4 py-4">
            <p className="text-sm text-muted-foreground">{status}</p>
            <InputGroup>
              <InputGroupAddon align="block-start">
                <InputGroupText>{t('gitquickly.add.urls')}</InputGroupText>
              </InputGroupAddon>
              <InputGroupTextarea
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://github.com/..."
                rows={4}
                className="min-h-[120px] font-mono text-sm"
              />
            </InputGroup>
            <div>
              <Button disabled={loading} onClick={() => void test()}>
                {loading ? t('gitquickly.github.testing') : t('gitquickly.github.test')}
              </Button>
            </div>
            <div className="space-y-2 rounded-lg border border-border bg-card p-3">
              <p className="text-sm font-medium">{t('gitquickly.github.addRelay')}</p>
              <p className="text-xs text-muted-foreground">{t('gitquickly.github.relayHint')}</p>
              <Input
                value={relayName}
                onChange={(event) => setRelayName(event.target.value)}
                placeholder={t('gitquickly.github.relayName')}
              />
              <Input
                value={relayUrl}
                onChange={(event) => setRelayUrl(event.target.value)}
                placeholder="https://example.com/"
                className="font-mono text-sm"
              />
              <Button variant="outline" size="sm" disabled={sharing} onClick={() => void addRelay()}>
                {t('gitquickly.github.addRelay')}
              </Button>
            </div>
            {results.length > 0 && (
              <div className="overflow-hidden rounded-lg border border-border bg-card">
                {results.map((result) => {
                  const active = picked?.station.name === result.station.name
                  return (
                    <button
                      key={result.station.urlPrefix}
                      type="button"
                      className={cn(
                        'flex w-full items-center justify-between gap-4 border-b border-border px-3 py-2 text-left text-sm last:border-b-0 hover:bg-accent/40',
                        active && 'bg-accent/60',
                      )}
                      onClick={() => setPicked(result.success ? result : null)}
                    >
                      <span className="min-w-0">
                        <strong>{result.station.name}</strong>
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                          {result.resolvedUrl}
                        </span>
                      </span>
                      <span className={cn('shrink-0 tabular-nums', result.success ? 'text-foreground' : 'text-destructive')}>
                        {result.success ? `${result.latencyMs.toFixed(1)} ms` : result.error}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </ScrollAreaContent>
        </ScrollAreaViewport>
      </ScrollArea>
      <div className={taskFormFooter}>
        <FooterActions
          submitting={false}
          canSubmit={Boolean(picked?.success && url.trim())}
          onCancel={() => navigate('/downloads/all')}
          onSubmit={() =>
            navigate('/add', {
              state: { url: url.trim(), resolvedUrl: picked?.resolvedUrl ?? '' },
            })
          }
          submitLabel={t('gitquickly.github.useMirror')}
        />
      </div>
    </PanelShell>
  )
}
