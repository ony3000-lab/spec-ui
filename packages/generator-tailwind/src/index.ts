import type { Generator } from '@spec-ui/compiler'
import { mapTheme } from './mapping.ts'
import { preset } from './v3.ts'
import { themeCSS } from './v4.ts'

export default {
  target: 'tailwind',
  validate({ theme }) {
    mapTheme(theme)
  },
  generate({ theme }) {
    const entries = mapTheme(theme)
    return { ...preset(entries), 'v4.css': themeCSS(entries) }
  },
} satisfies Generator
