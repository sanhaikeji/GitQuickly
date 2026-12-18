import type { SelectionStore } from '@renderer/components/desktop-kit/selection/types'
import { InspectorDrawer } from '@renderer/components/desktop-kit/inspector-drawer'
import { useByteFormat } from '@renderer/hooks/use-byte-format'
import { formatDurationHMS, formatProgressPercent } from '@renderer/lib/format'
import { StatusPill } from '@renderer/routes/downloads/status-pill'
import { TaskInspectorActionBar } from '@renderer/routes/downloads/inspector/task-inspector-action-bar'
import { getTaskEta, getTaskSpeed } from '@renderer/routes/downloads/task-column-values'
import { useTaskInspectorState } from '@renderer/routes/downloads/use-task-inspector-state'
import { useDownloadsView } from '@renderer/routes/downloads/view-preferences'
import type { DownloadTask } from '@shared/types/task'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <bdi className="min-w-0 truncate text-end tabular-nums">{value}</bdi>
    </div>
  )
}

export function GitQuicklyTaskInspector({
  selection,
  tasks,
  container,
}: {
  selection: SelectionStore<DownloadTask>
  tasks: readonly DownloadTask[]
  container: HTMLElement | null
}) {
  const { t } = useTranslation()
  const { selected, open } = useTaskInspectorState(selection, tasks)
  const snap = useDownloadsView((state) => state.inspectorSnap)
  const setSnap = useDownloadsView((state) => state.setInspectorSnap)
  const { formatBytes, formatSpeed } = useByteFormat()
  const task = selected.length === 1 ? selected[0] : null
  const onClose = useCallback(() => {
    useDownloadsView.getState().setInspectorVisible(false)
  }, [])

  return (
    <InspectorDrawer
      container={container}
      open={open}
      snap={snap}
      onSnapChange={setSnap}
      onClose={onClose}
      title={t('panel.downloads.view.inspector')}
      resizeLabel={t('panel.downloads.view.resizeInspector')}
      renderHeader={(resizeHandle) => (
        <TaskInspectorActionBar
          selected={selected}
          onClose={onClose}
          resizeHandle={resizeHandle}
        />
      )}
    >
      <div className="flex flex-col gap-3 px-4 py-3">
        {task ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <span className="min-w-0 truncate text-sm font-medium">{task.name}</span>
              <StatusPill status={task.status} task={task} />
            </div>
            <div className="flex flex-col gap-1.5 rounded-md bg-muted/60 p-3">
              <Row
                label={t('panel.downloads.column.progress')}
                value={`${formatProgressPercent(task.progress)}%`}
              />
              <Row label={t('panel.downloads.column.size')} value={formatBytes(task.totalBytes)} />
              <Row
                label={t('panel.downloads.column.down')}
                value={(() => {
                  const speed = getTaskSpeed(task, 'downloadSpeed')
                  return speed === null ? '—' : formatSpeed(speed)
                })()}
              />
              <Row
                label={t('panel.downloads.column.eta')}
                value={(() => {
                  const eta = getTaskEta(task)
                  return eta === null ? '—' : formatDurationHMS(eta)
                })()}
              />
              <Row label={t('panel.downloads.column.connections')} value={String(task.connections)} />
              {task.comment ? (
                <Row label={t('gitquickly.downloads.mirror')} value={task.comment} />
              ) : null}
            </div>
            <div className="flex flex-col gap-1 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{t('gitquickly.add.urls')}</span>
              <span className="break-all">{task.uris[0] || '—'}</span>
              <span className="mt-2 font-medium text-foreground">{t('gitquickly.add.saveDir')}</span>
              <span className="break-all">{task.finalPath || task.saveDir || '—'}</span>
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t('panel.downloads.view.selectToInspect')}
          </p>
        )}
      </div>
    </InspectorDrawer>
  )
}
