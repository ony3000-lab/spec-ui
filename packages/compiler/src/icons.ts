import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { SaxesParser } from 'saxes'
import { SVGPathData } from 'svg-pathdata'
import { check } from './validate.ts'

export type VectorNode = {
  tag: string
  attrs: Record<string, string | number>
  children: VectorNode[]
}
export type IconAsset = { name: string; base: VectorNode; sizes: Record<number, VectorNode> }

const geometry: Record<string, string[]> = {
  svg: ['viewBox', 'width', 'height', 'xmlns'],
  g: [],
  path: ['d'],
  rect: ['x', 'y', 'width', 'height', 'rx', 'ry'],
  circle: ['cx', 'cy', 'r'],
  ellipse: ['cx', 'cy', 'rx', 'ry'],
  line: ['x1', 'x2', 'y1', 'y2'],
  polyline: ['points'],
  polygon: ['points'],
}
const keywords: Record<string, string[]> = {
  'stroke-linecap': ['butt', 'round', 'square'],
  'stroke-linejoin': ['miter', 'round', 'bevel'],
  'fill-rule': ['nonzero', 'evenodd'],
}
const number = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i
function numbers(text: string) {
  const items = text.trim().split(/[\s,]+/)
  check(
    items.every((n) => number.test(n) && Number.isFinite(Number(n))),
    `Invalid coordinates ${text}`,
  )
  return items.map(Number)
}

// Read a closed subset of SVG. Never embed raw XML or pass unknown attributes through.
export function parseVector(xml: string): VectorNode {
  const parser = new SaxesParser()
  const stack: VectorNode[] = []
  const paints = new Set<string>()
  let root: VectorNode | undefined
  let shapes = 0
  parser.on('doctype', () => {
    throw Error('DOCTYPE is unsupported')
  })
  parser.on('text', (s) => check(!s.trim(), 'Unexpected SVG text'))
  parser.on('cdata', () => {
    throw Error('CDATA is unsupported')
  })
  parser.on('opentag', ({ name: tag, attributes }) => {
    const parent = stack.at(-1)
    check(
      Object.hasOwn(geometry, tag) &&
        (parent ? ['svg', 'g'].includes(parent.tag) && tag !== 'svg' : tag === 'svg'),
      `Unsupported SVG element ${tag}`,
    )
    const node: VectorNode = { tag, attrs: {}, children: [] }
    if (parent) parent.children.push(node)
    else root = node
    stack.push(node)
    const { attrs } = node
    for (const [key, raw] of Object.entries(attributes)) {
      const v = raw.trim()
      const prop = key.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
      if (key === 'fill' || key === 'stroke') {
        if (v === 'none') attrs[prop] = 'none'
        else {
          check(
            /^(?:currentColor|black|white|#[\da-f]{3}|#[\da-f]{6})$/i.test(v),
            `Unsupported paint ${v}`,
          )
          attrs[prop] = 'currentColor'
        }
      } else if (Object.hasOwn(keywords, key)) {
        check(keywords[key].includes(v), `Invalid ${key}`)
        attrs[prop] = v
      } else if (key === 'transform' && tag !== 'svg') {
        check(
          /^(?:(?:translate|scale|rotate|matrix|skewX|skewY)\([\d.,+eE\s-]+\)\s*)+$/.test(v),
          'Invalid transform',
        )
        attrs[prop] = v
      } else {
        check(
          geometry[tag].includes(key) ||
            [
              'stroke-width',
              'stroke-miterlimit',
              'opacity',
              'fill-opacity',
              'stroke-opacity',
            ].includes(key),
          `Unsupported SVG attribute ${key}`,
        )
        if (key === 'xmlns') {
          check(v === 'http://www.w3.org/2000/svg', 'Invalid SVG namespace')
          continue
        }
        if (key === 'viewBox') {
          const box = numbers(v)
          check(box.length === 4 && box[2] > 0 && box[3] > 0, 'Invalid viewBox')
          attrs[prop] = box.join(' ')
        } else if (key === 'd') {
          const commands = SVGPathData.parse(v)
          check(commands[0]?.type === SVGPathData.MOVE_TO && commands.length > 1, 'Invalid path')
          attrs[prop] = v
        } else if (key === 'points') {
          const points = numbers(v)
          check(points.length >= 4 && points.length % 2 === 0, 'Invalid points')
          attrs[prop] = v
        } else {
          const n = Number(v)
          check(number.test(v) && Number.isFinite(n), `Invalid ${key}`)
          if (!/^(x|y|cx|cy|x1|y1|x2|y2)$/.test(key)) check(n >= 0, `Negative ${key}`)
          if (key.endsWith('opacity')) check(n <= 1, `Invalid ${key}`)
          if (tag !== 'svg' || !['width', 'height'].includes(key)) attrs[prop] = n
        }
      }
    }
    if (tag === 'svg') check(attrs.viewBox, 'Missing viewBox')
    if (tag === 'path') check(attrs.d, 'Missing path data')
    if (tag === 'polygon' || tag === 'polyline') check(attrs.points, 'Missing points')
    if (tag !== 'svg' && tag !== 'g') shapes++
    for (const key of ['stroke', 'fill']) {
      const paint = attributes[key]?.trim().toLowerCase()
      if (paint && paint !== 'none') paints.add(paint)
    }
  })
  parser.on('closetag', () => {
    stack.pop()
  })
  parser.write(xml).close()
  check(root && shapes > 0, 'Expected SVG with geometry')
  check(paints.size <= 1, 'Expected a monochrome SVG')
  root.attrs.fill ??= 'currentColor'
  return root
}

export function readIcons(dir: string, allowed: readonly number[]): IconAsset[] {
  const groups = new Map<string, { base?: VectorNode; sizes: Record<number, VectorNode> }>()
  for (const file of readdirSync(dir).sort()) {
    if (!/\.svg$/i.test(file)) continue
    const match = /^([a-z][a-z0-9]*(?:-[a-z0-9]+)*)(?:\.([1-9]\d*))?\.svg$/.exec(file)
    check(match, `Invalid icon filename: ${file}`)
    const [, name, suffix] = match
    const size = Number(suffix)
    if (suffix) check(allowed.includes(size), `Unsupported icon size: ${file}`)
    const group = groups.get(name) ?? { sizes: {} }
    try {
      const vector = parseVector(readFileSync(join(dir, file), 'utf8'))
      if (suffix) group.sizes[size] = vector
      else group.base = vector
    } catch (error) {
      throw Error(`${file}: ${error instanceof Error ? error.message : error}`)
    }
    groups.set(name, group)
  }
  check(groups.size, 'Empty icon collection')
  return Array.from(groups, ([name, group]) => {
    check(group.base, `Missing base icon: ${name}.svg`)
    return { name, base: group.base, sizes: group.sizes }
  })
}
