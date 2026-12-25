import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const componentFiles = [
  'conversation-dialogs/RenameConversationDialog.tsx',
  'conversation-dialogs/DeleteConversationDialog.tsx',
  'conversation-list/ConversationList.tsx',
  'conversation-list/ConversationListItem.tsx',
  'conversation-list/ConversationListSheet.tsx',
]

function readComponent(file: string): string {
  return readFileSync(resolve(__dirname, '..', file), 'utf8')
}

describe('assistant conversation components localization and tokens', () => {
  it.each(componentFiles)(
    '%s has no literal user-visible JSX text or literal accessible labels',
    (file) => {
      const source = readComponent(file)

      const literalAttributes = [
        ...source.matchAll(
          /\b(?:aria-label|aria-description|title|placeholder|alt)\s*=\s*["'][^"']+["']/g,
        ),
      ].map((match) => match[0])
      expect(literalAttributes).toEqual([])

      const literalText = [
        ...source.matchAll(/>([^<>{}\n]*[A-Za-z\u0600-\u06FF][^<>{}\n]*)</g),
      ]
        .filter((match) => {
          const start = match.index ?? 0
          return source[start - 1] !== '='
        })
        .map((match) => match[0])
      expect(literalText).toEqual([])
    },
  )

  it.each(componentFiles)(
    '%s uses design tokens instead of raw color values',
    (file) => {
      const source = readComponent(file)
      const rawColors = [
        ...source.matchAll(
          /(?:#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla)\([^)]*\))/g,
        ),
      ].map((match) => match[0])
      expect(rawColors).toEqual([])
    },
  )
})
