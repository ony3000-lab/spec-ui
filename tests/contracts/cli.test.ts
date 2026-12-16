import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createInterface } from 'node:readline'
import { spawn, spawnSync } from 'node:child_process'
import { resolve, join } from 'node:path'
import { mkdtempSync, rmSync, cpSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'

function commonTheme(cwd: string) {
  const base = join(cwd, 'specs/tokens/base.yaml')
  return existsSync(base) ? base : join(cwd, 'specs/tokens/light.yaml')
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
  const button = join(cwd, 'packages/react/generated/Button.tsx')
  const stale = join(cwd, 'packages/react/generated/Removed.tsx')
  const source = readFileSync(button, 'utf8')
  writeFileSync(stale, 'old')
  writeFileSync(button, 'changed')
  assert.equal(run('check', '--target', 'react').status, 1)
  assert.equal(readFileSync(button, 'utf8'), 'changed')
  assert.equal(run('generate').status, 0)
  assert.equal(readFileSync(button, 'utf8'), source)
  assert(!existsSync(stale))
  assert.equal(run('check').status, 0)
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
  'targeted watch rebuilds both Tailwind formats after a token change',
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
    let initial = true
    for await (const line of lines) {
      if (!line.startsWith('watch:')) continue
      if (initial) {
        initial = false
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
      return
    }
    assert.fail('watch ended before recompiling')
  },
)
