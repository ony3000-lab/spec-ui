import type { Generator, ThemeCollection } from '@spec-ui/compiler'
import { mapTheme } from './mapping.ts'
import { preset, webPreset } from './v3.ts'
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
  validate({ themes }) {
    staticEntries(themes)
  },
  generate({ theme, themes }) {
    const entries = mapTheme(theme)
    return {
      ...preset(staticEntries(themes, entries)),
      ...webPreset(entries, themes),
      'v4.css': themeCSS(entries, themes),
    }
  },
} satisfies Generator
