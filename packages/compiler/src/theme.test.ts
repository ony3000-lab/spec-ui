import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveTheme, resolveThemes } from './theme.ts'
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

test('light works alone or with shared tokens, and aliases bind to each palette', () => {
  const base: Theme = {
    version: 1,
    name: 'base',
    tokens: {
      alias: { type: 'color', value: '$tokens.ink' },
      gap: { type: 'dimension', value: 8 },
    },
  }
  const light: Theme = {
    version: 1,
    name: 'light',
    tokens: { ink: { type: 'color', value: '#111111' } },
  }
  const dark: Theme = {
    version: 1,
    name: 'dark',
    tokens: { ink: { type: 'color', value: '#EEEEEE' } },
  }
  assert.deepEqual(Object.keys(resolveThemes({ light })), ['light'])
  assert.equal(resolveThemes({ base, light }).light.tokens.alias.value, '#111111')
  const result = resolveThemes({ base, light, dark })
  assert.equal(result.dark?.tokens.alias.value, '#EEEEEE')
  assert.equal(result.dark?.tokens.gap.value, 8)
  assert.equal(
    resolveThemes({ light: { ...light, tokens: { gap: base.tokens.gap, ...light.tokens } }, dark })
      .dark?.tokens.gap.value,
    8,
  )
  const change =
    (key: string, type: 'color' | 'dimension' | 'opacity', value: string | number) => () =>
      resolveThemes({
        base,
        light,
        dark: { ...dark, tokens: { ...dark.tokens, [key]: { type, value } } },
      })
  assert.throws(change('other', 'color', '#FFFFFF'), /dark.yaml.*other/)
  assert.throws(change('ink', 'color', '$tokens.alias'), /dark.yaml.*Circular/)
  assert.throws(change('ink', 'color', '$tokens.unknown'), /dark.yaml.*Unknown/)
  assert.throws(change('ink', 'color', '$tokens.gap'), /incompatible/)
  assert.throws(change('gap', 'dimension', 4), /shared/)
  assert.throws(change('gap', 'color', '#ffffff'), /incompatible/)
  assert.throws(change('fade', 'opacity', 0.8), /shared/)
  assert.throws(
    () =>
      resolveThemes({
        light: { ...light, tokens: { ...light.tokens, another: light.tokens.ink } },
        dark,
      }),
    /another/,
  )
})
