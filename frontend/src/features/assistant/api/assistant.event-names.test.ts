/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs'
import ts from 'typescript'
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

const names = new Set<string>(Object.values(ASSISTANT_SSE_EVENTS))

function literalEvents(path: string, source: string) {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest)
  const transport = path.startsWith(FEATURE_ROOT + '/api/')
  const violations: string[] = []

  function visit(node: ts.Node) {
    if (ts.isStringLiteralLike(node) && names.has(node.text)) {
      violations.push(node.getText(file))
    } else {
      ts.forEachChild(node, visit)
    }
  }

  // UI message kinds and alert variants overlap with protocol names.
  // Outside the API, inspect event comparisons and listener registration.
  function visitUi(node: ts.Node) {
    if (
      ts.isBinaryExpression(node) &&
      [node.left, node.right].some(
        (side) => ts.isIdentifier(side) && side.text === 'eventName',
      )
    ) {
      visit(node)
    } else if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      node.expression.name.text === 'addEventListener' &&
      node.arguments[0]
    ) {
      visit(node.arguments[0])
    } else {
      ts.forEachChild(node, visitUi)
    }
  }

  ts.forEachChild(file, transport ? visit : visitUi)
  return violations
}

describe('assistant SSE event-name single source', () => {
  it('uses constants for SSE event names throughout the feature', () => {
    const files = sourceFiles(FEATURE_ROOT).filter(
      (path) => path !== CONSTANTS_MODULE,
    )
    expect(files).toContain(FEATURE_ROOT + '/api/assistant.sse.ts')
    const violations = files.flatMap((path) =>
      literalEvents(path, readFileSync(path, 'utf8')).map(
        (match) => path + ': ' + match,
      ),
    )
    expect(violations).toEqual([])
  })

  it('rejects inline transport names but allows unrelated presentation values', () => {
    const api = FEATURE_ROOT + '/api/assistant.sse.ts'
    expect(literalEvents(api, '/** terminal `done` */')).toEqual([])
    const ui = FEATURE_ROOT + '/components/thread/Thread.tsx'
    expect(
      literalEvents(api, "switch (name) { case 'proposal': break }"),
    ).toEqual(["'proposal'"])
    expect(
      literalEvents(
        api,
        'switch (name) { case ASSISTANT_SSE_EVENTS.PROPOSAL: break }',
      ),
    ).toEqual([])
    expect(literalEvents(ui, "eventName === 'error'")).toHaveLength(1)
    expect(literalEvents(ui, `<Alert variant="error" />`)).toEqual([])
    expect(literalEvents(ui, "switch (kind) { case 'result': break }")).toEqual(
      [],
    )
  })
})
