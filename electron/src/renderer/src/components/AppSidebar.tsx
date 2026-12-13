import { NavLink } from 'react-router-dom'
import { DownloadIcon, GithubAccelIcon, SettingsIcon } from './icons'

const MAIN_NAV = [
  { to: '/downloads', end: true, label: '下载', Icon: DownloadIcon },
  { to: '/github', end: false, label: 'GitHub 加速', Icon: GithubAccelIcon },
] as const

export function AppSidebar() {
  return (
    <aside className="motrix-sidebar" data-slot="sidebar">
      <MotrixBrand />
      <nav className="sidebar-nav" aria-label="主导航">
        {MAIN_NAV.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `sidebar-nav-item${isActive ? ' active' : ''}`}>
            <item.Icon />
            <span className="sidebar-nav-label">{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <NavLink to="/settings" className={({ isActive }) => `sidebar-nav-item${isActive ? ' active' : ''}`}>
          <SettingsIcon />
          <span className="sidebar-nav-label">设置</span>
        </NavLink>
      </div>
    </aside>
  )
}

function MotrixBrand() {
  return (
    <div className="motrix-brand" title="GitQuickly">
      <span className="motrix-brand-mark">M</span>
      <span className="motrix-brand-text">GitQuickly</span>
    </div>
  )
}