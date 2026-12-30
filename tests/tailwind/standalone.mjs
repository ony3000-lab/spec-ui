import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import {
  mkdtempSync,
  writeFileSync,
  readFileSync,
  realpathSync,
  readdirSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { checkInstalledVersions, versionPairs } from '../consumer-versions.mjs'
import lib from '../../packages/tailwind/package.json' with { type: 'json' }
import tools from './package.json' with { type: 'json' }
import root from '../../package.json' with { type: 'json' }

const archive = resolve('dist', `spec-ui-tailwind-${lib.version}.tgz`)
const {
  playwright,
  tailwindcss,
  postcss,
  '@tailwindcss/postcss': plugin,
  ...dependencies
} = tools.devDependencies
for (const versions of versionPairs({ tailwindcss, '@tailwindcss/postcss': plugin, postcss })) {
  verify(versions)
}

function verify(versions) {
  const cwd = mkdtempSync(join(tmpdir(), 'spec-ui-tailwind-'))
  const write = (name, source) => writeFileSync(join(cwd, name), source)
  const run = (...args) =>
    execFileSync('pnpm', args, { cwd, stdio: 'inherit', env: { ...process.env, CI: '1' } })
  try {
    write(
      'package.json',
      JSON.stringify({
        name: 'consumer-tailwind',
        private: true,
        devDependencies: {
          ...dependencies,
          ...versions,
          [lib.name]: 'file:' + archive,
          typescript: root.devDependencies.typescript,
        },
      }),
    )
    run('install', '--prefer-offline', '--ignore-scripts', '--reporter=append-only')
    checkInstalledVersions(cwd, {
      ...versions,
      'tailwindcss-v3': '3.4.17',
    })
    const installed = realpathSync(join(cwd, 'node_modules', lib.name))
    assert(installed.startsWith(realpathSync(cwd) + '/'))
    const manifest = JSON.parse(readFileSync(join(installed, 'package.json'), 'utf8'))
    for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies'])
      assert.deepEqual(manifest[field] ?? {}, {})
    assert.deepEqual(readdirSync(installed).sort(), ['dist', 'package.json'])
    assert.deepEqual(readdirSync(join(installed, 'dist')).sort(), [
      'v3-web.cjs',
      'v3-web.d.cts',
      'v3.cjs',
      'v3.d.cts',
      'v4.css',
    ])

    write(
      'tailwind.config.cts',
      `
    import preset = require('@spec-ui/tailwind/v3')
    import web = require('@spec-ui/tailwind/v3-web')
    import type { Config } from 'tailwindcss-v3'
    const webApp = {content: [],presets:[web]} satisfies Config
    const dark: string = preset.theme.extend.colors['sui-dark-action-primary']
    const dynamic: string = web.theme.extend.colors['sui-action-primary']
    const spacing: string = preset.theme.extend.letterSpacing['sui-tight']
    const size: string = web.theme.extend.fontSize['sui-sheet-title']
    const color: string = preset.theme.extend.colors['sui-action-primary']
    const weight: string = preset.theme.extend.fontWeight['sui-semibold']
    const heading: string = web.theme.extend.fontWeight['sui-heading-weight']
    // @ts-expect-error The declaration must preserve the generated token keys.
    preset.theme.extend.colors['sui-missing-token']
    export = { content: [{ raw: 'bg-sui-action-primary font-sui-semibold typo-sui-heading tracking-sui-wide' }], presets: [preset] } satisfies Config
  `,
    )
    run(
      'exec',
      'tsc',
      '--strict',
      '--module',
      'nodenext',
      '--target',
      'es2022',
      '--skipLibCheck',
      'tailwind.config.cts',
    )
    run('exec', 'node', join(import.meta.dirname, 'web.mjs'), '--standalone')
    console.log(lib.name, 'standalone v3, v3-web and v4 builds passed')
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
}
