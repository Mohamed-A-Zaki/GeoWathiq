import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { useQueryClient } from '@tanstack/react-query'
import './styles/theme.css'
import './styles/globals.css'
import { AppProviders } from './app/providers'
import { apiClient } from './shared/lib/api/client'

export function Placeholder() {
  const queryClient = useQueryClient()

  return (
    <main>
      <h1>GeoWathiq</h1>
      <p>Frontend platform ready.</p>
      <p>API client configured: {apiClient.defaults.baseURL ? 'yes' : 'no'}</p>
      <p>Server-state cache mounted: {queryClient ? 'yes' : 'no'}</p>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders>
      <Placeholder />
    </AppProviders>
  </StrictMode>,
)
