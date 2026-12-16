import { overlayFallbacks, tokenKey, value, type ComponentIR, type Part } from '@spec-ui/compiler'
import { variable, publicProps } from '@spec-ui/generator-shared'

export function preview(c: ComponentIR) {
  const name = c.name
  const prop = (key: string) => value(c, '$props.' + key)
  return `'use client'
import {useRef,useImperativeHandle,useLayoutEffect,useState,type ReactNode,type Ref,type RefObject} from 'react'
import {PreviewCard as Card} from '@base-ui/react/preview-card'

export interface ${name}Props{
${publicProps(c)}
className?:string
id?:string
ref?:Ref<HTMLAnchorElement>
}

// A portal under body escapes clipping, but it also leaves the trigger's CSS scope.
// Observe only the trigger's ancestors, and only while the popup is mounted.
function Panel({anchor,side,align,children}:Pick<${name}Props,'side'|'align'|'children'>&{anchor:RefObject<HTMLElement|null>}){
 const [theme,setTheme]=useState<string>()
 useLayoutEffect(()=>{
 const link=anchor.current
 if(!link)return
 const update=()=>setTheme(link.closest<HTMLElement>('[data-theme]')?.dataset.theme)
 update()
 const observer=new MutationObserver(update)
 for(let el:HTMLElement|null=link;el;el=el.parentElement)
   observer.observe(el,{attributes:true,attributeFilter:['data-theme']})
 return ()=>observer.disconnect()
 },[anchor])
 return <Card.Positioner data-theme={theme} className="sui-${name}__positioner" side={side} align={align} sideOffset={8} collisionPadding={12}>
 <Card.Popup className="sui-${name}__popup" aria-hidden="true">
 <div inert className="sui-${name}__body">{children}</div>
 </Card.Popup>
 </Card.Positioner>
}
export function ${name}(props:${name}Props){
const anchor=useRef<HTMLAnchorElement>(null)
useImperativeHandle(props.ref,()=>anchor.current!,[])
return <Card.Root open={props.open} defaultOpen={props.open===undefined?${prop('defaultOpen')}:undefined}
 onOpenChange={open=>props.onOpenChange?.(open)}>
 <Card.Trigger id={props.id} ref={anchor} href={props.href} delay={${prop('openDelay')}} closeDelay={${prop('closeDelay')}}
 className={['sui-${name}',props.className].filter(Boolean).join(' ')}>{props.label}</Card.Trigger>
 <Card.Portal><Panel anchor={anchor} side={${prop('side')}} align={${prop('align')}}>{props.children}</Panel></Card.Portal>
</Card.Root>
}`
}

function declarations(part: Part) {
  return Object.entries(part.styles ?? {})
    .map(([key, ref]) => {
      const token = tokenKey(ref)
      const fallback = overlayFallbacks[token]?.value
      const v = `var(${variable(token)}${fallback === undefined ? '' : ', ' + fallback})`
      const property =
        key === 'radius' ? 'border-radius' : key.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())
      return `${property}:${v};`
    })
    .join('')
}

export function previewStyles(c: ComponentIR) {
  const root = '.sui-' + c.name
  const [, trigger, popup, body] = c.parts
  return `${root}{text-decoration:underline;text-underline-offset:0.2em;${declarations(trigger)}}
 ${root}:focus-visible{outline:2px solid var(--sui-focus-ring, Highlight);outline-offset:3px}
 ${root}__positioner{z-index:1000;max-width:var(--available-width)}
 ${root}__popup{box-sizing:border-box;border:1px solid;max-width:min(22rem,calc(100vw - 24px),var(--available-width));overflow-wrap:anywhere;box-shadow:0 8px 28px rgb(0 0 0 / 14%);${declarations(popup)}}
 ${root}__body{${declarations(body)}}`
}
