import contracts from '../generated/contracts.json'

export type Kind = 'Button' | 'Switch'
export type Sample = {
  name: string
  props: {
    label: string
    size?: 'sm' | 'md' | 'lg'
    disabled?: boolean
    checked?: boolean
    defaultChecked?: boolean
  }
}

export const examples = (kind: Kind) => contracts.filter((c) => c.component === kind) as Sample[]

export function code(kind: Kind, { props }: Sample) {
  const attributes = Object.entries(props).map(([name, value]) => {
    if (name === 'checked') return 'checked={enabled}'
    if (value === true) return name
    return name + '=' + JSON.stringify(value)
  })
  const handler = kind === 'Button' ? 'onPress={save}' : 'onCheckedChange={setEnabled}'
  return `<${kind}\n  ${attributes.join('\n  ')}\n  ${handler}\n/>`
}
