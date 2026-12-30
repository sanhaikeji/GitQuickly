import { FooterActions } from '@renderer/components/add-task/footer-actions'
import { taskFormActions, taskFormFooter } from '@renderer/components/task-form-layout'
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
import { useCallback, useEffect, useState } from 'react'
import { useBridgeOpen } from '../gitquickly/use-bridge-open'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router'
import {
  appendMirrorSpeedResult,
  fallbackMirrorsFromResults,
  formatMirrorSpeedLabel,
  sortMirrorSpeedResults,
} from '../lib/mirror-speed-test'
import type { SpeedTestResult } from '../../../../shared/types'

function fileNameFromUrl(url: string): string {
  const clean = url.split('?')[0]
  const parts = clean.split('/')
  return parts[parts.length - 1] || 'download'
}

export function AddPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const preset = location.state as {
    url?: string
    resolvedUrl?: string
    mirrorName?: string
    fallbackMirrors?: { resolvedUrl: string; name: string }[]
  } | null
  const [url, setUrl] = useState(preset?.url ?? '')
  const [resolved, setResolved] = useState(preset?.resolvedUrl ?? '')
  const [mirrorName, setMirrorName] = useState(preset?.mirrorName ?? '')
  const [folder, setFolder] = useState('')
  const [fileName, setFileName] = useState(
    preset?.resolvedUrl ? fileNameFromUrl(preset.resolvedUrl) : '',
  )
  const [threads, setThreads] = useState(4)
  const [status, setStatus] = useState('')
  const [results, setResults] = useState<SpeedTestResult[]>([])
  const [fallbackMirrors, setFallbackMirrors] = useState(preset?.fallbackMirrors ?? [])
  const [testing, setTesting] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    void window.gitQuickly.getSettings().then((s) => {
      setFolder(s.defaultDownloadFolder)
      setThreads(s.defaultThreadCount)
    })
  }, [])

  const onBridgeOpen = useCallback((payload: { url: string }) => {
    setUrl(payload.url)
    setResolved('')
    setMirrorName('')
    setFileName(fileNameFromUrl(payload.url))
    setStatus('')
  }, [])
  useBridgeOpen(onBridgeOpen)

  const runTest = async () => {
    const u = url.trim()
    if (!u) {
      setStatus(t('gitquickly.add.needUrl'))
      return
    }
    setTesting(true)
    setResults([])
    const stations = await window.gitQuickly.listMirrors()
    setStatus(t('gitquickly.add.testingProgress', { done: 0, total: stations.length }))
    let done = 0
    try {
      const list = await window.gitQuickly.testMirrors(u, (item) => {
        done += 1
        setResults((prev) => appendMirrorSpeedResult(prev, item))
        setStatus(t('gitquickly.add.testingProgress', { done, total: stations.length }))
      })
      setResults(sortMirrorSpeedResults(list))
      const best = list.find((r) => r.success)
      if (best) {
        setResolved(best.resolvedUrl)
        setMirrorName(best.station.name)
        setFallbackMirrors(fallbackMirrorsFromResults(list))
        setFileName(fileNameFromUrl(best.resolvedUrl))
        setStatus(
          t('gitquickly.add.best', {
            name: best.station.name,
            detail: formatMirrorSpeedLabel(best),
          }),
        )
      } else {
        setStatus(t('gitquickly.add.allFailed'))
      }
    } catch (e) {
      setStatus(e instanceof Error ? e.message : t('gitquickly.add.failed'))
    } finally {
      setTesting(false)
    }
  }

  const pick = (r: SpeedTestResult) => {
    setResolved(r.resolvedUrl)
    setMirrorName(r.station.name)
    setFallbackMirrors(fallbackMirrorsFromResults(results))
    setFileName(fileNameFromUrl(r.resolvedUrl))
  }

  const submit = async () => {
    if (!url.trim() || !resolved.trim()) {
      setStatus(t('gitquickly.add.needTest'))
      return
    }
    setSubmitting(true)
    try {
      await window.gitQuickly.createTask({
        originalUrl: url.trim(),
        resolvedUrl: resolved.trim(),
        fileName: fileName.trim() || fileNameFromUrl(resolved),
        saveFolder: folder.trim(),
        threadCount: threads,
        mirrorName: mirrorName.trim() || undefined,
        fallbackMirrors,
      })
      navigate('/downloads/all')
    } finally {
      setSubmitting(false)
    }
  }

  const canSubmit = Boolean(url.trim() && resolved.trim())

  return (
    <PanelShell title={t('chrome.newTask')} contentClassName="flex min-h-0 flex-col px-6">
      <ScrollArea className="min-h-0 flex-1">
        <ScrollAreaViewport>
          <ScrollAreaContent className="mx-auto max-w-3xl space-y-4 py-4">
            {status ? <p className="text-sm text-muted-foreground">{status}</p> : null}
            <InputGroup>
              <InputGroupAddon align="block-start">
                <InputGroupText>{t('gitquickly.add.urls')}</InputGroupText>
              </InputGroupAddon>
              <InputGroupTextarea
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://github.com/..."
                rows={4}
                className="min-h-[120px] font-mono text-sm"
              />
            </InputGroup>
            <div className={cn(taskFormActions, 'flex flex-wrap items-center gap-2')}>
              <Button disabled={testing} onClick={() => void runTest()}>
                {testing ? t('gitquickly.add.testing') : t('gitquickly.add.test')}
              </Button>
            </div>
            <InputGroup>
              <InputGroupAddon align="block-start">
                <InputGroupText>{t('gitquickly.add.saveDir')}</InputGroupText>
              </InputGroupAddon>
              <div className="flex gap-2 p-3">
                <Input readOnly value={folder} className="flex-1" />
                <Button
                  variant="outline"
                  type="button"
                  onClick={async () => {
                    const picked = await window.gitQuickly.pickFolder(folder)
                    if (picked) setFolder(picked)
                  }}
                >
                  {t('gitquickly.add.browse')}
                </Button>
              </div>
            </InputGroup>
            <Input
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder={t('gitquickly.add.fileName')}
            />
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              {t('gitquickly.add.connections')}
              <Input
                className="w-20"
                type="number"
                min={1}
                max={128}
                value={threads}
                onChange={(e) => setThreads(Number(e.target.value))}
              />
            </label>
            <Input readOnly value={resolved} placeholder={t('gitquickly.add.resolvedUrl')} />
            {results.length > 0 && (
              <div className="divide-y rounded-lg border border-border">
                {results.map((r) => (
                  <button
                    key={r.station.name}
                    type="button"
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-accent/40"
                    onClick={() => pick(r)}
                  >
                    <span>
                      <strong>{r.station.name}</strong>
                      <div className="text-xs text-muted-foreground">{r.station.urlPrefix}</div>
                    </span>
                    <span className={r.success ? 'text-sky-400' : 'text-red-400'}>
                      {formatMirrorSpeedLabel(r)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </ScrollAreaContent>
        </ScrollAreaViewport>
      </ScrollArea>
      <div className={taskFormFooter}>
        <FooterActions
          submitting={submitting}
          canSubmit={canSubmit}
          onCancel={() => navigate('/downloads/all')}
          onSubmit={() => void submit()}
          submitLabel={t('common.download')}
        />
      </div>
    </PanelShell>
  )
}