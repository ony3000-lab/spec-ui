import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { preview } from 'vite'
import themes from '../../generated/themes.json' with { type: 'json' }

const server = await preview({
  root: resolve('../../apps/playground-vue'),
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0 },
})
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 940 } })
  page.setDefaultTimeout(4500)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(server.resolvedUrls.local[0])
  const button = (name, scope = page) => scope.getByRole('button', { name, exact: true })
  const group = (name) => page.getByRole('group', { name, exact: true })
  const theme = group('테마')
  const control = page.getByRole('switch')
  await control.waitFor()
  assert.deepEqual(await page.locator('.grid > article h2').allTextContents(), [
    'HoverCard',
    'Typography',
    'Icon',
    'Button',
    'Switch',
  ])
  assert.equal(await theme.count(), themes.dark ? 1 : 0)
  assert.equal(await page.locator('.sui-Button svg').count(), 2)
  await button('다운로드').click()
  await button('제어형', group('Switch 예제')).click()
  await control.click()
  assert.equal(
    await page
      .locator('.event strong')
      .allTextContents()
      .then((values) => values.join('/')),
    '1회/1회',
  )
  if (themes.dark) {
    await control.focus()
    await button('Dark', theme).evaluate((el) => el.click())
    assert(await control.evaluate((el) => el === document.activeElement))
    assert(await control.isChecked())
    await page.getByText('Dark theme').waitFor()
    await button('System', theme).click()
    await page.emulateMedia({ colorScheme: 'light' })
    await page.getByText('Light theme').waitFor()
  }
  // Reka dismisses on scroll. Finish moving the preview into the viewport before opening.
  await page.locator('#preview').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await button('제어형', group('방식')).click()
  const popup = page.locator('.sui-HoverCard__popup')
  for (let i = 0; i < 2; i++) {
    await button('열기').click()
    await popup.waitFor()
    await button('닫기').click()
    await popup.waitFor({ state: 'detached' })
  }
  // Let Reka's delayed dismissal finish between pressing and releasing the button.
  const trigger = page.locator('#preview .sui-HoverCard')
  await trigger.hover()
  await popup.waitFor()
  await button('닫기').hover()
  await page.mouse.down()
  await popup.waitFor({ state: 'detached' })
  await page.mouse.up()
  await button('열기').waitFor()

  await trigger.focus()
  await popup.waitFor()
  await page.keyboard.press('Tab')
  assert(await button('닫기').evaluate((el) => el === document.activeElement))
  await page.keyboard.down('Space')
  await popup.waitFor({ state: 'detached' })
  await page.keyboard.up('Space')
  await button('열기').waitFor()
  await button('열기').press('Enter')
  await popup.waitFor()
  await page.keyboard.press('Escape')
  await popup.waitFor({ state: 'detached' })

  await button('24', group('크기')).click()
  await page.getByText('원본 · search.svg').waitFor()
  await button('heart').click()
  await button('heart 실행').click()
  await page.getByText('IconButton · 1회').waitFor()
  await button('heading', group('용도')).click()
  const weights = await page.locator('.type-samples span').evaluateAll((els) =>
    els.map((el) => {
      const style = getComputedStyle(el)
      return [style.fontSize, style.lineHeight, style.letterSpacing, style.fontWeight]
    }),
  )
  assert.deepEqual(
    weights,
    ['400', '500', '600', '700'].map((weight) => ['20px', '28px', '-0.4px', weight]),
  )
  await button('초기화').click()
  assert(!(await control.isChecked()))
  const buttonPanel = page.getByRole('article').filter({
    has: page.getByRole('heading', { name: 'Button', exact: true }),
  })
  await buttonPanel.locator('summary').click()
  await buttonPanel.getByText('#start-icon', { exact: false }).waitFor()
  for (const width of [1360, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 860 })
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      'overflow at ' + width,
    )
  }
  assert.deepEqual(errors, [])
  console.log('Vue playground controls, theme, events, typography and responsive layout passed')
} finally {
  await browser.close()
  await server.close()
}
