import type React from 'react'
import { DownloadLibraryIcon, SettingsIcon } from '@renderer/components/icons'
import { GithubAccelIcon } from '../shims/github-accel-icon'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@renderer/components/ui/sidebar'
import { NavLink } from 'react-router'
import { useTranslation } from 'react-i18next'
import { GitQuicklyLogo } from './GitQuicklyLogo'

const NAV = [
  { to: '/downloads/all', icon: DownloadLibraryIcon, labelKey: 'gitquickly.nav.downloads', fallback: '下载', end: false },
  { to: '/github', icon: GithubAccelIcon, labelKey: 'gitquickly.nav.github', fallback: 'GitHub 加速' },
] as const

export function GitQuicklySidebar(props: React.ComponentProps<typeof Sidebar>) {
  const { t } = useTranslation()
  const label = (key: string, fallback: string) => {
    const value = t(key, { defaultValue: fallback })
    return value === key || value.includes('.title') ? fallback : value
  }

  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader className="h-12 justify-center px-3">
        <div className="flex items-center gap-2 text-sidebar-foreground">
          <GitQuicklyLogo />
          <span className="truncate text-sm font-semibold tracking-tight group-data-[collapsible=icon]:hidden">
            GitQuickly
          </span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV.map((item) => {
                const Icon = item.icon
                return (
                  <SidebarMenuItem key={item.to}>
                    <NavLink to={item.to} end={'end' in item ? item.end : undefined}>
                      {({ isActive }) => (
                        <SidebarMenuButton render={<span />} isActive={isActive} tooltip={label(item.labelKey, item.fallback)}>
                          <Icon />
                          <span className="select-none">{label(item.labelKey, item.fallback)}</span>
                        </SidebarMenuButton>
                      )}
                    </NavLink>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <NavLink to="/settings">
              {({ isActive }) => (
                <SidebarMenuButton render={<span />} isActive={isActive} tooltip={label('gitquickly.nav.settings', '设置')}>
                  <SettingsIcon />
                  <span className="select-none">{label('gitquickly.nav.settings', '设置')}</span>
                </SidebarMenuButton>
              )}
            </NavLink>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
