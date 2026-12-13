import type { ComponentProps } from 'react'
import { createIcon } from '@renderer/components/icons/create-icon'

/** 与 Motrix 图标笔画一致的自绘加速图标 */
function Glyph(p: ComponentProps<'svg'>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} {...p}>
      <path d="M13 2 3 14h8l-1 8 10-12h-8l1-8z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export const GithubAccelIcon = createIcon('GithubAccel', Glyph, 'gitquickly')