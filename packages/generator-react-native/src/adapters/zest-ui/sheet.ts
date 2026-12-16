import { overlayFallbacks, tokenKey, value, type ComponentIR } from '@spec-ui/compiler'
import { publicProps } from '@spec-ui/generator-shared'

const property: Record<string, string> = {
  background: 'backgroundColor',
  radius: 'borderRadius',
  paddingInline: 'paddingHorizontal',
  paddingBlock: 'paddingVertical',
}
function sheetStyles(c: ComponentIR) {
  const rules: string[] = []
  const defaults: Record<string, number | string> = {}
  for (const part of c.parts.slice(1)) {
    const view: string[] = []
    const text: string[] = []
    for (const [key, ref] of Object.entries(part.styles ?? {})) {
      const token = tokenKey(ref)
      if (overlayFallbacks[token]) defaults[token] = overlayFallbacks[token].value
      const input = `tokens[${JSON.stringify(token)}]`
      if (key === 'radius' && part.type === 'SheetPanel') {
        view.push(`borderTopLeftRadius:${input},borderTopRightRadius:${input}`)
      } else {
        const list = ['color', 'fontSize', 'lineHeight'].includes(key) ? text : view
        list.push(`${property[key] ?? key}:${input}`)
      }
    }
    rules.push(`${part.type}:{${view.join(',')}},${part.type}Text:{${text.join(',')}}`)
  }
  return `function makeStyles(palette:ThemeTokens){
const tokens=Object.assign({},${JSON.stringify(defaults)},palette)
return StyleSheet.create({${rules.join(',')}})
}
const light=makeStyles(palettes.light)
const sheets={light,dark:palettes.light===palettes.dark?light:makeStyles(palettes.dark)}`
}

export function bottomSheet(c: ComponentIR) {
  const name = c.name
  return `import type {ReactNode,Ref,ComponentRef} from 'react'
import {Children} from 'react'
import {View,Text,StyleSheet,type StyleProp,type ViewStyle} from 'react-native'
import {ScrollView} from 'react-native-gesture-handler'
import {SafeAreaProvider,useSafeAreaInsets,useSafeAreaFrame} from 'react-native-safe-area-context'
import {Drawer} from '@limonify/zest-ui/drawer'
import {palettes,type ThemeTokens} from './tokens.js'
import {useResolvedTheme} from './theme.js'
export interface ${name}Props {
${publicProps(c)}
style?:StyleProp<ViewStyle>
testID?:string
ref?:Ref<ComponentRef<typeof View>>
}
${sheetStyles(c)}
const layout=StyleSheet.create({
viewport:{justifyContent:'flex-end'},
button:{alignItems:'center',justifyContent:'center'},
label:{fontWeight:'600',fontSize:16},
handle:{alignSelf:'center',width:38,height:4,borderRadius:2},
header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
title:{flex:1,fontWeight:'700',fontSize:19},
close:{minWidth:44,alignItems:'center',justifyContent:'center'},
scroll:{flexGrow:0,flexShrink:1},
})
function Panel(props:${name}Props){
const styles=sheets[useResolvedTheme()]
const {left,right,top,bottom}=useSafeAreaInsets()
const {height}=useSafeAreaFrame()
const maxHeight=Math.max(0,height-top-bottom)*0.9
return <>
 <Drawer.Backdrop style={styles.SheetBackdrop}/>
 <Drawer.Viewport style={layout.viewport} testID={props.testID?props.testID+'-viewport':undefined}>
 <Drawer.Popup testID={props.testID} ref={props.ref}
 style={state=>[styles.SheetPanel,props.style,{maxHeight,transform:[{translateY:state.swipeMovement}]}]}>
 <View accessible={false} style={[layout.handle,{backgroundColor:styles.SheetPanel.borderColor}]}/>
 <View style={[layout.header,{marginLeft:left,marginRight:right}]}>
 <Drawer.Title style={[layout.title,styles.SheetTitle,styles.SheetTitleText]}>{props.title}</Drawer.Title>
 <Drawer.Close accessibilityLabel={${value(c, '$props.closeLabel')}} style={state=>[layout.close,styles.SheetClose,state.pressed&&{opacity:0.7}]}>
 <Text style={[layout.label,styles.SheetCloseText]}>{${value(c, '$props.closeLabel')}}</Text>
 </Drawer.Close>
 </View>
 <ScrollView style={layout.scroll} contentContainerStyle={[styles.Content,{paddingBottom:bottom,paddingLeft:left,paddingRight:right}]} keyboardShouldPersistTaps="handled">
 {Children.map(props.children,child=>typeof child==='string'||typeof child==='number'?<Text style={styles.ContentText}>{child}</Text>:child)}
 </ScrollView>
 </Drawer.Popup>
 </Drawer.Viewport>
 </>
}
export function ${name}(props:${name}Props){
 const styles=sheets[useResolvedTheme()]
 return <Drawer.Root open={props.open} defaultOpen={props.open===undefined?${value(c, '$props.defaultOpen')}:undefined}
 onOpenChange={open=>props.onOpenChange?.(open)} swipeDirection="down">
 {props.triggerLabel?<Drawer.Trigger accessibilityLabel={props.triggerLabel} style={state=>[layout.button,styles.SheetTrigger,state.pressed&&{opacity:0.8}]}>
 <Text style={[layout.label,styles.SheetTriggerText]}>{props.triggerLabel}</Text></Drawer.Trigger>:null}
 <Drawer.Portal modalProps={{animationType:'fade'}}>
 <SafeAreaProvider><Panel {...props}/></SafeAreaProvider>
 </Drawer.Portal>
 </Drawer.Root>
}
`
}
