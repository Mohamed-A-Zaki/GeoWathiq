/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ASSISTANT_SSE_EVENTS } from '../types/assistant.types'

const FEATURE_ROOT = 'src/features/assistant'
const CONSTANTS_MODULE = `${FEATURE_ROOT}/types/assistant.types.ts`

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = `${directory}/${entry.name}`
    if (entry.isDirectory()) {
      return sourceFiles(path)
    }
    if (!/\.(ts|tsx)$/.test(entry.name)) {
      return []
    }
    if (/\.test\.(ts|tsx)$/.test(entry.name)) {
      return []
    }
    return [path]
  })
}

describe('assistant SSE event-name single source', () => {
  it('uses no literal event names outside the constants module in non-test feature code', () => {
    const eventNames = Object.values(ASSISTANT_SSE_EVENTS)
    const literalPattern = new RegExp(
      `(['"])(?:${eventNames.join('|')})\\1`,
      'g',
    )
    const files = sourceFiles(FEATURE_ROOT).filter(
      (path) => path !== CONSTANTS_MODULE,
    )
    expect(files.length).toBeGreaterThan(0)

    const violations = files.flatMap((path) => {
      const content = readFileSync(path, 'utf8')
      return [...content.matchAll(literalPattern)].map(
        (match) => `${path}: ${match[0]}`,
      )
    })

    expect(violations).toEqual([])
  })
})
