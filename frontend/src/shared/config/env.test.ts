// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import viteConfig from '../../../vite.config.ts'
import viteConfigSource from '../../../vite.config.ts?raw'

const APPROVED_ENV_NAMES = [
  'VITE_API_BASE_URL',
  'VITE_TILE_URL',
  'VITE_TILE_ATTRIBUTION',
] as const

const FORBIDDEN_BACKEND_SECRET_NAMES = [
  'DATABASE_URL',
  'JWT_SECRET',
  'JWT_REFRESH_SECRET',
  'DB_PASSWORD',
  'SMTP_PASSWORD',
]

const sourceFiles = import.meta.glob<string>(
  ['../../**/*.{ts,tsx}', '!../../**/*.test.{ts,tsx}'],
  { query: '?raw', import: 'default', eager: true },
)

const runtimeSources = Object.entries(sourceFiles).filter(
  ([file]) => !/\.test\.(ts|tsx)$/.test(file),
)

describe('frontend environment configuration', () => {
  it('exposes only the approved non-secret defaults', async ({
    onTestFinished,
  }) => {
    onTestFinished(() => {
      vi.unstubAllEnvs()
      vi.resetModules()
    })
    for (const name of APPROVED_ENV_NAMES) vi.stubEnv(name, undefined)
    vi.resetModules()
    const { env } = await import('./env')
    expect(env).toEqual({
      apiBaseUrl: '/api/v1',
      tileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      tileAttribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    })
    expect(Object.isFrozen(env)).toBe(true)
    expect(Object.keys(env).sort()).toEqual([
      'apiBaseUrl',
      'tileAttribution',
      'tileUrl',
    ])
  })

  it('reads only the three approved VITE_ variables across frontend runtime sources', () => {
    const accessed = new Set<string>()

    for (const [file, source] of runtimeSources) {
      for (const match of source.matchAll(
        /import\.meta\.env\.([A-Za-z0-9_]+)/g,
      )) {
        accessed.add(match[1])
      }

      expect(source, `${file} must not read process.env`).not.toMatch(
        /\bprocess\.env\b/,
      )

      for (const match of source.matchAll(
        /import\.meta\.env(?!\.[A-Za-z0-9_]+)/g,
      )) {
        expect.fail(
          `Dynamic import.meta.env access is not allowed in ${file}: ${match[0]}`,
        )
      }
    }

    expect([...accessed].sort()).toEqual([...APPROVED_ENV_NAMES].sort())
  })

  it('declares only the approved VITE_ keys in the Vite env types', () => {
    const entry = runtimeSources.find(([file]) => file.endsWith('/env.d.ts'))
    expect(entry).toBeDefined()

    const declared = [
      ...entry![1].matchAll(/readonly\s+(VITE_[A-Z0-9_]+)\??:/g),
    ].map((match) => match[1])

    expect(declared.sort()).toEqual([...APPROVED_ENV_NAMES].sort())
  })

  it('keeps the Vite default VITE_ env prefix so backend secrets are never exposed', () => {
    expect(viteConfigSource).not.toMatch(/\benvPrefix\b/)
    expect(viteConfigSource).not.toMatch(/\bloadEnv\b/)

    const combined = runtimeSources.map(([, source]) => source).join('\n')
    for (const secretName of FORBIDDEN_BACKEND_SECRET_NAMES) {
      expect(
        combined,
        `unexpected backend secret reference: ${secretName}`,
      ).not.toContain(secretName)
    }
  })

  it('proxies /api dev requests to the local backend without rewriting the path', () => {
    const apiProxy = viteConfig.server?.proxy?.['/api']
    expect(apiProxy).toMatchObject({
      target: 'http://localhost:3000',
      changeOrigin: true,
    })
    expect(apiProxy).not.toHaveProperty('rewrite')
  })
})
