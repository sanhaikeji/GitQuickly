import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { DownloadTask } from '../../../../shared/types'
import { PanelShell } from '../components/PanelShell'
import { formatBytes } from '../lib/format'

function statusClass(status: DownloadTask['status']): string {
  switch (status) {
    case 'running':
      return 'status-running'
    case 'completed':
      return 'status-completed'
    case 'failed':
    case 'canceled':
      return 'status-failed'
    case 'paused':
      return 'status-paused'
    default:
      return ''
  }
}

function statusText(task: DownloadTask): string {
  switch (task.status) {
    case 'pending':
      return '等待中'
    case 'running':
      return `${task.progress.toFixed(1)}%`
    case 'paused':
      return '已暂停'
    case 'completed':
      return '完成'
    case 'failed':
      return '失败'
    case 'canceled':
      return '已取消'
    default:
      return task.status
  }
}

export function TasksPage() {
  const navigate = useNavigate()
  const [tasks, setTasks] = useState<DownloadTask[]>([])

  useEffect(() => {
    return window.gitQuickly.subscribeTasks(setTasks)
  }, [])

  const toolbar = (
    <>
      <button type="button" className="btn btn-primary" onClick={() => navigate('/add')}>
        新建任务
      </button>
      <button type="button" className="btn btn-secondary" onClick={() => void window.gitQuickly.clearCompleted()}>
        清空已完成
      </button>
    </>
  )

  return (
    <PanelShell title="下载" actions={toolbar}>
      {tasks.length === 0 ? (
        <div className="downloads-empty">暂无任务。点击顶栏「＋」或「新建任务」添加 GitHub 下载。</div>
      ) : (
        <div className="downloads-panel">
          <div className="downloads-header-row">
            <span>名称</span>
            <span>状态</span>
            <span>大小</span>
            <span>操作</span>
          </div>
          {tasks.map((task, i) => (
            <motion.div
              key={task.id}
              className="downloads-row"
              layout
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03, duration: 0.25 }}
            >
              <div className="downloads-name">
                <motion.div className="downloads-filename" layout="position">
                  {task.fileName}
                </motion.div>
                <motion.div className="progress-track" layout="position">
                  <motion.div
                    className="progress-fill"
                    animate={{ width: `${Math.min(100, task.progress)}%` }}
                    style={{ width: `${task.progress}%` }}
                  />
                </motion.div>
              </div>
              <div className={`downloads-status ${statusClass(task.status)}`}>{statusText(task)}</div>
              <div className="downloads-size">
                {formatBytes(task.downloadedBytes)}
                {task.totalBytes > 0 ? ` / ${formatBytes(task.totalBytes)}` : ''}
              </div>
              <div className="downloads-actions">
                {task.status === 'running' && (
                  <button type="button" className="btn btn-ghost" onClick={() => void window.gitQuickly.pauseTask(task.id)}>
                    暂停
                  </button>
                )}
                {task.status === 'paused' && (
                  <button type="button" className="btn btn-ghost" onClick={() => void window.gitQuickly.resumeTask(task.id)}>
                    继续
                  </button>
                )}
                {(task.status === 'failed' || task.status === 'canceled') && (
                  <button type="button" className="btn btn-ghost" onClick={() => void window.gitQuickly.retryTask(task.id)}>
                    重试
                  </button>
                )}
                {task.savePath && (
                  <button type="button" className="btn btn-ghost" onClick={() => void window.gitQuickly.showInFolder(task.savePath)}>
                    打开
                  </button>
                )}
                <button type="button" className="btn btn-ghost" onClick={() => void window.gitQuickly.removeTask(task.id)}>
                  移除
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </PanelShell>
  )
}