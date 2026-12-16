import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { bootstrapRendererLocale } from '@renderer/lib/bootstrap-locale'
import { applyRendererLocale } from '@renderer/lib/i18n'
import { transport } from '@renderer/lib/transport'
import '@renderer/lib/i18n'
import './gitquickly-i18n'
import '../styles/globals.css'
import { agentLog } from '../debug-agent-log'
import { gitQuicklyRouter } from './router'

// #region agent log
agentLog('bootstrap.tsx:boot', 'bootstrap module evaluated', {
  hasGq: typeof window.gitQuickly,
  hasMotrix: typeof window.motrix,
  href: location.href,
}, 'B', 'post-fix-react')
window.addEventListener('error', (e) => {
  agentLog('bootstrap.tsx:error', 'window error', {
    message: e.message,
    filename: e.filename,
    lineno: e.lineno,
  }, 'A')
})
window.addEventListener('unhandledrejection', (e) => {
  agentLog('bootstrap.tsx:rejection', 'unhandled rejection', {
    reason: String(e.reason),
  }, 'A')
})
// #endregion

document.documentElement.classList.add(`platform-${transport.platform}`)
document.documentElement.classList.add('window-main')
document.documentElement.classList.remove('dark')
document.documentElement.classList.add('light')
document.documentElement.style.colorScheme = 'light'
document.documentElement.dataset.sidebarColor = 'gray'
void bootstrapRendererLocale('main').then(async (locale) => {
  const { applyGitQuicklyI18n } = await import('./gitquickly-i18n')
  if (locale === 'en-US' && !window.motrix) {
    await applyRendererLocale('zh-CN')
    applyGitQuicklyI18n('zh-CN')
    return
  }
  applyGitQuicklyI18n(locale)
})

const rootEl = document.getElementById('root')
// #region agent log
agentLog('bootstrap.tsx:root', 'before createRoot', { hasRoot: Boolean(rootEl) }, 'C')
// #endregion

createRoot(rootEl!).render(
  <StrictMode>
    <RouterProvider router={gitQuicklyRouter} />
  </StrictMode>,
)

// #region agent log
agentLog('bootstrap.tsx:render', 'createRoot.render called', {}, 'C')
// #endregion