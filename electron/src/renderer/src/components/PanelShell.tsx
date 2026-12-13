import type { ReactNode } from 'react'

export function PanelShell({
  title,
  actions,
  children,
}: {
  title: string
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="panel-shell">
      <header className="panel-shell-header">
        <h1 className="panel-title">{title}</h1>
        {actions ? <div className="panel-actions app-no-drag">{actions}</div> : null}
      </header>
      <div className="panel-shell-body">{children}</div>
    </div>
  )
}