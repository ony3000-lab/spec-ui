import { previewContracts } from './preview.mjs'
import { buttonColors, slotColorCases } from './samples.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import themes from '../../generated/themes.json' with { type: 'json' }
import contracts from '../../generated/contracts.json' with { type: 'json' }
const webCases = contracts.filter((c) => c.platforms.includes('web'))
const cases = webCases.filter((c) => c.behavior !== 'preview')

export const rgb = (hex) =>
  'rgb(' +
  hex
    .slice(1)
    .match(/../g)
    .map((n) => parseInt(n, 16))
    .join(', ') +
  ')'
function readColors(control, component) {
  return control
    .locator(`svg,.sui-${component}__label`)
    .evaluateAll((nodes) => nodes.map((n) => getComputedStyle(n).color))
}

export async function webContracts(page, target, html) {
  const fixtures = join(import.meta.dirname, '../../packages', target, '.test-output/src')
  await page.evaluate(() => {
    document.body.style.fontWeight = '800'
    window.mount({ component: 'Button', props: { label: 'Inherited' } })
  })
  assert.equal(
    await page.locator('.sui-Button__label').evaluate((el) => getComputedStyle(el).fontWeight),
    '800',
  )
  await page.evaluate(() => document.body.style.removeProperty('font-weight'))
  const sheet = await page.addStyleTag({
    content: readFileSync(join(fixtures, 'weights/styles.css'), 'utf8'),
  })
  const mountWeight = (props) =>
    page.evaluate(
      (props) => window.mount({ component: 'WeightButton', props: { label: 'Weight', ...props } }),
      props,
    )
  const label = page.locator('.sui-WeightButton__label')
  const metrics = () =>
    label.evaluate((el) => {
      const { fontSize, lineHeight, letterSpacing, fontWeight } = getComputedStyle(el)
      return [fontSize, lineHeight, letterSpacing, fontWeight]
    })
  await mountWeight({})
  assert.deepEqual(await metrics(), ['17px', '24px', '-0.4px', '500'])
  await mountWeight({ size: 'sm' })
  assert.deepEqual(await metrics(), ['14px', '20px', 'normal', '600'])
  await label.hover()
  await page.mouse.down()
  assert.deepEqual(await metrics(), ['17px', '24px', '0.5px', '700'])
  await page.mouse.up()
  assert.deepEqual(await metrics(), ['14px', '20px', 'normal', '600'])
  await mountWeight({ size: 'sm', disabled: true })
  assert.deepEqual(await metrics(), ['14px', '20px', 'normal', '400'])
  await sheet.evaluate((el) => el.remove())
  console.log('Web typography: inheritance, variant, pressed and disabled passed')

  const slotSheet = await page.addStyleTag({
    content: readFileSync(join(fixtures, 'slots/styles.css'), 'utf8'),
  })
  for (const [mode, tokens] of Object.entries(themes)) {
    await page.evaluate((mode) => (document.documentElement.dataset.theme = mode), mode)
    for (const { name, component, props, idle, pressed } of slotColorCases(tokens)) {
      await page.evaluate((item) => window.mount(item), { component, props })
      const control = page.getByRole('button', { name: props.label })
      const colors = () => readColors(control, component)
      const scenario = `${mode} ${component}: ${name}`
      assert.deepEqual(await colors(), idle.map(rgb), scenario + ' before press')
      await control.hover()
      await page.mouse.down()
      assert.deepEqual(await colors(), pressed.map(rgb), scenario + ' during press')
      await page.mouse.up()
      assert.deepEqual(await colors(), idle.map(rgb), scenario + ' after release')
    }
    console.log(`Chromium: ${mode} button and slot foregrounds passed`)
  }
  await slotSheet.evaluate((el) => el.remove())

  for (const [mode, tokens] of Object.entries(themes)) {
    await page.evaluate((mode) => (document.documentElement.dataset.theme = mode), mode)
    for (const [index, c] of cases.entries()) {
      await page.evaluate(([item, key]) => window.mount(item, key), [c, index])
      if (c.component === 'Icon') {
        const svg = page.locator('.sui-Icon svg')
        const { size = 20, name, color = 'inherit' } = c.props
        const bounds = await svg.boundingBox()
        assert.deepEqual([bounds.width, bounds.height], [size, size])
        assert.equal(await page.getByRole('img').count(), c.label ? 1 : 0)
        if (c.label) assert.equal(await page.getByRole('img', { name: c.label }).count(), 1)
        const expected = rgb(tokens['icon.color.' + (color === 'inherit' ? 'default' : color)])
        assert.equal(await svg.evaluate((e) => getComputedStyle(e).color), expected)
        if (name === 'search') {
          assert.equal(await svg.getAttribute('viewBox'), size === 16 ? '0 0 16 16' : '0 0 24 24')
          assert.equal(
            await svg.locator('circle').evaluate((e) => getComputedStyle(e).stroke),
            expected,
          )
        }
        if (name === 'heart')
          assert.equal(
            await svg.locator('path').evaluate((e) => getComputedStyle(e).fill),
            expected,
          )
        continue
      }
      const control = page.getByRole(c.role, { name: c.label, exact: true })
      assert.equal(await control.getAttribute('id'), 'target')
      assert.match(await control.getAttribute('class'), /extra/)
      assert.equal(await control.isDisabled(), c.disabled)
      if (c.role === 'switch') assert.equal(await control.isChecked(), c.checked)
      const bounds = await control.boundingBox()
      if (c.component === 'Button')
        assert.equal(bounds.height, tokens['control.' + (c.props.size ?? 'md')])
      const colors = () => readColors(control, c.component)
      assert.equal(await control.getByRole('img').count(), 0)
      if (c.component === 'Button') {
        assert.deepEqual(await colors(), buttonColors(c.props, false, tokens).map(rgb))
        const nodes = await control
          .locator(':scope > *')
          .evaluateAll((nodes) => nodes.map((n) => n.className))
        assert.deepEqual(
          nodes,
          [
            c.props.startIcon && 'sui-Button__startIcon',
            'sui-Button__label',
            c.props.endIcon && 'sui-Button__endIcon',
          ].filter(Boolean),
        )
        if (c.props.startIcon && c.props.endIcon) {
          const first = control.locator('.sui-Button__startIcon')
          const last = control.locator('.sui-Button__endIcon')
          assert((await first.boundingBox()).x < (await last.boundingBox()).x)
          await control.evaluate((e) => (e.dir = 'rtl'))
          assert((await first.boundingBox()).x > (await last.boundingBox()).x)
          await control.evaluate((e) => (e.dir = 'ltr'))
        }
      }
      if (c.component === 'IconButton')
        assert.deepEqual(await colors(), [
          rgb(tokens[c.disabled ? 'action.labelDisabled' : 'action.label']),
        ])
      if (c.disabled) {
        await page.mouse.click(bounds.x + 5, bounds.y + 5)
        assert.deepEqual(await page.evaluate(() => window.calls), [])
        continue
      }
      await page.keyboard.press('Tab')
      assert(await control.evaluate((el) => el.matches(':focus-visible')))
      assert.equal(
        await control.evaluate((el) => getComputedStyle(el).outlineColor),
        rgb(tokens['focus.ring']),
      )
      const thumb = control.locator('.sui-Switch__thumb')
      const start = c.component === 'Switch' ? await thumb.boundingBox() : null
      await page.keyboard.press(c.role === 'button' ? 'Enter' : 'Space')
      assert.deepEqual(await page.evaluate(() => window.calls), [
        c.role === 'button' ? [] : [!c.checked],
      ])
      if (c.role === 'switch') {
        const checked = c.controlled ? c.checked : !c.checked
        assert.equal(await control.isChecked(), checked)
        if (start)
          assert.equal(
            (await thumb.boundingBox()).x - start.x,
            c.controlled ? 0 : (checked ? 1 : -1) * tokens['switch.travel'],
          )
      } else {
        const background = () => control.evaluate((e) => getComputedStyle(e).backgroundColor)
        const before = await background()
        await control.hover()
        await page.mouse.down()
        if (c.component === 'Button') assert.notEqual(await background(), before)
        if (c.component === 'Button')
          assert.deepEqual(await colors(), buttonColors(c.props, true, tokens).map(rgb))
        if (c.component === 'IconButton')
          assert.deepEqual(await colors(), [rgb(tokens['action.labelPressed'])])
        await page.mouse.up()
        assert.deepEqual(await page.evaluate(() => window.calls), [[], []])
      }
    }
    console.log('Chromium:', mode, cases.length, 'contracts passed')
  }
  await previewContracts(
    page,
    webCases.filter((c) => c.behavior === 'preview'),
    themes,
    rgb,
    html,
  )
}
