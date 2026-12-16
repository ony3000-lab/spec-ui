import assert from 'node:assert/strict'
import { transformFileSync, traverse } from '@babel/core'
import tokens from '../../generated/tokens.json' with { type: 'json' }

// NativeWind v2 scans the file named in the Babel transform and emits a style registry.
const { ast, code } = transformFileSync('App.jsx', {
  plugins: ['nativewind/babel'],
  ast: true,
  babelrc: false,
  configFile: false,
  parserOpts: { plugins: ['jsx'] },
})
assert.match(code, /StyledComponent/)
let styles
traverse(ast, {
  CallExpression(path) {
    if (!path.get('callee').matchesPattern('_NativeWindStyleSheet.create')) return
    const registry = path.get('arguments.0').evaluate()
    assert(registry.confident)
    styles = registry.value.styles
  },
})
assert(styles, 'NativeWind did not emit a style registry')
const checks = [
  ['bg-sui-action-primary', 'backgroundColor', tokens['action.primary']],
  ['text-sui-action-label', 'color', tokens['action.label']],
  ['rounded-sui-md', 'borderTopLeftRadius', tokens['radius.md']],
  ['p-sui-md', 'paddingLeft', tokens['spacing.md']],
  ['h-sui-control-md', 'height', tokens['control.md']],
  ['w-sui-switch-width', 'width', tokens['switch.width']],
  ['opacity-sui-disabled', 'opacity', tokens['opacity.disabled']],
  ['text-sui-base', 'fontSize', tokens['text.size']],
  ['leading-sui-base', 'lineHeight', tokens['text.height']],
  ['mt-team', 'marginTop', 7],
  ['mb-4', 'marginBottom', 16],
]
for (const [name, property, expected] of checks) {
  const actual = styles[name]?.[property]
  assert.equal(
    typeof actual === 'string' ? actual.toLowerCase() : actual,
    typeof expected === 'string' ? expected.toLowerCase() : expected,
    name,
  )
}
console.log('NativeWind 2.0.11 + Tailwind 3.3.2:', checks.length, 'native styles passed')
