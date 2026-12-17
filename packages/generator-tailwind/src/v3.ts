import type { ThemeCollection } from '@spec-ui/compiler'
import { themeScopes } from '@spec-ui/generator-shared'
import type { Entry, TypographyUtilities } from './mapping.ts'

function configuration(entries: Entry[]) {
  const extend: Record<string, Record<string, string>> = {}
  for (const { section, name, value } of entries) {
    extend[section] ??= {}
    extend[section][name] = value
  }
  // A literal declaration keeps the config typed without a Tailwind dependency.
  return JSON.stringify({ theme: { extend } })
}

export function preset(entries: Entry[], styles: TypographyUtilities, themes?: ThemeCollection) {
  const name = themes ? 'v3-web' : 'v3'
  const { config, base } = themes
    ? webConfiguration(entries, themes)
    : { config: configuration(entries), base: undefined }
  const plugins: string[] = []
  const types: string[] = []
  function plugin(method: 'addBase' | 'addComponents', rules: object) {
    plugins.push(`({${method}}) => ${method}(${JSON.stringify(rules)})`)
    types.push(`(api: {${method}: (rules: Record<string, Record<string,string>>) => void}) => void`)
  }
  if (base) plugin('addBase', base)
  // Components precede utilities, so tracking-*, text-* and leading-* can override a recipe.
  if (Object.keys(styles).length) {
    plugin(
      'addComponents',
      Object.fromEntries(Object.entries(styles).map(([key, style]) => ['.' + key, style])),
    )
  }
  const js = plugins.length ? `{ ...${config}, plugins: [${plugins.join(',')}] }` : config
  const declaration = types.length ? `${config} & {plugins: [${types.join(',')}]}` : config
  return {
    [name + '.cjs']: `module.exports = ${js}\n`,
    [name + '.d.cts']: `declare const preset: ${declaration}\nexport = preset\n`,
  }
}

function channels(hex: string) {
  return hex
    .slice(1)
    .match(/../g)!
    .map((byte) => parseInt(byte, 16))
    .join(' ')
}

function webConfiguration(entries: Entry[], themes: ThemeCollection) {
  const rgb = (name: string) => '--sui-rgb-' + name.slice('sui-'.length)
  const colors = entries.filter((entry) => entry.section === 'colors')
  const base = Object.assign(
    {},
    ...themeScopes(themes).map(({ selector, theme, media }) => {
      const values = Object.fromEntries(
        colors.map(({ name, source }) => [rgb(name), channels(String(theme.tokens[source].value))]),
      )
      const rule = { [selector]: values }
      return media ? { [media]: rule } : rule
    }),
  )
  // Keep Tailwind's opacity modifiers and a light fallback without the base layer.
  const config = configuration(
    entries.map((entry) =>
      entry.section === 'colors'
        ? {
            ...entry,
            value: `rgb(var(${rgb(entry.name)}, ${channels(entry.value)}) / <alpha-value>)`,
          }
        : entry,
    ),
  )
  return { config, base }
}
