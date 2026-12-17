import { transformFileSync } from '@babel/core'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import config from './tailwind.config.js'

const require = createRequire(import.meta.url)
export const fixture = fileURLToPath(new URL('External.jsx', import.meta.url))
export const entry = require.resolve('@spec-ui/react-native')

export function transform(filename = fixture, content = [fixture, entry], allow = true) {
  const options = { tailwindConfig: { ...config, content } }
  if (allow) options.allowModuleTransform = ['*', '@spec-ui/react-native']
  return transformFileSync(filename, {
    plugins: [[require.resolve('nativewind/babel'), options]],
    babelrc: false,
    configFile: false,
    parserOpts: { plugins: ['jsx'] },
  }).code
}
