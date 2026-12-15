import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveTheme } from './theme.ts'
import type { Theme } from './types.ts'

test('aliases resolve recursively and reject missing or circular references', () => {
  const theme: Theme = {
    version: 1,
    name: 'light',
    tokens: {
      heading: { type: 'color', value: '$tokens.ink' },
      ink: { type: 'color', value: '#111111' },
    },
  }
  assert.equal(resolveTheme(theme).tokens.heading.value, '#111111')
  theme.tokens.ink.value = '$tokens.heading'
  assert.throws(() => resolveTheme(theme), /Circular/)
  theme.tokens.ink.value = '$tokens.nope'
  assert.throws(() => resolveTheme(theme), /Unknown/)
})
