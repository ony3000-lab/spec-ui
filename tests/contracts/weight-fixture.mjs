import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { compile } from '../../packages/compiler/src/index.ts'
import web from '../../packages/generator-react/src/index.ts'
import native from '../../packages/generator-react-native/src/index.ts'

// Exercise real generated controls without adding test components to either package.
const dir = mkdtempSync(join(tmpdir(), 'spec-ui-weights-'))
try {
  cpSync('../../specs/schemas', join(dir, 'schemas'), { recursive: true })
  cpSync('weights', dir, { recursive: true })
  const ir = compile(dir)
  for (const generator of [web, native]) {
    const out = join('../../packages', generator.target, '.test-output')
    const generated = join(out, 'src')
    mkdirSync(generated, { recursive: true })
    for (const [file, source] of Object.entries(generator.generate(ir))) {
      writeFileSync(join(generated, file), source)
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
