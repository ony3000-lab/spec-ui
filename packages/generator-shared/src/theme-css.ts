import type { ThemeCollection, Theme, Token } from '@spec-ui/compiler'
export const variable = (key: string) => '--sui-' + key.replaceAll('.', '-')

export function cssValue(token: Token) {
  const length = ['dimension', 'fontSize', 'lineHeight', 'letterSpacing'].includes(token.type)
  return String(token.value) + (length ? 'px' : '')
}

export function themeScopes({ light, dark }: ThemeCollection) {
  const base = ':root, [data-theme="light"], [data-theme="system"]'
  const explicit = '[data-theme="dark"]'
  const rules: { selector: string; theme: Theme; media?: string }[] = [
    { selector: dark ? base : base + ', ' + explicit, theme: light },
  ]
  if (dark) {
    rules.push(
      { selector: explicit, theme: dark },
      {
        selector: '[data-theme="system"]',
        theme: dark,
        media: '@media (prefers-color-scheme: dark)',
      },
    )
  }
  return rules
}

export function themeCSS(themes: ThemeCollection, colorsOnly = false) {
  return themeScopes(themes)
    .map(({ selector, theme, media }) => {
      const declarations = Object.entries(theme.tokens)
        .filter(([, token]) => token.type === 'color' || (!colorsOnly && theme === themes.light))
        .map(([key, token]) => `${variable(key)}: ${cssValue(token)};`)
      const rule = `${selector}{${declarations.join('')}}`
      return media ? `${media}{${rule}}` : rule
    })
    .join('\n')
}
