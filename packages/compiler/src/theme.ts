import type { Theme, Token } from './types.ts'

export const tokenKey = (ref: string) => ref.slice('$tokens.'.length)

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
          value < 0 ||
          (token.type === 'opacity' && value > 1)
    )
      throw Error(`${name}: invalid ${token.type}`)
    active.delete(name)
    return (tokens[name] = { type: token.type, value })
  }
  Object.keys(theme.tokens).sort().forEach(resolve)
  return { ...theme, tokens }
}
