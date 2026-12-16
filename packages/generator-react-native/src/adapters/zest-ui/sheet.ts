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
  return `import type {ReactNode,Ref,RefObject,ComponentRef} from 'react'
import {Children,useMemo,useRef} from 'react'
import {Animated,View,Text,StyleSheet,useAnimatedValue,type StyleProp,type ViewStyle} from 'react-native'
import {Gesture,GestureDetector,ScrollView} from 'react-native-gesture-handler'
import {SafeAreaProvider,useSafeAreaInsets,useSafeAreaFrame} from 'react-native-safe-area-context'
import {Dialog} from '@limonify/zest-ui/dialog'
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
viewport:{flex:1,justifyContent:'flex-end'},
button:{alignItems:'center',justifyContent:'center'},
label:{fontWeight:'600',fontSize:16},
header:{flexDirection:'row',gap:8},
handle:{position:'absolute',top:0,left:'50%',marginLeft:-19,width:38,height:4,borderRadius:2},
drag:{flex:1,paddingTop:12,justifyContent:'center'},
title:{fontWeight:'700',fontSize:19},
close:{marginTop:12,minWidth:44,maxWidth:'45%',alignItems:'center',justifyContent:'center'},
scroll:{flexGrow:0,flexShrink:1},
})
const swipeThreshold=40
function Panel(props:${name}Props & {actionsRef:RefObject<Drawer.Root.Actions|null>}){
const {actionsRef,testID}=props
const translateY=useAnimatedValue(0)
const pan=useMemo(()=>{
 const move=({translationY}:{translationY:number})=>translateY.setValue(Math.max(0,translationY))
 return Gesture.Pan().withTestId(testID??'sheet-header')
   .activeOffsetY(4).failOffsetY(-4).failOffsetX([-12,12])
   .onStart(move).onUpdate(move)
   .onEnd(({translationY},success)=>{
     if(success&&translationY>swipeThreshold) actionsRef.current?.close()
   })
   .onFinalize(()=>translateY.setValue(0))
   .runOnJS(true)
},[actionsRef,testID,translateY])
const styles=sheets[useResolvedTheme()]
const {left,right,top,bottom}=useSafeAreaInsets()
const {height}=useSafeAreaFrame()
const maxHeight=Math.max(0,height-top-bottom)*0.9
return <View style={layout.viewport}>
 <Drawer.Backdrop style={styles.SheetBackdrop}/>
 {/* Keep the outside press target behind the panel. An ancestor claiming the JS
     responder blocks native scrolling on iOS, even without Drawer.Popup's pan. */}
 <Drawer.Viewport testID={testID?testID+'-viewport':undefined}/>
 <Dialog.Popup testID={testID} ref={props.ref} style={[styles.SheetPanel,props.style,{maxHeight}]}
 render={view=><Animated.View {...view} onStartShouldSetResponder={undefined}
 style={[view.style,{transform:[{translateY}]}]}/>}>
 <View style={[layout.header,{marginLeft:left,marginRight:right}]}>
 <GestureDetector gesture={pan}>
 <View style={layout.drag} collapsable={false}>
 <Drawer.Title style={[layout.title,styles.SheetTitle,styles.SheetTitleText]}>{props.title}</Drawer.Title>
 </View>
 </GestureDetector>
 {/* Center the grip across the header and let touches reach the drag area beneath it. */}
 <View accessible={false} pointerEvents="none" style={[layout.handle,{backgroundColor:styles.SheetPanel.borderColor}]}/>
 <Drawer.Close accessibilityLabel={${value(c, '$props.closeLabel')}} style={state=>[layout.close,styles.SheetClose,state.pressed&&{opacity:0.7}]}>
 <Text style={[layout.label,styles.SheetCloseText]}>{${value(c, '$props.closeLabel')}}</Text>
 </Drawer.Close>
 </View>
 <ScrollView style={layout.scroll} contentContainerStyle={[styles.Content,{paddingBottom:bottom,paddingLeft:left,paddingRight:right}]} keyboardShouldPersistTaps="handled">
 {Children.map(props.children,child=>typeof child==='string'||typeof child==='number'?<Text style={styles.ContentText}>{child}</Text>:child)}
 </ScrollView>
 </Dialog.Popup>
 </View>
}
export function ${name}(props:${name}Props){
 const styles=sheets[useResolvedTheme()]
 const actionsRef=useRef<Drawer.Root.Actions>(null)
 return <Drawer.Root actionsRef={actionsRef} open={props.open} defaultOpen={props.open===undefined?${value(c, '$props.defaultOpen')}:undefined}
 onOpenChange={open=>props.onOpenChange?.(open)} swipeDirection="down">
 {props.triggerLabel?<Drawer.Trigger accessibilityLabel={props.triggerLabel} style={state=>[layout.button,styles.SheetTrigger,state.pressed&&{opacity:0.8}]}>
 <Text style={[layout.label,styles.SheetTriggerText]}>{props.triggerLabel}</Text></Drawer.Trigger>:null}
 <Drawer.Portal modalProps={{animationType:'fade'}}>
 <SafeAreaProvider><Panel {...props} actionsRef={actionsRef}/></SafeAreaProvider>
 </Drawer.Portal>
 </Drawer.Root>
}
`
}
