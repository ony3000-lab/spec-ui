import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import tokens from '../../generated/tokens.json' with { type: 'json' }
import cases from '../../generated/contracts.json' with { type: 'json' }

const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
try {
  await server.listen()
  const page = await browser.newPage()
  page.setDefaultTimeout(8000)
  page.on('pageerror', (error) => console.error(error))
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(() => window.mount !== undefined)
  for (const [index, c] of cases.entries()) {
    await page.evaluate(([item, key]) => window.mount(item, key), [c, index])
    const control = page.getByRole(c.role, { name: c.label, exact: true })
    assert.equal(await control.getAttribute('id'), 'target')
    assert.match(await control.getAttribute('class'), /extra/)
    assert.equal(await control.isDisabled(), c.disabled)
    if (c.role === 'switch') assert.equal(await control.isChecked(), c.checked)
    const bounds = await control.boundingBox()
    if (c.component === 'Button')
      assert.equal(bounds.height, tokens['control.' + (c.props.size ?? 'md')])
    if (c.disabled) {
      await page.mouse.click(bounds.x + 5, bounds.y + 5)
      assert.deepEqual(await page.evaluate(() => window.calls), [])
      continue
    }
    await control.focus()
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
      await page.mouse.up()
      assert.deepEqual(await page.evaluate(() => window.calls), [[], []])
    }
  }
  console.log('Chromium:', cases.length, 'contracts passed')
} finally {
  await browser.close()
  await server.close()
}
