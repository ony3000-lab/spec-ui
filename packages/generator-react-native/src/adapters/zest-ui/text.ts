import type { ComponentIR } from '@spec-ui/compiler'
import { stylesheet } from './styles.ts'

export function text(c: ComponentIR) {
  const sheet = c.structure.styles && stylesheet(c)
  return `import { useContext, type ComponentRef, type Ref } from 'react'
    import { TextFamily, useFontStyles } from './font-style.js'
    import * as RN from 'react-native'
    ${
      sheet
        ? `import { StyleSheet } from 'react-native'
    import { palettes, type ThemeTokens } from './tokens.js'
    import { useResolvedTheme } from './theme.js'
    ${sheet.code}`
        : ''
    }
    export interface ${c.name}Props extends RN.TextProps {
      ref?: Ref<ComponentRef<typeof RN.Text>>
      className?: string
    }
    function useTextStyle(input: RN.StyleProp<RN.TextStyle>) {
      const parent = useContext(TextFamily)
      const fonts = useFontStyles()
      const flat = RN.StyleSheet.flatten(input)
      if (flat?.fontFamily != null) return { style: input, family: 'named' } as const

      const weight = flat?.fontWeight
      if (parent !== null && weight == null) return { style: input, family: parent }

      const key = weight == null || weight === 'normal' ? 400 : weight === 'bold' ? 700 : Number(weight)
      if (key === 400 || key === 500 || key === 600 || key === 700) {
        const face = fonts[key]
        if ('fontFamily' in face && face.fontFamily) {
          // flatten can return the original (shared) object. Never delete a field on it.
          const { fontWeight, ...rest } = flat ?? {}
          return { style: { ...rest, fontFamily: face.fontFamily }, family: 'named' } as const
        }
      }

      // Omitting fontFamily here would keep the parent's named face on native text runs.
      const style = parent === 'named'
        ? { ...flat, fontFamily: RN.Platform.OS === 'ios' ? 'system-ui' : 'sans-serif' }
        : input
      return { style, family: 'system' } as const
    }
    export function ${c.name}(props: ${c.name}Props) {
      ${sheet ? 'const styles = sheets[useResolvedTheme()]' : ''}
      const { style, family } = useTextStyle(${sheet ? sheet.forPart(c.structure) : 'props.style'})
      return <TextFamily.Provider value={family}>
        <RN.Text {...props} style={style} />
      </TextFamily.Provider>
    }`
}
