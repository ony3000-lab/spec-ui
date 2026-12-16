import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import * as UI from '@spec-ui/react'

export async function previewContracts(page, cases, themes, rgb) {
  assert.equal(UI.BottomSheet, undefined)
  assert(cases.length > 0)
  const popup = page.locator('.sui-HoverCard__popup')
  const positioner = page.locator('.sui-HoverCard__positioner')
  const bg = () => popup.evaluate((el) => getComputedStyle(el).backgroundColor)
  const mount = (item, key) => page.evaluate(([item, key]) => window.mount(item, key), [item, key])
  const calls = () => page.evaluate(() => window.calls)
  const show = () => popup.waitFor({ state: 'visible' })
  const hide = () => popup.waitFor({ state: 'detached' })
  const away = () => page.mouse.move(800, 600)
  for (const [mode, tokens] of Object.entries(themes)) {
    await page.evaluate((mode) => (document.documentElement.dataset.theme = mode), mode)
    for (const [index, c] of cases.entries()) {
      await away()
      const item = { ...c, props: { ...c.props, openDelay: 45, closeDelay: 100 } }
      await mount(item, 'preview' + index)
      const link = page.getByRole('link', { name: c.label })
      assert.equal(await link.getAttribute('href'), c.props.href)
      assert.equal(await link.getAttribute('id'), 'target')
      assert.match(await link.getAttribute('class'), /extra/)
      await link.hover()
      await page.waitForFunction(() => window.calls.length === 1)
      assert.deepEqual(await calls(), [[true]])
      if (c.controlled) {
        assert.equal(await popup.count(), 0)
        await mount({ ...item, props: { ...item.props, open: true } }, 'preview' + index)
      }
      await show()
      assert.equal(await popup.textContent(), c.props.children)
      assert.equal(await popup.getAttribute('aria-hidden'), 'true')
      assert.equal(await bg(), rgb(tokens['surface.raised'] ?? '#ffffff'))
      const rect = await popup.boundingBox()
      assert(rect.x >= 0 && rect.y >= 0)
      if (c.props.side === 'top') assert.equal(await positioner.getAttribute('data-side'), 'bottom')
      await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2, { steps: 5 })
      await page.waitForTimeout(130)
      assert(await popup.isVisible())
      await page.keyboard.press('Escape')
      await page.waitForFunction(() => window.calls.at(-1)?.[0] === false)
      if (c.controlled) {
        assert.deepEqual(await calls(), [[false]])
        assert(await popup.isVisible())
        await mount(item, 'preview' + index)
      } else assert.deepEqual(await calls(), [[true], [false]])
      await hide()
    }
  }
  await away()
  await mount(cases[0], 'delay')
  const link = page.locator('#target')
  await link.hover()
  await page.waitForTimeout(140)
  assert.equal(await popup.count(), 0)
  await show()
  await away()
  await page.waitForTimeout(80)
  assert(await popup.isVisible())
  await hide()
  await page.keyboard.press('Tab')
  await show()
  assert(await link.evaluate((el) => document.activeElement === el))
  await page.keyboard.press('Tab')
  await hide()
  await link.focus()
  await page.keyboard.press('Enter')
  await page.waitForURL('**/#profile')
  await page.evaluate(() => history.replaceState({}, '', location.pathname))
  await link.click()
  await page.waitForURL('**/#profile')
  await away()
  await page.evaluate(() =>
    window.mount({ component: 'Button', props: { label: 'Other' } }, 'spacer'),
  )
  const html = renderToString(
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
  assert.match(html, /<a .*href="#profile"/)
  await page.evaluate((html) => window.hydratePreview(html), html)
  await page.waitForFunction(() => window.previewLink() instanceof HTMLAnchorElement)
  assert.deepEqual(await page.evaluate(() => window.previewErrors), [])
  await page.getByRole('link', { name: 'Profile' }).hover()
  await show()
  const color = (mode) => rgb((themes[mode] ?? themes.light)['surface.raised'] ?? '#ffffff')
  assert.equal(await bg(), color('light'))
  await page.evaluate(() => window.setPreviewTheme('dark'))
  await page.waitForFunction(
    () => document.querySelector('.sui-HoverCard__positioner')?.dataset.theme === 'dark',
  )
  assert.equal(await bg(), color('dark'))
  await page.evaluate(() => (document.querySelector('#scope').dataset.theme = 'light'))
  await page.waitForFunction(
    () => document.querySelector('.sui-HoverCard__positioner')?.dataset.theme === 'light',
  )
  assert.equal(await bg(), color('light'))
  await page.evaluate(() => window.removePreview())
  await hide()
  console.log('HoverCard: contracts, delays, collision, navigation, SSR and portal scopes passed')
}
