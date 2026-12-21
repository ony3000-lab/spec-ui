import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, cpSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { compile, validateComponent } from '../../packages/compiler/src/index.ts'
import react from '../../packages/generator-react/src/index.ts'
import native from '../../packages/generator-react-native/src/index.ts'

test('bindings, roles, variants, tokens and states are validated before generation', () => {
  const { theme, components, icons } = compile('specs')
  const button = components.find((c) => c.name === 'Button')!
  const changed = (patch: Partial<typeof button>) => () =>
    validateComponent({ ...button, ...patch }, theme, {
      icon: components.find((c) => c.name === 'Icon'),
      icons,
    })
  assert.throws(changed({ accessibility: { role: 'button', label: '$props.disabled' } }), /binding/)
  assert.throws(changed({ states: { checked: {} } }), /Unsupported state/)
  assert.throws(changed({ states: { pressed: { bad: {} } } }), /Unknown part/)
  assert.throws(changed({ variants: { size: { sm: {} } } }), /variants/)
  assert.throws(
    changed({ states: { pressed: { root: { width: '$tokens.action.primary' } } } }),
    /dimension token/,
  )
})

test('fontWeight accepts only weight references on text, including variants and states', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'spec-ui-weight-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  cpSync('specs/schemas', join(dir, 'schemas'), { recursive: true })
  cpSync('tests/contracts/weights', dir, { recursive: true })
  const {
    theme,
    components: [control],
  } = compile(dir)
  const { parts, ...spec } = control
  const path = join(dir, 'components/weight-button.yaml')
  const invalid = (patch: object, reason: RegExp) => {
    writeFileSync(path, JSON.stringify({ ...spec, ...patch }))
    assert.throws(() => compile(dir), reason)
  }
  invalid({ states: { pressed: { label: { fontWeight: 600 } } } }, /fontWeight.*string/)
  invalid({ states: { pressed: { root: { fontWeight: '$tokens.strong' } } } }, /requires Text/)
  invalid(
    { states: { disabled: { label: { fontWeight: '$tokens.missing' } } } },
    /expected fontWeight/,
  )
  const variants = structuredClone(spec.variants!)
  variants.size.sm.label.fontWeight = '$tokens.control.md'
  invalid({ variants }, /expected fontWeight/)
  invalid({ states: { pressed: { label: { fontSize: '$tokens.strong' } } } }, /expected fontSize/)
  writeFileSync(path, JSON.stringify(spec))
  for (const value of [650, '600']) {
    theme.tokens.strong.value = value
    writeFileSync(join(dir, 'tokens/light.yaml'), JSON.stringify(theme))
    assert.throws(() => compile(dir), /light.yaml.*strong/)
  }
})

test('YAML alone adds a composite control and a theme update reaches both outputs', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'spec-ui-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  cpSync('specs', dir, { recursive: true })
  const original = compile(dir)
  const path = join(dir, 'components', 'send.yaml')
  writeFileSync(path, 'name: Send')
  assert.throws(() => compile(dir), /send.yaml/)
  writeFileSync(
    path,
    `version: 1
name: Send
props:
  title: { type: string, required: true }
  locked: { type: boolean, default: false }
events: { submit: { payload: void } }
behavior: { type: action, disabled: $props.locked, emit: submit }
accessibility: { role: button, label: $props.title }
structure:
  id: send
  type: Action
  children:
    - id: group
      type: Box
      children:
        - { id: text, type: Text, content: $props.title }
examples:
  - name: Send
    props: { title: Send }
`,
  )
  const theme = original.theme
  theme.tokens['action.primary'].value = '#123456'
  // This fixture also exercises the original single-file token format.
  for (const file of ['base.yaml', 'dark.yaml']) rmSync(join(dir, 'tokens', file), { force: true })
  writeFileSync(join(dir, 'tokens', 'light.yaml'), JSON.stringify(theme))
  const ir = compile(dir)
  for (const generator of [react, native]) {
    const files: Record<string, string> = generator.generate(ir)
    assert.deepEqual(generator.generate(compile(dir)), files)
    assert.match(files['index.ts'], /SendProps/)
    assert.match(files['Send.tsx'], /props.onSubmit/)
    assert.match(files['Send.tsx'], /props.title/)
    assert.match(JSON.stringify(files), /#123456/)
    assert.doesNotMatch(
      JSON.stringify(files),
      generator === react ? /@limonify|react-native/ : /@base-ui|react-dom/,
    )
  }
})

