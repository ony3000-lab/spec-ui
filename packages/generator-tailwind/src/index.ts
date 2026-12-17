import type { Generator, Output, ThemeCollection } from '@spec-ui/compiler'
import { mapTheme, mapTypography } from './mapping.ts'
import { preset } from './v3.ts'
import { themeCSS } from './v4.ts'

// NativeWind v2 compiles class names at build time, including dark: variants.
function staticEntries(themes: ThemeCollection, entries = mapTheme(themes.light)) {
  const dark = themes.dark ?? themes.light
  const names = new Map(
    entries
      .filter((e) => e.section === 'colors' || e.section === 'fontSize')
      .map((e) => [e.name, e.source]),
  )
  const aliases = entries
    .filter((e) => e.section === 'colors')
    .map((entry) => {
      const name = entry.name.replace(/^sui-/, 'sui-dark-')
      const previous = names.get(name)
      if (previous)
        throw Error(`Tailwind utility collision: text-${name} (${entry.source}, ${previous})`)
      return { ...entry, name, value: String(dark.tokens[entry.source].value) }
    })
  return [...entries, ...aliases]
}

export default {
  target: 'tailwind',
  validate({ themes, typography }) {
    staticEntries(themes)
    mapTypography(typography)
  },
  generate({ theme, themes, typography }): Output {
    const entries = mapTheme(theme)
    const styles = mapTypography(typography)
    return {
      ...preset(staticEntries(themes, entries), styles),
      ...preset(entries, styles, themes),
      'v4.css': themeCSS(entries, themes, styles),
    }
  },
} satisfies Generator
