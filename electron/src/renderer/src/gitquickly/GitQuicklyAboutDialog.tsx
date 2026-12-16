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
import { useTranslation } from 'react-i18next'

const logoUrl = `${import.meta.env.BASE_URL}gitquickly-logo.jpg`

export function GitQuicklyAboutDialog({ open, onClose, labelKey, descKey }: SettingsCardDialogProps) {
  const { t } = useTranslation()

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="max-w-md gap-0 overflow-hidden p-0">
        <DialogHeader className="sr-only">
          <DialogTitle>{t(labelKey)}</DialogTitle>
          <DialogDescription>{t(descKey)}</DialogDescription>
        </DialogHeader>
        <div className="flex gap-4 border-b border-border bg-muted/30 px-6 py-5">
          <img
            src={logoUrl}
            alt={t('gitquickly.about.iconAlt')}
            className="size-16 shrink-0 rounded-2xl"
            draggable={false}
          />
          <div className="min-w-0">
            <h2 className="text-lg font-semibold tracking-tight">GitQuickly</h2>
            <p className="text-sm text-muted-foreground">{t('gitquickly.about.version', { version: '1.0.0' })}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t('gitquickly.about.tagline')}</p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t('gitquickly.about.attribution')}</p>
          </div>
        </div>
        <dl className="space-y-3 px-6 py-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">{t('gitquickly.about.author')}</dt>
            <dd>sanhaikeji</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">{t('gitquickly.about.license')}</dt>
            <dd>MIT（含 Motrix MIT 代码）</dd>
          </div>
        </dl>
        <DialogFooter className="border-t border-border px-6 py-3">
          <Button size="sm" onClick={onClose}>
            {t('common.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
