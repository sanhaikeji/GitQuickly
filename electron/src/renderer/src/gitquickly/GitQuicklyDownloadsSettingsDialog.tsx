import { Button } from '@renderer/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@renderer/components/ui/dialog'
import { Input } from '@renderer/components/ui/input'
import { useSidebarColorState } from '@renderer/lib/sidebar-color'
import type { SettingsCardDialogProps } from '@renderer/routes/settings/cards/card-types'
import type { AppSettings } from '../../../../shared/types'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

const EMPTY_SETTINGS: AppSettings = {
  defaultDownloadFolder: '',
  defaultThreadCount: 4,
  sidebarColor: 'gray',
  uiShell: 'electron-motrix',
  language: 'zh-CN',
  theme: 'light',
  relayCatalogUrl: 'https://sanhaikeji.github.io/GitQuickly',
  mirrorTestConcurrency: 128,
  mirrorTestTimeoutMs: 12_000,
  disabledPrefixes: [],
  customRelays: [],
}

export function GitQuicklyDownloadsSettingsDialog({
  open,
  onClose,
  labelKey,
  descKey,
}: SettingsCardDialogProps) {
  const { t } = useTranslation()
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    const getSettings = window.gitQuickly?.getSettings
    if (!getSettings) {
      setSettings(EMPTY_SETTINGS)
      return
    }
    void getSettings()
      .then(setSettings)
      .catch(() => setSettings(EMPTY_SETTINGS))
  }, [open])

  const save = async (patch: Partial<AppSettings>) => {
    const setSettingsApi = window.gitQuickly?.setSettings
    if (!setSettingsApi) return
    setSaving(true)
    try {
      const next = await setSettingsApi(patch)
      setSettings(next)
      if (patch.sidebarColor) {
        document.documentElement.dataset.sidebarColor = patch.sidebarColor
        useSidebarColorState.setState({ saved: patch.sidebarColor, preview: null })
      }
    } finally {
      setSaving(false)
    }
  }

  if (!settings) return null

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t(labelKey)}</DialogTitle>
          <DialogDescription>{t(descKey)}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <p className="text-sm font-medium">{t('settings.general.defaultSaveDir')}</p>
            <div className="flex gap-2">
              <Input readOnly value={settings.defaultDownloadFolder} disabled={saving} />
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={async () => {
                  const folder = await window.gitQuickly?.pickFolder?.(settings.defaultDownloadFolder)
                  if (folder) await save({ defaultDownloadFolder: folder })
                }}
              >
                {t('gitquickly.add.browse')}
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">{t('gitquickly.add.connections')}</p>
            <Input
              className="w-28"
              type="number"
              min={1}
              max={128}
              value={settings.defaultThreadCount}
              disabled={saving}
              onChange={(e) => void save({ defaultThreadCount: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">{t('gitquickly.settings.mirrorTestConcurrency')}</p>
            <p className="text-muted-foreground text-xs">{t('gitquickly.settings.mirrorTestConcurrencyHint')}</p>
            <Input
              className="w-28"
              type="number"
              min={1}
              max={128}
              value={settings.mirrorTestConcurrency}
              disabled={saving}
              onChange={(e) =>
                void save({
                  mirrorTestConcurrency: Math.min(128, Math.max(1, Number(e.target.value) || 1)),
                })
              }
            />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">{t('gitquickly.settings.mirrorTestTimeout')}</p>
            <p className="text-muted-foreground text-xs">{t('gitquickly.settings.mirrorTestTimeoutHint')}</p>
            <Input
              className="w-28"
              type="number"
              min={3}
              max={120}
              value={Math.round(settings.mirrorTestTimeoutMs / 1000)}
              disabled={saving}
              onChange={(e) =>
                void save({
                  mirrorTestTimeoutMs: Math.min(120_000, Math.max(3_000, (Number(e.target.value) || 12) * 1000)),
                })
              }
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('common.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}