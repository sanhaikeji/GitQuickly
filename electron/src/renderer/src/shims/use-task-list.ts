export type TaskListStatus = 'loading' | 'ready' | 'error'

export interface TaskListAggregates {
  tasks: readonly DownloadTask[]
  status: TaskListStatus
  hasReadySnapshot: boolean
  revision: number
  realtimeConnected: boolean
  retry(): Promise<void>
  hasAnyActive: boolean
  hasAnyPaused: boolean
  hasStopped: boolean
}
import type { DownloadTask as GqTask } from '../../../shared/types'
import type { DownloadTask } from '@shared/types/task'
import { TaskStatus } from '@shared/types/task'
import { useSyncExternalStore } from 'react'
import { mapGqToMotrixTask } from '../gitquickly/mapGqToMotrixTask'

const ACTIVE: readonly TaskStatus[] = [
  TaskStatus.Queued,
  TaskStatus.FetchingMetadata,
  TaskStatus.MetadataReady,
  TaskStatus.Downloading,
  TaskStatus.Seeding,
]
const STOPPED: readonly TaskStatus[] = [
  TaskStatus.Completed,
  TaskStatus.Error,
  TaskStatus.Removed,
]

type Listener = () => void

const subscribers = new Set<Listener>()
let revision = 0
let mapped: readonly DownloadTask[] = []
let unsubscribe: (() => void) | null = null

function buildSnapshot(
  tasks: readonly DownloadTask[],
  status: TaskListStatus,
  hasReady: boolean,
): TaskListAggregates {
  return Object.freeze({
    tasks,
    status,
    hasReadySnapshot: hasReady,
    revision,
    realtimeConnected: true,
    retry: async () => {},
    hasAnyActive: tasks.some((t) => ACTIVE.includes(t.status)),
    hasAnyPaused: tasks.some((t) => t.status === TaskStatus.Paused),
    hasStopped: tasks.some((t) => STOPPED.includes(t.status)),
  })
}

let snapshot = buildSnapshot([], 'loading', false)

function publish(gq: GqTask[]): void {
  mapped = Object.freeze(gq.map(mapGqToMotrixTask))
  revision += 1
  snapshot = buildSnapshot(mapped, 'ready', true)
  for (const listener of subscribers) listener()
}

function attach(): void {
  if (unsubscribe || typeof window === 'undefined') return
  if (!window.gitQuickly) {
    // #region agent log
    import('../debug-agent-log').then(({ agentLog }) =>
      agentLog('use-task-list.ts:attach', 'gitQuickly missing on attach', {}, 'B'),
    )
    // #endregion
    return
  }
  // #region agent log
  import('../debug-agent-log').then(({ agentLog }) =>
    agentLog('use-task-list.ts:attach', 'subscribeTasks attached', {}, 'E'),
  )
  // #endregion
  unsubscribe = window.gitQuickly.subscribeTasks((tasks) => publish(tasks))
}

function detach(): void {
  unsubscribe?.()
  unsubscribe = null
}

export function subscribeTaskList(listener: Listener): () => void {
  subscribers.add(listener)
  attach()
  return () => {
    subscribers.delete(listener)
    if (subscribers.size === 0) detach()
  }
}

export function getTaskListSnapshot(): TaskListAggregates {
  return snapshot
}

export function useTaskList(): TaskListAggregates {
  return useSyncExternalStore(subscribeTaskList, getTaskListSnapshot, getTaskListSnapshot)
}

export function invalidateTaskList(): void {
  /* GitQuickly 主进程推送即更新 */
}

export function clearTaskListSession(): void {
  mapped = []
  revision += 1
  snapshot = buildSnapshot([], 'loading', false)
  for (const listener of subscribers) listener()
}

export const TASK_LIST_WEB_FALLBACK_MS = 5_000
export const TASK_LIST_WEB_RECONCILE_MS = 30_000