import { namespaces, type Entry } from './mapping.ts'

export function themeCSS(entries: Entry[]) {
  const variables = entries.map(
    ({ section, name, value }) => `  --${namespaces[section]}-${name}: ${value};`,
  )
  return `@theme {\n${variables.join('\n')}\n}\n`
}
