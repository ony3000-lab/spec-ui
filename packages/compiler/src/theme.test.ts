import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveTheme, resolveThemes } from './theme.ts'
import type { Theme, Token } from './types.ts'

test('typography lengths are finite, typed and shared, including negative tracking', () => {
  const sample = (type: Token['type'], value: Token['value']): Theme => ({
    name: 'light',
    version: 1,
    tokens: { source: { type, value }, alias: { type, value: '$tokens.source' } },
  })
  for (const type of ['fontSize', 'lineHeight', 'letterSpacing'] as const) {
    const theme = sample(type, 12.5)
    assert.equal(resolveTheme(theme).tokens.alias.value, 12.5)
    for (const value of [
      NaN,
      Infinity,
      -Infinity,
      '12px',
      ...(type === 'letterSpacing' ? [] : [0, -1]),
    ]) {
      assert.throws(() => resolveTheme(sample(type, value)), /invalid/)
    }
    theme.tokens.alias.type = 'dimension'
    assert.throws(() => resolveTheme(theme), /incompatible alias/)
    assert.throws(
      () => resolveThemes({ light: sample(type, 12), dark: { ...sample(type, 14), name: 'dark' } }),
      /shared/,
    )
  }
  for (const value of [0, -0.4, 0.4]) {
    assert.equal(resolveTheme(sample('letterSpacing', value)).tokens.alias.value, value)
  }
  assert.throws(() => resolveTheme(sample('dimension', -0.4)), /invalid/)
})

test('typography is owned by the shared theme or a standalone light theme', () => {
  const light: Theme = { version: 1, name: 'light', tokens: {} }
  const dark = { ...light, name: 'dark' }
  const base = { ...light, name: 'base', typography: {} }
  assert.throws(
    () => resolveThemes({ base, light: { ...light, typography: {} } }),
    /light.yaml: typography must be shared/,
  )
  assert.throws(
    () => resolveThemes({ light, dark: { ...dark, typography: {} } }),
    /dark.yaml: typography must be shared/,
  )
  const resolved = resolveThemes({ base, light, dark })
  assert.equal(resolved.dark?.typography, base.typography)
  assert.equal(resolved.light.typography, base.typography)
})

test('font weights are shared, discrete numeric values with typed aliases', () => {
  const weight = (value: Token['value']): Token => ({ type: 'fontWeight', value })
  const theme: Theme = {
    version: 1,
    name: 'light',
    tokens: {
      body: weight(400),
      label: weight('$tokens.body'),
      title: weight('$tokens.label'),
    },
  }
  for (const value of [400, 500, 600, 700]) {
    theme.tokens.body = weight(value)
    const { light, dark } = resolveThemes({
      light: theme,
      dark: { ...theme, name: 'dark', tokens: {} },
    })
    assert.deepEqual(light.tokens.title, weight(value))
    assert.deepEqual(dark?.tokens.title, weight(value))
  }
  for (const value of [0, 300, 450, 600.5, 800, '600', '#112233']) {
    theme.tokens.body = weight(value)
    assert.throws(() => resolveTheme(theme), /body: invalid fontWeight/)
  }
  theme.tokens.body = { type: 'dimension', value: 400 }
  assert.throws(() => resolveTheme(theme), /incompatible alias/)
  theme.tokens.body = weight('$tokens.title')
  assert.throws(() => resolveTheme(theme), /Circular token/)
  theme.tokens.body = weight('$tokens.unknown')
  assert.throws(() => resolveTheme(theme), /Unknown token/)
})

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
  const change = (key: string, type: Token['type'], value: string | number) => () =>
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
  assert.throws(change('weight', 'fontWeight', 600), /shared/)
  assert.throws(
    () =>
      resolveThemes({
        light: { ...light, tokens: { ...light.tokens, another: light.tokens.ink } },
        dark,
      }),
    /another/,
  )
})
