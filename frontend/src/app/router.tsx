import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import { LoginPage } from '@/features/auth'
import { AppShell } from './layouts/AppShell'
import { ProtectedRoute } from './ProtectedRoute'
import { ChangePasswordPendingPage } from './pages/ChangePasswordPendingPage'
import { HomePage } from './pages/HomePage'
import { UnauthorizedPage } from './pages/UnauthorizedPage'

const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [{ index: true, element: <HomePage /> }],
  },
  {
    path: '/403',
    element: (
      <ProtectedRoute>
        <UnauthorizedPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/change-password',
    element: (
      <ProtectedRoute allowMustChangePassword>
        <ChangePasswordPendingPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
