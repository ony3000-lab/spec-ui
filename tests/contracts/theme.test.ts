import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compile } from '../../packages/compiler/src/index.ts'

function luminance(hex: string) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)!
    .map((component) => {
      const c = parseInt(component, 16) / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
test('text, focus rings, control labels and switch thumbs meet contrast targets', () => {
  for (const theme of Object.values(compile('specs').themes)) {
    const check = (a: string, b: string, min: number) => {
      const [x, y] = [a, b].map((key) => luminance(String(theme.tokens[key].value)))
      const contrast = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
      assert(contrast >= min, [theme.name, a, b, contrast].join(' '))
    }
    for (const surface of ['surface.canvas', 'surface.raised']) {
      if (!theme.tokens[surface]) continue
      check('content.default', surface, 4.5)
      check('content.muted', surface, 4.5)
      for (const color of ['focus.ring', 'action.primary', 'switch.off', 'switch.on'])
        check(color, surface, 3)
    }
    check('action.label', 'action.primary', 4.5)
    check('action.labelPressed', 'action.pressed', 4.5)
    check('action.accentPressed', 'action.pressed', 3)
    check('switch.thumb', 'switch.on', 3)
    check('switch.thumb', 'switch.off', 3)
  }
})
