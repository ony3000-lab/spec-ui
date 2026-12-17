import type { Theme, Token, LibraryIR, Typography } from '@spec-ui/compiler'
import { cssValue } from '@spec-ui/generator-shared'

// Tailwind v3 theme keys and their v4 CSS variable namespaces.
export const namespaces = {
  colors: 'color',
  spacing: 'spacing',
  borderRadius: 'radius',
  fontSize: 'text',
  fontWeight: 'font-weight',
  lineHeight: 'leading',
  letterSpacing: 'tracking',
  opacity: 'opacity',
} as const

type Section = keyof typeof namespaces
export type Entry = { source: string; section: Section; name: string; value: string }

function classify(key: string, type: Token['type']): [Section, string] {
  if (type === 'color') return ['colors', key.replace(/^color\./, '')]
  if (type === 'opacity') return ['opacity', key.replace(/^opacity\./, '')]
  if (type === 'fontWeight') return ['fontWeight', key.replace(/^font\.weight\./, '')]
  if (type === 'fontSize') return [type, key.replace(/^font\.size\./, '')]
  if (type === 'lineHeight') return [type, key.replace(/^font\.lineHeight\./, '')]
  if (type === 'letterSpacing') return [type, key.replace(/^font\.letterSpacing\./, '')]
  if (key.startsWith('radius.')) return ['borderRadius', key.slice('radius.'.length)]
  return ['spacing', key.replace(/^spacing\./, '')]
}

function kebab(path: string) {
  return path
    .replaceAll('.', '-')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
}

export type TypographyUtilities = Record<string, Typography<string>>

export function mapTypography(typography: LibraryIR['typography']): TypographyUtilities {
  const sources = new Map<string, string>()
  return Object.fromEntries(
    Object.keys(typography)
      .sort()
      .map((source) => {
        const name = 'typo-sui-' + kebab(source)
        const previous = sources.get(name)
        if (previous) throw Error(`Tailwind utility collision: ${name} (${previous}, ${source})`)
        sources.set(name, source)
        const style = typography[source]
        return [
          name,
          {
            fontSize: style.fontSize + 'px',
            lineHeight: style.lineHeight + 'px',
            letterSpacing: style.letterSpacing + 'px',
          },
        ]
      }),
  )
}

export function mapTheme(theme: Theme): Entry[] {
  const sources = new Map<string, string>()
  return Object.keys(theme.tokens)
    .sort()
    .map((source) => {
      const token = theme.tokens[source]
      const [section, key] = classify(source, token.type)
      const name = 'sui-' + kebab(key)
      // Text color and font size share the same text-* utility.
      const prefix = {
        colors: 'text',
        fontSize: 'text',
        fontWeight: 'font',
        spacing: 'p',
        borderRadius: 'rounded',
        lineHeight: 'leading',
        letterSpacing: 'tracking',
        opacity: 'opacity',
      }[section]
      const utility = prefix + '-' + name
      const previous = sources.get(utility)
      if (previous) throw Error(`Tailwind utility collision: ${utility} (${previous}, ${source})`)
      sources.set(utility, source)
      const value = cssValue(token)
      return { source, section, name, value }
    })
}
