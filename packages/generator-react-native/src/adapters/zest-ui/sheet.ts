import { overlayFallbacks, tokenKey, value, type ComponentIR } from '@spec-ui/compiler'
import { publicProps } from '@spec-ui/generator-shared'
import { sheetMotion } from './sheet-motion.ts'

const property: Record<string, string> = {
  background: 'backgroundColor',
  radius: 'borderRadius',
  paddingInline: 'paddingHorizontal',
  paddingBlock: 'paddingVertical',
}
function sheetStyles(c: ComponentIR) {
  const rules: string[] = []
  // Older sheet specifications did not declare weights.
  const weights: Record<string, string> = {
    SheetTrigger: '600',
    SheetTitle: '700',
    SheetClose: '600',
    Content: '400',
  }
  const defaults: Record<string, number | string> = {}
  for (const part of c.parts.slice(1)) {
    const view: string[] = []
    const text: string[] = []
    for (const [key, ref] of Object.entries(part.styles ?? {})) {
      const token = tokenKey(ref)
      if (overlayFallbacks[token]) defaults[token] = overlayFallbacks[token].value
      const input = `tokens[${JSON.stringify(token)}]`
      if (key === 'fontWeight') {
        weights[part.type] = input
      } else if (key === 'radius' && part.type === 'SheetPanel') {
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
const styles=StyleSheet.create({${rules.join(',')}})
const weights={${Object.entries(weights)
    .map(([part, input]) => part + ':' + input)
    .join(',')}} as const
return {styles,weights}
}
const light=makeStyles(palettes.light)
const sheets={light,dark:palettes.light===palettes.dark?light:makeStyles(palettes.dark)}`
}

export function bottomSheet(c: ComponentIR) {
  const name = c.name
  return `import type {ReactNode,Ref,RefObject,ComponentRef} from 'react'
import {Children,useCallback,useEffect,useLayoutEffect,useMemo,useReducer,useRef,useState} from 'react'
import {AccessibilityInfo,Animated,Easing,View,Text,StyleSheet,useAnimatedValue,type LayoutChangeEvent,type StyleProp,type ViewStyle} from 'react-native'
import {Gesture,GestureDetector,ScrollView} from 'react-native-gesture-handler'
import {SafeAreaInsetsContext,SafeAreaProvider,useSafeAreaInsets,useSafeAreaFrame} from 'react-native-safe-area-context'
import {Dialog} from '@limonify/zest-ui/dialog'
import {Drawer} from '@limonify/zest-ui/drawer'
import {palettes,type ThemeTokens} from './tokens.js'
import {useResolvedTheme} from './theme.js'
import {useFontStyles} from './font-style.js'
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
label:{fontSize:16},
header:{flexDirection:'row',gap:8},
handle:{position:'absolute',top:0,left:'50%',marginLeft:-19,width:38,height:4,borderRadius:2},
drag:{flex:1,paddingTop:12,justifyContent:'center'},
title:{fontSize:19},
close:{marginTop:12,minWidth:44,maxWidth:'45%',alignItems:'center',justifyContent:'center'},
scroll:{flexGrow:0,flexShrink:1},
})
type Transition=NonNullable<${name}Props['transition']>
${sheetMotion}
const swipeThreshold=40
function Panel(props:${name}Props & {open:boolean;transition:Transition;actionsRef:RefObject<Drawer.Root.Actions|null>;onExited:()=>void}){
const {actionsRef,testID,open}=props
const {onLayout,translateY,opacity,panelOpacity,moving,release}=useSheetMotion(open,props.transition,props.onExited)
const pan=useMemo(()=>{
 const move=({translationY}:{translationY:number})=>translateY.setValue(Math.max(0,translationY))
 return Gesture.Pan().withTestId(testID??'sheet-header').enabled(open&&!moving)
   .activeOffsetY(4).failOffsetY(-4).failOffsetX([-12,12])
   .onStart(move).onUpdate(move)
   .onEnd(({translationY},success)=>{
     if(success&&translationY>swipeThreshold) actionsRef.current?.close()
     release()
   })
   .runOnJS(true)
},[actionsRef,testID,translateY,open,moving,release])
const {styles,weights}=sheets[useResolvedTheme()]
const fonts=useFontStyles()
const {left,right,top,bottom}=useSafeAreaInsets()
const {height}=useSafeAreaFrame()
const maxHeight=Math.max(0,height-top-bottom)*0.9
return <View style={layout.viewport}>
 <Animated.View pointerEvents="none" testID={testID?testID+'-scrim':undefined} style={[StyleSheet.absoluteFill,{opacity}]}>
 <Drawer.Backdrop style={styles.SheetBackdrop}/>
 </Animated.View>
 {/* Keep the outside press target behind the panel. An ancestor claiming the JS
     responder blocks native scrolling on iOS, even without Drawer.Popup's pan. */}
 <Drawer.Viewport testID={testID?testID+'-viewport':undefined}/>
 <Dialog.Popup pointerEvents={open?'auto':'none'} onLayout={onLayout} testID={testID} ref={props.ref} style={[styles.SheetPanel,props.style,{maxHeight}]}
 render={view=><Animated.View {...view} onStartShouldSetResponder={undefined}
 style={[view.style,panelOpacity,{transform:[{translateY}]}]}/>}>
 <View style={[layout.header,{marginLeft:left,marginRight:right}]}>
 <GestureDetector gesture={pan}>
 <View style={layout.drag} collapsable={false}>
 <Drawer.Title style={[layout.title,styles.SheetTitle,styles.SheetTitleText,fonts[weights.SheetTitle]]}>{props.title}</Drawer.Title>
 </View>
 </GestureDetector>
 {/* Center the grip across the header and let touches reach the drag area beneath it. */}
 <View accessible={false} pointerEvents="none" style={[layout.handle,{backgroundColor:styles.SheetPanel.borderColor}]}/>
 <Drawer.Close accessibilityLabel={${value(c, '$props.closeLabel')}} style={state=>[layout.close,styles.SheetClose,state.pressed&&{opacity:0.7}]}>
 <Text style={[layout.label,styles.SheetCloseText,fonts[weights.SheetClose]]}>{${value(c, '$props.closeLabel')}}</Text>
 </Drawer.Close>
 </View>
 <ScrollView style={layout.scroll} contentContainerStyle={[styles.Content,{paddingBottom:bottom,paddingLeft:left,paddingRight:right}]} keyboardShouldPersistTaps="handled">
 {Children.map(props.children,child=>typeof child==='string'||typeof child==='number'?<Text style={[styles.ContentText,fonts[weights.Content]]}>{child}</Text>:child)}
 </ScrollView>
 </Dialog.Popup>
 </View>
}
export function ${name}(props:${name}Props){
 const {styles,weights}=sheets[useResolvedTheme()]
 const fonts=useFontStyles()
 const actionsRef=useRef<Drawer.Root.Actions>(null)
 const [internalOpen,setInternalOpen]=useState(${value(c, '$props.defaultOpen')})
 const open=props.open??internalOpen
 const [present,setPresent]=useState(open)
 const onExited=useCallback(()=>setPresent(false),[])
 useLayoutEffect(()=>{if(open) setPresent(true)},[open])
 function requestOpen(next:boolean){
   if(next===open) return
   if(props.open===undefined) setInternalOpen(next)
   props.onOpenChange?.(next)
 }
 return <Drawer.Root actionsRef={actionsRef} open={open||present} onOpenChange={requestOpen} swipeDirection="down">
 {props.triggerLabel?<Drawer.Trigger accessibilityLabel={props.triggerLabel} style={state=>[layout.button,styles.SheetTrigger,state.pressed&&{opacity:0.8}]}>
 <Text style={[layout.label,styles.SheetTriggerText,fonts[weights.SheetTrigger]]}>{props.triggerLabel}</Text></Drawer.Trigger>:null}
 <Drawer.Portal modalProps={{animationType:'none'}}>
 {/* A modal has its own window. Wait for its insets instead of laying out with the app window's bounds. */}
 <SafeAreaInsetsContext.Provider value={null}>
 <SafeAreaProvider>
 <Panel {...props} open={open} transition={${value(c, '$props.transition')}} actionsRef={actionsRef} onExited={onExited}/>
 </SafeAreaProvider>
 </SafeAreaInsetsContext.Provider>
 </Drawer.Portal>
 </Drawer.Root>
}
`
}
