import { readIcons } from './icons.ts'
export type { IconAsset, VectorNode } from './icons.ts'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { Ajv } from 'ajv'
import { parse } from 'yaml'
import { resolveTheme } from './theme.ts'
import { check, validateComponent } from './validate.ts'
import type { Component, Theme, LibraryIR } from './types.ts'

export type * from './types.ts'
export { propName, eventName } from './validate.ts'
export { tokenKey, resolveTheme } from './theme.ts'
export { validateComponent } from './validate.ts'

function at<T>(path: string, read: () => T): T {
  try {
    return read()
  } catch (error) {
    throw Error(`${path}: ${error instanceof Error ? error.message : error}`, { cause: error })
  }
}

export function compile(dir: string): LibraryIR {
  const ajv = new Ajv({ allErrors: true, allowUnionTypes: true })
  function reader<T>(kind: string) {
    const validate = ajv.compile<T>(
      JSON.parse(readFileSync(join(dir, 'schemas', kind + '.json'), 'utf8')),
    )
    return (path: string): T => {
      const doc: unknown = parse(readFileSync(path, 'utf8'), { maxAliasCount: 20 })
      if (!validate(doc)) throw Error(ajv.errorsText(validate.errors, { separator: '\n' }))
      return doc
    }
  }
  const readTheme = reader<Theme>('theme')
  const readComponent = reader<Component>('component')
  const files = (subdir: string) =>
    readdirSync(join(dir, subdir))
      .filter((f) => /\.ya?ml$/.test(f))
      .sort()
      .map((f) => join(dir, subdir, f))
  const themes = files('tokens')
  check(themes.length === 1, 'Expected one theme in tokens/')
  const theme = at(themes[0], () => resolveTheme(readTheme(themes[0])))
  const names = new Set<string>()
  const documents = files('components').map((path) => ({
    path,
    doc: at(path, () => readComponent(path)),
  }))
  const icon = documents.find(({ doc }) => doc.name === 'Icon')?.doc
  const sizes = icon?.props.size?.values ?? []
  const icons = icon
    ? readIcons(
        join(dir, 'assets', 'icons'),
        sizes.filter((v) => typeof v === 'number'),
      )
    : []
  const components = documents.map(({ path, doc }) =>
    at(path, () => {
      const c = validateComponent(doc, theme, { icon, icons })
      check(!names.has(c.name.toLowerCase()), `Duplicate component: ${c.name}`)
      names.add(c.name.toLowerCase())
      return c
    }),
  )
  check(components.length, 'No components in components/')
  return { theme, components, icons }
}

export * from './output.ts'
