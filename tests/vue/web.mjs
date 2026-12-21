import assert from 'node:assert/strict'
import { ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import { chromium } from 'playwright'
import * as UI from '@spec-ui/vue'
import { example, preview } from './ssr.js'
import generator from '../../packages/generator-vue/src/index.ts'
import { buildFixtures } from '../contracts/fixtures.mjs'
import { rgb, webContracts } from '../contracts/web-cases.mjs'
import themes from '../../generated/themes.json' with { type: 'json' }

import cases from '../../generated/contracts.json' with { type: 'json' }
const components = new Set(cases.filter((c) => c.platforms.includes('web')).map((c) => c.component))
assert.deepEqual(Object.keys(UI).sort(), [...components, 'ThemeProvider', 'useTheme'].sort())
buildFixtures([generator])
const server = await createServer({
  plugins: [vue()],
  server: { host: '127.0.0.1', port: 0 },
  logLevel: 'error',
})
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
try {
  await server.listen()
  const page = await browser.newPage()
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (['warning', 'error'].includes(msg.type())) errors.push(msg.text())
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(() => window.mount !== undefined)
  await webContracts(page, 'vue', await renderToString(preview(ref('light'))))
  await page.evaluate(() =>
    window.mount({
      component: 'Button',
      props: { label: 'Empty' },
      empty: true,
      behavior: 'action',
      callback: 'onPress',
    }),
  )
  const empty = page.getByRole('button', { name: 'Empty' })
  assert.equal(await empty.locator(':scope > *').count(), 1)
  await empty.press('Space')
  assert.deepEqual(await page.evaluate(() => window.calls), [[]])
  assert.deepEqual(await page.evaluate(() => window.previewErrors), [])
  await hydration(page)
  assert.deepEqual(errors, [])
  console.log('Vue SPA, SSR, hydration, theme isolation and controlled requests passed')
} finally {
  await browser.close()
  await server.close()
}

async function hydration(page) {
  const dark = themes.dark ? 'dark' : 'light'
  const requests = [example('dark'), example('light'), example()]
  const [first, second, html] = await Promise.all(requests.map((view) => renderToString(view.app)))
  assert(first.includes('dark/' + dark))
  assert(second.includes('light/light'))
  assert.match(html, /system\/light/)
  assert.match(html, /font-size:20px;line-height:28px;letter-spacing:-0.4px/)
  assert.match(html, /aria-checked="true"/)
  assert.match(html, /href="#summary"/)
  assert.doesNotMatch(html, /Details/)
  for (const view of requests) assert.deepEqual(view.calls, [])
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.evaluate((html) => window.hydrate(html), html)
  const state = async (mode, resolved) => {
    await page.getByRole('heading', { name: mode + '/' + resolved }).waitFor()
    const snapshot = await page.evaluate(() => [
      window.demo.theme.availableThemes,
      window.demo.theme.tokens.value,
    ])
    assert.deepEqual(snapshot, [Object.keys(themes), themes[resolved]])
  }
  const calls = () => page.evaluate(() => window.demo.calls)
  await state('system', dark)
  const metrics = await page.getByRole('heading').evaluate((el) => {
    const { fontSize, lineHeight, letterSpacing } = getComputedStyle(el)
    return [fontSize, lineHeight, letterSpacing, el.style.fontWeight]
  })
  assert.deepEqual(metrics, ['20px', '28px', '-0.4px', ''])
  const popup = page.locator('.sui-HoverCard__popup')
  await popup.waitFor()
  assert.equal(await popup.textContent(), 'Details')
  assert.deepEqual(await calls(), [])
  await page.keyboard.press('Escape')
  await popup.waitFor({ state: 'detached' })
  assert.deepEqual(await calls(), [[false]])
  await page.emulateMedia({ colorScheme: 'light' })
  await state('system', 'light')
  const control = page.getByRole('switch', { name: 'Keep state' })
  const owned = page.getByRole('switch', { name: 'Controlled' })
  assert.equal(await owned.isChecked(), false)
  await owned.click()
  assert.equal(await owned.isChecked(), false)
  await control.click()
  assert.equal(await control.isChecked(), false)
  await control.press('Enter')
  await page.evaluate(() => window.demo.theme.setMode('dark'))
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
    window.demo.mode.value = 'light'
  })
  await state('light', 'light')
  await page.evaluate(() => window.demo.theme.setMode('dark'))
  await state('light', 'light')
  await page.evaluate(() => {
    window.demo.mode.value = 'dark'
  })
  await state('dark', dark)
  assert.deepEqual(await calls(), [[false], [true], [false], [true], ['dark'], ['dark']])
}
