import { createBrowserRouter, RouterProvider } from 'react-router'
import { createAppRoutes } from './guards/app-routes'

const router = createBrowserRouter(
  createAppRoutes(
    import.meta.glob('../features/*/routes*.{ts,tsx}', { eager: true }),
  ),
)

export function AppRouter() {
  return <RouterProvider router={router} />
}
