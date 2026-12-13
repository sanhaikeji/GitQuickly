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
  { to: '/downloads/all', icon: DownloadLibraryIcon, labelKey: 'gitquickly.nav.downloads', end: false },
  { to: '/github', icon: GithubAccelIcon, labelKey: 'gitquickly.nav.github' },
] as const

export function GitQuicklySidebar(props: React.ComponentProps<typeof Sidebar>) {
  const { t } = useTranslation()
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
                        <SidebarMenuButton render={<span />} isActive={isActive} tooltip={t(item.labelKey)}>
                          <Icon />
                          <span className="select-none">{t(item.labelKey)}</span>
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
                <SidebarMenuButton render={<span />} isActive={isActive} tooltip={t('gitquickly.nav.settings')}>
                  <SettingsIcon />
                  <span className="select-none">{t('gitquickly.nav.settings')}</span>
                </SidebarMenuButton>
              )}
            </NavLink>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}