import { Badge } from '@renderer/components/ui/badge'
import { Button } from '@renderer/components/ui/button'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@renderer/components/ui/input-group'
import { ScrollArea, ScrollAreaContent, ScrollAreaViewport } from '@renderer/components/ui/scroll-area'
import { cn } from '@renderer/lib/utils'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import type { GithubReleaseAsset, GithubReleaseCatalog, GithubReleaseItem } from '../../../../shared/types'
import {
  formatBytes,
  formatReleaseDate,
  releaseChannelBadgeClass,
} from '../lib/github-release-ui'

function ReleaseCard({
  release,
  selected,
  onSelect,
  channelLabel,
  locale,
  t,
}: {
  release: GithubReleaseItem
  selected: boolean
  onSelect: () => void
  channelLabel: string
  locale: string
  t: (key: string, opts?: Record<string, unknown>) => string
}) {
  const assetHint =
    release.assets.length > 0
      ? t('gitquickly.github.releasesAssetCount', { count: release.assets.length })
      : t('gitquickly.github.releasesNoAssets')

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'flex w-full flex-col gap-1 rounded-lg border-[1.5px] bg-muted/30 px-3 py-2.5 text-left transition-[border-color,background,box-shadow] duration-150 motion-reduce:transition-none',
        selected
          ? 'border-primary bg-primary/5 shadow-[0_0_0_1px_color-mix(in_srgb,var(--primary)_38%,transparent)]'
          : 'border-border hover:bg-accent/40',
        release.isPrerelease && !selected && 'border-dashed',
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold tracking-tight">v{release.version || release.tagName}</span>
        <Badge
          variant="outline"
          className={cn('h-5 shrink-0 border px-2 text-[10px] font-semibold', releaseChannelBadgeClass[release.channel])}
        >
          {channelLabel}
        </Badge>
      </span>
      <span className="text-[11px] leading-snug text-muted-foreground">
        {formatReleaseDate(release.publishedAt, locale)} · {assetHint}
        {release.isPrerelease ? ` · ${t('gitquickly.github.releasesPrerelease')}` : ''}
      </span>
    </button>
  )
}

function AssetRow({
  asset,
  selected,
  onSelect,
}: {
  asset: GithubReleaseAsset
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'flex w-full items-center justify-between gap-3 border-b border-border px-3 py-2 text-left text-sm last:border-b-0 transition-colors hover:bg-accent/40',
        selected && 'bg-accent/60 ring-1 ring-inset ring-primary/20',
      )}
    >
      <span className="min-w-0 truncate font-mono text-xs">{asset.name}</span>
      <span className="shrink-0 tabular-nums text-xs text-muted-foreground">{formatBytes(asset.size)}</span>
    </button>
  )
}

