import {
  layout,
  rules,
  tokenKey,
  overlayFallbacks,
  type ComponentIR,
  type Part,
  type LibraryIR,
} from '@spec-ui/compiler'
import { themeCSS, variable } from './theme-css.ts'

interface WebStyles {
  checked: string
  disabled: string
  availableWidth: string
}

const cssName = (name: string) =>
  name === 'radius' ? 'border-radius' : name.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())

export function webStylesheet(
  { themes, components }: LibraryIR,
  { checked, disabled, availableWidth }: WebStyles,
) {
  const states: Record<string, string> = { pressed: ':active:not(:disabled)', checked, disabled }
  const css = [themeCSS(themes)]
  for (const c of components) {
    if (c.behavior.type === 'preview') {
      css.push(previewStyles(c, availableWidth))
      continue
    }
    if (c.behavior.type === 'static') {
      css.push('.sui-Icon {display:inline-flex;flex-shrink:0;line-height:0;vertical-align:middle}')
      continue
    }
    const root = '.sui-' + c.name
    css.push(`${root} { appearance:none; border:0; background:none; padding:0; margin:0; font:inherit; cursor:pointer; touch-action:manipulation; }
      ${root}:focus-visible { outline:2px solid var(--sui-focus-ring, Highlight); outline-offset:3px; }
      ${root}${disabled} { cursor:not-allowed; }`)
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

function declarations(part: Part) {
  return Object.entries(part.styles ?? {})
    .map(([key, ref]) => {
      const token = tokenKey(ref)
      const fallback = overlayFallbacks[token]?.value
      const v = `var(${variable(token)}${fallback === undefined ? '' : ', ' + fallback})`
      const property = cssName(key)
      return `${property}:${v};`
    })
    .join('')
}

function previewStyles(c: ComponentIR, width: string) {
  const root = '.sui-' + c.name
  const [, trigger, popup, body] = c.parts
  return `${root}{text-decoration:underline;text-underline-offset:0.2em;${declarations(trigger)}}
 ${root}:focus-visible{outline:2px solid var(--sui-focus-ring, Highlight);outline-offset:3px}
 ${root}__positioner{z-index:1000;max-width:var(${width})}
 ${root}__popup{box-sizing:border-box;border:1px solid;max-width:min(22rem,calc(100vw - 24px),var(${width}));overflow-wrap:anywhere;box-shadow:0 8px 28px rgb(0 0 0 / 14%);${declarations(popup)}}
 ${root}__body{${declarations(body)}}`
}
