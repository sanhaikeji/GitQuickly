import { createHashRouter, Navigate } from 'react-router-dom'
import { AppLayout } from './layouts/AppLayout'
import { AddPage } from './pages/AddPage'
import { MirrorsPage } from './pages/MirrorsPage'
import { SettingsPage } from './pages/SettingsPage'
import { TasksPage } from './pages/TasksPage'

export const router = createHashRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/downloads" replace /> },
      { path: 'downloads', element: <TasksPage /> },
      { path: 'add', element: <AddPage /> },
      { path: 'github', element: <MirrorsPage /> },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
])