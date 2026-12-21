export const model = `
  import { computed, ref } from 'vue'

  // A controlled value changes only when its owner accepts a request.
  export function useSelection<T extends boolean | string>(
    controlled: () => T | undefined, initial: T, emit: (next: T) => void
  ) {
    const local = ref(initial)
    const value = computed(() => controlled() ?? local.value)
    function request(next: T) {
      if (next === value.value) return
      if (controlled() === undefined) local.value = next
      emit(next)
    }
    return [value, request] as const
  }
`

export const theme = `
  import { computed, defineComponent, h, inject, onMounted, onUnmounted, provide, ref,
    type ComputedRef, type InjectionKey, type PropType, type SlotsType, type VNode } from 'vue'
  import { availableThemes, palettes, typography,
    type ResolvedTheme, type ThemeMode, type ThemeTokens, type ThemeTypography } from './tokens.js'
  import { useSelection } from './model.js'

  export interface ThemeProviderProps {
    mode?: ThemeMode
    defaultMode?: ThemeMode
  }
  export interface ThemeContextValue {
    readonly mode: ComputedRef<ThemeMode>
    readonly resolvedTheme: ComputedRef<ResolvedTheme>
    readonly availableThemes: readonly ResolvedTheme[]
    readonly tokens: ComputedRef<ThemeTokens>
    readonly typography: ThemeTypography
    readonly setMode: (mode: ThemeMode) => void
  }

  const key: InjectionKey<ThemeContextValue> = Symbol('Spec UI theme')
  const hasDark = availableThemes.includes('dark')
  Object.freeze(palettes.light)
  Object.freeze(palettes.dark)

  export function useTheme(): ThemeContextValue {
    const context = inject(key, null)
    if (!context) throw Error('useTheme requires a ThemeProvider')
    return context
  }

  export const ThemeProvider = defineComponent((props: ThemeProviderProps, {emit, slots}) => {
    const [mode, setMode] = useSelection<ThemeMode>(() => props.mode, props.defaultMode ?? 'light',
      next => emit('update:mode', next))
    // CSS handles the first paint. Keep server and hydration snapshots identical.
    const dark = ref(false)
    let query: MediaQueryList | undefined
    function update() { dark.value = query?.matches ?? false }
    onMounted(() => {
      if (!hasDark) return
      query = window.matchMedia?.('(prefers-color-scheme: dark)')
      update()
      query?.addEventListener('change', update)
    })
    onUnmounted(() => query?.removeEventListener('change', update))

    const resolvedTheme = computed<ResolvedTheme>(() =>
      hasDark && (mode.value === 'dark' || (mode.value === 'system' && dark.value)) ? 'dark' : 'light')
    const tokens = computed(() => palettes[resolvedTheme.value])
    provide(key, { mode, resolvedTheme, tokens, availableThemes, typography, setMode })
    return () => h('div', { 'data-theme': mode.value, style: {display:'contents'} }, slots.default?.())
  }, {
    name: 'ThemeProvider',
    props: {mode: String as PropType<ThemeMode>, defaultMode: String as PropType<ThemeMode>},
    emits: { 'update:mode': (mode: ThemeMode) => ['light', 'dark', 'system'].includes(mode) },
    slots: {} as SlotsType<{ default: () => VNode[] }>
  })
`
