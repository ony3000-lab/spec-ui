import { layout, rules, tokenKey, value, type ComponentIR, type Part } from '@spec-ui/compiler'

export const fontStyleSource = `
  import { createContext, useMemo } from 'react'
  import { useThemeFonts } from './theme.js'

  // null marks a top-level Text. Nested text can inherit a named face or a system font.
  export const TextFamily = createContext<'named' | 'system' | null>(null)

  export function useFontStyles() {
    const fonts = useThemeFonts()
    // Apply just the winning weight. A named face already includes its weight.
    return useMemo(() => ({
      400: fonts.regular ? { fontFamily: fonts.regular } : {},
      500: fonts.medium ? { fontFamily: fonts.medium } : { fontWeight: '500' as const },
      600: fonts.semibold ? { fontFamily: fonts.semibold } : { fontWeight: '600' as const },
      700: fonts.bold ? { fontFamily: fonts.bold } : { fontWeight: '700' as const },
    }), [fonts])
  }
`

const names: Record<string, string> = {
  radius: 'borderRadius',
  background: 'backgroundColor',
  paddingInline: 'paddingHorizontal',
  paddingBlock: 'paddingVertical',
}

export function stylesheet(c: ComponentIR) {
  const textRoot = c.behavior.type === 'text'
  const entries: string[] = []
  const colors = new Map<string, string>()
  const bindings = new Map<string, string>()
  function visit(part: Part, inherited: string) {
    let color = inherited
    let weight = '400'
    const list = rules(c, part)
      .map(({ variant, state, styles }, i) => {
        const condition = variant
          ? `${value(c, '$props.' + variant[0])}===${JSON.stringify(variant[1])}`
          : state
            ? state === 'pressed'
              ? '(!state.disabled && state.pressed)'
              : `state.${state}`
            : ''
        if (!textRoot && styles.color) {
          const paint = `tokens['${tokenKey(styles.color)}']`
          color = condition ? `(${condition}?${paint}:${color})` : paint
        }
        const name = part.id + '_' + i
        const fields: string[] = []
        if (i === 0)
          for (const [key, v] of Object.entries(layout(part)))
            fields.push(key + ':' + JSON.stringify(v))
        for (const [key, ref] of Object.entries(styles)) {
          if (!textRoot && key === 'color') continue
          const token = `tokens['${tokenKey(ref)}']`
          if (!textRoot && key === 'fontWeight') {
            weight = condition ? `(${condition}?${token}:${weight})` : token
            continue
          }
          fields.push(
            key === 'translateX'
              ? `transform:[{translateX:${token}}]`
              : `${names[key] ?? key}:${token}`,
          )
        }
        if (!fields.length || part.type === 'Slot' || part.type === 'Icon') return ''
        entries.push(`${name}:{${fields.join(',')}}`)
        return (condition ? condition + ' && ' : '') + 'styles.' + name
      })
      .filter(Boolean)
    colors.set(part.id, color)
    if (!textRoot && part.type === 'Text') {
      list.push(`fonts[${weight}]`)
      if (color !== 'undefined') list.push(`{color:${color}}`)
    }
    part.children?.forEach((child) => visit(child, color))
    if (part === c.structure) list.push('props.style')
    bindings.set(part.id, `[${list.join(',')}]`)
  }
  visit(c.structure, 'undefined')
  return {
    color: (part: Part) => colors.get(part.id)!,
    code: `function makeStyles(tokens:ThemeTokens){
      return StyleSheet.create({${entries.join(',')}})
    }
    const light=makeStyles(palettes.light)
    const sheets={light,dark:palettes.dark===palettes.light?light:makeStyles(palettes.dark)}`,
    forPart: (part: Part) => bindings.get(part.id)!,
  }
}
