import { PanelShell } from '@renderer/components/desktop-kit/panel/panel-shell'
import { cn } from '@renderer/lib/utils'
import { SETTINGS_CARDS } from '@renderer/routes/settings/card-registry'
import { SettingsCard } from '@renderer/routes/settings/cards/settings-card'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router'
import { GitQuicklyAboutDialog } from './GitQuicklyAboutDialog'
import { GitQuicklyAppUpdateDialog } from './GitQuicklyAppUpdateDialog'
import { GitQuicklyBrowserExtensionDialog } from './GitQuicklyBrowserExtensionDialog'
import { GitQuicklyDownloadsSettingsDialog } from './GitQuicklyDownloadsSettingsDialog'
import { GitQuicklyLogo } from './GitQuicklyLogo'

const downloadsMeta = SETTINGS_CARDS.find((c) => c.id === 'downloads')
const aboutMeta = SETTINGS_CARDS.find((c) => c.id === 'about')

const updateCard = downloadsMeta
  ? {
      id: 'update' as const,
      labelKey: 'settings.cards.update.title',
      descKey: 'settings.cards.update.desc',
      icon: downloadsMeta.icon,
      Dialog: GitQuicklyAppUpdateDialog,
    }
  : null

const extensionCard = SETTINGS_CARDS.find((c) => c.id === 'integration')
  ? {
      id: 'extension' as const,
      labelKey: 'settings.cards.extension.title',
      descKey: 'settings.cards.extension.desc',
      icon: SETTINGS_CARDS.find((c) => c.id === 'integration')!.icon,
      Dialog: GitQuicklyBrowserExtensionDialog,
    }
  : downloadsMeta
    ? {
        id: 'extension' as const,
        labelKey: 'settings.cards.extension.title',
        descKey: 'settings.cards.extension.desc',
        icon: downloadsMeta.icon,
        Dialog: GitQuicklyBrowserExtensionDialog,
      }
    : null

const GITQUICKLY_SETTINGS_CARDS = [
  SETTINGS_CARDS.find((c) => c.id === 'appearance')!,
  downloadsMeta
    ? { ...downloadsMeta, Dialog: GitQuicklyDownloadsSettingsDialog }
    : null,
  updateCard,
  extensionCard,
  aboutMeta
    ? {
        ...aboutMeta,
        labelKey: 'settings.cards.about.title',
        descKey: 'settings.cards.about.desc',
        Dialog: GitQuicklyAboutDialog,
      }
    : null,
].filter(Boolean) as typeof SETTINGS_CARDS

export function GitQuicklySettingsPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { cardId } = useParams<{ cardId: string }>()
  const activeCard = GITQUICKLY_SETTINGS_CARDS.find((c) => c.id === cardId)
  const cards = GITQUICKLY_SETTINGS_CARDS
  const lastRowStart = (columns: number) => Math.floor((cards.length - 1) / columns) * columns

  return (
    <PanelShell title={t('settings.title')} contentClassName="@container/settings min-w-0">
      <div
        data-slot="settings-grid"
        className="grid content-start items-start overflow-y-auto border-t-[0.5px] px-2 py-2 @min-[400px]/settings:grid-cols-2 @min-[400px]/settings:px-6 @min-[400px]/settings:py-4 @min-[600px]/settings:grid-cols-3"
      >
        {cards.map((card, index) => (
          <SettingsCard
            key={card.id}
            icon={
              card.id === 'appearance' ? (
                <GitQuicklyLogo className="size-13 rounded-2xl" />
              ) : (
                card.icon
              )
            }
            labelKey={card.labelKey}
            descKey={card.descKey}
            onClick={() => navigate(`/settings/${card.id}`)}
            className={cn(
              'border-border',
              index < lastRowStart(1) && 'border-b-[0.5px]',
              index >= lastRowStart(2) && '@min-[400px]/settings:border-b-0',
              index < lastRowStart(3)
                ? '@min-[600px]/settings:border-b-[0.5px]'
                : '@min-[600px]/settings:border-b-0',
            )}
          />
        ))}
      </div>
      {activeCard && (
        <activeCard.Dialog
          open
          onClose={() => navigate('/settings')}
          labelKey={activeCard.labelKey}
          descKey={activeCard.descKey}
        />
      )}
    </PanelShell>
  )
}