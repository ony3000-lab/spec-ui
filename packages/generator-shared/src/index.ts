import {
  eventName,
  type LibraryIR,
  tokenKey,
  value,
  type IconAsset,
  type VectorNode,
  type ComponentIR,
  type Part,
} from '@spec-ui/compiler'

export { webStylesheet } from './web-styles.ts'
export { themeFiles, tokenSource } from './theme.ts'

const union = (values: readonly unknown[]) => values.map((v) => JSON.stringify(v)).join(' | ')

export function publicProps(c: ComponentIR) {
  const b = c.behavior
  const fields = Object.entries(c.props).map(([name, p]) => {
    const type =
      p.type === 'content'
        ? 'ReactNode'
        : p.type === 'asset'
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
  if ('emit' in b)
    fields.push(
      `${eventName(b.emit)}?: (${b.type === 'toggle' ? 'checked: boolean' : 'open' in b ? 'open: boolean' : ''}) => void`,
    )
  return fields.join('\n')
}

export function indexSource(library: LibraryIR) {
  const exports = library.components
    .map(
      ({ name }) =>
        `export { ${name}, type ${name}Props${name === 'Icon' ? ', type IconName, type IconSize, type IconColor' : ''} } from './${name}.js'`,
    )
    .join('\n')
  return `${exports}
    export {ThemeProvider,useTheme,type ThemeProviderProps,type ThemeContextValue} from './theme.js'
    export type {ThemeTokens,ThemeMode,ResolvedTheme,TypographyStyle,ThemeTypography} from './tokens.js'`
}

// Compile each drawing to JSX. The consumer does not need an XML parser.
function vector(node: VectorNode, tagFor: (name: string) => string): string {
  const tag = tagFor(node.tag)
  const attrs = Object.entries(node.attrs)
    .map(([key, v]) => `${key}={${JSON.stringify(v)}}`)
    .join(' ')
  const host =
    node.tag === 'svg'
      ? 'width={size} height={size} color={color} ' +
        (tag === 'svg' ? 'aria-hidden="true" focusable="false"' : 'accessible={false}')
      : ''
  const children = node.children.map((item) => vector(item, tagFor)).join('')
  return `<${tag} ${attrs} ${host}>${children}</${tag}>`
}

export function iconSource(
  c: ComponentIR,
  icons: IconAsset[],
  tagFor: (tag: string) => string,
  token: (name: string) => string,
) {
  const colors = Object.entries(c.variants!.color).map(([name, styles]) => {
    const key = tokenKey(styles[c.structure.id].color)
    return `${JSON.stringify(name)}:${token(key)}`
  })
  const draw = (node: VectorNode) => `(size,color)=>${vector(node, tagFor)}`
  const assets = icons.map(({ name, base, sizes }) => {
    const overrides = Object.entries(sizes).map(([size, v]) => `${size}:${draw(v)}`)
    return `${JSON.stringify(name)}:{base:${draw(base)},sizes:{${overrides.join(',')}}}`
  })
  return `
    export type IconName=${union(icons.map((i) => i.name))}
    export type IconColor=${union(c.props.color.values!)}
    export type IconSize=${union(c.props.size.values!)}
    export interface IconProps { ${publicProps(c)} }

    const colors={${colors.join(',')}} as const
    type Draw=(size:IconSize,color:string)=>ReactElement
    const drawings:Record<IconName,{base:Draw;sizes:Partial<Record<IconSize,Draw>>}>={
      ${assets.join(',\n')}
    }
    function drawIcon(name:IconName,size:IconSize,color:string){
      const item=drawings[name]
      return (item.sizes[size]??item.base)(size,color)
    }

    export function decorate(element: ReactElement<IconProps,typeof Icon>) {
      if (!isValidElement(element)||element.type!==Icon)throw Error('Expected an Icon in this slot')
      return cloneElement(element,{label:undefined})
    }
  `
}

export function iconImports(c: ComponentIR, native = false) {
  if (!c.parts.some((p) => p.type === 'Slot' || p.type === 'Icon')) return ''
  return `import { Icon,decorate, type IconProps,type IconName${native ? ', Foreground' : ''} } from './Icon.js'
    import type {ReactElement} from 'react'`
}

export function iconChild(c: ComponentIR, p: Part, wrap: (jsx: string) => string) {
  const source = value(c, p.source!)
  if (p.type === 'Slot') return `{${source}!=null && (${wrap(`{decorate(${source})}`)})}`
  const size = typeof p.size === 'string' ? value(c, p.size) : p.size
  return wrap(`<Icon name={${source}} ${size ? 'size={' + size + '}' : ''} />`)
}

export { variable, themeCSS, themeScopes, cssValue } from './theme-css.ts'
