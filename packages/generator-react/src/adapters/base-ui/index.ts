import { preview } from './preview.ts'
import { iconChild, iconImports, iconSource, publicProps } from '@spec-ui/generator-shared'
import {
  content,
  eventName,
  type IconAsset,
  value,
  type ComponentIR,
  type Part,
} from '@spec-ui/compiler'
export { stylesheet } from './styles.ts'

export function component(c: ComponentIR, icons: IconAsset[]) {
  const b = c.behavior
  if (b.type === 'preview') return preview(c)
  if ('open' in b || b.type === 'text') throw Error('Unsupported behavior for React: ' + b.type)
  if (b.type === 'static')
    return `'use client'
    import {isValidElement,cloneElement,type ReactElement} from 'react'
    ${iconSource(
      c,
      icons,
      (tag) => tag,
      (key) => "'var(--sui-" + key.replaceAll('.', '-') + ")'",
    )}
    export function Icon({name,size=${c.props.size.default},color='inherit',label}:IconProps){
      const paint=color==='inherit'?'var(--sui-foreground, '+colors.default+')':colors[color]
      return <span className="sui-Icon" role={label?'img':undefined} aria-label={label||undefined} aria-hidden={label?undefined:true}>
        {drawIcon(name,size,paint)}
      </span>
    }`
  const prefix = 'sui-' + c.name
  const classes = [
    JSON.stringify(prefix),
    ...Object.keys(c.variants ?? {}).map(
      (name) => `'${prefix}-${name}-' + ${value(c, '$props.' + name)}`,
    ),
    'props.className',
  ]
  const callback = `props.${eventName(b.emit)}`
  const action = b.type === 'action'
  const events = action
    ? `type="button" onClick={() => ${callback}?.()}`
    : `nativeButton render={<button type="button" />}
      checked={${value(c, b.checked)}}
      defaultChecked={${value(c, b.checked)} === undefined ? ${value(c, b.defaultChecked)} : undefined}
      onCheckedChange={(checked)=>${callback}?.(checked)}`
  function child(p: Part): string {
    if (p.type === 'Icon' || p.type === 'Slot')
      return iconChild(c, p, (jsx) => `<span className="${prefix}__${p.id}">${jsx}</span>`)
    const tag = p.type === 'ToggleThumb' ? 'Primitive.Thumb' : 'span'
    const body = p.type === 'Text' ? `{${content(c, p)}}` : (p.children?.map(child).join('') ?? '')
    return `<${tag} className="${prefix}__${p.id}">${body}</${tag}>`
  }
  const tag = action ? 'Primitive' : 'Primitive.Root'
  return `'use client'
    ${iconImports(c)}
    import type { Ref } from 'react'
    import { ${action ? 'Button' : 'Switch'} as Primitive } from '@base-ui/react/${action ? 'button' : 'switch'}'

    export interface ${c.name}Props {
      ${publicProps(c)}
      className?: string
      id?: string
      ref?: Ref<HTMLButtonElement>
    }

    export function ${c.name}(props: ${c.name}Props) {
      return <${tag}
        className={[${classes.join(',')}].filter(Boolean).join(' ')}
        ref={props.ref}
        id={props.id}
        aria-label={${value(c, c.accessibility.label)}}
        disabled={${value(c, b.disabled)}}
        ${events}
      >${c.structure.children?.map(child).join('') ?? ''}</${tag}>
    }`
}
