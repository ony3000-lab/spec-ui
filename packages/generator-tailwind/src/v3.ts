import type { Entry } from './mapping.ts'

export function preset(entries: Entry[]) {
  const extend: Record<string, Record<string, string>> = {}
  for (const { section, name, value } of entries) {
    extend[section] ??= {}
    extend[section][name] = value
  }
  // A literal declaration keeps the config typed without a Tailwind dependency.
  const config = JSON.stringify({ theme: { extend } })
  return {
    'v3.cjs': `module.exports = ${config}\n`,
    'v3.d.cts': `declare const preset: ${config}\nexport = preset\n`,
  }
}
