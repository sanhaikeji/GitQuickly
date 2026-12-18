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
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { appendMirrorSpeedResult, sortMirrorSpeedResults } from '../lib/mirror-speed-test'
import type { SpeedTestResult } from '../../../../shared/types'
import { GitQuicklyGithubMirrorsTab } from './GitQuicklyGithubMirrorsTab'

type GithubTab = 'speed' | 'mirrors'

function ResultRow({
  result,
  active,
  onPick,
}: {
  result: SpeedTestResult
  active: boolean
  onPick: () => void
}) {
  return (
    <button
      type="button"
      className={cn(
        'flex w-full items-center justify-between gap-4 border-b border-border px-3 py-2 text-left text-sm last:border-b-0 hover:bg-accent/40',
        active && 'bg-accent/60',
        !result.success && 'opacity-80',
      )}
      onClick={onPick}
    >
      <span className="min-w-0">
        <strong>{result.station.name}</strong>
        <span className="mt-0.5 block truncate text-xs text-muted-foreground">{result.resolvedUrl}</span>
      </span>
      <span className={cn('shrink-0 tabular-nums', result.success ? 'text-foreground' : 'text-destructive')}>
        {result.success ? `${result.latencyMs.toFixed(1)} ms` : result.error}
      </span>
    </button>
  )
}

