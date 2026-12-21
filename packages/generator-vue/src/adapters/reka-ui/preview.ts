import { value, type ComponentIR } from '@spec-ui/compiler'
import { propsFor } from '../../props.ts'

export function preview(c: ComponentIR) {
  const { declaration, options } = propsFor(c)
  const prop = (key: string) => value(c, '$props.' + key)
  const prefix = 'sui-' + c.name
  return `
    import {defineComponent,h,mergeProps,shallowRef,watchEffect,
      type PropType,type SlotsType,type VNode} from 'vue'
    import {HoverCardRoot,HoverCardTrigger,HoverCardPortal,HoverCardContent} from 'reka-ui'
    import {useSelection} from './model.js'
    ${declaration}

    export const ${c.name}=defineComponent((props:${c.name}Props,{attrs,slots,emit})=>{
      const [open,request]=useSelection<boolean>(()=>props.open, ${prop('defaultOpen')},
        next=>emit('update:open',next))
      const anchor=shallowRef<{$el:HTMLAnchorElement}>()
      const theme=shallowRef<string>()
      // The portal leaves the CSS scope. Watch only the link's ancestors while open.
      watchEffect(cleanup=>{
        if(!open.value)return
        const link=anchor.value?.$el
        if(!link)return
        const update=()=>{theme.value=link.closest<HTMLElement>('[data-theme]')?.dataset.theme}
        update()
        const observer=new MutationObserver(update)
        for(let el: HTMLElement|null=link;el;el=el.parentElement)
          observer.observe(el,{attributes:true,attributeFilter:['data-theme']})
        cleanup(()=>observer.disconnect())
      })
      return ()=>h(HoverCardRoot,{
        open:open.value,'onUpdate:open':request,
        openDelay:${prop('openDelay')},closeDelay:${prop('closeDelay')}
      },()=>[
        h(HoverCardTrigger,mergeProps(attrs,{
          ref:anchor, id:props.id, class:'${prefix}',href:props.href
        }),()=>props.label),
        h(HoverCardPortal,null,()=>h(HoverCardContent,{
          class:'${prefix}__positioner ${prefix}__popup', 'data-theme':theme.value,
          'aria-hidden':'true', side:${prop('side')},align:${prop('align')},
          sideOffset:8, collisionPadding:12
        },()=>h('div',{class:'${prefix}__body',inert:true},slots.default?.())))
      ])
    },{${options} emits:{'update:open':(open:boolean)=>typeof open==='boolean'}})
  `
}
