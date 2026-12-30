import { FooterActions } from '@renderer/components/add-task/footer-actions'
import { taskFormFooter } from '@renderer/components/task-form-layout'
import { PanelShell } from '@renderer/components/desktop-kit/panel/panel-shell'
import { Badge } from '@renderer/components/ui/badge'
import { Button } from '@renderer/components/ui/button'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupText,
  InputGroupTextarea,
} from '@renderer/components/ui/input-group'
import { ScrollArea, ScrollAreaContent, ScrollAreaViewport } from '@renderer/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@renderer/components/ui/tabs'
import { cn } from '@renderer/lib/utils'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import {
  appendMirrorSpeedResult,
  fallbackMirrorsFromResults,
  formatMirrorSpeedLabel,
  sortMirrorSpeedResults,
} from '../lib/mirror-speed-test'
import type { SpeedTestResult } from '../../../../shared/types'
import { GitQuicklyGithubMirrorsTab } from './GitQuicklyGithubMirrorsTab'
import { GitQuicklyGithubReleasesTab } from './GitQuicklyGithubReleasesTab'
import { useBridgeOpen } from './use-bridge-open'

type GithubTab = 'speed' | 'mirrors' | 'releases'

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
        'flex w-full items-center justify-between gap-4 border-b border-border px-3 py-2.5 text-left text-sm transition-colors duration-150 motion-reduce:transition-none last:border-b-0 hover:bg-accent/50',
        active && 'bg-accent/70 ring-1 ring-inset ring-primary/25',
        !result.success && 'opacity-80',
      )}
      onClick={onPick}
    >
      <span className="min-w-0">
        <strong className="font-medium">{result.station.name}</strong>
        <span className="mt-0.5 block truncate font-mono text-xs text-muted-foreground">{result.resolvedUrl}</span>
      </span>
      <span className={cn('shrink-0 tabular-nums text-xs font-medium', result.success ? 'text-foreground' : 'text-destructive')}>
        {formatMirrorSpeedLabel(result)}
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

  const onBridgeOpen = useCallback(
    (payload: { url: string; target: string }) => {
      if (payload.target !== 'github-speed' && payload.target !== 'add') return
      setTab('speed')
      setUrl(payload.url)
      setStatus(t('gitquickly.github.bridgeReceived'))
      if (payload.target === 'add') {
        navigate('/add', { state: { url: payload.url, resolvedUrl: '', mirrorName: '' } })
      }
    },
    [navigate, t],
  )
  useBridgeOpen(onBridgeOpen)

  const refreshCatalog = async () => {
    setRefreshingCatalog(true)
    try {
      const { stats } = await window.gitQuickly.refreshRelayCatalog()
      setPool(stats)
      if (tab === 'speed') setStatus(t('gitquickly.github.refreshCatalogOk'))
    } catch {
      if (tab === 'speed') setStatus(t('gitquickly.github.refreshCatalogFailed'))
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
          ? t('gitquickly.github.best', { name: best.station.name, detail: formatMirrorSpeedLabel(best) })
          : t('gitquickly.github.allFailed'),
      )
    } catch (error) {
      setStatus(error instanceof Error ? error.message : t('gitquickly.github.failed'))
    } finally {
      setLoading(false)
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
        ? `${row.station.name}\t${formatMirrorSpeedLabel(row)}\t${row.resolvedUrl}`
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
        <div className="min-w-0 space-y-2">
          <h1 className="select-none text-2xl font-semibold tracking-tight">{t('gitquickly.github.title')}</h1>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary" className="tabular-nums font-normal">
              {t('gitquickly.github.badgeEnabled', { count: pool.enabled })}
            </Badge>
            <Badge variant="outline" className="tabular-nums font-normal">
              {t('gitquickly.github.badgeTotal', { count: pool.total })}
            </Badge>
            {pool.community > 0 && (
              <Badge variant="outline" className="tabular-nums font-normal">
                {t('gitquickly.github.badgeCommunity', { count: pool.community })}
              </Badge>
            )}
          </div>
        </div>
      }
      contentClassName="flex min-h-0 flex-col px-6"
    >
      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as GithubTab)}
        className="flex min-h-0 flex-1 flex-col gap-3 pt-1"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList variant="default" className="h-9">
            <TabsTrigger value="speed">{t('gitquickly.github.tabSpeed')}</TabsTrigger>
            <TabsTrigger value="mirrors">{t('gitquickly.github.tabMirrors')}</TabsTrigger>
            <TabsTrigger value="releases">{t('gitquickly.github.tabReleases')}</TabsTrigger>
          </TabsList>
          <Button
            variant="outline"
            size="sm"
            disabled={refreshingCatalog || loading}
            onClick={() => void refreshCatalog()}
          >
            {refreshingCatalog ? t('gitquickly.github.refreshing') : t('gitquickly.github.refreshCatalog')}
          </Button>
        </div>

        <ScrollArea className="min-h-0 flex-1">
          <ScrollAreaViewport>
            <ScrollAreaContent className="mx-auto flex max-w-3xl flex-col pb-4">
              <TabsContent value="speed" className="mt-0 flex flex-col gap-4 data-[state=inactive]:hidden">
                <div
                  className={cn(
                    'rounded-xl border px-3 py-2.5 text-sm transition-colors duration-200 motion-reduce:transition-none',
                    loading ? 'border-primary/30 bg-primary/5' : 'border-border/80 bg-muted/20',
                  )}
                >
                  <p className="text-muted-foreground leading-relaxed">{status}</p>
                </div>

                {picked?.success && !loading && (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2.5 motion-reduce:transition-none">
                    <p className="min-w-0 text-sm">
                      <span className="font-medium text-foreground">{picked.station.name}</span>
                      <span className="ms-2 tabular-nums text-muted-foreground">{formatMirrorSpeedLabel(picked)}</span>
                    </p>
                    <Button variant="secondary" size="sm" onClick={() => void copyBest()}>
                      {t('gitquickly.github.copyBest')}
                    </Button>
                  </div>
                )}

                {loading && testProgress.total > 0 && (
                  <div className="space-y-2">
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out motion-reduce:transition-none"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <p className="text-xs tabular-nums text-muted-foreground">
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
                  {results.length > 0 && !loading && (
                    <Button variant="outline" onClick={() => void exportResults()}>
                      {t('gitquickly.github.exportResults')}
                    </Button>
                  )}
                </div>

                {successRows.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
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
                    <Button variant="ghost" size="sm" className="h-8" onClick={() => setShowFailed((value) => !value)}>
                      {showFailed
                        ? t('gitquickly.github.hideFailed')
                        : t('gitquickly.github.showFailed', { count: failedRows.length })}
                    </Button>
                    <div
                      className={cn(
                        'grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none',
                        showFailed ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                      )}
                    >
                      <div className="overflow-hidden">
                        <div className="overflow-hidden rounded-xl border border-dashed border-border bg-card/60">
                          {failedRows.map((result) => (
                            <ResultRow
                              key={result.station.urlPrefix}
                              result={result}
                              active={false}
                              onPick={() => undefined}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="mirrors" className="mt-0 data-[state=inactive]:hidden">
                <GitQuicklyGithubMirrorsTab
                  refreshingCatalog={refreshingCatalog}
                  onRefreshCatalog={() => void refreshCatalog()}
                  onPoolChange={() => {
                    void loadPoolStats()
                  }}
                />
              </TabsContent>

              <TabsContent value="releases" className="mt-0 data-[state=inactive]:hidden">
                <GitQuicklyGithubReleasesTab />
              </TabsContent>
            </ScrollAreaContent>
          </ScrollAreaViewport>
        </ScrollArea>
      </Tabs>

      {tab === 'speed' && (
        <div className={taskFormFooter}>
          <FooterActions
            submitting={false}
            canSubmit={Boolean(picked?.success && url.trim())}
            onCancel={() => navigate('/downloads/all')}
            onSubmit={() =>
              navigate('/add', {
                state: {
                  url: url.trim(),
                  resolvedUrl: picked?.resolvedUrl ?? '',
                  mirrorName: picked?.station.name ?? '',
                  fallbackMirrors: fallbackMirrorsFromResults(results),
                },
              })
            }
            submitLabel={t('gitquickly.github.useMirror')}
          />
        </div>
      )}
    </PanelShell>
  )
}