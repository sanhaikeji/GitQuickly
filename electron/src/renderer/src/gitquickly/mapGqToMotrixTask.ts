import type { DownloadTask as GqTask } from '../../../shared/types'
import {
  TaskInstancePhase,
  TaskKind,
  TaskStatus,
  TaskType,
  TransitionPhase,
  makeDownloadTask,
} from '@shared/types/task'
import type { DownloadTask } from '@shared/types/task'

function mapStatus(s: GqTask['status']): TaskStatus {
  switch (s) {
    case 'running':
      return TaskStatus.Downloading
    case 'paused':
      return TaskStatus.Paused
    case 'completed':
      return TaskStatus.Completed
    case 'failed':
    case 'canceled':
      return TaskStatus.Error
    default:
      return TaskStatus.Queued
  }
}

export function mapGqToMotrixTask(gq: GqTask): DownloadTask {
  const created = Date.parse(gq.createdAt) || Date.now()
  const finished = gq.completedAt ? Date.parse(gq.completedAt) : null
  const status = mapStatus(gq.status)
  const progress = Math.max(0, Math.min(1, gq.progress / 100))
  const speed = gq.downloadSpeedBps ?? 0

  return makeDownloadTask({
    id: gq.id,
    engineTaskId: gq.id,
    name: gq.fileName,
    type: TaskType.Http,
    kind: TaskKind.Direct,
    status,
    progress,
    totalBytes: gq.totalBytes,
    downloadedBytes: gq.downloadedBytes,
    downloadSpeed: status === TaskStatus.Downloading ? speed : 0,
    uploadSpeed: 0,
    etaSeconds:
      status === TaskStatus.Downloading && speed > 0 && gq.totalBytes > gq.downloadedBytes
        ? Math.ceil((gq.totalBytes - gq.downloadedBytes) / speed)
        : 0,
    saveDir: gq.saveFolder,
    createdAt: created,
    updatedAt: created,
    finishedAt: status === TaskStatus.Completed ? finished ?? created : null,
    errorMessage: gq.status === 'failed' ? gq.statusMessage || 'Error' : null,
    uris: [gq.resolvedUrl],
    connections: gq.threadCount,
    filename: gq.fileName,
    finalName: gq.fileName,
    finalPath: gq.savePath,
    diskPath: gq.savePath,
    fileCount: 1,
    source: 'user',
    sourceMeta: null,
    comment: gq.mirrorName?.trim() ? gq.mirrorName : null,
    instances: [
      {
        instanceId: gq.id,
        motrixId: gq.id,
        gid: gq.id,
        phase: TaskInstancePhase.HttpDownload,
        status,
        progress,
        totalBytes: gq.totalBytes,
        downloadedBytes: gq.downloadedBytes,
        uploadedBytes: 0,
        diskPath: gq.savePath,
        transitionPhase: TransitionPhase.Idle,
        uris: [gq.resolvedUrl],
        uriHash: null,
        payload: {},
        createdAt: created,
        updatedAt: created,
      },
    ],
  })
}