import type { Theme, ThemeCollection, Token, Typography } from './types.ts'

export const tokenKey = (ref: string) => ref.slice('$tokens.'.length)
export const fontWeights = [400, 500, 600, 700] as const

export function resolveTheme(theme: Theme): Theme {
  const tokens: Theme['tokens'] = Object.create(null)
  const active = new Set<string>()
  function resolve(name: string): Token {
    if (tokens[name]) return tokens[name]
    if (active.has(name)) throw Error(`Circular token: ${[...active, name].join(' -> ')}`)
    if (!Object.hasOwn(theme.tokens, name)) throw Error(`Unknown token: ${name}`)
    active.add(name)
    const token = theme.tokens[name]
    let value = token.value
    if (typeof value === 'string' && value.startsWith('$')) {
      const target = resolve(tokenKey(value))
      if (target.type !== token.type) throw Error(`${name}: incompatible alias ${value}`)
      value = target.value
    }
    if (
      token.type === 'color'
        ? typeof value !== 'string'
        : typeof value !== 'number' ||
          !Number.isFinite(value) ||
          (token.type !== 'letterSpacing' && value < 0) ||
          ((token.type === 'fontSize' || token.type === 'lineHeight') && value === 0) ||
          (token.type === 'opacity' && value > 1) ||
          (token.type === 'fontWeight' && !fontWeights.some((weight) => weight === value))
    )
      throw Error(`${name}: invalid ${token.type}`)
    active.delete(name)
    return (tokens[name] = { type: token.type, value })
  }
  Object.keys(theme.tokens).sort().forEach(resolve)
  return { ...theme, tokens }
}

export function resolveThemes({
  base,
  light,
  dark,
}: ThemeCollection & { base?: Theme }): ThemeCollection {
  // Resolve aliases after merging. Shared aliases can refer to a different color in each palette.
  function merge(palette: Theme, shared: Theme['tokens']) {
    if ((base || palette === dark) && palette.typography)
      throw Error(`${palette.name}.yaml: typography must be shared`)
    for (const [key, token] of Object.entries(palette.tokens)) {
      if ((base || palette === dark) && token.type !== 'color')
        throw Error(`${palette.name}.yaml: ${key} must be a shared token`)
      if (Object.hasOwn(shared, key) && shared[key].type !== token.type)
        throw Error(`${palette.name}.yaml: incompatible type for ${key}`)
    }
    try {
      return resolveTheme({
        ...palette,
        tokens: { ...shared, ...palette.tokens },
        typography: (base ?? light).typography,
      })
    } catch (error) {
      throw Error(`${palette.name}.yaml: ${error instanceof Error ? error.message : error}`, {
        cause: error,
      })
    }
  }
  const resolved = merge(light, base?.tokens ?? {})
  if (!dark) return { light: resolved }
  const shared =
    base?.tokens ??
    Object.fromEntries(Object.entries(light.tokens).filter(([, t]) => t.type !== 'color'))
  const alternate = merge(dark, shared)
  for (const key of new Set([...Object.keys(resolved.tokens), ...Object.keys(alternate.tokens)])) {
    if (resolved.tokens[key]?.type !== alternate.tokens[key]?.type)
      throw Error(
        `dark.yaml: token ${key} must have the same name and type in light and dark themes`,
      )
  }
  return { light: resolved, dark: alternate }
}

// Keep token references for component styles and resolve the shared values once for consumers.
export function resolveTypography(theme: Theme): Record<string, Typography<number>> {
  const definitions = theme.typography ?? {}
  return Object.fromEntries(
    Object.keys(definitions)
      .sort()
      .map((name) => {
        const fields = definitions[name]
        function read(key: keyof Typography<string>) {
          const ref = fields[key]
          const token = theme.tokens[tokenKey(ref)]
          if (token?.type !== key || typeof token.value !== 'number')
            throw Error(`typography.${name}.${key}: expected ${key} token, got ${ref}`)
          return token.value
        }
        return [
          name,
          {
            fontSize: read('fontSize'),
            lineHeight: read('lineHeight'),
            letterSpacing: read('letterSpacing'),
          },
        ]
      }),
  )
}

export function tokenValues(theme: Theme) {
  return Object.fromEntries(Object.entries(theme.tokens).map(([key, t]) => [key, t.value]))
}
