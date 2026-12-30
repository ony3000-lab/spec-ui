import assert from 'node:assert/strict'
import { readdirSync, readFileSync, realpathSync } from 'node:fs'
import { join, sep } from 'node:path'

const license = readFileSync(new URL('../LICENSE', import.meta.url), 'utf8')

export function checkInstalledPackage(cwd, name) {
  const installed = realpathSync(join(cwd, 'node_modules', name))
  assert(installed.startsWith(realpathSync(cwd) + sep), `${name} resolved outside the consumer`)
  // pnpm can create a nested node_modules when it installs the package.
  const files = readdirSync(installed).filter((file) => file !== 'node_modules')
  assert.deepEqual(files.sort(), ['LICENSE', 'dist', 'package.json'], name)
  const manifest = JSON.parse(readFileSync(join(installed, 'package.json'), 'utf8'))
  assert.equal(manifest.license, 'MIT', name)
  assert.equal(readFileSync(join(installed, 'LICENSE'), 'utf8'), license, name)
  return { installed, manifest }
}
