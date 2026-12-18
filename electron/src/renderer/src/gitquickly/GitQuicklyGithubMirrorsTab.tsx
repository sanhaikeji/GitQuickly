import { Badge } from '@renderer/components/ui/badge'
import { Button } from '@renderer/components/ui/button'
import { Input } from '@renderer/components/ui/input'
import { Switch } from '@renderer/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@renderer/components/ui/toggle-group'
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

export function GitQuicklyGithubMirrorsTab({
  onPoolChange,
  onRefreshCatalog,
  refreshingCatalog,
}: {
  onPoolChange?: () => void
  onRefreshCatalog?: () => void
  refreshingCatalog?: boolean
}) {
  const { t } = useTranslation()
  const [stations, setStations] = useState<MirrorStation[]>([])
  const [search, setSearch] = useState('')
  const [hideDisabled, setHideDisabled] = useState(false)
  const [source, setSource] = useState<SourceFilter>('all')
  const [busyPrefix, setBusyPrefix] = useState<string | null>(null)
  const [batchBusy, setBatchBusy] = useState(false)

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
      if (hideDisabled && !station.enabled) return false
      if (source !== 'all' && sourceLabel(station) !== source) return false
      if (!q) return true
      return station.name.toLowerCase().includes(q) || station.urlPrefix.toLowerCase().includes(q)
    })
  }, [hideDisabled, search, source, stations])

  const enabledCount = stations.filter((station) => station.enabled).length

  const toggle = async (station: MirrorStation, nextEnabled: boolean) => {
    setBusyPrefix(station.urlPrefix)
    try {
      const next = await window.gitQuickly.setMirrorEnabled(station.urlPrefix, nextEnabled)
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
    <div className="flex flex-col gap-4 motion-reduce:transition-none">
      <div className="flex flex-col gap-3 rounded-xl border border-border/80 bg-muted/25 p-3 backdrop-blur-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('gitquickly.github.mirrorSearch')}
            className="max-w-sm flex-1 bg-background transition-shadow focus-visible:shadow-sm"
          />
          <Button
            variant="outline"
            size="sm"
            disabled={refreshingCatalog}
            onClick={() => onRefreshCatalog?.()}
          >
            {refreshingCatalog ? t('gitquickly.github.testing') : t('gitquickly.github.refreshCatalog')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={batchBusy}
            onClick={() => {
              setBatchBusy(true)
              void window.gitQuickly
                .enableGhProxyFamily()
                .then((next) => {
                  setStations(next)
                  onPoolChange?.()
                })
                .finally(() => setBatchBusy(false))
            }}
          >
            {t('gitquickly.github.enableGhProxyFamily')}
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ToggleGroup
            value={[source]}
            onValueChange={(value) => {
              const next = value[0] as SourceFilter | undefined
              if (next) setSource(next)
            }}
          >
            <ToggleGroupItem value="all">{t('gitquickly.github.mirrorFilterAll')}</ToggleGroupItem>
            <ToggleGroupItem value="builtin">{t('gitquickly.github.mirrorFilterBuiltin')}</ToggleGroupItem>
            <ToggleGroupItem value="community">{t('gitquickly.github.mirrorFilterCommunity')}</ToggleGroupItem>
            <ToggleGroupItem value="local">{t('gitquickly.github.mirrorFilterLocal')}</ToggleGroupItem>
          </ToggleGroup>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            <Switch
              size="sm"
              checked={hideDisabled}
              onCheckedChange={(checked) => setHideDisabled(checked)}
            />
            {t('gitquickly.github.mirrorHideDisabled')}
          </label>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <ul className="divide-y divide-border">
          {filtered.map((station, index) => (
            <li
              key={station.urlPrefix}
              className={cn(
                'flex items-start gap-3 px-3 py-2.5 text-sm transition-colors duration-150 motion-reduce:transition-none',
                !station.enabled && 'bg-muted/20 opacity-70',
                index % 2 === 1 && station.enabled && 'bg-muted/10',
              )}
            >
              <Switch
                size="sm"
                className="mt-0.5 shrink-0"
                checked={station.enabled}
                disabled={busyPrefix === station.urlPrefix}
                onCheckedChange={(checked) => void toggle(station, checked)}
              />
              <span className="min-w-0 flex-1">
                <span className="font-medium leading-snug">{station.name}</span>
                <span className="mt-0.5 block truncate font-mono text-xs text-muted-foreground">{station.urlPrefix}</span>
              </span>
              <Badge variant="outline" className="shrink-0 text-[10px] font-normal uppercase tracking-wide">
                {t(`gitquickly.github.mirrorSource.${sourceLabel(station)}`)}
              </Badge>
              {station.source === 'local' && (
                <div className="flex shrink-0 gap-0.5">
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
                    className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                    disabled={busyPrefix === station.urlPrefix}
                    onClick={() => void removeLocal(station)}
                  >
                    {t('gitquickly.github.removeRelay')}
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
        {filtered.length === 0 && (
          <p className="px-3 py-10 text-center text-sm text-muted-foreground">{t('gitquickly.github.mirrorEmpty')}</p>
        )}
      </div>

      <p className="text-sm tabular-nums text-muted-foreground">
        {t('gitquickly.github.mirrorFooterCount', { enabled: enabledCount, total: stations.length })}
      </p>
      <GitQuicklyAddRelayForm onAdded={() => void load()} />
    </div>
  )
}