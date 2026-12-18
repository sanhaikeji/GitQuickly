import { ChevronDownIcon } from '@renderer/components/icons'
import { Button } from '@renderer/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@renderer/components/ui/dropdown-menu'
import { transport } from '@renderer/lib/transport'
import { Commands } from '@shared/protocol/commands'
import { useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { GitQuicklyLogo } from './GitQuicklyLogo'

export function GitQuicklyMenuButton() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const go = (path: string) => navigate(path)
  const run = (command: string) => {
    void transport.invoke(command)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="xs"
            aria-label={t('gitquickly.menu.app')}
            className="app-no-drag h-7 gap-1 bg-transparent px-1.5 hover:bg-accent"
          />
        }
      >
        <GitQuicklyLogo className="size-5 rounded-[5px]" />
        <ChevronDownIcon aria-hidden className="size-3 shrink-0" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="app-no-drag min-w-48" data-menu-density="compact">
        <DropdownMenuItem onClick={() => go('/settings/update')}>{t('gitquickly.menu.checkUpdate')}</DropdownMenuItem>
        <DropdownMenuItem onClick={() => go('/settings/about')}>{t('gitquickly.menu.about')}</DropdownMenuItem>
        <DropdownMenuItem onClick={() => go('/settings')}>{t('gitquickly.nav.settings')}</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>{t('gitquickly.menu.download')}</DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="app-no-drag">
            <DropdownMenuItem onClick={() => go('/add')}>{t('gitquickly.menu.newDownload')}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => go('/downloads/all')}>{t('gitquickly.menu.allDownloads')}</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => run(Commands.PauseAllTasks)}>{t('menu.task.pauseAllTask')}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => run(Commands.ResumeAllTasks)}>{t('menu.task.resumeAllTask')}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => run(Commands.ClearStoppedTasks)}>
              {t('menu.task.clearRecentTasks')}
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem onClick={() => go('/github')}>{t('gitquickly.nav.github')}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
