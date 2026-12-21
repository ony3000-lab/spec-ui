import { compile } from '../../packages/compiler/src/index.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createInterface } from 'node:readline'
import { spawn, spawnSync } from 'node:child_process'
import { resolve, join } from 'node:path'
import {
  readdirSync,
  symlinkSync,
  mkdtempSync,
  rmSync,
  cpSync,
  writeFileSync,
  readFileSync,
  existsSync,
} from 'node:fs'
import { tmpdir } from 'node:os'

function commonTheme(cwd: string) {
  const base = join(cwd, 'specs/tokens/base.yaml')
  return existsSync(base) ? base : join(cwd, 'specs/tokens/light.yaml')
}

function addDark(cwd: string, value: string) {
  const { theme } = compile(join(cwd, 'specs'))
  const tokens = Object.fromEntries(
    Object.entries(theme.tokens).filter(([, token]) => token.type === 'color'),
  )
  tokens['action.primary'] = { type: 'color', value }
  writeFileSync(
    join(cwd, 'specs/tokens/dark.yaml'),
    JSON.stringify({ version: 1, name: 'dark', tokens }),
  )
}

const extraTokens = `
  demo.brand: { type: color, value: '#123456' }
  demo.accent: { type: color, value: $tokens.demo.brand }
`

test('targeted generation, drift detection, cleanup and validation failure', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'spec-ui-cli-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  cpSync('specs', join(cwd, 'specs'), { recursive: true })
  const run = (...args: string[]) =>
    spawnSync(process.execPath, [resolve('packages/cli/src/index.ts'), ...args], {
      cwd,
      encoding: 'utf8',
    })
  const result = run('generate', '--target', 'react')
  assert.equal(result.status, 0, result.stderr)
  assert(!existsSync(join(cwd, 'packages/react-native/generated')))
  assert(!existsSync(join(cwd, 'packages/tailwind/generated')))
  assert(!existsSync(join(cwd, 'packages/vue/generated')))
  const button = join(cwd, 'packages/react/generated/Button.tsx')
  const stale = join(cwd, 'packages/react/generated/Removed.tsx')
  const source = readFileSync(button, 'utf8')
  writeFileSync(stale, 'old')
  writeFileSync(button, 'changed')
  for (const command of ['validate', 'generate', 'check']) {
    const result = run(command, '--target', 'vue')
    assert.equal(result.status, 0, result.stderr)
  }
  assert(!existsSync(join(cwd, 'packages/react-native/generated')))
  assert(!existsSync(join(cwd, 'packages/tailwind/generated')))
  assert.equal(readFileSync(button, 'utf8'), 'changed')
  const vueButton = join(cwd, 'packages/vue/generated/Button.ts')
  writeFileSync(vueButton, 'changed')
  assert.equal(run('check', '--target', 'vue').status, 1)
  assert.equal(run('check', '--target', 'react').status, 1)
  assert.equal(readFileSync(button, 'utf8'), 'changed')
  assert.equal(run('generate').status, 0)
  assert.equal(readFileSync(button, 'utf8'), source)
  assert(!existsSync(stale))
  assert.equal(run('check').status, 0)
  const sheet = join(cwd, 'packages/react-native/generated/BottomSheet.tsx')
  assert(existsSync(sheet))
  assert(!existsSync(join(cwd, 'packages/react/generated/BottomSheet.tsx')))
  assert(!existsSync(join(cwd, 'packages/react-native/generated/HoverCard.tsx')))
  const config = join(cwd, 'specs/components/switch.yaml')
  const saved = readFileSync(config, 'utf8')
  writeFileSync(config, saved + '\nplatforms: [native]\n')
  assert.equal(run('check', '--target', 'react').status, 1)
  assert.equal(run('generate', '--target', 'react').status, 0)
  assert(!existsSync(join(cwd, 'packages/react/generated/Switch.tsx')))
  assert(existsSync(join(cwd, 'packages/react-native/generated/Switch.tsx')))
  writeFileSync(config, saved)
  assert.equal(run('generate').status, 0)
  const css = join(cwd, 'packages/tailwind/generated/v4.css')
  writeFileSync(css, 'changed')
  assert.equal(run('check', '--target', 'tailwind').status, 1)
  assert.equal(run('generate', '--target', 'tailwind').status, 0)
  assert.equal(run('check', '--target', 'tailwind').status, 0)
  const theme = commonTheme(cwd)
  const original = readFileSync(theme, 'utf8')
  writeFileSync(theme, original + extraTokens)
  assert.equal(run('generate').status, 0)
  for (const path of [
    'react/generated/styles.css',
    'vue/generated/styles.css',
    'react-native/generated/tokens.ts',
    'tailwind/generated/v3.cjs',
    'tailwind/generated/v4.css',
  ]) {
    const file = readFileSync(join(cwd, 'packages', path), 'utf8')
    assert.match(file, /demo[.-]accent['"]?:\s*['"]?#123456/i)
  }
  const previous = readFileSync(css, 'utf8')
  writeFileSync(theme, original + '  color.action.primary: { type: color, value: "#101010" }\n')
  for (const cmd of ['validate', 'generate', 'check']) {
    const failure = run(cmd)
    assert.equal(failure.status, 1)
    assert.match(
      failure.stderr,
      /collision: text-sui-action-primary \(action.primary, color.action.primary\)/,
    )
  }
  assert.equal(readFileSync(css, 'utf8'), previous)
  writeFileSync(theme, original)
  writeFileSync(join(cwd, 'specs/components/button.yaml'), 'invalid: 1')
  assert.equal(run('generate').status, 1)
  assert.equal(readFileSync(button, 'utf8'), source)
})

test(
  'watch detects token edits and addition, edit and deletion of dark.yaml',
  { timeout: 30000 },
  async (t) => {
    const cwd = mkdtempSync(join(tmpdir(), 'spec-ui-watch-'))
    for (const path of [
      'specs',
      'package.json',
      'pnpm-workspace.yaml',
      'packages/tailwind/package.json',
    ]) {
      cpSync(path, join(cwd, path), { recursive: true })
    }
    const dark = join(cwd, 'specs/tokens/dark.yaml')
    rmSync(dark, { force: true })
    const child = spawn(
      process.execPath,
      [resolve('packages/cli/src/index.ts'), 'watch', '--target', 'tailwind'],
      { cwd, stdio: ['ignore', 'pipe', 'inherit'] },
    )
    t.after(async () => {
      if (child.exitCode === null && child.signalCode === null) {
        const exited = once(child, 'exit')
        child.kill()
        await exited
      }
      rmSync(cwd, { recursive: true, force: true })
    })
    const lines = createInterface({ input: child.stdout })
    const theme = commonTheme(cwd)
    let step = 0
    for await (const line of lines) {
      if (!line.startsWith('watch:')) continue
      if (step++ === 0) {
        writeFileSync(theme, readFileSync(theme, 'utf8') + extraTokens)
        continue
      }
      for (const file of ['v3.cjs', 'v3.d.cts', 'v4.css']) {
        assert.match(
          readFileSync(join(cwd, 'packages/tailwind/dist', file), 'utf8'),
          /sui-demo-accent['"]?:\s*['"]?#123456/i,
        )
      }
      assert(!existsSync(join(cwd, 'packages/react')))
      assert(!existsSync(join(cwd, 'packages/react-native')))
      const css = readFileSync(join(cwd, 'packages/tailwind/dist/v4.css'), 'utf8')
      const preset = readFileSync(join(cwd, 'packages/tailwind/dist/v3.cjs'), 'utf8')
      const themes = JSON.parse(readFileSync(join(cwd, 'generated/themes.json'), 'utf8'))
      if (step === 2) {
        addDark(cwd, '#112233')
        continue
      }
      if (step === 3 || step === 4) {
        const expected = step === 3 ? '#112233' : '#334455'
        assert.equal(themes.dark['action.primary'], expected)
        assert(css.includes(expected) && preset.includes(expected))
        if (step === 3) addDark(cwd, '#334455')
        else rmSync(dark)
        continue
      }
      assert.deepEqual(Object.keys(themes), ['light'])
      assert.doesNotMatch(css + preset, /#112233|#334455|prefers-color-scheme/)
      return
    }
    assert.fail('watch ended before recompiling')
  },
)

test(
  'watch --target vue compiles a new YAML control and prunes it from source, types and dist',
  { timeout: 30000 },
  async (t) => {
    const cwd = mkdtempSync(join(tmpdir(), 'spec-ui-vue-watch-'))
    for (const path of [
      'specs',
      'package.json',
      'pnpm-workspace.yaml',
      'packages/vue/package.json',
      'packages/vue/tsconfig.json',
    ]) {
      cpSync(path, join(cwd, path), { recursive: true })
    }
    const dir = join(cwd, 'packages/vue')
    symlinkSync(resolve('node_modules'), join(cwd, 'node_modules'), 'dir')
    symlinkSync(resolve('packages/vue/node_modules'), join(dir, 'node_modules'), 'dir')
    const spec = join(cwd, 'specs/components/notice.yaml')
    const child = spawn(
      process.execPath,
      [resolve('packages/cli/src/index.ts'), 'watch', '--target', 'vue'],
      { cwd, stdio: ['ignore', 'pipe', 'inherit'] },
    )
    t.after(async () => {
      if (child.exitCode === null && child.signalCode === null) {
        const exit = once(child, 'exit')
        child.kill()
        await exit
      }
      rmSync(cwd, { force: true, recursive: true })
    })
    let step = 0
    for await (const line of createInterface({ input: child.stdout })) {
      if (!line.startsWith('watch:')) continue
      for (const name of ['react', 'react-native', 'tailwind'])
        assert(!existsSync(join(cwd, 'packages', name)))
      const exists = step === 1
      for (const path of [
        'generated/Notice.ts',
        'dist/Notice.js',
        'dist/Notice.d.ts',
        '../../generated/Notice.md',
      ])
        assert.equal(existsSync(join(dir, path)), exists, path)
      for (const path of [
        'generated/index.ts',
        'dist/index.js',
        'dist/index.d.ts',
        'dist/styles.css',
      ])
        assert.equal(readFileSync(join(dir, path), 'utf8').includes('Notice'), exists, path)
      if (step === 0)
        writeFileSync(
          spec,
          `
version: 1
name: Notice
platforms: [web]
props:
  title: {type: string, required: true}
  blocked: {type: boolean, default: false}
behavior: {type: action, emit: confirm, disabled: $props.blocked}
events: {confirm: {payload: void}}
accessibility: {role: button, label: $props.title}
structure:
  type: Action
  id: frame
  children:
    - type: Box
      id: content
      children:
        - {type: Text, id: title, content: $props.title, styles: {typography: $typography.label}}
examples:
  - {name: 기본, props: {title: 확인}}
`,
        )
      else if (step === 1) {
        assert.match(readFileSync(join(dir, 'dist/Notice.d.ts'), 'utf8'), /onConfirm/)
        rmSync(spec)
      } else return
      step++
    }
    assert.fail('watch ended before pruning Vue outputs')
  },
)

test('legacy light.yaml alone supports all targets and malformed palettes fail before writing', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'spec-ui-legacy-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const dir = join(cwd, 'specs')
  cpSync('specs', dir, { recursive: true })
  const { theme } = compile(dir)
  const run = (cmd: string) =>
    spawnSync(process.execPath, [resolve('packages/cli/src/index.ts'), cmd], {
      cwd,
      encoding: 'utf8',
    })
  const path = (name: string) => join(dir, 'tokens', name + '.yaml')
  rmSync(path('dark'), { force: true })
  rmSync(path('light'))
  assert.match(run('validate').stderr, /light.yaml/)
  rmSync(path('base'), { force: true })
  writeFileSync(path('light'), JSON.stringify(theme))
  for (const cmd of ['validate', 'generate', 'check']) {
    const result = run(cmd)
    assert.equal(result.status, 0, result.stderr)
  }
  for (const file of [
    'react/generated/styles.css',
    'vue/generated/styles.css',
    'tailwind/generated/v4.css',
    'tailwind/generated/v3-web.cjs',
  ]) {
    assert.doesNotMatch(readFileSync(join(cwd, 'packages', file), 'utf8'), /prefers-color-scheme/)
  }
  // A round trip must remove every dark value and restore the exact light-only tree.
  const outputs = () =>
    Object.fromEntries(
      [
        'generated',
        'packages/react/generated',
        'packages/vue/generated',
        'packages/react-native/generated',
        'packages/tailwind/generated',
      ].flatMap((dir) =>
        readdirSync(join(cwd, dir)).map((file) => [
          join(dir, file),
          readFileSync(join(cwd, dir, file), 'utf8'),
        ]),
      ),
    )
  const light = outputs()
  addDark(cwd, '#112233')
  assert.equal(run('generate').status, 0)
  const both = outputs()
  for (const file of [
    'react/generated/styles.css',
    'vue/generated/styles.css',
    'react-native/generated/tokens.ts',
    'tailwind/generated/v4.css',
  ]) {
    assert.match(both[join('packages', file)], /#112233/)
  }
  assert.equal(both['generated/tokens.json'], light['generated/tokens.json'])
  writeFileSync(path('dark'), 'version: invalid')
  const result = run('generate')
  assert.equal(result.status, 1)
  assert.match(result.stderr, /dark.yaml/)
  assert.deepEqual(outputs(), both)
  rmSync(path('dark'))
  assert.equal(run('generate').status, 0)
  assert.deepEqual(outputs(), light)
})
