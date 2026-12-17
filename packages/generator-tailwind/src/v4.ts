import type { ThemeCollection } from '@spec-ui/compiler'
import { themeCSS as scopes, variable } from '@spec-ui/generator-shared'
import { namespaces, type Entry, type TypographyUtilities } from './mapping.ts'

export function themeCSS(entries: Entry[], themes: ThemeCollection, styles: TypographyUtilities) {
  const variables = entries.map(
    ({ section, name, value, source }) =>
      `  --${namespaces[section]}-${name}: ${section === 'colors' ? `var(${variable(source)})` : value};`,
  )
  const utilities = Object.entries(styles).map(
    ([name, style]) =>
      `@utility ${name} {
      font-size: ${style.fontSize};
      line-height: ${style.lineHeight};
      letter-spacing: ${style.letterSpacing};
    }`,
  )
  return `${scopes(themes, true)}\n@theme inline {\n${variables.join('\n')}\n}\n${utilities.join('\n')}`
}
