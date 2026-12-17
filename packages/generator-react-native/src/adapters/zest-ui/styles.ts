import { layout, rules, tokenKey, value, type ComponentIR, type Part } from '@spec-ui/compiler'

export const fontStyleSource = `
  import type { TextStyle } from 'react-native'
  import { useThemeFonts, type ThemeFonts } from './theme.js'

  const systemFonts: Record<keyof ThemeFonts, TextStyle> = {
    regular: {},
    medium: { fontWeight: '500' },
    semibold: { fontWeight: '600' },
    bold: { fontWeight: '700' },
  }

  export function useFontStyle(weight: keyof ThemeFonts): TextStyle {
    const fontFamily = useThemeFonts()[weight]
    // A named face already identifies its weight. Never synthesize a second weight.
    return fontFamily ? { fontFamily } : systemFonts[weight]
  }
`

const names: Record<string, string> = {
  radius: 'borderRadius',
  background: 'backgroundColor',
  paddingInline: 'paddingHorizontal',
  paddingBlock: 'paddingVertical',
}

export function stylesheet(c: ComponentIR) {
  const entries: string[] = []
  const colors = new Map<string, string>()
  const bindings = new Map<string, string>()
  function visit(part: Part, inherited: string) {
    let color = inherited
    const list = rules(c, part)
      .map(({ variant, state, styles }, i) => {
        const condition = variant
          ? `${value(c, '$props.' + variant[0])}===${JSON.stringify(variant[1])}`
          : state
            ? state === 'pressed'
              ? '(!state.disabled && state.pressed)'
              : `state.${state}`
            : ''
        if (styles.color) {
          const paint = `tokens['${tokenKey(styles.color)}']`
          color = condition ? `(${condition}?${paint}:${color})` : paint
        }
        const name = part.id + '_' + i
        const fields: string[] = []
        if (i === 0)
          for (const [key, v] of Object.entries(layout(part)))
            fields.push(key + ':' + JSON.stringify(v))
        for (const [key, ref] of Object.entries(styles)) {
          if (key === 'color') continue
          const token = `tokens['${tokenKey(ref)}']`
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
    if (part.type === 'Text') {
      list.push('regularFont')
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
