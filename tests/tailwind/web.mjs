import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import postcss from 'postcss'
import v3 from 'tailwindcss-v3'
import v4 from '@tailwindcss/postcss'
import preset from '@spec-ui/tailwind/v3'
import { compile } from '../../packages/compiler/src/index.ts'
import { mapTheme } from '../../packages/generator-tailwind/src/mapping.ts'

const { theme } = compile('../../specs')
const utilities = {
  colors: ['bg', 'backgroundColor'],
  spacing: ['p', 'paddingLeft'],
  borderRadius: ['rounded', 'borderTopLeftRadius'],
  fontSize: ['text', 'fontSize'],
  lineHeight: ['leading', 'lineHeight'],
  opacity: ['opacity', 'opacity'],
}
const cases = mapTheme(theme).map(({ section, name, value }) => {
  const [prefix, property] = utilities[section]
  return [prefix + '-' + name, property, value]
})
const tokens = theme.tokens
cases.push(
  ['text-sui-action-label', 'color', tokens['action.label'].value],
  ['w-sui-switch-width', 'width', tokens['switch.width'].value + 'px'],
  ['h-sui-control-md', 'height', tokens['control.md'].value + 'px'],
  ['gap-sui-sm', 'gap', tokens['spacing.sm'].value + 'px'],
  ['ring-sui-focus-ring', 'color', tokens['focus.ring'].value],
  ['p-4', 'paddingTop', '16px'],
  ['p-team', 'paddingTop', '7px'],
  ['m-shared', 'marginLeft', '3px'],
  ['team-rule', 'marginRight', '9px'],
)
const classes = cases.map(([name]) => name).join(' ')
const config = {
  content: [{ raw: classes, extension: 'html' }],
  presets: [{ theme: { extend: { spacing: { shared: '3px' } } } }, preset],
  theme: { extend: { spacing: { team: '7px' } } },
  plugins: [({ addUtilities }) => addUtilities({ '.team-rule': { marginRight: '9px' } })],
}
const css3 = await postcss([v3(config)]).process('@tailwind base; @tailwind utilities;', {
  from: undefined,
})
const css4 = await postcss([v4()]).process(
  `
  @import "tailwindcss" source(none);
  @import "@spec-ui/tailwind/v4.css";
  @theme { --spacing-team: 7px; --spacing-shared: 3px; }
  @utility team-rule { margin-right: 9px; }
  @source inline("${classes}");
`,
  { from: 'global.css' },
)

const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
try {
  for (const [version, stylesheet] of [
    ['v3', css3],
    ['v4', css4],
  ]) {
    const page = await browser.newPage()
    await page.addStyleTag({ content: stylesheet.css })
    const results = await page.evaluate(
      (items) =>
        items.map(([name, property, value]) => {
          const sample = document.createElement('div')
          const reference = document.createElement('div')
          document.body.append(sample, reference)
          sample.className = name
          if (name.startsWith('ring-')) sample.style.color = 'var(--tw-ring-color)'
          reference.style[property] = value
          const actual = getComputedStyle(sample)[property]
          const expected = getComputedStyle(reference)[property]
          sample.remove()
          reference.remove()
          return { name, actual, expected }
        }),
      cases,
    )
    for (const { name, actual, expected } of results) {
      assert(stylesheet.css.includes('.' + name), `Missing ${version} .${name}`)
      assert.equal(actual, expected, `${version} .${name}`)
    }
    console.log('Tailwind', version, results.length, 'computed styles passed')
    await page.close()
  }
} finally {
  await browser.close()
}
