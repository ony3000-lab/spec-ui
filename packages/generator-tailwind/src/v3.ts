import type { ThemeCollection } from '@spec-ui/compiler'
import { themeScopes } from '@spec-ui/generator-shared'
import type { Entry } from './mapping.ts'

function configuration(entries: Entry[]) {
  const extend: Record<string, Record<string, string>> = {}
  for (const { section, name, value } of entries) {
    extend[section] ??= {}
    extend[section][name] = value
  }
  // A literal declaration keeps the config typed without a Tailwind dependency.
  return JSON.stringify({ theme: { extend } })
}
export function preset(entries: Entry[]) {
  const config = configuration(entries)
  return {
    'v3.cjs': `module.exports = ${config}\n`,
    'v3.d.cts': `declare const preset: ${config}\nexport = preset\n`,
  }
}

function channels(hex: string) {
  return hex
    .slice(1)
    .match(/../g)!
    .map((byte) => parseInt(byte, 16))
    .join(' ')
}

export function webPreset(entries: Entry[], themes: ThemeCollection) {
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
  return {
    'v3-web.cjs': `module.exports = { ...${config}, plugins: [({addBase}) => addBase(${JSON.stringify(base)})] }\n`,
    'v3-web.d.cts': `declare const preset: ${config} & {plugins: [(api: {addBase: (rules: Record<string, Record<string,string>>) => void}) => void]}\nexport = preset\n`,
  }
}
