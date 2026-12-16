import { tokenValues, type ThemeCollection } from '@spec-ui/compiler'

export function themeFiles({ light, dark }: ThemeCollection, platform: 'web' | 'native') {
  const native = platform === 'native'
  const fields = Object.keys(light.tokens).map(
    (k) =>
      `readonly ${JSON.stringify(k)}: ${light.tokens[k].type === 'color' ? 'string' : 'number'}`,
  )
  return {
    'tokens.ts': `
      export type ResolvedTheme='light'|'dark'
      export type ThemeMode=ResolvedTheme|'system'
      export interface ThemeTokens { ${fields.join('\n')} }
      export const tokens:ThemeTokens=${JSON.stringify(tokenValues(light))}
      export const palettes:Record<ResolvedTheme,ThemeTokens>={
        light: tokens, dark: ${dark ? JSON.stringify(tokenValues(dark)) : 'tokens'}
      }
      export const availableThemes:readonly ResolvedTheme[]=Object.freeze(${dark ? "['light','dark']" : "['light']"} as const)
    `,
    'theme.tsx': `
      'use client'
      import {createContext,useContext,useCallback,useMemo,useState,type ReactNode} from 'react'
      import {availableThemes,palettes,type ResolvedTheme,type ThemeMode,type ThemeTokens} from './tokens.js'
      ${native ? "import {useColorScheme as useSystemTheme} from 'react-native'" : webSystemHook}

      export interface ThemeProviderProps {
        children:ReactNode
        mode?: ThemeMode
        defaultMode?: ThemeMode
        onModeChange?: (mode:ThemeMode)=>void
      }
      export interface ThemeContextValue {
        mode:ThemeMode
        resolvedTheme:ResolvedTheme
        availableThemes:readonly ResolvedTheme[]
        tokens:ThemeTokens
        setMode:(mode:ThemeMode)=>void
      }
      const ThemeContext=createContext<ThemeContextValue | null>(null)
      export function ThemeProvider({children,mode:controlled,defaultMode='light',onModeChange}:ThemeProviderProps){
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
          mode,resolvedTheme,availableThemes,tokens:palettes[resolvedTheme],setMode
        }),[mode,resolvedTheme,setMode])
        return <ThemeContext.Provider value={value}>
          ${native ? '{children}' : '<div data-theme={mode} style={{display:"contents"}}>{children}</div>'}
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
