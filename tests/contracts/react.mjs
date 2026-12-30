import { webContracts, rgb } from './web-cases.mjs'
import * as UI from '@spec-ui/react'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { ThemeProbe } from './theme-probe.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import themes from '../../generated/themes.json' with { type: 'json' }
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
const config = { server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' }
const server = await createServer(config)
try {
  await server.listen()
  const page = await browser.newPage()
  page.setDefaultTimeout(8000)
  page.on('pageerror', (error) => console.error(error))
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(() => window.mount !== undefined)

  assert.equal(UI.BottomSheet, undefined)
  const preview = renderToString(
    h(
      UI.ThemeProvider,
      { mode: 'light' },
      h(
        'section',
        { id: 'scope' },
        h(
          UI.HoverCard,
          { label: 'Profile', href: '#profile', openDelay: 0, closeDelay: 0 },
          'Preview',
        ),
      ),
    ),
  )

  await webContracts(page, 'react', preview)
  await page.emulateMedia({ colorScheme: 'dark' })
  const html = renderToString(h(UI.ThemeProvider, { defaultMode: 'system' }, h(ThemeProbe)))
  assert.match(html, /system:light/)
  await page.evaluate((html) => window.hydrateTheme(html), html)
  const dark = themes.dark ? 'dark' : 'light'
  const state = async (mode, theme) => {
    await page.waitForFunction(
      // In light-only builds the server and client text match before hydration.
      (text) =>
        typeof window.snapshot === 'function' &&
        document.querySelector('#theme-state')?.textContent === text,
      mode + ':' + theme,
    )
    assert.deepEqual(await page.evaluate(() => window.snapshot()), [
      Object.keys(themes),
      themes[theme],
    ])
  }
  await state('system', dark)
  const heading = await page.locator('#theme-state').evaluate((el) => {
    const style = getComputedStyle(el)
    return [style.fontSize, style.lineHeight, style.letterSpacing, el.style.fontWeight]
  })
  assert.deepEqual(heading, ['20px', '28px', '-0.4px', ''])
  assert.deepEqual(await page.evaluate(() => window.hydrationErrors), [])
  await page.emulateMedia({ colorScheme: 'light' })
  await state('system', 'light')
  await page.evaluate(() => window.showTheme())
  const control = page.getByRole('switch', { name: 'Keep state' })
  await control.click()
  await control.focus()
  await page.evaluate(() => window.setMode('dark'))
  await state('dark', dark)
  assert(await control.isChecked())
  assert(await control.evaluate((el) => el === document.activeElement))
  assert.equal(
    await control.evaluate((el) => getComputedStyle(el).backgroundColor),
    rgb(themes[dark]['switch.on']),
  )
  assert.equal(
    await page.locator('#inner').evaluate((el) => getComputedStyle(el).color),
    rgb(themes.light['action.primary']),
  )
  await page.evaluate(() => {
    window.showTheme('light')
    window.setMode('dark')
  })
  await state('light', 'light')
  assert.deepEqual(await page.evaluate(() => window.requests), ['dark', 'dark'])
  await page.evaluate(() => window.showTheme('dark'))
  await state('dark', dark)
  assert(await control.isChecked())
  console.log('SSR, hydration, nested scopes, requests and focus passed')

  const playground = await createServer({ ...config, root: '../../apps/playground-react' })
  try {
    await playground.listen()
    const demo = await browser.newPage({ hasTouch: true })
    demo.setDefaultTimeout(4000)
    await demo.goto(playground.resolvedUrls.local[0])
    const preview = demo.locator('#preview')
    const button = (name) => preview.getByRole('button', { name, exact: true })
    const popup = demo.locator('.sui-HoverCard__popup')
    await button('제어형').click()
    for (const activate of [(b) => b.click(), (b) => b.tap(), (b) => b.press('Enter')]) {
      await activate(button('열기'))
      await popup.waitFor()
      await activate(button('닫기'))
      await popup.waitFor({ state: 'detached' })
      await button('열기').waitFor()
    }
    // A dismissal during a press must not turn its release into an open request.
    const trigger = preview.locator('a.sui-HoverCard')
    await trigger.hover()
    await popup.waitFor()
    await button('닫기').hover()
    await demo.mouse.down()
    await popup.waitFor({ state: 'detached' })
    await demo.mouse.up()
    await button('열기').waitFor()

    await button('열기').focus()
    await trigger.hover()
    await popup.waitFor()
    assert(await button('닫기').evaluate((el) => el === document.activeElement))
    await demo.keyboard.down('Space')
    await demo.mouse.move(0, 0)
    await popup.waitFor({ state: 'detached' })
    await demo.keyboard.down('Space') // auto-repeat after the hover delay
    await demo.keyboard.up('Space')
    await button('열기').waitFor()
    await button('열기').press('Space')
    await popup.waitFor()
    await demo.keyboard.press('Escape')
    await popup.waitFor({ state: 'detached' })
    console.log('React playground controlled HoverCard mouse, touch and keyboard passed')
  } finally {
    await playground.close()
  }
} finally {
  await browser.close()
  await server.close()
}