export function GitQuicklyGithubPage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [tab, setTab] = useState<GithubTab>('speed')
  const [url, setUrl] = useState('')
  const [results, setResults] = useState<SpeedTestResult[]>([])
  const [picked, setPicked] = useState<SpeedTestResult | null>(null)
  const [status, setStatus] = useState(t('gitquickly.github.hint'))
  const [loading, setLoading] = useState(false)
  const [testProgress, setTestProgress] = useState({ done: 0, total: 0 })
  const [showFailed, setShowFailed] = useState(false)
  const [relayName, setRelayName] = useState('')
  const [relayUrl, setRelayUrl] = useState('')
  const [sharing, setSharing] = useState(false)
  const [pool, setPool] = useState({ enabled: 0, total: 0, community: 0 })
  const [refreshingCatalog, setRefreshingCatalog] = useState(false)

  const loadPoolStats = useCallback(async () => {
    try {
      const stats = await window.gitQuickly.mirrorStats()
      setPool(stats)
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    void loadPoolStats()
  }, [loadPoolStats])

  const refreshCatalog = async () => {
    setRefreshingCatalog(true)
    try {
      const { stats } = await window.gitQuickly.refreshRelayCatalog()
      setPool(stats)
      setStatus(t('gitquickly.github.refreshCatalogOk'))
    } catch {
      setStatus(t('gitquickly.github.refreshCatalogFailed'))
    } finally {
      setRefreshingCatalog(false)
    }
  }

  const cancelTest = async () => {
    await window.gitQuickly.cancelMirrorTest()
    setLoading(false)
    setStatus(t('gitquickly.github.testCanceled'))
  }

  const test = async () => {
    const target = url.trim()
    if (!target) {
      setStatus(t('gitquickly.github.needUrl'))
      return
    }
    setLoading(true)
    setPicked(null)
    setResults([])
    setShowFailed(false)
    const stations = await window.gitQuickly.listMirrors()
    const total = stations.filter((station) => station.enabled).length
    setTestProgress({ done: 0, total })
    setStatus(t('gitquickly.github.testingProgress', { done: 0, total }))
    let done = 0
    try {
      const list = await window.gitQuickly.testMirrors(target, (item) => {
        done += 1
        setTestProgress({ done, total })
        setResults((prev) => {
          const next = appendMirrorSpeedResult(prev, item)
          const bestSoFar = next.find((row) => row.success)
          if (bestSoFar) setPicked(bestSoFar)
          return next
        })
        setStatus(t('gitquickly.github.testingProgress', { done, total }))
      })
      const sorted = sortMirrorSpeedResults(list)
      setResults(sorted)
      const best = sorted.find((item) => item.success) ?? null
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
      await loadPoolStats()
      setStatus(t('gitquickly.github.relayAdded', { name }))
      setRelayName('')
      setRelayUrl('')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : t('gitquickly.github.failed'))
    } finally {
      setSharing(false)
    }
  }

  const copyBest = async () => {
    if (!picked?.resolvedUrl) return
    try {
      await navigator.clipboard.writeText(picked.resolvedUrl)
      setStatus(t('gitquickly.github.copyBestOk'))
    } catch {
      setStatus(t('gitquickly.github.copyBestFailed'))
    }
  }

  const exportResults = async () => {
    const lines = sortMirrorSpeedResults(results).map((row) =>
      row.success
        ? `${row.station.name}\t${row.latencyMs.toFixed(1)} ms\t${row.resolvedUrl}`
        : `${row.station.name}\tFAIL\t${row.error}`,
    )
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setStatus(t('gitquickly.github.exportOk'))
    } catch {
      setStatus(t('gitquickly.github.copyBestFailed'))
    }
  }

  const { successRows, failedRows } = useMemo(() => {
    const sorted = sortMirrorSpeedResults(results)
    return {
      successRows: sorted.filter((row) => row.success),
      failedRows: sorted.filter((row) => !row.success),
    }
  }, [results])

  const progressPct =
    testProgress.total > 0 ? Math.min(100, Math.round((testProgress.done / testProgress.total) * 100)) : 0

  return (
    <PanelShell
      title={
        <div className="min-w-0">
          <h1 className="select-none text-2xl font-semibold tracking-tight">{t('gitquickly.github.title')}</h1>
          <p className="mt-1 text-sm font-normal text-muted-foreground">
            {t('gitquickly.github.relayPool', {
              enabled: pool.enabled,
              total: pool.total,
              community: pool.community,
            })}
          </p>
        </div>
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button variant={tab === 'speed' ? 'secondary' : 'outline'} size="sm" onClick={() => setTab('speed')}>
            {t('gitquickly.github.tabSpeed')}
          </Button>
          <Button variant={tab === 'mirrors' ? 'secondary' : 'outline'} size="sm" onClick={() => setTab('mirrors')}>
            {t('gitquickly.github.tabMirrors')}
          </Button>
          {tab === 'speed' && (
            <Button
              variant="outline"
              size="sm"
              disabled={refreshingCatalog || loading}
              onClick={() => void refreshCatalog()}
            >
              {refreshingCatalog ? t('gitquickly.github.testing') : t('gitquickly.github.refreshCatalog')}
            </Button>
          )}
        </div>
      }
      contentClassName="flex min-h-0 flex-col px-6"
    >
      <ScrollArea className="min-h-0 flex-1">
        <ScrollAreaViewport>
          <ScrollAreaContent className="mx-auto flex max-w-3xl flex-col gap-4 py-4">
            {tab === 'mirrors' ? (
              <GitQuicklyGithubMirrorsTab onPoolChange={() => void loadPoolStats()} />
            ) : (
              <>
                <p className="text-sm text-muted-foreground">{status}</p>
                {loading && testProgress.total > 0 && (
                  <div className="space-y-2">
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div className="h-full bg-primary transition-all" style={{ width: `${progressPct}%` }} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t('gitquickly.github.testingProgress', {
                        done: testProgress.done,
                        total: testProgress.total,
                      })}
                    </p>
                  </div>
                )}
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
                <div className="flex flex-wrap gap-2">
                  <Button disabled={loading} onClick={() => void test()}>
                    {loading ? t('gitquickly.github.testing') : t('gitquickly.github.test')}
                  </Button>
                  {loading && (
                    <Button variant="outline" onClick={() => void cancelTest()}>
                      {t('gitquickly.github.cancelTest')}
                    </Button>
                  )}
                  {picked?.success && (
                    <Button variant="outline" onClick={() => void copyBest()}>
                      {t('gitquickly.github.copyBest')}
                    </Button>
                  )}
                  {results.length > 0 && (
                    <Button variant="outline" onClick={() => void exportResults()}>
                      {t('gitquickly.github.exportResults')}
                    </Button>
                  )}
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
                {successRows.length > 0 && (
                  <div className="overflow-hidden rounded-lg border border-border bg-card">
                    {successRows.map((result) => (
                      <ResultRow
                        key={result.station.urlPrefix}
                        result={result}
                        active={picked?.station.urlPrefix === result.station.urlPrefix}
                        onPick={() => setPicked(result)}
                      />
                    ))}
                  </div>
                )}
                {failedRows.length > 0 && (
                  <div className="space-y-2">
                    <Button variant="ghost" size="sm" onClick={() => setShowFailed((value) => !value)}>
                      {showFailed
                        ? t('gitquickly.github.hideFailed')
                        : t('gitquickly.github.showFailed', { count: failedRows.length })}
                    </Button>
                    {showFailed && (
                      <div className="overflow-hidden rounded-lg border border-dashed border-border bg-card/60">
                        {failedRows.map((result) => (
                          <ResultRow
                            key={result.station.urlPrefix}
                            result={result}
                            active={false}
                            onPick={() => undefined}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </ScrollAreaContent>
        </ScrollAreaViewport>
      </ScrollArea>
      {tab === 'speed' && (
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
      )}
    </PanelShell>
  )
}