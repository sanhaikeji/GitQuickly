import { Button } from '@renderer/components/ui/button'
import { Input } from '@renderer/components/ui/input'
import { cn } from '@renderer/lib/utils'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { MirrorStation } from '../../../../shared/types'
import { GitQuicklyAddRelayForm } from './GitQuicklyAddRelayForm'

type SourceFilter = 'all' | 'builtin' | 'community' | 'local'

function sourceLabel(station: MirrorStation): SourceFilter {
  if (station.source === 'community') return 'community'
  if (station.source === 'local') return 'local'
  return 'builtin'
}

export function GitQuicklyGithubMirrorsTab({ onPoolChange }: { onPoolChange?: () => void }) {
  const { t } = useTranslation()
  const [stations, setStations] = useState<MirrorStation[]>([])
  const [search, setSearch] = useState('')
  const [onlyEnabled, setOnlyEnabled] = useState(false)
  const [source, setSource] = useState<SourceFilter>('all')
  const [busyPrefix, setBusyPrefix] = useState<string | null>(null)

  const load = useCallback(async () => {
    const list = await window.gitQuickly.listMirrors()
    setStations(list)
    onPoolChange?.()
  }, [onPoolChange])

  useEffect(() => {
    void load()
  }, [load])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return stations.filter((station) => {
      if (onlyEnabled && !station.enabled) return false
      if (source !== 'all' && sourceLabel(station) !== source) return false
      if (!q) return true
      return station.name.toLowerCase().includes(q) || station.urlPrefix.toLowerCase().includes(q)
    })
  }, [onlyEnabled, search, source, stations])

  const enabledCount = stations.filter((station) => station.enabled).length

  const toggle = async (station: MirrorStation) => {
    setBusyPrefix(station.urlPrefix)
    try {
      const next = await window.gitQuickly.setMirrorEnabled(station.urlPrefix, !station.enabled)
      setStations(next)
      onPoolChange?.()
    } finally {
      setBusyPrefix(null)
    }
  }

  const removeLocal = async (station: MirrorStation) => {
    setBusyPrefix(station.urlPrefix)
    try {
      await window.gitQuickly.removeMirror(station.urlPrefix)
      await load()
    } finally {
      setBusyPrefix(null)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t('gitquickly.github.mirrorSearch')}
          className="max-w-xs"
        />
        <Button variant={onlyEnabled ? 'secondary' : 'outline'} size="sm" onClick={() => setOnlyEnabled((v) => !v)}>
          {t('gitquickly.github.mirrorOnlyEnabled')}
        </Button>
        <select
          className="h-9 rounded-md border border-border bg-background px-2 text-sm"
          value={source}
          onChange={(event) => setSource(event.target.value as SourceFilter)}
        >
          <option value="all">{t('gitquickly.github.mirrorFilterAll')}</option>
          <option value="builtin">{t('gitquickly.github.mirrorFilterBuiltin')}</option>
          <option value="community">{t('gitquickly.github.mirrorFilterCommunity')}</option>
          <option value="local">{t('gitquickly.github.mirrorFilterLocal')}</option>
        </select>
      </div>
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        {filtered.map((station) => (
          <div
            key={station.urlPrefix}
            className={cn(
              'flex items-start gap-3 border-b border-border px-3 py-2 text-sm last:border-b-0',
              !station.enabled && 'opacity-55',
            )}
          >
            <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                className="mt-1"
                checked={station.enabled}
                disabled={busyPrefix === station.urlPrefix}
                onChange={() => void toggle(station)}
              />
              <span className="min-w-0 flex-1">
                <span className="font-medium">{station.name}</span>
                <span className="mt-0.5 block truncate font-mono text-xs text-muted-foreground">{station.urlPrefix}</span>
              </span>
            </label>
            <span className="shrink-0 text-xs text-muted-foreground">
              {t(`gitquickly.github.mirrorSource.${sourceLabel(station)}`)}
            </span>
            {station.source === 'local' && (
              <div className="flex shrink-0 gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  disabled={busyPrefix === station.urlPrefix}
                  onClick={() => void window.gitQuickly.openMirrorCommunityIssue(station)}
                >
                  {t('gitquickly.github.shareRelay')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs text-destructive"
                  disabled={busyPrefix === station.urlPrefix}
                  onClick={() => void removeLocal(station)}
                >
                  {t('gitquickly.github.removeRelay')}
                </Button>
              </div>
            )}
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">{t('gitquickly.github.mirrorEmpty')}</p>
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        {t('gitquickly.github.mirrorFooterCount', { enabled: enabledCount, total: stations.length })}
      </p>
      <GitQuicklyAddRelayForm onAdded={() => void load()} />
    </div>
  )
}