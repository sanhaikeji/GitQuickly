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
import type { SettingsCardDialogProps } from '@renderer/routes/settings/cards/card-types'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

export function GitQuicklyBrowserExtensionDialog({ open, onClose, labelKey, descKey }: SettingsCardDialogProps) {
  const { t } = useTranslation()
  const [connected, setConnected] = useState<boolean | null>(null)
  const [bridgeOrigin, setBridgeOrigin] = useState('')
  const [appVersion, setAppVersion] = useState('')
  const [folderPath, setFolderPath] = useState('')
  const [binding, setBinding] = useState(false)
  const [bindMessage, setBindMessage] = useState<string | null>(null)

  const probe = useCallback(async () => {
    const info = await window.gitQuickly.getBridgeInfo()
    setBridgeOrigin(info.origin)
    try {
      const res = await fetch(`${info.origin}/api/v1/ping`, { cache: 'no-store' })
      const json = (await res.json()) as { ok?: boolean; version?: string }
      setConnected(Boolean(json.ok))
      setAppVersion(json.version ?? '')
    } catch {
      setConnected(false)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    setBindMessage(null)
    void probe()
    void window.gitQuickly.getExtensionInstallInfo().then((info) => setFolderPath(info.folderPath))
  }, [open, probe])

  const copyPath = async () => {
    const path = folderPath || t('gitquickly.extension.folderHintPath')
    try {
      await navigator.clipboard.writeText(path)
    } catch {
      /* ignore */
    }
  }

  const onBind = async () => {
    setBinding(true)
    setBindMessage(null)
    try {
      const result = await window.gitQuickly.bindBrowserExtension()
      if (!result.ok) {
        if (result.error === 'EXTENSION_NOT_FOUND') {
          setBindMessage(t('gitquickly.extension.bindMissing'))
        } else {
          setBindMessage(t('gitquickly.extension.bindFailed', { detail: result.error ?? '' }))
        }
        return
      }
      const pageKey =
        result.extensionsPage === 'chrome'
          ? 'gitquickly.extension.bindOpenedChrome'
          : result.extensionsPage === 'edge'
            ? 'gitquickly.extension.bindOpenedEdge'
            : 'gitquickly.extension.bindOpenedNone'
      setBindMessage(t(pageKey))
      setFolderPath(result.folderPath)
      setTimeout(() => void probe(), 2500)
    } finally {
      setBinding(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="max-w-lg gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b border-border bg-muted/30 px-6 py-4">
          <DialogTitle>{t(labelKey)}</DialogTitle>
          <DialogDescription>{t(descKey)}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 px-6 py-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">{t('gitquickly.extension.bridge')}</span>
            {connected === null ? (
              <Badge variant="outline">{t('gitquickly.extension.checking')}</Badge>
            ) : connected ? (
              <Badge variant="secondary" className="border-green-600/50 text-green-700 dark:text-green-400">
                {t('gitquickly.extension.connected', { version: appVersion })}
              </Badge>
            ) : (
              <Badge variant="destructive">{t('gitquickly.extension.offline')}</Badge>
            )}
          </div>
          <p className="font-mono text-xs text-muted-foreground">{bridgeOrigin}/api/v1/ping</p>
          <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 space-y-2">
            <p className="text-sm font-medium">{t('gitquickly.extension.bindTitle')}</p>
            <p className="text-xs leading-relaxed text-muted-foreground">{t('gitquickly.extension.bindDesc')}</p>
            <Button size="sm" className="w-full" disabled={binding} onClick={() => void onBind()}>
              {binding ? t('gitquickly.extension.binding') : t('gitquickly.extension.bind')}
            </Button>
            {bindMessage ? (
              <p className="text-xs text-muted-foreground leading-relaxed">{bindMessage}</p>
            ) : null}
          </div>
          <ol className="list-decimal space-y-2 ps-4 text-muted-foreground leading-relaxed">
            <li>{t('gitquickly.extension.step1')}</li>
            <li>{t('gitquickly.extension.step2Crx')}</li>
            <li>{t('gitquickly.extension.step3')}</li>
          </ol>
          <p className="rounded-lg border border-border bg-muted/20 p-3 text-xs leading-relaxed text-muted-foreground">
            {t('gitquickly.extension.folderHint')}
            <br />
            <code className="font-mono break-all">{folderPath || t('gitquickly.extension.folderHintPath')}</code>
          </p>
        </div>
        <DialogFooter className="gap-2 border-t border-border px-6 py-3 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => void copyPath()}>
            {t('gitquickly.extension.copyPath')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!folderPath}
            onClick={() => folderPath && void window.gitQuickly.openPath(folderPath)}
          >
            {t('gitquickly.extension.openFolder')}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void probe()}>
            {t('gitquickly.extension.retest')}
          </Button>
          <Button size="sm" onClick={onClose}>
            {t('common.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}