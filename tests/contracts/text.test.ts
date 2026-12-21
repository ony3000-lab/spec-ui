import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compile, validateComponent, type Component } from '../../packages/compiler/src/index.ts'
import { catalog } from '../../packages/cli/src/catalog.ts'
import react from '../../packages/generator-react/src/index.ts'
import native from '../../packages/generator-react-native/src/index.ts'

test('text binds native content without introducing a control event', () => {
  const ir = compile('specs')
  const c = ir.components.find((component) => component.name === 'Text')!
  assert.deepEqual(c.platforms, ['native'])
  const docs = catalog(ir)
  assert.match(docs['Text.md'], /children \| ReactNode \| 선택/)
  const [example] = JSON.parse(docs['contracts.json']).filter(
    (item: { component: string }) => item.component === 'Text',
  )
  assert.equal(example.label, example.props.children)
  assert.equal(example.behavior, 'text')
  assert(!('callback' in example))
  assert(!Object.hasOwn(react.generate(ir), 'Text.tsx'))
  assert.match(native.generate(ir)['index.ts'], /Text, type TextProps/)
  const invalid = (patch: Partial<Component>, reason: RegExp) =>
    assert.throws(() => validateComponent({ ...c, ...patch }, ir.theme), reason)
  invalid({ platforms: undefined }, /only native/)
  invalid({ platforms: ['web'] }, /only native/)
  invalid({ props: { children: { type: 'string' } } }, /Content/)
  invalid({ structure: { ...c.structure, content: 'literal' } }, /children/)
  invalid({ structure: { ...c.structure, type: 'Box' } }, /children/)
  invalid({ structure: { ...c.structure, children: [c.structure] } }, /content only/)
  invalid({ accessibility: { ...c.accessibility, role: 'button' } }, /accessibility/)
  invalid({ events: { press: { payload: 'void' } } }, /events/)
  invalid({ examples: [{ name: 'number', props: { children: 1 } }] }, /invalid children/)
})
