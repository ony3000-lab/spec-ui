import { fontWeights, tokenValues, type LibraryIR, type Token } from '@spec-ui/compiler'

const tokenTypes: Record<Token['type'], string> = {
  color: 'string',
  dimension: 'number',
  fontSize: 'number',
  lineHeight: 'number',
  letterSpacing: 'number',
  opacity: 'number',
  fontWeight: fontWeights.join(' | '),
}

export function tokenSource(
  { themes: { light, dark }, typography }: LibraryIR,
  target: 'react' | 'react-native' | 'vue',
) {
  const native = target === 'react-native'
  const lengthType = target === 'vue' ? 'string' : 'number'
  // Vue serializes numeric inline styles without units. React adds px except for line-height.
  const styles = Object.entries(typography).map(([name, value]) => {
    const style =
      target === 'vue'
        ? {
            fontSize: value.fontSize + 'px',
            lineHeight: value.lineHeight + 'px',
            letterSpacing: value.letterSpacing + 'px',
          }
        : native
          ? value
          : { ...value, lineHeight: value.lineHeight + 'px' }
    return `${JSON.stringify(name)}: Object.freeze(${JSON.stringify(style)})`
  })
  const fields = Object.keys(light.tokens).map(
    (k) => `readonly ${JSON.stringify(k)}: ${tokenTypes[light.tokens[k].type]}`,
  )
  return `
      export type ResolvedTheme='light'|'dark'
      export type ThemeMode=ResolvedTheme|'system'
      export interface ThemeTokens { ${fields.join('\n')} }
      export ${target === 'vue' ? 'type TypographyStyle =' : 'interface TypographyStyle'} {
        readonly fontSize: ${lengthType}
        readonly lineHeight: ${native ? 'number' : 'string'}
        readonly letterSpacing: ${lengthType}
      }
      export type ThemeTypography = Readonly<Record<${
        Object.keys(typography)
          .map((name) => JSON.stringify(name))
          .join(' | ') || 'never'
      }, TypographyStyle>>
      export const typography:ThemeTypography=Object.freeze({${styles.join(',')}})
      export const tokens:ThemeTokens=${JSON.stringify(tokenValues(light))}
      export const palettes:Record<ResolvedTheme,ThemeTokens>={
        light: tokens, dark: ${dark ? JSON.stringify(tokenValues(dark)) : 'tokens'}
      }
      export const availableThemes:readonly ResolvedTheme[]=Object.freeze(${dark ? "['light','dark']" : "['light']"} as const)
    `
}

export function themeFiles(library: LibraryIR, platform: 'web' | 'native') {
  const native = platform === 'native'
  return {
    'tokens.ts': tokenSource(library, native ? 'react-native' : 'react'),
    'theme.tsx': `
      'use client'
      import {createContext,useContext,useCallback,useMemo,useState,type ReactNode} from 'react'
      import {availableThemes,palettes,typography,type ThemeTypography,type ResolvedTheme,type ThemeMode,type ThemeTokens} from './tokens.js'
      ${native ? "import {useColorScheme as useSystemTheme} from 'react-native'" : webSystemHook}
      ${native ? nativeFonts : ''}

      export interface ThemeProviderProps {
        children:ReactNode
        mode?: ThemeMode
        defaultMode?: ThemeMode
        onModeChange?: (mode:ThemeMode)=>void
        ${native ? 'fonts?:ThemeFonts' : ''}
      }
      export interface ThemeContextValue {
        mode:ThemeMode
        resolvedTheme:ResolvedTheme
        availableThemes:readonly ResolvedTheme[]
        tokens:ThemeTokens
        readonly typography:ThemeTypography
        setMode:(mode:ThemeMode)=>void
      }
      const ThemeContext=createContext<ThemeContextValue | null>(null)
      export function ThemeProvider({children,mode:controlled,defaultMode='light',onModeChange${native ? ',fonts' : ''}}:ThemeProviderProps){
        ${native ? 'const inheritedFonts=useInheritedFonts(fonts)' : ''}
        const [local,setLocal]=useState<ThemeMode>(defaultMode)
        const mode=controlled??local
        const system=useSystemTheme()
        const requested=mode==='system'?system:mode
        const resolvedTheme:ResolvedTheme=requested==='dark'&&availableThemes.includes('dark')?'dark':'light'
        const setMode=useCallback((next:ThemeMode)=>{
          if(next===mode)return
          if(controlled===undefined)setLocal(next)
          onModeChange?.(next)
        },[controlled,mode,onModeChange])
        const value=useMemo<ThemeContextValue>(()=>({
          mode,resolvedTheme,availableThemes,typography,tokens:palettes[resolvedTheme],setMode
        }),[mode,resolvedTheme,setMode])
        return <ThemeContext.Provider value={value}>
          ${native ? '<FontContext.Provider value={inheritedFonts}>{children}</FontContext.Provider>' : '<div data-theme={mode} style={{display:"contents"}}>{children}</div>'}
        </ThemeContext.Provider>
      }
      export function useTheme():ThemeContextValue{
        const context=useContext(ThemeContext)
        if(!context)throw Error('useTheme requires a ThemeProvider')
        return context
      }
      ${native ? "export function useResolvedTheme():ResolvedTheme{return useContext(ThemeContext)?.resolvedTheme ?? 'light'}" : ''}
    `,
  }
}

const nativeFonts = `
  export interface ThemeFonts {
    readonly regular?: string
    readonly medium?: string
    readonly semibold?: string
    readonly bold?: string
  }
  const FontContext=createContext<ThemeFonts>({})
  export function useThemeFonts() {
    return useContext(FontContext)
  }
  function useInheritedFonts(fonts:ThemeFonts = {}) {
    const parent=useThemeFonts()
    const {
      regular=parent.regular,
      medium=parent.medium,
      semibold=parent.semibold,
      bold=parent.bold,
    }=fonts
    return useMemo(()=>({regular,medium,semibold,bold}),[regular,medium,semibold,bold])
  }
`

// Keep the server snapshot stable. CSS handles the first system-mode paint.
const webSystemHook = `
  import {useSyncExternalStore} from 'react'
  const preference = '(prefers-color-scheme: dark)'
  function subscribe(listener:()=>void) {
    const query=window.matchMedia?.(preference)
    query?.addEventListener('change',listener)
    return ()=>query?.removeEventListener('change',listener)
  }
  function getSnapshot() { return window.matchMedia?.(preference).matches??false }
  function useSystemTheme(){
    return useSyncExternalStore(subscribe,getSnapshot,()=>false)?'dark':'light'
  }
`
