import { tokenKey } from './theme.ts'
import type { Component, ComponentIR, Part, Prop, Theme, Overrides, Value } from './types.ts'

export const propName = (ref: string) => ref.slice('$props.'.length)
export const eventName = (name: string) => 'on' + name[0].toUpperCase() + name.slice(1)
export function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw Error(message)
}
const accepts = (p: Prop, value: Value) =>
  p.type === 'enum'
    ? p.values?.includes(String(value)) && typeof value === 'string'
    : typeof value === p.type

export function validateComponent(c: Component, theme: Theme): ComponentIR {
  const { props, behavior: b, accessibility: a, structure: root } = c
  const toggle = b.type === 'toggle'
  function bind(ref: string, type: Prop['type']) {
    const name = propName(ref)
    check(
      Object.hasOwn(props, name) && props[name].type === type,
      `Expected ${type} binding at ${ref}`,
    )
    return props[name]
  }
  const reserved = new Set([
    'children',
    'ref',
    'key',
    'className',
    'id',
    'testID',
    'style',
    'constructor',
    eventName(b.emit),
  ])
  for (const [name, p] of Object.entries(props)) {
    check(!reserved.has(name), `Reserved prop: ${name}`)
    check((p.type === 'enum') === !!p.values, `${name}: enum values mismatch`)
    if (p.default !== undefined)
      check(!p.required && accepts(p, p.default), `Invalid default: ${name}`)
  }
  check(
    Object.keys(c.events).length === 1 &&
      c.events[b.emit]?.payload === (toggle ? 'boolean' : 'void'),
    `Invalid event ${b.emit}`,
  )
  check(
    root.type === (toggle ? 'Toggle' : 'Action') && a.role === (toggle ? 'switch' : 'button'),
    'Behavior, role and root must match',
  )
  const label = bind(a.label, 'string')
  check(label.required || label.default, 'Accessibility label must be required or have a default')
  bind(b.disabled, 'boolean')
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
    if (part.type === 'Text') {
      check(!part.children && !part.layout && part.content, `${part.id}: Text needs content only`)
      if (part.content.startsWith('$')) {
        check(part.content.startsWith('$props.'), `Invalid binding: ${part.content}`)
        bind(part.content, 'string')
      }
    } else check(!part.content, 'Only Text accepts content')
    byId.set(part.id, part)
    parts.push(part)
    part.children?.forEach(visit)
  }
  visit(root)
  if (toggle)
    check(parts.filter((p) => p.type === 'ToggleThumb').length === 1, 'Toggle needs one thumb')
  function verifyStyles(overrides: Overrides) {
    for (const [id, styles] of Object.entries(overrides)) {
      const node = byId.get(id)
      check(node, `Unknown part: ${id}`)
      for (const [key, ref] of Object.entries(styles)) {
        const expected = ['background', 'color'].includes(key)
          ? 'color'
          : key === 'opacity'
            ? 'opacity'
            : 'dimension'
        check(
          theme.tokens[tokenKey(ref)]?.type === expected,
          `${id}.${key}: expected ${expected} token, got ${ref}`,
        )
        if (['fontSize', 'color', 'lineHeight'].includes(key))
          check(node.type === 'Text', `${id}.${key}: requires Text`)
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
    check(
      p?.type === 'enum' &&
        p.values?.length === Object.keys(variants).length &&
        p.values.every((v) => Object.hasOwn(variants, v)),
      `Invalid variants: ${name}`,
    )
    Object.values(variants).forEach(verifyStyles)
  }
  for (const example of c.examples) {
    for (const [key, value] of Object.entries(example.props)) {
      check(
        Object.hasOwn(props, key) && accepts(props[key], value),
        `${example.name}: invalid ${key}`,
      )
    }
    for (const [name, p] of Object.entries(props))
      if (p.required) check(Object.hasOwn(example.props, name), `${example.name}: missing ${name}`)
    if (b.type === 'toggle')
      check(
        !(propName(b.checked) in example.props && propName(b.defaultChecked) in example.props),
        'Use checked or defaultChecked',
      )
  }
  return { ...c, parts }
}
