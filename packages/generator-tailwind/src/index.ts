import type { Generator } from '@spec-ui/compiler'
import { mapTheme } from './mapping.ts'
import { preset, webPreset } from './v3.ts'
import { themeCSS } from './v4.ts'

export default {
  target: 'tailwind',
  validate({ theme }) {
    mapTheme(theme)
  },
  generate({ theme, themes }) {
    const entries = mapTheme(theme)
    return {
      ...preset(entries),
      ...webPreset(entries, themes),
      'v4.css': themeCSS(entries, themes),
    }
  },
} satisfies Generator
