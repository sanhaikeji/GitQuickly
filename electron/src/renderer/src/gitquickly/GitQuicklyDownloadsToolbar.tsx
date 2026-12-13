import { useCompactHeader } from '@renderer/components/desktop-kit/hooks/use-compact-header'
import type { SelectionStore } from '@renderer/components/desktop-kit/selection/types'
import { Toolbar } from '@renderer/components/desktop-kit/toolbar/toolbar'
import { ToolbarGroup } from '@renderer/components/desktop-kit/toolbar/toolbar-group'
import type { DownloadTask } from '@shared/types/task'
import { useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  FilterSearchCommand,
  type FilterSearchCommandProps,
} from '@renderer/routes/downloads/filter-search-command'
import { InspectorToggle, ListViewMenu } from '@renderer/routes/downloads/list-view-menu'
import { TaskActionsMenu } from '@renderer/routes/downloads/task-actions-menu'
import { toolbarActionCount } from '@renderer/routes/downloads/downloads-toolbar'
import { useTaskInspectorState } from '@renderer/routes/downloads/use-task-inspector-state'

const actionWidth = (count: number, compact: boolean) =>
  count * (compact ? 24 : 30) + (count - 1) * 4 + 6
const SEARCH_WIDTH = 230
const GROUP_GAP = 8

export function GitQuicklyDownloadsToolbar({
  tasks,
  selection,
  ...searchProps
}: Omit<
  FilterSearchCommandProps,
  'expanded' | 'onExpandedChange' | 'width'
> & {
  tasks: readonly DownloadTask[]
  selection: SelectionStore<DownloadTask>
}) {
  const compact = useCompactHeader()
  const { t } = useTranslation()
  const rootRef = useRef<HTMLDivElement>(null)
  const moreRef = useRef<HTMLButtonElement>(null)
  const viewRef = useRef<HTMLButtonElement>(null)
  const [searchRequested, setSearchRequested] = useState(false)
  const expanded =
    searchRequested ||
    Boolean(searchProps.query.trim()) ||
    searchProps.types.length > 0
  const [width, setWidth] = useState(400)
  const [count, setCount] = useState(3)
  const [viewMenuOpen, setViewMenuOpen] = useState(false)
  const inspectorRef = useRef<HTMLButtonElement>(null)
  const inspector = useTaskInspectorState(selection, tasks)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const measure = () => {
      const available = root.getBoundingClientRect().width
      if (available > 0) setWidth(available)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (viewMenuOpen) return
    const next = toolbarActionCount(width, expanded, count, compact)
    if (next !== count) setCount(next)
  }, [width, expanded, count, compact, viewMenuOpen])

  return (
    <Toolbar
      label={t('nav.downloads')}
      ref={rootRef}
      data-slot="downloads-toolbar"
      data-density={compact ? 'compact' : 'standard'}
      data-visible-actions={count}
      className="flex min-w-0 flex-1 items-center justify-end gap-2"
    >
      <ToolbarGroup data-slot="downloads-action-group">
        <TaskActionsMenu tasks={tasks} selection={selection} triggerRef={moreRef} />
        {count >= 3 && (
          <ListViewMenu triggerRef={viewRef} onOpenChange={setViewMenuOpen} />
        )}
        {count >= 2 && (
          <InspectorToggle
            triggerRef={inspectorRef}
            visible={inspector.open}
            disabled={inspector.selected.length === 0}
          />
        )}
      </ToolbarGroup>
      <FilterSearchCommand
        {...searchProps}
        expanded={expanded}
        onExpandedChange={setSearchRequested}
        width={Math.max(
          80,
          Math.min(SEARCH_WIDTH, width - actionWidth(count, compact) - GROUP_GAP),
        )}
      />
    </Toolbar>
  )
}