import type { ComponentIR } from '@spec-ui/compiler'
import { stylesheet } from './styles.ts'

export function text(c: ComponentIR) {
  const sheet = c.structure.styles && stylesheet(c)
  return `import type { ComponentRef, Ref } from 'react'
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
    export function ${c.name}(props: ${c.name}Props) {
      ${sheet ? 'const styles = sheets[useResolvedTheme()]' : ''}
      return <RN.Text {...props} style={${sheet ? sheet.forPart(c.structure) : 'props.style'}} />
    }`
}
