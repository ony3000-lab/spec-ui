// Emitted in each native sheet module. The portal must stay visible until exit completes.
export const sheetMotion = `
function useSheetMotion(open:boolean, transition:Transition, onExited:()=>void) {
  const translateY=useAnimatedValue(0)
  const opacity=useAnimatedValue(transition==='none'?1:0)
  const height=useRef(0)
  const [measured,setMeasured]=useState(false)
  function onLayout(event:LayoutChangeEvent){
    const next=event.nativeEvent.layout.height
    if(next<=0) return
    if(!height.current && transition==='slide') translateY.setValue(next)
    height.current=next
    setMeasured(true)
  }

  useLayoutEffect(()=>{
    if(transition==='none' || !measured) {
      if(transition==='none'){
        translateY.setValue(0)
        opacity.setValue(open?1:0)
      }
      if(!open) onExited()
      return
    }
    const config={
      duration:open?250:200,
      easing:open?Easing.out(Easing.ease):Easing.in(Easing.ease),
      useNativeDriver:true,
    }
    const animations=[Animated.timing(opacity,{...config,toValue:open?1:0})]
    if(transition==='slide'){
      animations.push(Animated.timing(translateY,{...config,toValue:open?0:height.current}))
    }
    const animation=Animated.parallel(animations)
    let active=true
    animation.start(({finished})=>{
      if(active && finished && !open) onExited()
    })
    return ()=>{
      active=false
      animation.stop()
    }
  },[open,measured,transition,opacity,translateY,onExited])

  const panelOpacity=transition==='fade'?{opacity}:transition==='slide'&&!measured?{opacity:0}:null
  return {onLayout,translateY,opacity,panelOpacity}
}
`
