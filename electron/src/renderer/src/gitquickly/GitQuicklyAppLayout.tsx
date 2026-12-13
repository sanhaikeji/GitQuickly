import { LanguageSync } from '@renderer/components/language-sync'
import { RendererToaster } from '@renderer/components/renderer-recovery-notice'
import { GitQuicklyMenuButton } from './GitQuicklyMenuButton'
import { GitQuicklySidebar } from './GitQuicklySidebar'
import { AddTaskTriggerButton } from '@renderer/components/window-chrome/add-task-trigger-button'
import { SidebarTriggerButton } from '@renderer/components/window-chrome/sidebar-trigger-button'
import { WindowChrome } from '@renderer/components/window-chrome/window-chrome'
import { SidebarInset, SidebarProvider } from '@renderer/components/ui/sidebar'
import { TooltipProvider } from '@renderer/components/ui/tooltip'
import { useSidebarColor } from '@renderer/hooks/use-sidebar-color'
import { cn } from '@renderer/lib/utils'
import { electronServices } from '@renderer/platform/electron-services'
import { PlatformServicesProvider } from '@renderer/platform/services'
import { useIpcEvent } from '@renderer/hooks/use-ipc-event'
import { Events } from '@shared/protocol/events'
import { Outlet, useNavigate } from 'react-router'
import { useEffect } from 'react'
import { agentLog } from '../debug-agent-log'

export function GitQuicklyAppLayout() {
  useEffect(() => {
    // #region agent log
    agentLog('GitQuicklyAppLayout.tsx:mount', 'app layout mounted', {}, 'C')
    // #endregion
  }, [])
  useSidebarColor()
  const navigate = useNavigate()

  useIpcEvent(Events.NavigateTo, (...args) => {
    const path = args[0]
    if (typeof path === 'string' && path) navigate(path)
  })

  return (
    <RendererToaster>
    <LanguageSync />
    <TooltipProvider>
      <PlatformServicesProvider services={electronServices}>
        <SidebarProvider className="electron-window-chrome h-svh overflow-hidden bg-sidebar">
          <WindowChrome variant="overlay" leading={<GitQuicklyMenuButton />}>
            <div className="flex items-center gap-1.5">
              <SidebarTriggerButton />
              <AddTaskTriggerButton />
            </div>
          </WindowChrome>
          <GitQuicklySidebar />
          <SidebarInset className="min-h-0 overflow-hidden bg-sidebar-inset m-2 rounded-xl shadow-sm">
            <div className="min-h-0 flex-1 overflow-hidden pt-10">
              <Outlet />
            </div>
          </SidebarInset>
        </SidebarProvider>
      </PlatformServicesProvider>
    </TooltipProvider>
    </RendererToaster>
  )
}