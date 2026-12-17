import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { compile, validateComponent } from '../../packages/compiler/src/index.ts'
import web from '../../packages/generator-react/src/index.ts'
import native from '../../packages/generator-react-native/src/index.ts'

import { transform } from '../nativewind/transform.mjs'

// Keep the transformed JSX next to its NativeWind runtime. Jest renders it with the RN preset.
mkdirSync('../nativewind/.test-output', { recursive: true })
writeFileSync('../nativewind/.test-output/External.js', transform())

// Exercise real generated controls without adding test components to either package.
function slotFixture() {
  const library = compile('../../specs')
  const button = library.components.find((c) => c.name === 'Button')
  const icon = library.components.find((c) => c.name === 'Icon')
  const slotButton = validateComponent(
    {
      ...button,
      name: 'SlotButton',
      states: {
        ...button.states,
        pressed: { ...button.states.pressed, endIcon: { color: '$tokens.action.accentPressed' } },
      },
    },
    library.theme,
    { icon, icons: library.icons },
  )
  return { ...library, components: [icon, slotButton] }
}

const dir = mkdtempSync(join(tmpdir(), 'spec-ui-weights-'))
try {
  cpSync('../../specs/schemas', join(dir, 'schemas'), { recursive: true })
  cpSync('weights', dir, { recursive: true })
  const fixtures = { weights: compile(dir), slots: slotFixture() }
  for (const generator of [web, native]) {
    const out = join('../../packages', generator.target, '.test-output')
    for (const [name, ir] of Object.entries(fixtures)) {
      const generated = join(out, 'src', name)
      mkdirSync(generated, { recursive: true })
      for (const [file, source] of Object.entries(generator.generate(ir))) {
        writeFileSync(join(generated, file), source)
      }
    }
    writeFileSync(
      join(out, 'tsconfig.json'),
      JSON.stringify({
        extends: '../tsconfig.json',
        compilerOptions: { rootDir: 'src', outDir: 'dist', declaration: false },
        include: ['src'],
      }),
    )
    execFileSync('pnpm', ['exec', 'tsc', '-p', out], { stdio: 'inherit' })
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}
