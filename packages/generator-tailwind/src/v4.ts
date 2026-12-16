import type { ThemeCollection } from '@spec-ui/compiler'
import { themeCSS as scopes, variable } from '@spec-ui/generator-shared'
import { namespaces, type Entry } from './mapping.ts'

export function themeCSS(entries: Entry[], themes: ThemeCollection) {
  const variables = entries.map(
    ({ section, name, value, source }) =>
      `  --${namespaces[section]}-${name}: ${section === 'colors' ? `var(${variable(source)})` : value};`,
  )
  return `${scopes(themes, true)}\n@theme inline {\n${variables.join('\n')}\n}\n`
}
