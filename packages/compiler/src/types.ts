export type Value = string | boolean
export type Prop = {
  type: 'string' | 'boolean' | 'enum'
  values?: string[]
  required?: boolean
  default?: Value
}
export type Styles = Record<string, string>
export type Overrides = Record<string, Styles>
export interface Part {
  id: string
  type: 'Box' | 'Text' | 'Action' | 'Toggle' | 'ToggleThumb'
  content?: string
  styles?: Styles
  layout?: { direction?: string; align?: string; justify?: string }
  children?: Part[]
}
export interface Component {
  version: 1
  name: string
  description?: string
  props: Record<string, Prop>
  events: Record<string, { payload: 'void' | 'boolean' }>
  behavior: { emit: string; disabled: string } & (
    | { type: 'action' }
    | { type: 'toggle'; checked: string; defaultChecked: string }
  )
  accessibility: { role: 'button' | 'switch'; label: string }
  structure: Part
  variants?: Record<string, Record<string, Overrides>>
  states?: Partial<Record<'checked' | 'pressed' | 'disabled', Overrides>>
  examples: { name: string; props: Record<string, Value> }[]
}
export type Token = { type: 'color' | 'dimension' | 'opacity'; value: string | number }
export type Theme = { version: 1; name: string; tokens: Record<string, Token> }
export type ComponentIR = Component & { parts: Part[] }
export interface LibraryIR {
  theme: Theme
  components: ComponentIR[]
}
