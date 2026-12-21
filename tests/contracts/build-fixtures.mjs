import { mkdirSync, writeFileSync } from 'node:fs'
import { buildFixtures } from './fixtures.mjs'
import react from '../../packages/generator-react/src/index.ts'
import native from '../../packages/generator-react-native/src/index.ts'

import { transform } from '../nativewind/transform.mjs'

// Keep the transformed JSX next to its NativeWind runtime. Jest renders it with the RN preset.
mkdirSync('../nativewind/.test-output', { recursive: true })
writeFileSync('../nativewind/.test-output/External.js', transform())

buildFixtures([react, native])
