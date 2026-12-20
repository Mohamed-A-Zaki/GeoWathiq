import { createBrowserRouter, RouterProvider } from 'react-router'
import { createAppRoutes } from './guards/app-routes'

// Feature route manifests only: `routes*.{ts,tsx}` also matches colocated
// Vitest files such as `routes-form.test.ts` and `routes.test.tsx`; importing
// those into the browser bundle crashes the app, so exclude them at the glob.
const routeModules = import.meta.glob(
  ['../features/*/routes*.{ts,tsx}', '!../features/**/*.test.{ts,tsx}'],
  { eager: true },
)

const router = createBrowserRouter(createAppRoutes(routeModules))

export function AppRouter() {
  return <RouterProvider router={router} />
}
