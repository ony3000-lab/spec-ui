import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { compile, resolveTheme, type Theme } from '../../packages/compiler/src/index.ts'
import tailwind from '../../packages/generator-tailwind/src/index.ts'
import { namespaces, mapTheme } from '../../packages/generator-tailwind/src/mapping.ts'

const loadPreset = (code: string) => runInNewContext(code + '\nmodule.exports', { module: {} })

test('Tailwind maps the complete theme and preserves semantic aliases', () => {
  const { theme } = compile('specs')
  const entries = mapTheme(theme)
  assert.deepEqual(
    entries.map((e) => e.source),
    Object.keys(theme.tokens).sort(),
  )
  const byKey = Object.fromEntries(
    entries.map(({ source, section, name, value }) => [source, [section, name, value]]),
  )
  const examples = {
    'color.teal': ['colors', 'sui-teal'],
    'color.tealDark': ['colors', 'sui-teal-dark'],
    'action.primary': ['colors', 'sui-action-primary'],
    'action.labelPressed': ['colors', 'sui-action-label-pressed'],
    'focus.ring': ['colors', 'sui-focus-ring'],
    'icon.color.muted': ['colors', 'sui-icon-color-muted'],
    'spacing.sm': ['spacing', 'sui-sm'],
    'spacing.md': ['spacing', 'sui-md'],
    'control.md': ['spacing', 'sui-control-md'],
    'switch.width': ['spacing', 'sui-switch-width'],
    'radius.md': ['borderRadius', 'sui-md'],
    'radius.round': ['borderRadius', 'sui-round'],
    'font.size.base': ['fontSize', 'sui-base'],
    'font.lineHeight.base': ['lineHeight', 'sui-base'],
    'font.weight.regular': ['fontWeight', 'sui-regular'],
    'font.weight.medium': ['fontWeight', 'sui-medium'],
    'font.weight.semibold': ['fontWeight', 'sui-semibold'],
    'font.weight.bold': ['fontWeight', 'sui-bold'],
    'action.labelWeight': ['fontWeight', 'sui-action-label-weight'],
    'heading.weight': ['fontWeight', 'sui-heading-weight'],
    'opacity.disabled': ['opacity', 'sui-disabled'],
  }
  for (const [source, expected] of Object.entries(examples))
    assert.deepEqual(byKey[source].slice(0, 2), expected)
  for (const { source, value } of entries) {
    const token = theme.tokens[source]
    assert.equal(
      value,
      ['dimension', 'fontSize', 'lineHeight', 'letterSpacing'].includes(token.type)
        ? token.value + 'px'
        : String(token.value),
    )
  }
  const tokens: Theme['tokens'] = {
    'color.main': { type: 'color', value: '#123456' },
    'action.save': { type: 'color', value: '$tokens.color.main' },
    'spacing.xs': { type: 'dimension', value: 0.5 },
    'opacity.noFill': { type: 'opacity', value: 0 },
  }
  const sample = mapTheme(resolveTheme({ ...theme, tokens }))
  assert.deepEqual(
    sample.map((e) => [e.name, e.value]),
    [
      ['sui-action-save', '#123456'],
      ['sui-main', '#123456'],
      ['sui-no-fill', '0'],
      ['sui-xs', '0.5px'],
    ],
  )
})

test('Tailwind rejects duplicate utilities after namespace, case and path conversion', () => {
  function check(first: string, second: string, utility: string) {
    const color = { type: 'color', value: '#102030' } as const
    const theme: Theme = {
      version: 1,
      name: 'test',
      tokens: {
        [first]: color,
        [second]: second === 'font.size.base' ? { type: 'fontSize', value: 14 } : color,
      },
    }
    assert.throws(
      () => mapTheme(theme),
      (error: Error) => [first, second, utility].every((s) => error.message.includes(s)),
    )
  }
  check('action.labelPressed', 'action.label.pressed', 'text-sui-action-label-pressed')
  check('color.teal', 'teal', 'text-sui-teal')
  check('color.base', 'font.size.base', 'text-sui-base')
  const weight = { type: 'fontWeight', value: 600 } as const
  assert.throws(
    () =>
      mapTheme({ version: 1, name: 'test', tokens: { 'font.weight.bold': weight, bold: weight } }),
    /font-sui-bold.*bold, font\.weight\.bold/,
  )
})

