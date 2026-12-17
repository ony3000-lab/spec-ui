import { text } from './text.ts'
import { bottomSheet } from './sheet.ts'
import { iconChild, iconImports, iconSource, publicProps } from '@spec-ui/generator-shared'
import {
  content,
  eventName,
  type IconAsset,
  value,
  type ComponentIR,
  type Part,
} from '@spec-ui/compiler'
import { stylesheet } from './styles.ts'

export function component(c: ComponentIR, icons: IconAsset[]) {
  const b = c.behavior
  if (b.type === 'text') return text(c)
  if (b.type === 'sheet') return bottomSheet(c)
  if ('open' in b) throw Error('Unsupported overlay: ' + b.type)
  if (b.type === 'static')
    return `import { isValidElement,cloneElement,createContext,useContext,type ReactElement } from 'react'
    import {View} from 'react-native'
    import * as Vector from 'react-native-svg'
    import {palettes} from './tokens.js'
    import {useResolvedTheme} from './theme.js'
    ${iconSource(
      c,
      icons,
      (tag) => 'Vector.' + tag[0].toUpperCase() + tag.slice(1),
      (key) => JSON.stringify(key),
    )}
    export const Foreground=createContext<string|undefined>(undefined)
    export function Icon({name,size=${c.props.size.default},color='inherit',label}:IconProps){
      const inherited=useContext(Foreground)
      const tokens=palettes[useResolvedTheme()]
      const paint=color==='inherit'?inherited??tokens[colors.default]:tokens[colors[color]]
      return <View accessible={!!label} accessibilityRole={label?'image':undefined} accessibilityLabel={label||undefined}
        accessibilityElementsHidden={!label} importantForAccessibility={label?'yes':'no-hide-descendants'}
        pointerEvents="none" style={{width:size,height:size}}>
        {drawIcon(name,size,paint)}
      </View>
    }`
  const sheet = stylesheet(c)
  const hasText = c.parts.some((part) => part.type === 'Text')
  const callback = `props.${eventName(b.emit)}`
  const action = b.type === 'action'
  const events = action
    ? `onPress={()=>${callback}?.()}`
    : `checked={${value(c, b.checked)}}
     defaultChecked={${value(c, b.checked)}===undefined?${value(c, b.defaultChecked)}:undefined}
     onCheckedChange={(checked)=>${callback}?.(checked)}`
  function child(p: Part): string {
    if (p.type === 'Icon' || p.type === 'Slot')
      return iconChild(
        c,
        p,
        (jsx) => `<Foreground.Provider value={${sheet.color(p)}}>${jsx}</Foreground.Provider>`,
      )
    const style = sheet.forPart(p)
    if (p.type === 'ToggleThumb') return `<Primitive.Thumb keepMounted style={${style}} />`
    if (p.type === 'Text') return `<RN.Text style={${style}}>{${content(c, p)}}</RN.Text>`
    return `<RN.View style={${style}}>${p.children?.map(child).join('') ?? ''}</RN.View>`
  }
  const tag = action ? 'Primitive' : 'Primitive.Root'
  return `import type { ComponentRef, Ref } from 'react'
    ${iconImports(c, true)}
    import * as RN from 'react-native'
    import { StyleSheet } from 'react-native'
    import { ${action ? 'Button' : 'Switch'} as Primitive } from '@limonify/zest-ui/${action ? 'button' : 'switch'}'
    import { palettes,type ThemeTokens } from './tokens.js'
    import {useResolvedTheme} from './theme.js'
    ${hasText ? "import {useFontStyles} from './font-style.js'" : ''}

    export interface ${c.name}Props {
      ${publicProps(c)}
      style?: RN.StyleProp<RN.ViewStyle>
      testID?: string
      ref?: Ref<ComponentRef<typeof RN.Pressable>>
    }
    ${sheet.code}
    function Control(props:${c.name}Props){
      const theme=useResolvedTheme()
      ${hasText ? 'const fonts=useFontStyles()' : ''}
      const tokens=palettes[theme]
      const styles=sheets[theme]
      return <${tag}
        ref={props.ref}
        testID={props.testID}
        accessibilityLabel={${value(c, c.accessibility.label)}}
        disabled={${value(c, b.disabled)}}
        ${events}
        style={state=>${sheet.forPart(c.structure)}}
        render={(host,state)=><RN.Pressable {...host}>${c.structure.children?.map(child).join('') ?? ''}</RN.Pressable>}
      />
    }
    export {Control as ${c.name}}`
}
