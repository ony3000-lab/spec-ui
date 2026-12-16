import { layout, rules, tokenKey, value, type ComponentIR, type Part } from '@spec-ui/compiler'
const names: Record<string, string> = {
  radius: 'borderRadius',
  background: 'backgroundColor',
  paddingInline: 'paddingHorizontal',
  paddingBlock: 'paddingVertical',
}

export function stylesheet(c: ComponentIR) {
  const entries: string[] = []
  const bindings = new Map<string, string>()
  for (const part of c.parts) {
    const list = rules(c, part).map(({ variant, state, styles }, i) => {
      const name = part.id + '_' + i
      const fields: string[] = []
      if (i === 0)
        for (const [key, v] of Object.entries(layout(part)))
          fields.push(key + ':' + JSON.stringify(v))
      for (const [key, ref] of Object.entries(styles)) {
        const token = `tokens['${tokenKey(ref)}']`
        fields.push(
          key === 'translateX'
            ? `transform:[{translateX:${token}}]`
            : `${names[key] ?? key}:${token}`,
        )
      }
      entries.push(`${name}:{${fields.join(',')}}`)
      const when = variant
        ? `${value(c, '$props.' + variant[0])}===${JSON.stringify(variant[1])} && `
        : state
          ? `state.${state} && `
          : ''
      return when + 'styles.' + name
    })
    if (part === c.structure) list.push('props.style')
    bindings.set(part.id, `[${list.join(',')}]`)
  }
  return {
    code: 'const styles=StyleSheet.create({' + entries.join(',') + '})',
    forPart: (part: Part) => bindings.get(part.id)!,
  }
}
