import contracts from '../generated/contracts.json'

export const textWeights = ['regular', 'medium', 'semibold', 'bold'] as const
export const textSample = '주문 내역 확인\nTotal 12,000 KRW'

export type Kind = 'Button' | 'Switch'
export type Sample<Glyph extends object = object> = {
  name: string
  props: {
    label: string
    startIcon?: { component: 'Icon'; props: Glyph }
    endIcon?: { component: 'Icon'; props: Glyph }
    size?: 'sm' | 'md' | 'lg'
    disabled?: boolean
    checked?: boolean
    defaultChecked?: boolean
  }
}

export const examples = <Glyph extends object>(kind: Kind) =>
  contracts.filter((c) => c.component === kind) as Sample<Glyph>[]

export function code(kind: Kind, { props }: Sample) {
  function attribute([key, value]: [string, unknown]): string {
    if (value === true) return key
    if (typeof value === 'string') return key + '=' + JSON.stringify(value)
    return `${key}={${JSON.stringify(value)}}`
  }
  const attributes = Object.entries(props).map(([name, value]) => {
    if (name === 'checked') return 'checked={enabled}'
    if (typeof value === 'object')
      return `${name}={<Icon ${Object.entries(value.props).map(attribute).join(' ')} />}`
    return attribute([name, value])
  })
  const handler = kind === 'Button' ? 'onPress={save}' : 'onCheckedChange={setEnabled}'
  return `<${kind}\n  ${attributes.join('\n  ')}\n  ${handler}\n/>`
}

export function iconCode(name: string, size: number, color: string) {
  return `<Icon name="${name}" size={${size}} color="${color}" />`
}
