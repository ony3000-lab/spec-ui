import { propName, value, type ComponentIR } from '@spec-ui/compiler'

export function toggle(c: ComponentIR, attrs: string, children: string) {
  const b = c.behavior
  if (b.type !== 'toggle') throw Error('Expected toggle behavior')
  const event = 'update:' + propName(b.checked)
  return {
    imports: `import {SwitchRoot,SwitchThumb} from 'reka-ui'
      import {useSelection} from './model.js'`,
    emits: `'${event}':(checked:boolean)=>typeof checked==='boolean'`,
    setup: `
      const [checked,request]=useSelection<boolean>(
        ()=>${value(c, b.checked)}, props.${propName(b.defaultChecked)} ?? false,
        next=>emit('${event}',next))
      return () => h(SwitchRoot,mergeProps(attrs,{
        ${attrs},modelValue:checked.value,'onUpdate:modelValue':request
      }),()=>[${children}])
    `,
  }
}
