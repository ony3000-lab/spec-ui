import { propName, eventName } from './validate.ts'
import type { ComponentIR, LibraryIR, Part, Styles } from './types.ts'

export type Output = Record<string, string>
export interface Generator {
  target: 'react' | 'react-native'
  generate(library: LibraryIR): Output
}

export function value(c: ComponentIR, ref: string) {
  const name = propName(ref)
  const fallback = c.props[name].default
  return fallback === undefined ? `props.${name}` : `(props.${name} ?? ${JSON.stringify(fallback)})`
}

export function publicProps(c: ComponentIR) {
  const b = c.behavior
  const fields = Object.entries(c.props).map(([name, p]) => {
    const type =
      p.type === 'asset'
        ? 'IconName'
        : p.type === 'slot'
          ? 'ReactElement<IconProps, typeof Icon>'
          : c.name === 'Icon' && name === 'size'
            ? 'IconSize'
            : c.name === 'Icon' && name === 'color'
              ? 'IconColor'
              : (p.values?.map((v) => JSON.stringify(v)).join(' | ') ?? p.type)
    return `${name}${p.required ? '' : '?'}: ${type}`
  })
  if (b.type !== 'static')
    fields.push(`${eventName(b.emit)}?: (${b.type === 'toggle' ? 'checked: boolean' : ''}) => void`)
  return fields.join('\n')
}

export function indexSource(library: LibraryIR) {
  return library.components
    .map(
      ({ name }) =>
        `export { ${name}, type ${name}Props${name === 'Icon' ? ', type IconName, type IconSize, type IconColor' : ''} } from './${name}.js'`,
    )
    .join('\n')
}

export function content(c: ComponentIR, part: Part) {
  return part.content?.startsWith('$') ? value(c, part.content) : JSON.stringify(part.content)
}

// Both targets apply overrides in this order. Disabled wins over pressed/checked.
export function rules(c: ComponentIR, part: Part) {
  const result: { styles: Styles; variant?: [string, string | number]; state?: string }[] = [
    { styles: part.styles ?? {} },
  ]
  for (const [key, values] of Object.entries(c.variants ?? {})) {
    for (const [v, overrides] of Object.entries(values)) {
      if (Object.hasOwn(overrides, part.id))
        result.push({
          variant: [key, typeof c.props[key].values?.[0] === 'number' ? Number(v) : v],
          styles: overrides[part.id],
        })
    }
  }
  for (const state of ['pressed', 'checked', 'disabled'] as const) {
    const overrides = c.states?.[state]
    if (overrides && Object.hasOwn(overrides, part.id))
      result.push({ state, styles: overrides[part.id] })
  }
  return result
}

export function layout(part: Part) {
  const align = (s?: string) => (s === 'start' || s === 'end' ? 'flex-' + s : s)
  const { direction = 'column', align: items = 'stretch', justify = 'start' } = part.layout ?? {}
  return part.type === 'Text'
    ? {}
    : { flexDirection: direction, alignItems: align(items), justifyContent: align(justify) }
}
