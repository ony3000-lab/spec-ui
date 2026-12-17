import type { IconAsset } from './icons.ts'

export type Scalar = string | boolean | number
export interface SlotValue {
  component: 'Icon'
  props: Record<string, Scalar>
}
export type Value = Scalar | SlotValue
export type Prop = {
  type: 'string' | 'boolean' | 'enum' | 'asset' | 'slot' | 'content' | 'number'
  values?: (string | number)[]
  accepts?: 'Icon'
  collection?: 'icons'
  required?: boolean
  default?: Scalar
}
export type Styles = Record<string, string>
export type Overrides = Record<string, Styles>
export interface Part {
  id: string
  type:
    | 'Box'
    | 'Text'
    | 'Action'
    | 'Toggle'
    | 'ToggleThumb'
    | 'Icon'
    | 'Slot'
    | 'Preview'
    | 'PreviewTrigger'
    | 'PreviewPopup'
    | 'Content'
    | 'Sheet'
    | 'SheetTrigger'
    | 'SheetBackdrop'
    | 'SheetPanel'
    | 'SheetTitle'
    | 'SheetClose'
  source?: string
  size?: number | string
  content?: string
  styles?: Styles
  layout?: { direction?: string; align?: string; justify?: string }
  children?: Part[]
}
export type Platform = 'web' | 'native'
export interface Component {
  platforms?: Platform[]
  version: 1
  name: string
  description?: string
  props: Record<string, Prop>
  events?: Record<string, { payload: 'void' | 'boolean' }>
  behavior:
    | { type: 'preview' | 'sheet'; open: string; defaultOpen: string; emit: string }
    | { type: 'static' }
    | { type: 'text' }
    | ({ emit: string; disabled: string } & (
        | { type: 'action' }
        | { type: 'toggle'; checked: string; defaultChecked: string }
      ))
  accessibility: {
    role: 'button' | 'switch' | 'image' | 'link' | 'dialog' | 'text'
    label: string
    decorativeWhenUnlabeled?: boolean
  }
  structure: Part
  variants?: Record<string, Record<string, Overrides>>
  states?: Partial<Record<'checked' | 'pressed' | 'disabled', Overrides>>
  examples: { name: string; props: Record<string, Value> }[]
}
export type Token = {
  type:
    | 'color'
    | 'dimension'
    | 'opacity'
    | 'fontWeight'
    | 'fontSize'
    | 'lineHeight'
    | 'letterSpacing'
  value: string | number
}
export type Typography<T> = Record<'fontSize' | 'lineHeight' | 'letterSpacing', T>
export type Theme = {
  version: 1
  name: string
  tokens: Record<string, Token>
  typography?: Record<string, Typography<string>>
}
export type ComponentIR = Component & { platforms: Platform[]; parts: Part[] }
export interface ThemeCollection {
  light: Theme
  dark?: Theme
}
export interface LibraryIR {
  themes: ThemeCollection
  typography: Record<string, Typography<number>>
  theme: Theme
  components: ComponentIR[]
  icons: IconAsset[]
}
