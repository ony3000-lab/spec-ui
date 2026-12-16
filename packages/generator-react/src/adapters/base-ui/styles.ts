import { layout, rules, tokenKey, type LibraryIR } from '@spec-ui/compiler'

const variable = (key: string) => '--sui-' + key.replaceAll('.', '-')
const cssName = (name: string) =>
  name === 'radius' ? 'border-radius' : name.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())
const states: Record<string, string> = {
  pressed: ':active:not(:disabled)',
  checked: '[data-checked]',
  disabled: '[data-disabled]',
}

export function stylesheet({ theme, components }: LibraryIR) {
  const tokens = Object.entries(theme.tokens).map(
    ([key, t]) => `${variable(key)}: ${t.value}${t.type === 'dimension' ? 'px' : ''};`,
  )
  const css = [`:root {${tokens.join('')}}`]
  for (const c of components) {
    if (c.behavior.type === 'static') {
      css.push('.sui-Icon {display:inline-flex;flex-shrink:0;line-height:0;vertical-align:middle}')
      continue
    }
    const root = '.sui-' + c.name
    css.push(`${root} { appearance:none; border:0; background:none; padding:0; margin:0; font:inherit; cursor:pointer; touch-action:manipulation; }
      ${root}:focus-visible { outline:2px solid var(--sui-focus-ring, Highlight); outline-offset:3px; }
      ${root}[data-disabled] { cursor:not-allowed; }`)
    for (const part of c.parts) {
      for (const { variant, state, styles } of rules(c, part)) {
        let selector = root
        if (variant) selector += root + '-' + variant.join('-')
        if (state) selector += states[state]
        if (part !== c.structure) selector += ' ' + root + '__' + part.id
        const declarations: string[] = []
        if (!variant && !state) {
          declarations.push(
            'box-sizing:border-box;',
            part.type === 'Text' ? 'font-family:inherit;' : 'display:inline-flex;flex-shrink:0;',
          )
          for (const [name, v] of Object.entries(layout(part)))
            declarations.push(`${cssName(name)}:${v};`)
        }
        for (const [key, ref] of Object.entries(styles)) {
          const v = `var(${variable(tokenKey(ref))})`
          if (key === 'color') declarations.push(`--sui-foreground:${v};`)
          declarations.push(
            key === 'translateX' ? `transform:translateX(${v});` : `${cssName(key)}:${v};`,
          )
        }
        css.push(`${selector}{${declarations.join('')}}`)
      }
    }
  }
  return css.join('\n')
}
