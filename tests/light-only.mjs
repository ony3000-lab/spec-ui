import { compile, overlayFallbacks } from '../packages/compiler/src/index.ts'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'

// Keep active watch sessions, generated files and tarballs in the source checkout intact.
const cwd = mkdtempSync(join(tmpdir(), 'spec-ui-light-'))
const pnpm = (...args) =>
  execFileSync('pnpm', args, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, CI: '1', EXPO_NO_TELEMETRY: '1' },
  })
try {
  const ignored = new Set([
    'node_modules',
    'dist',
    'generated',
    '.expo',
    'coverage',
    '.test-output',
  ])
  for (const path of [
    'LICENSE',
    'package.json',
    'pnpm-workspace.yaml',
    'pnpm-lock.yaml',
    'tsconfig.json',
    '.npmrc',
    'apps',
    'packages',
    'specs',
    'tests',
  ]) {
    cpSync(path, join(cwd, path), {
      recursive: true,
      filter: (source) =>
        !ignored.has(basename(source)) &&
        source !== join('specs', 'tokens', 'dark.yaml') &&
        source !== join('specs', 'tokens', 'dark.yml'),
    })
  }
  pnpm('install', '--prefer-offline', '--frozen-lockfile', '--reporter=silent')
  pnpm('spec', 'validate')
  pnpm('test')
  assert.deepEqual(
    Object.keys(JSON.parse(readFileSync(join(cwd, 'generated/themes.json'), 'utf8'))),
    ['light'],
  )
  pnpm('--filter', '@spec-ui/playground-react', 'build', '--logLevel', 'error')
  pnpm('--filter', '@spec-ui/playground-vue', 'build')
  pnpm('--filter', '@spec-ui/test-vue', 'test:playground')
  pnpm('--filter', '@spec-ui/playground-native', 'build')
  pnpm('verify:packages')

  // Exercise the pre-theme single file format without adding fallback keys to the token API.
  const { theme, components } = compile(join(cwd, 'specs'))
  // Legacy sheet specifications used built-in weights and declared no weight tokens.
  const { parts, ...sheet } = components.find((component) => component.name === 'BottomSheet')
  for (const part of parts) if (part.styles) delete part.styles.fontWeight
  writeFileSync(join(cwd, 'specs/components/bottom-sheet.yaml'), JSON.stringify(sheet))
  for (const [key, token] of Object.entries(theme.tokens)) {
    if (token.type === 'fontWeight') delete theme.tokens[key]
  }
  for (const key of [...Object.keys(overlayFallbacks), 'surface.canvas']) delete theme.tokens[key]
  rmSync(join(cwd, 'specs/tokens/base.yaml'), { force: true })
  writeFileSync(join(cwd, 'specs/tokens/light.yaml'), JSON.stringify(theme))
  pnpm('build')
  pnpm('spec', 'check')
  const tokens = JSON.parse(readFileSync(join(cwd, 'generated/tokens.json'), 'utf8'))
  assert(!Object.hasOwn(tokens, 'font.weight.bold'))
  for (const key of Object.keys(overlayFallbacks)) assert(!Object.hasOwn(tokens, key))
  pnpm('--filter', '@spec-ui/contracts', '--filter', '@spec-ui/test-vue', 'test')
} finally {
  rmSync(cwd, { recursive: true, force: true })
}
