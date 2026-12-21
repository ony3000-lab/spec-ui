import type { ComponentIR, Prop } from '@spec-ui/compiler'

export const union = (values: readonly unknown[]) =>
  values.map((v) => JSON.stringify(v)).join(' | ')
export const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())

function propType(c: ComponentIR, name: string, prop: Prop) {
  if (prop.type === 'asset') return 'IconName'
  if (c.name === 'Icon' && name === 'size') return 'IconSize'
  if (c.name === 'Icon' && name === 'color') return 'IconColor'
  return prop.values ? union(prop.values) : prop.type
}

// Derive both the public TypeScript interface and Vue's runtime props from the same spec.
export function propsFor(c: ComponentIR) {
  const fields: string[] = ['id?: string']
  const options: string[] = ['id: String']
  const slots: string[] = []
  for (const [name, prop] of Object.entries(c.props)) {
    if (prop.type === 'slot' || prop.type === 'content') {
      const slot = prop.type === 'content' ? 'default' : kebab(name)
      slots.push(`'${slot}'${prop.required ? '' : '?'}: () => VNode[]`)
      continue
    }
    const type = propType(c, name, prop)
    fields.push(`${name}${prop.required ? '' : '?'}: ${type}`)
    const ctor =
      prop.type === 'boolean'
        ? 'Boolean'
        : prop.type === 'number' || typeof prop.values?.[0] === 'number'
          ? 'Number'
          : 'String'
    // Vue casts an absent Boolean to false unless a default (including undefined) is set.
    const setting = prop.required ? 'required: true' : `default: ${JSON.stringify(prop.default)}`
    options.push(`${name}: {type: ${ctor} as PropType<${type}>, ${setting}}`)
  }
  return {
    declaration: `export interface ${c.name}Props {${fields.join('\n')}}`,
    options: `name:'${c.name}', inheritAttrs:false, props: {${options.join(',')}},
     ${slots.length ? `slots:{} as SlotsType<{${slots.join(';')}}>,` : ''}`,
  }
}
