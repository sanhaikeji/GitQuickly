import { useNavigate } from 'react-router-dom'
import { PlusIcon } from './icons'

/** 顶栏：拖动手势区 + Motrix 式「新建任务」入口 */
export function WindowChrome() {
  const navigate = useNavigate()

  return (
    <header className="window-chrome app-drag">
      <button
        type="button"
        className="chrome-add-btn app-no-drag"
        title="新建下载"
        aria-label="新建下载"
        onClick={() => navigate('/add')}
      >
        <PlusIcon />
      </button>
    </header>
  )
}