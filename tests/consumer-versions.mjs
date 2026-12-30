import assert from 'node:assert/strict'
import { readFileSync, realpathSync } from 'node:fs'
import { join, sep } from 'node:path'

// Keep the pre-update versions in disposable consumers, outside the workspace lockfile.
const previous = {
  vite: '7.3.5',
  '@babel/core': '7.28.5',
  tailwindcss: '4.1.12',
  '@tailwindcss/postcss': '4.1.12',
  postcss: '8.5.6',
}

export function versionPairs(current) {
  const baseline = {}
  for (const name of Object.keys(current)) {
    assert(previous[name] && current[name], `Missing consumer version for ${name}`)
    baseline[name] = previous[name]
  }
  assert.notDeepEqual(current, baseline, 'Expected two distinct consumer configurations')
  return [baseline, current]
}

export function checkInstalledVersions(cwd, versions) {
  const root = realpathSync(cwd) + sep
  const installed = []
  for (const [name, expected] of Object.entries(versions)) {
    const file = realpathSync(join(cwd, 'node_modules', name, 'package.json'))
    assert(file.startsWith(root), `${name} resolved outside the consumer`)
    const { version } = JSON.parse(readFileSync(file, 'utf8'))
    assert.equal(version, expected, `Unexpected installed version for ${name}`)
    installed.push(`${name}@${version}`)
  }
  console.log('Installed consumer versions:', installed.join(', '))
}
