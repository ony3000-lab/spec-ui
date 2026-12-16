import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, cpSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { compile, validateComponent } from '../../packages/compiler/src/index.ts'
import web from '../../packages/generator-react/src/index.ts'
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
  writeFileSync(join(dir, 'tokens', 'light.yaml'), JSON.stringify(theme))
  const ir = compile(dir)
  for (const generator of [web, native]) {
    const files: Record<string, string> = generator.generate(ir)
    assert.deepEqual(generator.generate(compile(dir)), files)
    assert.match(files['index.ts'], /SendProps/)
    assert.match(files['Send.tsx'], /props.onSubmit/)
    assert.match(files['Send.tsx'], /props.title/)
    assert.match(JSON.stringify(files), /#123456/)
    assert.doesNotMatch(
      JSON.stringify(files),
      generator === web ? /@limonify|react-native/ : /@base-ui|react-dom/,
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
