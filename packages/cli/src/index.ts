import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  unlinkSync,
  watch,
  writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { format } from 'prettier'
import {
  compile,
  generatorTargets as targets,
  type Generator,
  type Output,
} from '@spec-ui/compiler'
import { catalog } from './catalog.ts'

const {
  positionals,
  values: { target },
} = parseArgs({ allowPositionals: true, options: { target: { type: 'string' } } })
const [command] = positionals
if (
  positionals.length !== 1 ||
  !['generate', 'check', 'validate', 'watch'].includes(command) ||
  (target !== undefined && !targets.some((name) => name === target))
) {
  console.error(`Usage: pnpm spec validate|generate|check|watch [--target ${targets.join('|')}]`)
  process.exit(1)
}

function sync(dir: string, files: Output) {
  const previous = existsSync(dir) ? readdirSync(dir) : []
  const stale = previous.filter((name) => !Object.hasOwn(files, name))
  const changes = Object.keys(files).filter(
    (name) => !previous.includes(name) || readFileSync(join(dir, name), 'utf8') !== files[name],
  )
  if (command === 'check') {
    if (stale.length || changes.length)
      throw Error(
        `Out of date in ${dir}: ${[...changes, ...stale].join(', ')}. Run pnpm spec generate`,
      )
    return
  }
  mkdirSync(dir, { recursive: true })
  for (const name of changes) writeFileSync(join(dir, name), files[name])
  for (const name of stale) {
    unlinkSync(join(dir, name))
    if (command === 'watch' && dir.startsWith('packages/') && /\.tsx?$/.test(name)) {
      for (const ext of ['.js', '.d.ts']) {
        const output = join(dir, '../dist', name.replace(/\.tsx?$/, ext))
        if (existsSync(output)) unlinkSync(output)
      }
    }
  }
}

async function run() {
  const library = compile(resolve('specs'))
  const outputs: Record<string, Output> = {}
  if (command !== 'validate') outputs.generated = catalog(library)
  const selected = target ? [target] : targets
  for (const name of selected) {
    const { default: generator }: { default: Generator } = await import(
      `../../generator-${name}/src/index.ts`
    )
    if (command === 'validate') {
      generator.validate?.(library)
      continue
    }
    const files = generator.generate(library)
    for (const [path, source] of Object.entries(files)) {
      files[path] = await format(source, {
        filepath: path,
        singleQuote: true,
        semi: false,
        printWidth: 100,
      })
    }
    outputs[`packages/${name}/generated`] = files
  }
  for (const [dir, files] of Object.entries(outputs)) sync(dir, files)
  // Running playgrounds consume dist. Keep it in place while the dev servers are watching.
  if (command === 'watch') {
    const filters = selected.flatMap((name) => ['--filter', '@spec-ui/' + name])
    execFileSync('pnpm', [...filters, 'run', 'compile'], { stdio: 'inherit' })
  }
  console.log(
    `${command}: ${library.components.map((c) => c.name).join(', ')} (${Object.keys(library.themes).join(', ')})`,
  )
}

if (command === 'watch') {
  let timer: NodeJS.Timeout
  let queue = Promise.resolve()
  function enqueue() {
    queue = queue.then(run).catch((error) => console.error(error.message))
  }
  watch('specs', { recursive: true }, () => {
    clearTimeout(timer)
    timer = setTimeout(enqueue, 100)
  })
  enqueue()
} else {
  try {
    await run()
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
}
