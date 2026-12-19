/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const indexHtml = readFileSync('index.html', 'utf8')
const mainTsx = readFileSync('src/main.tsx', 'utf8')
const fontsCss = readFileSync('src/styles/fonts.css', 'utf8')

const FAMILIES = [
  'IBM Plex Sans Arabic',
  'IBM Plex Sans',
  'IBM Plex Mono',
] as const
const WEIGHTS = ['400', '500', '600', '700'] as const

describe('self-hosted IBM Plex fonts (TASK-041, DS-021)', () => {
  it('does not load font stylesheets from an external host', () => {
    expect(indexHtml).not.toMatch(/fonts\.googleapis\.com/i)
    expect(indexHtml).not.toMatch(/fonts\.gstatic\.com/i)
    expect(fontsCss).not.toMatch(/fonts\.googleapis\.com/i)
    expect(fontsCss).not.toMatch(/fonts\.gstatic\.com/i)
  })

  it('declares every approved family and weight from local files', () => {
    const blocks = fontsCss.match(/@font-face\s*\{[^}]*\}/g) ?? []
    for (const family of FAMILIES) {
      for (const weight of WEIGHTS) {
        const match = blocks.find(
          (block) =>
            block.includes(`font-family: '${family}';`) &&
            block.includes(`font-weight: ${weight};`) &&
            /src:\s*url\(['"]?\/fonts\/[^)]+\.woff2['"]?\)/.test(block),
        )
        expect(match, `${family} ${weight}`).toBeDefined()
      }
    }
  })

  it('points every font source at an existing local file', () => {
    const urls = Array.from(
      fontsCss.matchAll(/url\(['"]?(\/fonts\/[^)'"]+\.woff2)['"]?\)/g),
      (match) => match[1],
    )
    expect(urls.length).toBeGreaterThanOrEqual(FAMILIES.length * WEIGHTS.length)
    for (const url of urls) {
      expect(existsSync(`public${url}`), url).toBe(true)
    }
  })

  it('loads the local font faces before the design tokens', () => {
    const fontsImport = mainTsx.indexOf("import './styles/fonts.css'")
    const themeImport = mainTsx.indexOf("import './styles/theme.css'")
    expect(fontsImport).toBeGreaterThanOrEqual(0)
    expect(themeImport).toBeGreaterThan(fontsImport)
  })
})
