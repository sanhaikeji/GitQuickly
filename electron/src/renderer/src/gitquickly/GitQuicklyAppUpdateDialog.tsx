import { Badge } from '@renderer/components/ui/badge'
import { Button } from '@renderer/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@renderer/components/ui/dialog'
import { cn } from '@renderer/lib/utils'
import type { SettingsCardDialogProps } from '@renderer/routes/settings/cards/card-types'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { AppUpdateSnapshot } from '../../../../shared/types'
import { formatBytes } from '../lib/github-release-ui'

function channelFromVersion(version: string): 'stable' | 'rc' | 'beta' | 'alpha' {
  const lower = version.toLowerCase()
  if (lower.includes('beta')) return 'beta'
  if (lower.includes('rc')) return 'rc'
  if (lower.includes('alpha')) return 'alpha'
  return 'stable'
}

const channelClass = {
  stable: 'border-green-600/80 text-green-700 bg-green-600/10 dark:text-green-400',
  rc: 'border-amber-600/80 text-amber-700 bg-amber-600/10 dark:text-amber-400',
  beta: 'border-violet-600/80 text-violet-700 bg-violet-600/10 dark:text-violet-400',
  alpha: 'border-red-600/80 text-red-700 bg-red-600/10 dark:text-red-400',
} as const

export function GitQuicklyAppUpdateDialog({ open, onClose, labelKey, descKey }: SettingsCardDialogProps) {
  const { t } = useTranslation()
  const [state, setState] = useState<AppUpdateSnapshot | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    void window.gitQuickly.getAppUpdateSnapshot().then((snap) => {
      if (!cancelled) setState(snap)
    })
    const unsub = window.gitQuickly.subscribeAppUpdate((snap) => setState(snap))
    void window.gitQuickly.checkAppUpdate().then((snap) => {
      if (!cancelled) setState(snap)
    })
    return () => {
      cancelled = true
      unsub()
    }
  }, [open])

  const run = useCallback(async (fn: () => Promise<AppUpdateSnapshot>) => {
    setBusy(true)
    try {
      const snap = await fn()
      setState(snap)
    } finally {
      setBusy(false)
    }
  }, [])

  const statusText = (() => {
    if (!state) return t('gitquickly.update.loading')
    switch (state.phase) {
      case 'unsupported':
        if (state.unsupportedReason === 'dev') return t('gitquickly.update.unsupportedDev')
        if (state.unsupportedReason === 'portable') return t('gitquickly.update.unsupportedPortable')
        return t('gitquickly.update.unsupported')
      case 'checking':
        return t('gitquickly.update.checking')
      case 'not-available':
        return t('gitquickly.update.upToDate', { version: state.currentVersion })
      case 'available':
        return t('gitquickly.update.available', { current: state.currentVersion, latest: state.latestVersion ?? '' })
      case 'downloading':
        return t('gitquickly.update.downloading')
      case 'downloaded':
        return t('gitquickly.update.ready', { version: state.latestVersion ?? '' })
      case 'error':
        return state.error ?? t('gitquickly.update.failed')
      default:
        return t('gitquickly.update.hint', { version: state.currentVersion })
    }
  })()

  const showProgress = state?.phase === 'downloading'
  const progressPct = Math.round(state?.progress?.percent ?? 0)
  const canDownload = state?.phase === 'available' || (state?.phase === 'error' && Boolean(state.downloadUrl))
  const canInstall = state?.phase === 'downloaded' && state.canInstall

  const latest = state?.latestVersion ?? ''
  const channel = latest ? channelFromVersion(latest) : 'stable'

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="max-w-md gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-border bg-muted/30 px-6 py-4">
          <DialogTitle>{t(labelKey)}</DialogTitle>
          <DialogDescription>{t(descKey)}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-6 py-4">
          <p className="text-sm leading-relaxed text-muted-foreground">{statusText}</p>

          {state?.phase === 'available' && state.latestVersion && (
            <MotionReleaseCard
              version={state.latestVersion}
              channel={channel}
              channelLabel={t(`gitquickly.github.releaseChannel.${channel}`)}
            />
          )}

          {showProgress && (
            <div className="space-y-2">
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out motion-reduce:transition-none"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="text-xs tabular-nums text-muted-foreground">
                {progressPct}%
                {state?.progress?.total
                  ? ` · ${formatBytes(state.progress.transferred)} / ${formatBytes(state.progress.total)}`
                  : state?.progress?.transferred
                    ? ` · ${formatBytes(state.progress.transferred)}`
                    : ''}
              </p>
            </div>
          )}

          {state?.releaseNotes && (state.phase === 'available' || state.phase === 'downloaded') && (
            <pre className="max-h-28 overflow-auto whitespace-pre-wrap rounded-lg border border-border bg-muted/20 p-2 font-sans text-xs leading-relaxed text-muted-foreground">
              {state.releaseNotes}
            </pre>
          )}
        </div>

        <DialogFooter className="flex-wrap gap-2 border-t border-border px-6 py-3">
          <Button variant="outline" size="sm" disabled={busy} onClick={onClose}>
            {t('gitquickly.update.later')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={busy || state?.phase === 'unsupported'}
            onClick={() => void run(() => window.gitQuickly.checkAppUpdate())}
          >
            {t('gitquickly.update.check')}
          </Button>
          {canDownload && (
            <Button size="sm" disabled={busy} onClick={() => void run(() => window.gitQuickly.downloadAppUpdate())}>
              {t('gitquickly.update.download')}
            </Button>
          )}
          {canInstall && (
            <Button size="sm" disabled={busy} onClick={() => window.gitQuickly.installAppUpdate()}>
              {t('gitquickly.update.install')}
            </Button>
          )}
          {state?.releaseUrl && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs"
              onClick={() => void window.gitQuickly.openExternal(state.releaseUrl!)}
            >
              {t('gitquickly.update.openRelease')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function MotionReleaseCard({
  version,
  channel,
  channelLabel,
}: {
  version: string
  channel: keyof typeof channelClass
  channelLabel: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-1 rounded-lg border-[1.5px] border-primary bg-primary/5 px-3 py-2.5 shadow-[0_0_0_1px_color-mix(in_srgb,var(--primary)_38%,transparent)]',
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold">v{version}</span>
        <Badge variant="outline" className={cn('h-5 border px-2 text-[10px] font-semibold', channelClass[channel])}>
          {channelLabel}
        </Badge>
      </span>
    </div>
  )
}
