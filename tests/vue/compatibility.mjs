import assert from 'node:assert/strict'
import { copyFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { withConsumers } from './matrix.mjs'
import tools from './package.json' with { type: 'json' }

const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
try {
  await withConsumers(
    { 'reka-ui': tools.devDependencies['reka-ui'] },
    async ({ cwd, vue, write, resolveFromApp }) => {
      copyFileSync(new URL('./primitives.js', import.meta.url), join(cwd, 'app.js'))
      write(
        'ssr.mjs',
        `import {renderToString} from 'vue/server-renderer'
   import {app} from './app.js'
   export default await renderToString(app())`,
      )
      const { default: markup } = await import(join(cwd, 'ssr.mjs'))
      assert.match(markup, /role="switch"/)
      assert.match(markup, /href="#profile"/)
      write(
        'index.html',
        '<div id="app">' + markup + '</div><script type="module" src="/client.js"></script>',
      )
      write(
        'client.js',
        `import {app} from './app.js'
     app().mount('#app')
     document.body.dataset.ready = 'yes'`,
      )
      const { build, preview } = await import(resolveFromApp.resolve('vite'))
      await build({ root: cwd, logLevel: 'error' })
      const server = await preview({
        root: cwd,
        logLevel: 'error',
        preview: { host: '127.0.0.1', port: 0 },
      })
      const page = await browser.newPage()
      try {
        const errors = []
        page.on('pageerror', (e) => errors.push(e.message))
        page.on('console', (msg) => {
          if (/hydration/i.test(msg.text())) errors.push(msg.text())
        })
        page.setDefaultTimeout(5000)
        await page.goto(server.resolvedUrls.local[0])
        await page.locator('body[data-ready]').waitFor()
        const toggle = page.getByRole('switch')
        await toggle.click()
        assert.equal(await toggle.getAttribute('aria-checked'), 'true')
        assert.equal(await page.locator('output').textContent(), '1')
        await page.getByRole('link').focus()
        await page.getByText('Preview').waitFor()
        await page.keyboard.press('Escape')
        await page.getByText('Preview').waitFor({ state: 'hidden' })
        assert.deepEqual(errors, [])
        console.log('Reka UI primitives, SSR and hydration passed on Vue', vue)
      } finally {
        await page.close()
        await server.close()
      }
    },
  )
} finally {
  await browser.close()
}