test('numeric enums preserve literal types and reject strings', () => {
  const { theme, components, icons } = compile('specs')
  const c = components.find((c) => c.name === 'Button')!
  const options = { icon: components.find((c) => c.name === 'Icon'), icons }
  const size = { ...c.props.size, values: [12, 16], default: 16 }
  const spec = {
    ...c,
    props: { ...c.props, size },
    variants: { size: { 12: c.variants!.size.sm, 16: c.variants!.size.md } },
    examples: [{ name: 'ok', props: { label: 'OK', size: 12 } }],
  }
  const ir = validateComponent(spec, theme, options)
  assert.deepEqual(ir.props.size.values, [12, 16])
  assert.throws(
    () =>
      validateComponent(
        { ...spec, examples: [{ name: 'no', props: { label: 'OK', size: '12' } }] },
        theme,
        options,
      ),
    /invalid size/,
  )
  assert.throws(
    () =>
      validateComponent(
        { ...spec, props: { ...spec.props, size: { ...size, values: ['12', 16] } } },
        theme,
        options,
      ),
    /mixed enum/,
  )
})

test('asset references, slot contents, sources and foreground tokens are checked together', () => {
  const { components, theme, icons } = compile('specs')
  const button = components.find((c) => c.name === 'Button')!
  const icon = components.find((c) => c.name === 'Icon')!
  const assets = { icon, icons }
  const changed = (patch: Partial<typeof button>) => () =>
    validateComponent({ ...button, ...patch }, theme, assets)
  const slotted = (props: Record<string, string | number>) =>
    changed({
      examples: [
        { name: 'example', props: { label: 'Save', startIcon: { component: 'Icon', props } } },
      ],
    })
  assert.doesNotThrow(slotted({ name: 'check', size: 16, color: 'inherit' }))
  assert.throws(slotted({}), /missing name/)
  assert.throws(slotted({ name: 'missing-icon' }), /invalid name/)
  for (const size of ['16', 18]) assert.throws(slotted({ name: 'check', size }), /invalid size/)
  assert.throws(slotted({ name: 'check', color: 'red' }), /invalid color/)
  assert.throws(
    changed({ examples: [{ name: 'bad', props: { label: 'Save', startIcon: 'check' } }] }),
    /invalid startIcon/,
  )
  assert.throws(
    changed({
      structure: {
        ...button.structure,
        children: [{ type: 'Slot', id: 'prefix', source: '$props.label' }],
      },
    }),
    /Expected slot binding/,
  )
  assert.throws(
    changed({ props: { ...button.props, extra: { type: 'slot', accepts: 'Icon' } } }),
    /Unbound slot/,
  )
  assert.throws(
    changed({ states: { pressed: { endIcon: { color: '$tokens.spacing.md' } } } }),
    /expected color token/,
  )
  assert.throws(
    () => validateComponent({ ...icon, events: button.events }, theme, assets),
    /Static components/,
  )
  assert.throws(
    () =>
      validateComponent(
        { ...icon, variants: { color: { ...icon.variants!.color, primary: {} } } },
        theme,
        assets,
      ),
    /Missing icon color token/,
  )
})

test('schema rejects unsupported slot components and asset collections', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'spec-ui-slot-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  cpSync('specs', dir, { recursive: true })
  const { components } = compile(dir)
  const { parts, ...button } = components.find((c) => c.name === 'Button')!
  const path = join(dir, 'components', 'button.yaml')
  for (const prop of [
    { type: 'slot', accepts: 'Switch' },
    { type: 'asset', collection: 'photos' },
  ]) {
    writeFileSync(path, JSON.stringify({ ...button, props: { ...button.props, startIcon: prop } }))
    assert.throws(() => compile(dir), /button.yaml:.*(?:accepts|collection)/)
  }
  writeFileSync(
    path,
    JSON.stringify({
      ...button,
      examples: [
        {
          name: 'bad',
          props: { label: 'Save', startIcon: { component: 'Button', props: { label: 'Nested' } } },
        },
      ],
    }),
  )
  assert.throws(() => compile(dir), /startIcon\/component/)
})
