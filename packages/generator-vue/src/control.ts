import { content, propName, value, type ComponentIR, type Part } from '@spec-ui/compiler'
import { toggle } from './adapters/reka-ui/toggle.ts'
import { kebab, propsFor } from './props.ts'

export function control(c: ComponentIR) {
  const b = c.behavior
  if (b.type !== 'action' && b.type !== 'toggle') throw Error('Unsupported control: ' + b.type)
  const { declaration, options } = propsFor(c)
  const prefix = 'sui-' + c.name
  const classes = [
    JSON.stringify(prefix),
    ...Object.keys(c.variants ?? {}).map(
      (name) => `'${prefix}-${name}-' + ${value(c, '$props.' + name)}`,
    ),
  ]
  function child(p: Part): string {
    const cls = `'${prefix}__${p.id}'`
    if (p.type === 'ToggleThumb') return `h(SwitchThumb,{class:${cls}})`
    if (p.type === 'Slot') return `iconSlot(slots['${kebab(propName(p.source!))}'], ${cls})`
    if (p.type === 'Icon') {
      const size = typeof p.size === 'string' ? value(c, p.size) : p.size
      return `h('span',{class:${cls}}, [h(Icon,{name:${value(c, p.source!)},size:${size}})])`
    }
    const children = p.type === 'Text' ? content(c, p) : (p.children?.map(child).join(',') ?? '')
    return `h('span',{class:${cls}},[${children}])`
  }
  const children = c.structure.children?.map(child).join(',') ?? ''
  const attrs = `id:props.id, class:[${classes.join(',')}], 'aria-label':${value(c, c.accessibility.label)},
    disabled:${value(c, b.disabled)}`
  const adapter =
    b.type === 'toggle'
      ? toggle(c, attrs, children)
      : {
          imports: '',
          emits: `${b.emit}:()=>true`,
          setup: `return () => {
        const disabled=${value(c, b.disabled)}
        return h('button',mergeProps(attrs,{
          ${attrs}, type:'button', 'data-disabled':disabled?'':undefined,
          onClick(){if(!disabled)emit('${b.emit}')}
        }),[${children}])
      }`,
        }
  return `
    import {defineComponent, h, mergeProps,type PropType,type SlotsType,type VNode} from 'vue'
    ${adapter.imports}
    ${c.parts.some((p) => p.type === 'Icon') ? "import {Icon,type IconName} from './Icon.js'" : ''}
    ${c.parts.some((p) => p.type === 'Slot') ? "import {iconSlot} from './icon-slot.js'" : ''}
    ${declaration}
    export const ${c.name}=defineComponent((props:${c.name}Props,{attrs,emit,slots})=>{
      ${adapter.setup}
    },{${options}emits:{${adapter.emits}}})
  `
}
