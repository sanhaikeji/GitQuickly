import { onSettingsRefresh } from '@renderer/lib/settings-refresh'
import { useEffect } from 'react'

function applyShell(settings: {
  sidebarColor?: string
  theme?: 'light' | 'dark' | 'system'
}): void {
  const root = document.documentElement
  const color = settings.sidebarColor && settings.sidebarColor !== 'auto' ? settings.sidebarColor : 'gray'
  root.dataset.sidebarColor = color
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const dark = settings.theme === 'dark' || (settings.theme === 'system' && prefersDark)
  root.classList.toggle('dark', dark)
  root.classList.toggle('light', !dark)
  root.style.colorScheme = dark ? 'dark' : 'light'
}

/** 跟随已保存的语言设置之外的外观：浅色默认，侧栏色可在设置里改。 */
export function useSidebarColor() {
  useEffect(() => {
    const read = () => {
      const getSettings = window.gitQuickly?.getSettings
      if (!getSettings) return
      void getSettings().then((settings) => applyShell(settings))
    }
    read()
    return onSettingsRefresh(async () => {
      read()
    })
  }, [])
}
