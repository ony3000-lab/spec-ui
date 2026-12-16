import web from '../../packages/generator-react/src/index.ts'
import native from '../../packages/generator-react-native/src/index.ts'
import { catalog } from '../../packages/cli/src/catalog.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { compile } from '../../packages/compiler/src/index.ts'

function fixture(t: import('node:test').TestContext) {
  const dir = mkdtempSync(join(tmpdir(), 'spec-ui-platforms-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  cpSync('specs', dir, { recursive: true })
  const { components } = compile(dir)
  function set(name: string, platforms: unknown) {
    const { parts, ...spec } = components.find((c) => c.name === name)!
    writeFileSync(
      join(dir, 'components', name.toLowerCase() + '.yaml'),
      JSON.stringify({ ...spec, platforms }),
    )
  }
  return { dir, set, components }
}

test('platform defaults, explicit lists and Icon dependency coverage', (t) => {
  const { dir, set, components } = fixture(t)
  assert.deepEqual(components.find((c) => c.name === 'Button')!.platforms, ['web', 'native'])
  for (const value of [[], ['web', 'web'], ['react'], ['ios'], 'native']) {
    set('Switch', value)
    assert.throws(() => compile(dir), /switch.yaml:.*platforms/)
  }
  set('Switch', ['web'])
  assert.deepEqual(compile(dir).components.find((c) => c.name === 'Switch')!.platforms, ['web'])
  set('Icon', ['native'])
  assert.throws(() => compile(dir), /Icon is unavailable on web/)
  set('Icon', ['web', 'native'])
  assert.doesNotThrow(() => compile(dir))
})

test('platform filtering covers styles, implementation, exports and contract metadata', (t) => {
  const { dir, set } = fixture(t)
  set('Switch', ['native'])
  const ir = compile(dir)
  assert.doesNotMatch(JSON.stringify(web.generate(ir)), /sui-Switch|SwitchProps|Switch\.tsx/)
  assert(Object.hasOwn(native.generate(ir), 'Switch.tsx'))
  const files = catalog(ir)
  assert.match(files['Switch.md'], /지원 플랫폼 · native/)
  const item = JSON.parse(files['contracts.json']).find(
    (c: { component: string }) => c.component === 'Switch',
  )
  assert.deepEqual(item.platforms, ['native'])
  assert.equal(item.behavior, 'toggle')
  set('Switch', ['web'])
  assert.doesNotMatch(JSON.stringify(native.generate(compile(dir))), /SwitchProps|Switch\.tsx/)
})
