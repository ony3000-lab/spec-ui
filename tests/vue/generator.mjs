import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { compile } from '../../packages/compiler/src/index.ts'
import generator from '../../packages/generator-vue/src/index.ts'

// Exercise the generated modules without replacing the active workspace packages.
const library = compile(join(import.meta.dirname, '../../specs'))
const temp = join(import.meta.dirname, '.test-output')
mkdirSync(temp, { recursive: true })
const root = mkdtempSync(join(temp, 'generator-'))
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
try {
  for (const dark of library.themes.dark ? [true, false] : [false]) {
    const themes = dark ? library.themes : { light: library.themes.light }
    const files = generator.generate({ ...library, themes })
    for (const [name, text] of Object.entries(files)) writeFileSync(join(root, name), text)
    assert.equal(files['styles.css'].includes('prefers-color-scheme'), dark)
    writeFileSync(
      join(root, 'index.html'),
      '<!doctype html><div id="app"></div><script type="module" src="/app.js"></script>',
    )
    writeFileSync(
      join(root, 'app.js'),
      `
      import {createApp,h,ref} from 'vue'
      import {ThemeProvider,useTheme} from './index.ts'
      import './styles.css'
      const calls = ref([])
      const Sample = {
        setup() {
          const { mode, resolvedTheme, tokens, typography, availableThemes, setMode } = useTheme()
          return () => h('button',{
            style:typography.heading,
            onClick:()=>setMode('dark'),
            'data-color':tokens.value['action.primary'],
            'data-themes':availableThemes.join(',')
          },mode.value+'/'+resolvedTheme.value)
        }
      }
      createApp({
        render: () => h(ThemeProvider, {defaultMode:'system','onUpdate:mode':m=>calls.value.push(m)}, () => [
          h(Sample,{id:'outer'}), h(ThemeProvider,{mode:'light'},()=>h(Sample,{id:'inner'})),
          h('output', calls.value.join(','))
        ])
      }).mount('#app')
    `,
    )
    await build({ root, logLevel: 'error' })
    const server = await preview({
      root,
      logLevel: 'error',
      preview: { host: '127.0.0.1', port: 0 },
    })
    const page = await browser.newPage({ colorScheme: 'light' })
    try {
      page.setDefaultTimeout(5000)
      await page.goto(server.resolvedUrls.local[0])
      const outer = page.locator('#outer')
      assert.equal(await outer.innerText(), 'system/light')
      assert.equal(await outer.getAttribute('data-themes'), dark ? 'light,dark' : 'light')
      assert.equal(await outer.evaluate((el) => getComputedStyle(el).lineHeight), '28px')
      await page.emulateMedia({ colorScheme: 'dark' })
      const resolved = dark ? 'dark' : 'light'
      await page.getByText('system/' + resolved, { exact: true }).waitFor()
      assert.equal(
        await outer.getAttribute('data-color'),
        themes[resolved].tokens['action.primary'].value,
      )
      assert.equal(await page.locator('#inner').innerText(), 'light/light')
      await page.locator('#inner').click()
      assert.equal(await page.locator('#inner').innerText(), 'light/light')
      await outer.click()
      await outer.click()
      assert.equal(await outer.innerText(), 'dark/' + resolved)
      assert.equal(await page.locator('output').innerText(), 'dark')
      console.log('Vue generated theme, typography and nested scopes passed:', Object.keys(themes))
    } finally {
      await page.close()
      await server.close()
    }
  }
} finally {
  await browser.close()
  rmSync(root, { recursive: true, force: true })
}
