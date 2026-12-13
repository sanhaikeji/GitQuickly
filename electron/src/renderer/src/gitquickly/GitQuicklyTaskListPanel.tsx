import type { SelectionStore } from '@renderer/components/desktop-kit/selection/types'
import { useSelectableList } from '@renderer/components/desktop-kit/hooks/use-selectable-list'
import { VirtualList } from '@renderer/components/desktop-kit/virtual-list/virtual-list'
import { transport } from '@renderer/lib/transport'
import { cn } from '@renderer/lib/utils'
import '@renderer/routes/downloads/downloads-list.css'
import { TASK_HEADER_HEIGHT, TASK_ROW_HEIGHT } from '@renderer/routes/downloads/columns'
import type { DownloadsTab } from '@renderer/routes/downloads/filter'
import { EmptyTasks } from '@renderer/routes/downloads/empty-tasks'
import { sortTasks } from '@renderer/routes/downloads/sort'
import { useDownloadsSort } from '@renderer/routes/downloads/store'
import { TaskActionsMenu } from '@renderer/routes/downloads/task-actions-menu'
import { TaskColumnHeader } from '@renderer/routes/downloads/task-column-header'
import { TaskRow } from '@renderer/routes/downloads/task-row'
import { useDownloadsView } from '@renderer/routes/downloads/view-preferences'
import type { DownloadTask } from '@shared/types/task'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

const GITQUICKLY_VISIBLE_COLUMNS = new Set([
  'name',
  'size',
  'progress',
  'status',
  'down',
])

export function GitQuicklyTaskListPanel({
  tasks,
  hasAnyTasks,
  selection,
  filter,
  search,
  onClearSearch,
}: {
  tasks: readonly DownloadTask[]
  hasAnyTasks: boolean
  selection: SelectionStore<DownloadTask>
  filter: DownloadsTab
  search: string
  onClearSearch: () => void
}) {
  const { t, i18n } = useTranslation()
  const sort = useDownloadsSort((s) => s.sort)
  const toggleSort = useDownloadsSort((s) => s.toggleSort)
  const allColumns = useDownloadsView((s) => s.columns)
  const columns = useMemo(
    () => allColumns.filter((c) => c.visible && GITQUICKLY_VISIBLE_COLUMNS.has(c.id)),
    [allColumns],
  )
  const sorted = useMemo(() => sortTasks(tasks, sort, i18n.language), [tasks, sort, i18n.language])

  const macOS =
    transport.platform === 'darwin' ||
    (transport.platform === 'web' && /Mac|iPhone|iPad/.test(navigator.platform))

  const { listRef, listProps, getRowProps, headerCheckbox, onKeyDown } = useSelectableList({
    items: sorted,
    getId: (t) => t.id,
    getText: (t) => t.name,
    rowHeight: TASK_ROW_HEIGHT,
    headerHeight: TASK_HEADER_HEIGHT,
    store: selection,
    nativeSelection: true,
    macOS,
  })

  if (tasks.length === 0) {
    return (
      <TaskActionsMenu tasks={tasks} selection={selection}>
        <div className="flex min-h-0 flex-1 flex-col outline-none">
          <EmptyTasks
            filter={filter}
            search={search}
            hasAnyTasks={hasAnyTasks}
            onClearSearch={onClearSearch}
          />
        </div>
      </TaskActionsMenu>
    )
  }

  return (
    <TaskActionsMenu tasks={tasks} selection={selection}>
    <div
      className={cn(
        'downloads-task-grid flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-border outline-none',
      )}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onDoubleClick={(event) => {
        const id = (event.target as Element).closest<HTMLElement>('[data-task-id]')?.dataset.taskId
        if (!id) return
        selection.getState().select(id)
        useDownloadsView.getState().setInspectorVisible(true)
      }}
    >
      <VirtualList
        ref={listRef}
        {...listProps}
        items={sorted}
        className="min-h-0 flex-1"
        renderHeader={() => (
          <TaskColumnHeader
            sort={sort}
            onSort={toggleSort}
            columns={columns}
            headerCheckbox={headerCheckbox}
          />
        )}
        renderRow={({ item, index }) => (
          <TaskRow
            task={item}
            columns={columns}
            index={index}
            rowProps={getRowProps(index)}
          />
        )}
      />
    </div>
    </TaskActionsMenu>
  )
}