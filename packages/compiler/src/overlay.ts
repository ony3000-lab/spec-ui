import type { Component, Part, Platform, Prop, Token } from './types.ts'

// Legacy single-palette projects have no surface, content, border or scrim tokens.
// Only overlay adapters use these defaults. They never enter the theme or Tailwind output.
export const overlayFallbacks: Record<string, Token> = {
  'surface.raised': { type: 'color', value: '#FFFFFF' },
  'content.default': { type: 'color', value: '#162E2B' },
  'content.muted': { type: 'color', value: '#536C68' },
  'border.default': { type: 'color', value: '#D7E0DD' },
  'overlay.backdrop': { type: 'color', value: '#061916' },
  'opacity.backdrop': { type: 'opacity', value: 0.52 },
}
type Shape = [Part['type'], string?, Shape[]?]
const body: Shape = ['Content', 'children']
const preview: Shape = [
  'Preview',
  undefined,
  [
    ['PreviewTrigger', 'label'],
    ['PreviewPopup', undefined, [body]],
  ],
]
const sheet: Shape = [
  'Sheet',
  undefined,
  [
    ['SheetTrigger', 'triggerLabel'],
    ['SheetBackdrop'],
    ['SheetPanel', undefined, [['SheetTitle', 'title'], body, ['SheetClose', 'closeLabel']]],
  ],
]

export function validateOverlay(c: Component, platforms: Platform[]) {
  const b = c.behavior
  if (!('open' in b)) return
  const web = b.type === 'preview'
  function requireRule(ok: unknown, message: string) {
    if (!ok) throw Error(c.name + ': ' + message)
  }
  const platform = web ? 'web' : 'native'
  requireRule(
    platforms.length === 1 && platforms[0] === platform,
    b.type + ' requires only ' + platform,
  )
  requireRule(!c.states && !c.variants, 'Unsupported overlay states or variants')
  requireRule(
    b.open === '$props.open' &&
      b.defaultOpen === '$props.defaultOpen' &&
      b.emit === 'openChange' &&
      c.events?.openChange?.payload === 'boolean' &&
      Object.keys(c.events).length === 1,
    'Expected open, defaultOpen and boolean openChange',
  )
  requireRule(
    c.accessibility.role === (web ? 'link' : 'dialog') &&
      c.accessibility.label === (web ? '$props.label' : '$props.title') &&
      !c.accessibility.decorativeWhenUnlabeled,
    'Invalid overlay accessibility',
  )
  const required = ['children', ...(web ? ['label', 'href'] : ['title'])]
  const fields: Record<string, Prop['type']> = {
    children: 'content',
    open: 'boolean',
    defaultOpen: 'boolean',
    ...(web
      ? {
          label: 'string',
          href: 'string',
          side: 'enum',
          align: 'enum',
          openDelay: 'number',
          closeDelay: 'number',
        }
      : { triggerLabel: 'string', title: 'string', closeLabel: 'string', transition: 'enum' }),
  }
  for (const key of new Set([...Object.keys(fields), ...Object.keys(c.props)])) {
    const p = c.props[key]
    requireRule(
      p && p.type === fields[key] && !!p.required === required.includes(key),
      'Invalid overlay prop ' + key,
    )
  }
  requireRule(
    c.props.open.default === undefined && c.props.defaultOpen.default === false,
    'Invalid open defaults',
  )
  if (web) {
    for (const [key, allowed] of Object.entries({
      side: ['top', 'right', 'bottom', 'left'],
      align: ['start', 'center', 'end'],
    })) {
      const p = c.props[key]
      requireRule(
        p.default !== undefined && p.values?.every((v) => allowed.includes(String(v))),
        'Invalid ' + key,
      )
    }
  } else {
    const { transition } = c.props
    requireRule(
      transition.default !== undefined &&
        transition.values?.every((v) => ['slide', 'fade', 'none'].includes(String(v))),
      'Invalid sheet transition',
    )
    requireRule(
      !!c.props.closeLabel.default && c.props.triggerLabel.default === undefined,
      'Invalid sheet labels',
    )
  }
  function match(part: Part, [type, source, children = []]: Shape) {
    requireRule(
      part.type === type &&
        part.source === (source ? '$props.' + source : undefined) &&
        !part.content &&
        part.size === undefined &&
        !part.layout,
      'Invalid ' + type + ' structure or source',
    )
    requireRule(
      (part.children?.length ?? 0) === children.length,
      'Expected ' + children.length + ' children for ' + type,
    )
    requireRule(part !== c.structure || !part.styles, 'Overlay root has no visual element')
    children.forEach((expected, i) => match(part.children![i], expected))
  }
  match(c.structure, web ? preview : sheet)
  for (const { props } of c.examples) {
    requireRule(
      !(props.open !== undefined && props.defaultOpen !== undefined),
      'Use open or defaultOpen',
    )
    if (!web)
      requireRule(
        props.triggerLabel || props.open !== undefined,
        'Sheet requires a triggerLabel or controlled open',
      )
  }
}
