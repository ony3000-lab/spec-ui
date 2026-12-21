import { tokenKey, type ComponentIR, type IconAsset, type VectorNode } from '@spec-ui/compiler'
import { variable } from '@spec-ui/generator-shared'
import { kebab, propsFor, union } from './props.ts'

function vector(node: VectorNode): string {
  const attrs = Object.entries(node.attrs).map(
    ([k, v]) => `'${k === 'viewBox' ? k : kebab(k)}': ${JSON.stringify(v)}`,
  )
  if (node.tag === 'svg')
    attrs.push("width:size,height:size,color,'aria-hidden':'true',focusable:'false'")
  const children = node.children.map(vector)
  return `h('${node.tag}',{${attrs.join(',')}}${children.length ? ', [' + children.join(',') + ']' : ''})`
}

export function icon(c: ComponentIR, icons: IconAsset[]) {
  const { declaration, options } = propsFor(c)
  const colors = Object.fromEntries(
    Object.entries(c.variants!.color).map(([name, rules]) => [
      name,
      `var(${variable(tokenKey(rules[c.structure.id].color))})`,
    ]),
  )
  const draw = (node: VectorNode) => `(size,color)=>${vector(node)}`
  const drawings = icons.map(({ name, base, sizes }) => {
    const overrides = Object.entries(sizes).map(([size, node]) => `${size}:${draw(node)}`)
    return `${JSON.stringify(name)}:{base:${draw(base)},sizes:{${overrides.join(',')}}}`
  })
  return `
    import { defineComponent, h, mergeProps, type VNode, type PropType } from 'vue'

    export type IconName=${union(icons.map((i) => i.name))}
    export type IconSize=${union(c.props.size.values!)}
    export type IconColor=${union(c.props.color.values!)}
    ${declaration}

    const colors=${JSON.stringify(colors)}
    type Draw = (size: IconSize, color:string) => VNode
    const drawings:Record<IconName,{base:Draw;sizes:Partial<Record<IconSize,Draw>>}> = {
      ${drawings.join(',\n')}
    }

    export const Icon=defineComponent((props:IconProps,{attrs})=>()=> {
      const {id, name, label, size=${c.props.size.default}, color='inherit'}=props
      const paint=color==='inherit'?'var(--sui-foreground, '+colors.default+')':colors[color]
      const item=drawings[name]
      return h('span',mergeProps(attrs,{id, class:'sui-Icon', role:label?'img':undefined,
        'aria-label':label||undefined,'aria-hidden':label?undefined:'true'}),
        [(item.sizes[size]??item.base)(size,paint)])
    },{${options}})
  `
}

export const iconSlot = `
  import {Comment, Fragment, Text, cloneVNode, h, isVNode, type VNode} from 'vue'
  import {Icon} from './Icon.js'

  function visible(nodes: VNode[]): VNode[] {
    return nodes.flatMap(node => {
      if(node.type === Comment || (node.type === Text && !String(node.children).trim()))return []
      if(node.type === Fragment && Array.isArray(node.children))return visible(node.children.filter(isVNode))
      return [node]
    })
  }
  export function iconSlot(slot:(()=>VNode[])|undefined, className:string) {
    const nodes = visible(slot?.() ?? [])
    if (!nodes.length) return null
    if (nodes.length !== 1 || nodes[0].type !== Icon) throw Error('Expected one Icon in this slot')
    return h('span',{class:className,'aria-hidden':'true'},[cloneVNode(nodes[0],{label:undefined})])
  }
`
