import assert from 'node:assert/strict'
import { transformFileSync, traverse } from '@babel/core'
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
const checks = [
  ['dark:bg-sui-dark-action-primary', 'backgroundColor', dark['action.primary']],
  ['dark:text-sui-dark-action-label', 'color', dark['action.label']],
  ['bg-sui-action-primary', 'backgroundColor', tokens['action.primary']],
  ['text-sui-action-label', 'color', tokens['action.label']],
  ['rounded-sui-md', 'borderTopLeftRadius', tokens['radius.md']],
  ['p-sui-md', 'paddingLeft', tokens['spacing.md']],
  ['h-sui-control-md', 'height', tokens['control.md']],
  ['w-sui-switch-width', 'width', tokens['switch.width']],
  ['opacity-sui-disabled', 'opacity', tokens['opacity.disabled']],
  ['text-sui-base', 'fontSize', tokens['text.size']],
  ['leading-sui-base', 'lineHeight', tokens['text.height']],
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
