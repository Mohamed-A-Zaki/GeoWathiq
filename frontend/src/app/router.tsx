import { createBrowserRouter, RouterProvider } from 'react-router'
import { createAppRoutes } from './guards/app-routes'

// Feature route manifests only.
const routeModules = import.meta.glob('../features/*/routes*.{ts,tsx}', {
  eager: true,
})

const router = createBrowserRouter(createAppRoutes(routeModules))

export function AppRouter() {
  return <RouterProvider router={router} />
}
