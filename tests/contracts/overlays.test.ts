import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compile, validateComponent, type Component } from '../../packages/compiler/src/index.ts'
import { catalog } from '../../packages/cli/src/catalog.ts'
test('preview and sheet declarations enforce structure, bindings and supported targets', () => {
  const ir = compile('specs')
  const docs = catalog(ir)
  for (const [name, platform] of [
    ['HoverCard', 'web'],
    ['BottomSheet', 'native'],
  ]) {
    const c = ir.components.find((item) => item.name === name)!
    assert.deepEqual(c.platforms, [platform])
    assert.match(docs[name + '.md'], /\(open: boolean\)/)
    const invalid = (patch: Partial<Component>, reason: RegExp) =>
      assert.throws(() => validateComponent({ ...c, ...patch }, ir.theme), reason)
    invalid({ platforms: ['web', 'native'] }, /requires only/)
    invalid({ events: { openChange: { payload: 'void' } } }, /openChange/)
    invalid({ props: { ...c.props, children: { type: 'string' } } }, /Content/)
    invalid({ structure: { ...c.structure, children: [] } }, /children/)
    const broken = structuredClone(c.structure)
    broken.children![0].source = '$props.children'
    invalid({ structure: broken }, /source/)
    const example = (props: Record<string, string | boolean | number>) => ({
      examples: [{ name: 'test', props: { ...c.examples[0].props, ...props } }],
    })
    invalid(example({ open: true, defaultOpen: true }), /open or defaultOpen/)
    invalid(example({ children: 1 }), /invalid children/)
    if (platform === 'web') invalid(example({ closeDelay: -1 }), /invalid closeDelay/)
    else {
      const transition = c.props.transition
      assert.equal(transition.default, 'slide')
      assert.deepEqual(transition.values, ['slide', 'fade', 'none'])
      for (const patch of [
        { values: ['slide', 'zoom'] },
        { default: undefined },
        { default: 'zoom' },
      ]) {
        invalid({ props: { ...c.props, transition: { ...transition, ...patch } } }, /transition/)
      }
      invalid(example({ transition: 'zoom' }), /invalid transition/)
      invalid(
        { examples: [{ name: 'no trigger', props: { title: 'Title', children: 'Body' } }] },
        /triggerLabel/,
      )
    }
  }
})
