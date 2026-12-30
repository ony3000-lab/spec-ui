import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { compile } from '../../packages/compiler/src/index.ts'
import { mapTheme } from '../../packages/generator-tailwind/src/mapping.ts'

// Run the same checks in the workspace and in each isolated, tarball-based consumer.
// Only the expected token values and the browser harness come from the repository.
const requireFromApp = createRequire(join(process.cwd(), 'package.json'))
const postcss = requireFromApp('postcss')
const v3 = requireFromApp('tailwindcss-v3')
const v4 = requireFromApp('@tailwindcss/postcss')
const web = requireFromApp('@spec-ui/tailwind/v3-web')
const preset = process.argv.includes('--standalone')
  ? requireFromApp('./tailwind.config.cjs').presets[0]
  : requireFromApp('@spec-ui/tailwind/v3')
const { theme, themes, typography } = compile(join(import.meta.dirname, '../../specs'))
const utilities = {
  colors: ['bg', 'backgroundColor'],
  spacing: ['p', 'paddingLeft'],
  borderRadius: ['rounded', 'borderTopLeftRadius'],
  fontSize: ['text', 'fontSize'],
  fontWeight: ['font', 'fontWeight'],
  lineHeight: ['leading', 'lineHeight'],
  letterSpacing: ['tracking', 'letterSpacing'],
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
  ['font-semibold', 'fontWeight', '600'],
  ['p-team', 'paddingTop', '7px'],
  ['m-shared', 'marginLeft', '3px'],
  ['team-rule', 'marginRight', '9px'],
)
for (const [key, style] of Object.entries(typography)) {
  for (const [property, value] of Object.entries(style))
    cases.push(['typo-sui-' + key, property, value + 'px'])
}
const classes = cases.map(([name]) => name).join(' ')
const config = {
  content: [{ raw: classes, extension: 'html' }],
  presets: [{ theme: { extend: { spacing: { shared: '3px' } } } }, preset],
  theme: { extend: { spacing: { team: '7px' } } },
  plugins: [({ addUtilities }) => addUtilities({ '.team-rule': { marginRight: '9px' } })],
}
const css3 = await postcss([v3(config)]).process(
  '@tailwind base; @tailwind components; @tailwind utilities;',
  {
    from: undefined,
  },
)
const cssWeb = await postcss([v3({ ...config, presets: [config.presets[0], web] })]).process(
  '@tailwind base; @tailwind components; @tailwind utilities;',
  { from: undefined },
)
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
    ['v3-web', cssWeb],
    ['v4', css4],
  ]) {
    if (version !== 'v3') {
      assert(stylesheet.css.includes('data-theme') && stylesheet.css.includes('var(--sui-'))
    }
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
    const composed = await page.evaluate(() => {
      const el = document.createElement('span')
      const parent = document.createElement('div')
      parent.style.fontWeight = '800'
      document.body.append(parent)
      parent.append(el)
      el.className = 'typo-sui-heading'
      const style = getComputedStyle(el)
      const inherited = style.fontWeight
      el.className += ' text-sui-sm leading-sui-base tracking-sui-wide font-sui-medium'
      const result = [
        inherited,
        style.fontSize,
        style.lineHeight,
        style.letterSpacing,
        style.fontWeight,
      ]
      parent.remove()
      return result
    })
    assert.deepEqual(composed, ['800', '14px', '22px', '0.4px', '500'], version)
    console.log('Tailwind', version, results.length, 'computed styles passed')
    if (version !== 'v3') {
      const colors = mapTheme(themes.dark ?? theme).filter((e) => e.section === 'colors')
      await page.emulateMedia({ colorScheme: 'dark' })
      for (const mode of ['system', 'dark']) {
        const values = await page.evaluate(
          ({ mode, colors }) => {
            document.documentElement.dataset.theme = mode
            const sample = document.createElement('div')
            document.body.append(sample)
            return colors.map(({ name, value }) => {
              sample.className = 'bg-' + name
              const actual = getComputedStyle(sample).backgroundColor
              sample.style.backgroundColor = value
              const expected = getComputedStyle(sample).backgroundColor
              sample.style.backgroundColor = ''
              return [actual, expected, name]
            })
          },
          { mode, colors },
        )
        for (const [actual, expected, name] of values)
          assert.equal(actual, expected, version + ' ' + mode + ' ' + name)
      }
      await page.evaluate(() => {
        document.body.dataset.theme = 'light'
      })
      await page.evaluate(() => (document.body.className = 'bg-sui-action-primary'))
      const light = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
      await page.evaluate(
        (value) => (document.body.style.backgroundColor = value),
        tokens['action.primary'].value,
      )
      assert.equal(
        light,
        await page.evaluate(() => getComputedStyle(document.body).backgroundColor),
      )
    }
    await page.close()
  }
} finally {
  await browser.close()
}
