import { AnimatePresence, motion } from 'framer-motion'
import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AppSidebar } from '../components/AppSidebar'
import { WindowChrome } from '../components/WindowChrome'

export function AppLayout() {
  const location = useLocation()

  useEffect(() => {
    document.documentElement.classList.add('dark')
    void window.gitQuickly.getSettings().then((s) => {
      document.documentElement.dataset.sidebarColor = s.sidebarColor
    })
  }, [])

  return (
    <div className="app-shell motrix-layout">
      <AppSidebar />
      <section className="main-inset">
        <WindowChrome />
        <div className="page-outlet">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              className="page"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </div>
      </section>
    </div>
  )
}