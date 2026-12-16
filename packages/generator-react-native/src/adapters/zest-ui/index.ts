import {
  content,
  eventName,
  publicProps,
  value,
  type ComponentIR,
  type Part,
} from '@spec-ui/compiler'
import { stylesheet } from './styles.ts'

export function component(c: ComponentIR) {
  const b = c.behavior
  if (b.type === 'static') throw Error('Static renderer required for ' + c.name)
  const sheet = stylesheet(c)
  const callback = `props.${eventName(b.emit)}`
  const action = b.type === 'action'
  const events = action
    ? `onPress={()=>${callback}?.()}`
    : `checked={${value(c, b.checked)}}
     defaultChecked={${value(c, b.checked)}===undefined?${value(c, b.defaultChecked)}:undefined}
     onCheckedChange={(checked)=>${callback}?.(checked)}`
  function child(p: Part): string {
    const style = sheet.forPart(p)
    if (p.type === 'ToggleThumb') return `<Primitive.Thumb keepMounted style={${style}} />`
    if (p.type === 'Text') return `<RN.Text style={${style}}>{${content(c, p)}}</RN.Text>`
    return `<RN.View style={${style}}>${p.children?.map(child).join('') ?? ''}</RN.View>`
  }
  const tag = action ? 'Primitive' : 'Primitive.Root'
  return `import type { ComponentRef, Ref } from 'react'
    import * as RN from 'react-native'
    import { StyleSheet } from 'react-native'
    import { ${action ? 'Button' : 'Switch'} as Primitive } from '@limonify/zest-ui/${action ? 'button' : 'switch'}'
    import { tokens } from './tokens.js'

    export interface ${c.name}Props {
      ${publicProps(c)}
      style?: RN.StyleProp<RN.ViewStyle>
      testID?: string
      ref?: Ref<ComponentRef<typeof RN.Pressable>>
    }
    ${sheet.code}
    function Control(props:${c.name}Props){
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
