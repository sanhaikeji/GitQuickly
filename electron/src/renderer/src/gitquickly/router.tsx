import { createHashRouter, Navigate } from 'react-router'
import { GitQuicklyAppLayout } from './GitQuicklyAppLayout'
import { GitQuicklyDownloadsPage } from './GitQuicklyDownloadsPage'
import { GitQuicklyAddPage } from './GitQuicklyAddPage'
import { GitQuicklyGithubPage } from './GitQuicklyGithubPage'
import { GitQuicklySettingsPage } from './GitQuicklySettingsPage'

export const gitQuicklyRouter = createHashRouter([
  {
    path: '/',
    element: <GitQuicklyAppLayout />,
    children: [
      { index: true, element: <Navigate to="/downloads/all" replace /> },
      { path: 'downloads', element: <Navigate to="/downloads/all" replace /> },
      { path: 'downloads/:filter', element: <GitQuicklyDownloadsPage /> },
      { path: 'add', element: <GitQuicklyAddPage /> },
      { path: 'github', element: <GitQuicklyGithubPage /> },
      { path: 'settings', element: <GitQuicklySettingsPage /> },
      { path: 'settings/:cardId', element: <GitQuicklySettingsPage /> },
    ],
  },
])