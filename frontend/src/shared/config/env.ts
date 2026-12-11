const DEFAULT_API_URL = 'http://localhost:3000/api/v1'

function resolveApiUrl(): string {
  const configured = import.meta.env.VITE_API_URL?.trim()

  if (configured) {
    return configured
  }

  if (import.meta.env.PROD) {
    throw new Error(
      'VITE_API_URL is not set. Provide it at build time so production builds can reach the API.',
    )
  }

  return DEFAULT_API_URL
}

export interface AppConfig {
  readonly apiUrl: string
}

export const env: AppConfig = Object.freeze({ apiUrl: resolveApiUrl() })
