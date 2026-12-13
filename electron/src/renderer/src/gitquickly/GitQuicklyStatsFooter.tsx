import { TransferDownIcon } from '@renderer/components/icons'
import { Badge } from '@renderer/components/ui/badge'
import { useByteFormat } from '@renderer/hooks/use-byte-format'
import type { DownloadTask } from '@shared/types/task'
import { TaskStatus } from '@shared/types/task'
import { useTranslation } from 'react-i18next'

export function GitQuicklyStatsFooter({ tasks }: { tasks: readonly DownloadTask[] }) {
  const { formatSpeed } = useByteFormat()
  const { t } = useTranslation()
  const down = tasks.reduce(
    (sum, task) =>
      task.status === TaskStatus.Downloading ? sum + (task.downloadSpeed ?? 0) : sum,
    0,
  )

  return (
    <div
      data-slot="downloads-stats-bar"
      className="flex w-full min-w-0 items-center gap-2 text-xs text-muted-foreground"
    >
      <Badge variant="outline" className="gap-1.5 font-normal tabular-nums">
        <TransferDownIcon className="size-3" aria-hidden />
        <span>{t('panel.downloads.stats.downSpeed')}</span>
        <span dir="ltr" className="text-foreground">
          {formatSpeed(down)}
        </span>
      </Badge>
      <span className="ms-auto truncate">
        GitQuickly · {tasks.length} {t('gitquickly.nav.downloads')}
      </span>
    </div>
  )
}