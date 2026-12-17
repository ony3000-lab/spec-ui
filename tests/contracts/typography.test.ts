import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { compile } from '../../packages/compiler/src/index.ts'
import { catalog } from '../../packages/cli/src/catalog.ts'

const body = {
  fontSize: '$tokens.size',
  lineHeight: '$tokens.height',
  letterSpacing: '$tokens.tracking',
}

function fixture(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'spec-ui-typography-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  cpSync('specs/schemas', join(root, 'schemas'), { recursive: true })
  cpSync('tests/contracts/weights', root, { recursive: true })
  const ir = compile(root)
  const { parts, ...button } = ir.components.find((c) => c.name === 'WeightButton')!
  Object.assign(ir.theme.tokens, {
    size: { type: 'fontSize', value: 16 },
    height: { type: 'lineHeight', value: 22 },
    tracking: { type: 'letterSpacing', value: '$tokens.tight' },
    tight: { type: 'letterSpacing', value: -0.4 },
    wide: { type: 'letterSpacing', value: 0.4 },
  })
  const save = (fields: object = body) => {
    writeFileSync(
      join(root, 'tokens/light.yaml'),
      JSON.stringify({ ...ir.theme, typography: { ...ir.theme.typography, body: fields } }),
    )
    writeFileSync(join(root, 'components/weight-button.yaml'), JSON.stringify(button))
    return compile(root)
  }
  return { save, button }
}

test('single light theme expands type styles per rule and exports only the three resolved lengths', (t) => {
  const { save, button } = fixture(t)
  button.structure.children![0].styles = {
    letterSpacing: '$tokens.wide',
    typography: '$typography.body',
  }
  button.variants!.size.sm.label = {
    typography: '$typography.body',
    fontWeight: '$tokens.action.labelWeight',
  }
  button.states!.pressed!.label = {
    typography: '$typography.body',
    fontWeight: '$tokens.heading.weight',
  }
  const ir = save()
  const c = ir.components.find((c) => c.name === button.name)!
  assert.deepEqual(c.parts[1].styles, { ...body, letterSpacing: '$tokens.wide' })
  assert.deepEqual(c.variants!.size.sm.label, { ...body, fontWeight: '$tokens.action.labelWeight' })
  assert.deepEqual(c.states!.pressed!.label, { ...body, fontWeight: '$tokens.heading.weight' })
  assert.deepEqual(JSON.parse(catalog(ir)['typography.json']).body, {
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.4,
  })
})

test('typography checks all definitions, references and targets before generation', (t) => {
  const { save, button } = fixture(t)
  for (const patch of [
    { lineHeight: undefined },
    { fontWeight: '$tokens.strong' },
    { extra: '$tokens.size' },
    { fontSize: 16 },
    { fontSize: '$tokens.height' },
    { letterSpacing: '$tokens.unknown' },
  ])
    assert.throws(() => save({ ...body, ...patch }), /typography/)
  button.structure.styles = { typography: '$typography.body' }
  assert.throws(() => save(), /requires Text/)
  delete button.structure.styles
  button.structure.children![0].styles = { typography: '$typography.missing' }
  assert.throws(() => save(), /unknown typography/)
})