test('all Tailwind entry points carry every token with stable, dependency-free output', () => {
  const ir = compile('specs')
  const files = tailwind.generate(ir)
  const tokens = Object.fromEntries(Object.entries(ir.theme.tokens).reverse())
  assert.deepEqual(files, tailwind.generate({ ...ir, theme: { ...ir.theme, tokens } }))
  const config = loadPreset(files['v3.cjs'])
  assert.deepEqual(Object.keys(config), ['theme', 'plugins'])
  assert.deepEqual(Object.keys(config.theme), ['extend'])
  const theme = config.theme.extend
  assert.deepEqual(Object.keys(theme).sort(), Object.keys(namespaces).sort())
  const css = files['v4.css']
  assert.match(css, /@theme inline \{/)
  assert.doesNotMatch(css, /initial|@import/)
  for (const { section, name, value, source } of mapTheme(ir.theme)) {
    assert.equal(theme[section][name], value)
    if (section === 'colors') {
      assert.equal(
        theme.colors[name.replace('sui-', 'sui-dark-')],
        (ir.themes.dark ?? ir.theme).tokens[source].value,
      )
    }
    const expected = section === 'colors' ? `var(--sui-${source.replaceAll('.', '-')})` : value
    assert(css.includes(`--${namespaces[section]}-${name}: ${expected};`))
    assert(files['v3-web.d.cts'].includes(JSON.stringify(name)))
    assert(files['v3.d.cts'].includes(JSON.stringify(name)))
  }
  assert.doesNotMatch(JSON.stringify(files), /@spec-ui|\$tokens\.|require\(/)
})

test('typography utilities are sorted, name-safe and omit weights', () => {
  const ir = compile('specs')
  const output = tailwind.generate(ir)
  const reversed = Object.fromEntries(Object.entries(ir.typography).reverse())
  assert.deepEqual(tailwind.generate({ ...ir, typography: reversed }), output)
  for (const file of ['v3.cjs', 'v3-web.cjs']) {
    const classes: Record<string, object> = {}
    for (const plugin of loadPreset(output[file]).plugins)
      plugin({
        addBase: () => {},
        addComponents: (rules: object) => Object.assign(classes, rules),
      })
    for (const [key, style] of Object.entries(ir.typography)) {
      assert.deepEqual(
        { ...classes['.typo-sui-' + key] },
        {
          fontSize: style.fontSize + 'px',
          lineHeight: style.lineHeight + 'px',
          letterSpacing: style.letterSpacing + 'px',
        },
      )
      assert(output['v4.css'].includes('@utility typo-sui-' + key + ' {'))
    }
  }
  const duplicate = {
    ...ir,
    typography: { bodySM: ir.typography.body, bodySm: ir.typography.label },
  }
  for (const check of [tailwind.validate, tailwind.generate])
    assert.throws(() => check(duplicate), /typo-sui-body-sm.*bodySM, bodySm/)
})

test('NativeWind aliases retain light colors without dark.yaml and reject collisions', () => {
  const ir = compile('specs')
  const { ['v3.cjs']: source } = tailwind.generate({ ...ir, themes: { light: ir.theme } })
  const { colors } = loadPreset(source).theme.extend
  assert.equal(colors['sui-dark-action-primary'], colors['sui-action-primary'])
  ir.theme.tokens['color.dark.action.primary'] = ir.theme.tokens['action.primary']
  assert.throws(
    () => tailwind.validate(ir),
    /text-sui-dark-action-primary .*action.primary, color.dark.action.primary/,
  )
})
