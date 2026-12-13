import { PanelShell } from '@renderer/components/desktop-kit/panel/panel-shell'
import { useTaskList } from '@renderer/hooks/use-task-list'
import type { TaskType } from '@shared/types/task'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import {
  applyFilter,
  countTasksByTab,
  countTasksByType,
  type DownloadsTab,
  isValidTab,
  parseTypeParam,
  serializeTypeParam,
} from '@renderer/routes/downloads/filter'
import { StatusTitleMenu } from '@renderer/routes/downloads/status-title-menu'
import { useDownloadsSelection } from '@renderer/routes/downloads/store'
import { GitQuicklyDownloadsToolbar } from './GitQuicklyDownloadsToolbar'
import { GitQuicklyStatsFooter } from './GitQuicklyStatsFooter'
import { GitQuicklyTaskInspector } from './GitQuicklyTaskInspector'
import { GitQuicklyTaskListPanel } from './GitQuicklyTaskListPanel'

export function GitQuicklyDownloadsPage() {
  const { filter: rawFilter } = useParams<{ filter: string }>()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const filter: DownloadsTab = isValidTab(rawFilter) ? rawFilter : 'all'

  useEffect(() => {
    if (rawFilter && !isValidTab(rawFilter)) {
      navigate('/downloads/all', { replace: true })
    }
  }, [rawFilter, navigate])

  const { tasks } = useTaskList()
  const types = useMemo(() => parseTypeParam(searchParams.get('type')), [searchParams])
  const query = searchParams.get('q') ?? ''

  const counts = useMemo(() => countTasksByTab(tasks), [tasks])
  const typeCounts = useMemo(
    () =>
      countTasksByType(
        tasks.filter((task) => applyFilter([task], filter, [], query).length > 0),
      ),
    [tasks, filter, query],
  )
  const filtered = useMemo(
    () => applyFilter(tasks, filter, types, query),
    [tasks, filter, types, query],
  )

  useEffect(() => {
    useDownloadsSelection.getState().setItems(filtered)
  }, [filtered])

  const onTabChange = useCallback(
    (next: DownloadsTab) => {
      const nextParams = new URLSearchParams(searchParams)
      navigate(`/downloads/${next}${nextParams.size ? `?${nextParams}` : ''}`)
    },
    [navigate, searchParams],
  )

  const onTypesChange = useCallback(
    (next: TaskType[]) => {
      const qs = serializeTypeParam(next)
      const sp = new URLSearchParams(searchParams)
      if (qs) sp.set('type', qs)
      else sp.delete('type')
      setSearchParams(sp, { replace: true })
    },
    [searchParams, setSearchParams],
  )

  const onQueryChange = useCallback(
    (next: string) => {
      const params = new URLSearchParams(searchParams)
      if (next) params.set('q', next)
      else params.delete('q')
      setSearchParams(params, { replace: true })
    },
    [searchParams, setSearchParams],
  )

  const hasAnyTasks = counts.all > 0
  const hostRef = useRef<HTMLDivElement>(null)
  const [host, setHost] = useState<HTMLElement | null>(null)
  useEffect(() => {
    setHost(hostRef.current)
  }, [])

  return (
    <PanelShell
      title={
        <StatusTitleMenu
          tab={filter}
          onTabChange={onTabChange}
          counts={counts}
          visibleCount={filtered.length}
        />
      }
      actions={
        <GitQuicklyDownloadsToolbar
          tasks={filtered}
          selection={useDownloadsSelection}
          query={query}
          onQueryChange={onQueryChange}
          types={types}
          onTypesChange={onTypesChange}
          typeCounts={typeCounts}
        />
      }
      actionsPosition="end"
      actionsDraggable
      headerClassName="compact-header:py-1"
      actionsClassName="min-w-0 flex-1"
      footer={<GitQuicklyStatsFooter tasks={tasks} />}
      contentClassName="flex min-h-0 flex-col px-6"
    >
      <div ref={hostRef} className="relative flex min-h-0 flex-1 flex-col">
        <GitQuicklyTaskListPanel
          tasks={filtered}
          hasAnyTasks={hasAnyTasks}
          selection={useDownloadsSelection}
          filter={filter}
          search={query}
          onClearSearch={() => onQueryChange('')}
        />
        <GitQuicklyTaskInspector
          tasks={filtered}
          selection={useDownloadsSelection}
          container={host}
        />
      </div>
    </PanelShell>
  )
}