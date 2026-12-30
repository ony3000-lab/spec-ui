import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import root from '../../package.json' with { type: 'json' }
import tools from './package.json' with { type: 'json' }
import { checkInstalledVersions, versionPairs } from '../consumer-versions.mjs'

// Install outside the monorepo so pnpm cannot silently reuse the workspace's Vue peer.
export async function withConsumers(dependencies, check) {
  const {
    vue: latest,
    vite: currentVite,
    typescript,
    'vue-tsc': vueTsc,
    '@vitejs/plugin-vue': plugin,
  } = tools.devDependencies
  const versions = versionPairs({ vite: currentVite })
  for (const vue of new Set(['3.5.0', latest])) {
    for (const { vite } of versions) {
      const cwd = realpathSync(mkdtempSync(join(tmpdir(), 'spec-ui-vue-')))
      const write = (name, text) => writeFileSync(join(cwd, name), text)
      const run = (...args) =>
        execFileSync('pnpm', args, { cwd, stdio: 'inherit', env: { ...process.env, CI: '1' } })
      try {
        write(
          'package.json',
          JSON.stringify({
            private: true,
            type: 'module',
            dependencies: { ...dependencies, vue },
            devDependencies: {
              '@types/node': root.devDependencies['@types/node'],
              vite,
              typescript,
              'vue-tsc': vueTsc,
              '@vitejs/plugin-vue': plugin,
            },
          }),
        )
        run('install', '--prefer-offline', '--ignore-scripts', '--reporter=silent')
        checkInstalledVersions(cwd, { vue, vite })
        const resolveFromApp = createRequire(join(cwd, 'package.json'))
        assert.equal(resolveFromApp('vue').version, vue)
        await check({ cwd, vue, write, run, resolveFromApp })
      } finally {
        rmSync(cwd, { recursive: true, force: true })
      }
    }
  }
}
