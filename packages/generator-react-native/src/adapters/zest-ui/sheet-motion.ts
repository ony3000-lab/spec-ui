// Emitted in each native sheet module. The portal stays visible until exit completes.
export const sheetMotion = `
function useReduceMotion() {
  const [reduced, setReduced] = useState<boolean | null>(null)
  useEffect(() => {
    // A live change takes precedence over a slower initial query.
    let pending = true
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      pending = false
      setReduced(value)
    })
    AccessibilityInfo.isReduceMotionEnabled().then(
      (value) => {
        if (pending) setReduced(value)
      },
      () => {
        if (pending) setReduced(true)
      },
    )
    return () => {
      pending = false
      subscription.remove()
    }
  }, [])
  return reduced
}

function useSheetMotion(open: boolean, transition: Transition, onExited: () => void) {
  const reduced = useReduceMotion()
  const immediate = transition === 'none' || reduced === true
  const translateY = useAnimatedValue(0)
  const opacity = useAnimatedValue(0)
  const height = useRef(0)
  const [measured, setMeasured] = useState(false)
  const [moving, setMoving] = useState(false)

  // Decide between exit and recovery after the owner has handled onOpenChange.
  const [releases, release] = useReducer((n: number) => n + 1, 0)
  const lastRelease = useRef(0)
  function onLayout(event: LayoutChangeEvent) {
    const next = event.nativeEvent.layout.height
    if (next <= 0) return
    if (!height.current && transition === 'slide' && !immediate) translateY.setValue(next)
    height.current = next
    setMeasured(true)
  }

  useLayoutEffect(() => {
    const returning = open && releases !== lastRelease.current
    lastRelease.current = releases
    if (immediate || !measured || reduced === null) {
      if (open && (immediate || returning)) translateY.setValue(0)
      if (immediate && measured) opacity.setValue(open ? 1 : 0)
      setMoving(false)
      if (!open) onExited()
      return
    }
    if (open && !returning && transition === 'fade') translateY.setValue(0)
    const config = {
      duration: open && !returning ? 250 : 200,
      easing: open ? Easing.out(Easing.ease) : Easing.in(Easing.ease),
      useNativeDriver: true,
    }
    const animations = returning
      ? []
      : [Animated.timing(opacity, { ...config, toValue: open ? 1 : 0 })]
    if (transition === 'slide' || returning) {
      animations.push(
        Animated.timing(translateY, { ...config, toValue: open ? 0 : height.current }),
      )
    }
    const animation = Animated.parallel(animations)
    let active = true
    setMoving(true)
    animation.start(({ finished }) => {
      if (!active || !finished) return
      setMoving(false)
      if (!open) onExited()
    })
    return () => {
      active = false
      animation.stop()
    }
  }, [open, measured, transition, opacity, translateY, onExited, releases, immediate, reduced])

  // A newly presented Android modal can report provisional bounds before layout.
  // Reveal both layers in the same commit, even when skipping the animation.
  const hidden = !measured || (immediate ? !open : reduced === null)
  const panelOpacity = hidden ? { opacity: 0 } : transition === 'fade' && !immediate ? { opacity } : null
  const scrimOpacity = hidden ? 0 : immediate ? 1 : opacity
  return { onLayout, translateY, opacity: scrimOpacity, panelOpacity, moving, release }
}
`
