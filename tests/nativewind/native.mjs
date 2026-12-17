import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { entry, fixture, transform } from './transform.mjs'
import { transformFileSync, traverse } from '@babel/core'
import typography from '../../generated/typography.json' with { type: 'json' }
import themes from '../../generated/themes.json' with { type: 'json' }

const tokens = themes.light
const dark = themes.dark ?? tokens
// NativeWind v2 scans the file named in the Babel transform and emits a style registry.
const { ast, code } = transformFileSync('App.jsx', {
  plugins: ['nativewind/babel'],
  ast: true,
  babelrc: false,
  configFile: false,
  parserOpts: { plugins: ['jsx'] },
})
assert.match(code, /StyledComponent/)
let styles, masks, topics
traverse(ast, {
  CallExpression(path) {
    if (!path.get('callee').matchesPattern('_NativeWindStyleSheet.create')) return
    const registry = path.get('arguments.0').evaluate()
    assert(registry.confident)
    ;({ styles, masks, topics } = registry.value)
  },
})
assert(styles, 'NativeWind did not emit a style registry')
for (const [name, style] of Object.entries(typography)) {
  assert.deepEqual(styles['typo-sui-' + name], style, name)
}
const checks = [
  ...['tight', 'normal', 'wide'].map((name) => [
    'tracking-sui-' + name,
    'letterSpacing',
    tokens['font.letterSpacing.' + name],
  ]),
  ['dark:bg-sui-dark-action-primary', 'backgroundColor', dark['action.primary']],
  ['dark:text-sui-dark-action-label', 'color', dark['action.label']],
  ['bg-sui-action-primary', 'backgroundColor', tokens['action.primary']],
  ['text-sui-action-label', 'color', tokens['action.label']],
  ['rounded-sui-md', 'borderTopLeftRadius', tokens['radius.md']],
  ['p-sui-md', 'paddingLeft', tokens['spacing.md']],
  ['h-sui-control-md', 'height', tokens['control.md']],
  ['w-sui-switch-width', 'width', tokens['switch.width']],
  ['opacity-sui-disabled', 'opacity', tokens['opacity.disabled']],
  ['text-sui-base', 'fontSize', tokens['font.size.base']],
  ['leading-sui-base', 'lineHeight', tokens['font.lineHeight.base']],
  ['font-sui-regular', 'fontWeight', String(tokens['font.weight.regular'])],
  ['font-sui-medium', 'fontWeight', String(tokens['font.weight.medium'])],
  ['font-sui-semibold', 'fontWeight', String(tokens['font.weight.semibold'])],
  ['font-sui-bold', 'fontWeight', String(tokens['font.weight.bold'])],
  ['font-sui-heading-weight', 'fontWeight', String(tokens['heading.weight'])],
  ['font-sui-action-label-weight', 'fontWeight', String(tokens['action.labelWeight'])],
  ['font-semibold', 'fontWeight', '600'],
  ['mt-team', 'marginTop', 7],
  ['mb-4', 'marginBottom', 16],
]
for (const [name, property, expected] of checks) {
  if (name.startsWith('dark:')) {
    assert.deepEqual(topics[name], ['colorScheme'])
    assert(masks[name] > 0)
  }
  const actual = styles[name]?.[property]
  assert.equal(
    typeof actual === 'string' ? actual.toLowerCase() : actual,
    typeof expected === 'string' ? expected.toLowerCase() : expected,
    name,
  )
}
console.log('NativeWind 2.0.11 + Tailwind 3.3.2:', checks.length, 'native styles passed')

// NativeWind v2 treats linked workspace files and installed modules differently.
// A style registry alone does not mean the imported Text receives those styles.
const wrapped = /<\w*StyledComponent\b[^>]*component=\{Text\}/
assert.doesNotMatch(transform(fixture, [fixture]), wrapped)
assert.match(transform(), wrapped)

const dir = mkdtempSync(join(realpathSync(tmpdir()), 'spec-ui-nativewind-'))
try {
  const file = join(dir, 'External.jsx')
  const installed = join(dir, 'node_modules/@spec-ui/react-native')
  cpSync(fixture, file)
  cpSync(entry, join(installed, 'index.js'))
  assert.equal(createRequire(file).resolve('@spec-ui/react-native'), join(installed, 'index.js'))
  assert.doesNotMatch(transform(file, [file], false), wrapped)
  assert.match(transform(file, [file]), wrapped)
  console.log('NativeWind v2 workspace and installed component transforms passed')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
