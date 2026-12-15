import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { resolve, join } from 'node:path'
import { mkdtempSync, rmSync, cpSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'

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
  writeFileSync(join(cwd, 'specs/components/button.yaml'), 'invalid: 1')
  assert.equal(run('generate').status, 1)
  assert.equal(readFileSync(button, 'utf8'), source)
})