export function GitQuicklyGithubReleasesTab() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [repoInput, setRepoInput] = useState('sanhaikeji/GitQuickly')
  const [catalog, setCatalog] = useState<GithubReleaseCatalog | null>(null)
  const [selectedTag, setSelectedTag] = useState<string | null>(null)
  const [selectedAssetId, setSelectedAssetId] = useState<number | null>(null)
  const [status, setStatus] = useState(t('gitquickly.github.releasesHint'))
  const [loading, setLoading] = useState(false)

  const channelLabel = useCallback(
    (channel: GithubReleaseItem['channel']) => t(`gitquickly.github.releaseChannel.${channel}`),
    [t],
  )

  const scan = useCallback(async () => {
    const target = repoInput.trim()
    if (!target) {
      setStatus(t('gitquickly.github.releasesNeedRepo'))
      return
    }
    setLoading(true)
    setCatalog(null)
    setSelectedTag(null)
    setSelectedAssetId(null)
    setStatus(t('gitquickly.github.releasesLoading'))
    try {
      const data = await window.gitQuickly.listGithubReleases(target)
      setCatalog(data)
      const first = data.releases[0]
      if (first) {
        setSelectedTag(first.tagName)
        setSelectedAssetId(first.assets[0]?.id ?? null)
      }
      setStatus(
        data.releases.length
          ? t('gitquickly.github.releasesLoaded', { count: data.releases.length, repo: data.fullName })
          : t('gitquickly.github.releasesEmpty'),
      )
    } catch (error) {
      setStatus(error instanceof Error ? error.message : t('gitquickly.github.releasesFailed'))
    } finally {
      setLoading(false)
    }
  }, [repoInput, t])

  const selectedRelease = useMemo(() => {
    if (!catalog || !selectedTag) return null
    return catalog.releases.find((r) => r.tagName === selectedTag) ?? null
  }, [catalog, selectedTag])

  const selectedAsset = useMemo(() => {
    if (!selectedRelease || selectedAssetId == null) return null
    return selectedRelease.assets.find((a) => a.id === selectedAssetId) ?? null
  }, [selectedRelease, selectedAssetId])

  const pickRelease = (release: GithubReleaseItem) => {
    setSelectedTag(release.tagName)
    setSelectedAssetId(release.assets[0]?.id ?? null)
  }

  const copyAssetUrl = async () => {
    if (!selectedAsset) return
    try {
      await navigator.clipboard.writeText(selectedAsset.downloadUrl)
      setStatus(t('gitquickly.github.releasesCopyOk'))
    } catch {
      setStatus(t('gitquickly.github.copyBestFailed'))
    }
  }

  const openReleasePage = () => {
    if (!selectedRelease) return
    void window.gitQuickly.openExternal(selectedRelease.releaseUrl)
  }

  const goDownload = () => {
    if (!selectedAsset) return
    navigate('/add', {
      state: {
        url: selectedAsset.downloadUrl,
        resolvedUrl: '',
        mirrorName: '',
      },
    })
  }

  const locale = i18n.language?.startsWith('en') ? 'en-US' : 'zh-CN'

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border border-border/80 bg-muted/20 px-3 py-2.5 text-sm text-muted-foreground leading-relaxed">
        {status}
      </div>

      <InputGroup>
        <InputGroupAddon align="inline-start">
          <InputGroupText>{t('gitquickly.github.releasesRepo')}</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput
          value={repoInput}
          onChange={(e) => setRepoInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void scan()
          }}
          placeholder={t('gitquickly.github.releasesRepoPlaceholder')}
          className="font-mono text-sm"
          disabled={loading}
        />
      </InputGroup>

      <div className="flex flex-wrap gap-2">
        <Button disabled={loading} onClick={() => void scan()}>
          {loading ? t('gitquickly.github.releasesScanning') : t('gitquickly.github.releasesScan')}
        </Button>
        {catalog && (
          <Button variant="outline" disabled={loading} onClick={() => void scan()}>
            {t('gitquickly.github.releasesRefresh')}
          </Button>
        )}
      </div>

      {catalog && (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold">{catalog.fullName}</p>
              <p className="text-xs text-muted-foreground">{t('gitquickly.github.releasesPanelSub')}</p>
            </div>
          </div>

          <div
            className={cn(
              'grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]',
              loading && 'pointer-events-none opacity-45',
            )}
          >
            <ScrollArea className="max-h-[min(42vh,300px)] rounded-lg border border-border bg-muted/10">
              <ScrollAreaViewport>
                <ScrollAreaContent className="flex flex-col gap-2 p-2">
                  {catalog.releases.map((release) => (
                    <ReleaseCard
                      key={release.id}
                      release={release}
                      selected={selectedTag === release.tagName}
                      onSelect={() => pickRelease(release)}
                      channelLabel={channelLabel(release.channel)}
                      locale={locale}
                      t={t}
                    />
                  ))}
                  {catalog.releases.length === 0 && (
                    <p className="px-2 py-8 text-center text-sm text-muted-foreground">
                      {t('gitquickly.github.releasesEmpty')}
                    </p>
                  )}
                </ScrollAreaContent>
              </ScrollAreaViewport>
            </ScrollArea>

            <div className="flex min-h-[200px] flex-col gap-3">
              {selectedRelease ? (
                <>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold">
                      {selectedRelease.name}
                      <span className="ms-2 font-mono text-xs font-normal text-muted-foreground">
                        {selectedRelease.tagName}
                      </span>
                    </p>
                    {selectedRelease.bodyPreview ? (
                      <pre className="max-h-24 overflow-auto whitespace-pre-wrap rounded-lg border border-border bg-muted/20 p-2 font-sans text-xs leading-relaxed text-muted-foreground">
                        {selectedRelease.bodyPreview}
                      </pre>
                    ) : (
                      <p className="text-xs text-muted-foreground">{t('gitquickly.github.releasesNoNotes')}</p>
                    )}
                  </div>

                  <div className="min-h-0 flex-1 overflow-hidden rounded-lg border border-border bg-card">
                    {selectedRelease.assets.length > 0 ? (
                      selectedRelease.assets.map((asset) => (
                        <AssetRow
                          key={asset.id}
                          asset={asset}
                          selected={selectedAssetId === asset.id}
                          onSelect={() => setSelectedAssetId(asset.id)}
                        />
                      ))
                    ) : (
                      <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                        {t('gitquickly.github.releasesNoAssets')}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" disabled={!selectedAsset} onClick={() => goDownload()}>
                      {t('gitquickly.github.releasesDownload')}
                    </Button>
                    <Button size="sm" variant="secondary" disabled={!selectedAsset} onClick={() => void copyAssetUrl()}>
                      {t('gitquickly.github.releasesCopyUrl')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={openReleasePage}>
                      {t('gitquickly.github.releasesOpenPage')}
                    </Button>
                  </div>
                </>
              ) : (
                <p className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
                  {t('gitquickly.github.releasesPickVersion')}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}