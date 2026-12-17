import { validateOverlay, overlayFallbacks } from './overlay.ts'
import type { IconAsset } from './icons.ts'
import { tokenKey } from './theme.ts'
import type {
  Component,
  ComponentIR,
  Part,
  Platform,
  Prop,
  Theme,
  Overrides,
  Value,
} from './types.ts'

export const propName = (ref: string) => ref.slice('$props.'.length)
export const eventName = (name: string) => 'on' + name[0].toUpperCase() + name.slice(1)
export function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw Error(message)
}
type Assets = { icon?: Component; icons: IconAsset[] }

export function validateComponent(
  c: Component,
  theme: Theme,
  assets: Assets = { icons: [] },
): ComponentIR {
  // Expand into a private copy so validation never rewrites the caller's specification.
  c = structuredClone(c)
  const { props, behavior: b, accessibility: a, structure: root } = c
  const platforms: Platform[] = c.platforms ?? ['web', 'native']
  const overlay = 'open' in b
  const text = b.type === 'text'
  const acceptsChildren = overlay || text
  const toggle = b.type === 'toggle'
  const isStatic = b.type === 'static'
  check((c.name === 'Icon') === isStatic, 'Only Icon uses static behavior')
  const iconSizes = (isStatic ? c : assets.icon)?.props.size?.values ?? []
  function accepts(p: Prop, value: Value): boolean {
    if (p.type === 'content') return typeof value === 'string'
    if (p.type === 'number')
      return typeof value === 'number' && Number.isFinite(value) && value >= 0
    if (p.type === 'enum') return !!p.values?.some((v) => v === value)
    if (p.type === 'asset') return assets.icons.some((asset) => asset.name === value)
    if (p.type === 'slot') {
      if (!assets.icon || typeof value !== 'object' || value.component !== p.accepts) return false
      validateValues(assets.icon.props, value.props, 'Icon slot')
      return true
    }
    return typeof value === p.type
  }
  function validateValues(
    fields: Record<string, Prop>,
    values: Record<string, Value>,
    context: string,
  ) {
    for (const [key, v] of Object.entries(values))
      check(
        Object.hasOwn(fields, key) && accepts(fields[key], v),
        `${context}: invalid ${key} (${JSON.stringify(v)})`,
      )
    for (const [key, p] of Object.entries(fields))
      if (p.required) check(Object.hasOwn(values, key), `${context}: missing ${key}`)
  }
  function bind(ref: string, type: Prop['type']) {
    const name = propName(ref)
    check(
      Object.hasOwn(props, name) && props[name].type === type,
      `Expected ${type} binding at ${ref}`,
    )
    return props[name]
  }
  const reserved = new Set([
    ...(acceptsChildren ? [] : ['children']),
    'ref',
    'key',
    'className',
    'id',
    'testID',
    'style',
    'constructor',
    ...('emit' in b ? [eventName(b.emit)] : []),
  ])
  for (const [name, p] of Object.entries(props)) {
    check(
      (p.type === 'content') === (name === 'children' && acceptsChildren),
      'Content must bind to overlay or text children',
    )
    check(!reserved.has(name), `Reserved prop: ${name}`)
    check((p.type === 'enum') === !!p.values, `${name}: enum values mismatch`)
    check(
      (p.type === 'asset') === !!p.collection && (p.type === 'slot') === !!p.accepts,
      `${name}: asset or slot definition mismatch`,
    )
    if (p.type === 'asset' || p.type === 'slot')
      check(
        isStatic ? p.type === 'asset' && name === 'name' : assets.icon,
        `${name}: Icon specification required`,
      )
    if (!isStatic && (p.type === 'slot' || p.type === 'asset')) {
      for (const platform of platforms)
        check(
          !assets.icon?.platforms || assets.icon.platforms.includes(platform),
          name + ': Icon is unavailable on ' + platform,
        )
    }
    if (p.values)
      check(
        p.values.every((v) => typeof v === typeof p.values![0]),
        `${name}: mixed enum`,
      )
    if (p.default !== undefined)
      check(!p.required && accepts(p, p.default), `Invalid default: ${name}`)
  }
  const label = bind(a.label, text ? 'content' : 'string')
  if (text) {
    check(platforms.length === 1 && platforms[0] === 'native', 'text requires only native')
    check(!c.events && !c.states && !c.variants, 'Unsupported text events, states or variants')
    check(
      Object.keys(props).length === 1 &&
        !label.required &&
        label.default === undefined &&
        root.type === 'Text' &&
        root.content === '$props.children' &&
        a.role === 'text' &&
        a.label === root.content &&
        !a.decorativeWhenUnlabeled,
      'Text requires optional children as content and accessibility label',
    )
  } else if (b.type === 'static') {
    check(!c.events && !c.states, 'Static components do not emit events or have states')
    check(
      c.name === 'Icon' && root.type === 'Icon' && a.role === 'image' && a.decorativeWhenUnlabeled,
      'Static Icon requires image semantics',
    )
    check(
      root.source === '$props.name' &&
        root.size === '$props.size' &&
        a.label === '$props.label' &&
        props.name?.required &&
        !label.required &&
        label.default === undefined,
      'Invalid Icon bindings',
    )
    check(
      props.size?.type === 'enum' &&
        iconSizes.every((v) => typeof v === 'number' && Number.isInteger(v) && v > 0) &&
        props.size.default !== undefined,
      'Icon requires numeric sizes and a default',
    )
    check(
      props.color?.type === 'enum' &&
        props.color.default === 'inherit' &&
        props.color.values?.includes('default') &&
        c.variants?.color &&
        Object.keys(c.variants).length === 1,
      'Icon color requires inherit and default',
    )
  } else if (overlay) {
    validateOverlay(c, platforms)
  } else {
    check(
      c.events &&
        Object.keys(c.events).length === 1 &&
        c.events[b.emit]?.payload === (toggle ? 'boolean' : 'void'),
      `Invalid event ${b.emit}`,
    )
    check(
      root.type === (toggle ? 'Toggle' : 'Action') &&
        a.role === (toggle ? 'switch' : 'button') &&
        !a.decorativeWhenUnlabeled,
      'Behavior, role and root must match',
    )
    check(label.required || label.default, 'Accessibility label must be required or have a default')
    bind(b.disabled, 'boolean')
  }
  if (b.type === 'toggle') {
    check(
      new Set([b.disabled, b.checked, b.defaultChecked]).size === 3,
      'Toggle bindings must be distinct',
    )
    const checked = bind(b.checked, 'boolean')
    check(
      !checked.required && checked.default === undefined,
      'Controlled value must be optional without a default',
    )
    check(!bind(b.defaultChecked, 'boolean').required, 'Default checked must be optional')
  }
  const parts: Part[] = []
  const byId = new Map<string, Part>()
  function visit(part: Part) {
    check(!byId.has(part.id), `Duplicate part: ${part.id}`)
    check(
      part === root || !['Action', 'Toggle'].includes(part.type),
      'Nested controls are unsupported',
    )
    check(part.type !== 'ToggleThumb' || (toggle && !part.children), 'Invalid thumb')
    if (part.type === 'Slot' || part.type === 'Icon') {
      check(
        part.source && !part.children && !part.layout,
        `${part.id}: expected source without children`,
      )
      const source = bind(part.source, part.type === 'Slot' ? 'slot' : 'asset')
      if (part.type === 'Icon') {
        check(source.required || source.default, 'Icon needs a name')
        if (typeof part.size === 'string') {
          const size = bind(part.size, 'enum')
          check(
            (size.required || size.default !== undefined) &&
              size.values?.every((v) => iconSizes.includes(v)),
            'Invalid icon size binding',
          )
        } else if (part.size !== undefined)
          check(iconSizes.includes(part.size), 'Unsupported icon size')
      } else check(part.size === undefined, 'Set size on the slotted Icon')
    } else if (!overlay) {
      check(
        ['Box', 'Text', 'Action', 'Toggle', 'ToggleThumb'].includes(part.type),
        'Invalid control part ' + part.type,
      )
      check(!part.source && part.size === undefined, part.id + ': unexpected source or size')
    }
    if (part.type === 'Text') {
      check(!part.children && !part.layout && part.content, `${part.id}: Text needs content only`)
      if (part.content.startsWith('$')) {
        check(part.content.startsWith('$props.'), `Invalid binding: ${part.content}`)
        bind(part.content, text ? 'content' : 'string')
      }
    } else check(!part.content, 'Only Text accepts content')
    byId.set(part.id, part)
    parts.push(part)
    part.children?.forEach(visit)
  }
  visit(root)
  for (const [name, p] of Object.entries(props)) {
    if (p.type === 'asset' || p.type === 'slot')
      check(
        parts.some((part) => part.source === '$props.' + name),
        `Unbound ${p.type}: ${name}`,
      )
  }
  if (toggle)
    check(parts.filter((p) => p.type === 'ToggleThumb').length === 1, 'Toggle needs one thumb')
  function verifyStyles(overrides: Overrides) {
    for (const [id, styles] of Object.entries(overrides)) {
      const node = byId.get(id)
      check(node, `Unknown part: ${id}`)
      if (styles.typography !== undefined) {
        const { typography, ...individual } = styles
        const name = typography.slice('$typography.'.length)
        check(
          typography.startsWith('$typography.') &&
            theme.typography &&
            Object.hasOwn(theme.typography, name),
          `${id}: unknown typography ${typography}`,
        )
        delete styles.typography
        Object.assign(styles, theme.typography[name], individual)
      }
      for (const [key, ref] of Object.entries(styles)) {
        const textStyle = ['fontSize', 'lineHeight', 'letterSpacing', 'fontWeight'].includes(key)
        const expected = ['background', 'color', 'borderColor'].includes(key)
          ? 'color'
          : key === 'opacity' || textStyle
            ? key
            : 'dimension'
        check(
          (theme.tokens[tokenKey(ref)] ?? (overlay ? overlayFallbacks[tokenKey(ref)] : undefined))
            ?.type === expected,
          `${id}.${key}: expected ${expected} token, got ${ref}`,
        )
        if (node.type === 'Slot' || node.type === 'Icon')
          check(key === 'color', 'Only color overrides are supported on Icon and Slot')
        if (textStyle)
          check(
            [
              'Text',
              'SheetTitle',
              'SheetClose',
              'SheetTrigger',
              'PreviewTrigger',
              'Content',
            ].includes(node.type),
            `${id}.${key}: requires Text`,
          )
      }
    }
  }
  for (const p of parts) if (p.styles) verifyStyles({ [p.id]: p.styles })
  for (const [key, styles] of Object.entries(c.states ?? {})) {
    check(
      key === 'disabled' || key === (toggle ? 'checked' : 'pressed'),
      `Unsupported state: ${key}`,
    )
    verifyStyles(styles)
  }
  for (const [name, variants] of Object.entries(c.variants ?? {})) {
    const p = props[name]
    const values = p?.values?.filter((v) => !(isStatic && name === 'color' && v === 'inherit'))
    if (isStatic)
      check(
        Object.values(variants).every((styles) => styles[root.id]?.color),
        'Missing icon color token',
      )
    check(
      p?.type === 'enum' &&
        values?.length === Object.keys(variants).length &&
        values.every((v) => Object.hasOwn(variants, v)),
      `Invalid variants: ${name}`,
    )
    Object.values(variants).forEach(verifyStyles)
  }
  for (const example of c.examples) {
    validateValues(props, example.props, example.name)
    if (b.type === 'toggle')
      check(
        !(propName(b.checked) in example.props && propName(b.defaultChecked) in example.props),
        'Use checked or defaultChecked',
      )
  }
  return { ...c, platforms, parts }
}
