import assert from 'node:assert/strict'
import { cpSync, readdirSync, realpathSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { withConsumers } from './matrix.mjs'
import lib from '../../packages/vue/package.json' with { type: 'json' }
import themes from '../../generated/themes.json' with { type: 'json' }

const archive = resolve('dist', 'spec-ui-vue-' + lib.version + '.tgz')
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL })
try {
  await withConsumers(
    { [lib.name]: 'file:' + archive },
    async ({ cwd, vue, write, run, resolveFromApp }) => {
      const installed = realpathSync(join(cwd, 'node_modules', lib.name))
      assert(installed.startsWith(cwd + '/'))
      const read = (path) => readFileSync(join(installed, path), 'utf8')
      const manifest = JSON.parse(read('package.json'))
      assert.deepEqual(manifest.peerDependencies, { vue: '>=3.5.0 <4' })
      assert.deepEqual(manifest.dependencies, { 'reka-ui': '2.11.0' })
      assert.deepEqual(readdirSync(installed).sort(), ['dist', 'package.json'])
      for (const file of readdirSync(join(installed, 'dist'))) {
        assert.match(file, /\.(js|d\.ts|css)$/)
        assert.doesNotMatch(file, /^(BottomSheet|Text|WeightButton|SlotButton)\./)
        const text = read('dist/' + file)
        assert.doesNotMatch(text, /@spec-ui\/|@base-ui|react-native|from ['"]react/)
        if (file.endsWith('.d.ts')) assert.doesNotMatch(text, /reka-ui|@vueuse/)
      }
      cpSync(join(import.meta.dirname, 'consumer'), cwd, { recursive: true })
      write(
        'tsconfig.json',
        JSON.stringify({
          compilerOptions: {
            target: 'ES2022',
            module: 'ESNext',
            moduleResolution: 'bundler',
            strict: true,
            skipLibCheck: false,
            types: ['node', 'vite/client'],
            noEmit: true,
          },
          vueCompilerOptions: { strictTemplates: true },
          include: ['*.vue', '*.ts'],
        }),
      )
      write(
        'entry.ts',
        `import {createApp,createSSRApp} from 'vue'
    import App from './App.vue'
    import '@spec-ui/vue/styles.css'
    const el=document.querySelector('#app')!
    const app=el.hasChildNodes()?createSSRApp(App):createApp(App)
    app.mount(el)
    el.setAttribute('data-ready','')`,
      )
      write(
        'server.ts',
        `import {createSSRApp} from 'vue'
    import {renderToString} from 'vue/server-renderer'
    import App from './App.vue'
    export const render=()=>renderToString(createSSRApp(App))`,
      )
      run('exec', 'vue-tsc', '--noEmit', '--pretty', 'false')
      console.log('Strict Vue SFC types passed:', vue)
      const { build, preview } = await import(resolveFromApp.resolve('vite'))
      const { default: plugin } = await import(resolveFromApp.resolve('@vitejs/plugin-vue'))
      const config = () => ({
        root: cwd,
        plugins: [plugin()],
        logLevel: 'error',
        define: { __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: true },
      })
      await build({ ...config(), build: { ssr: 'server.ts', outDir: 'ssr' } })
      const { render } = await import(join(cwd, 'ssr/server.js'))
      const html = await render()
      assert.match(html, /aria-checked="true"/)
      assert.match(html, /system \/ light/)
      assert.match(html, /href="#profile"/)
      assert.doesNotMatch(html, /프로덕트 디자이너/)
      const shell = (body) =>
        '<!doctype html><div id="app">' +
        body +
        '</div><script type="module" src="/entry.ts"></script>'
      write('index.html', shell(html))
      write('spa.html', shell(''))
      await build({
        ...config(),
        build: {
          rollupOptions: { input: ['index.html', 'spa.html'].map((file) => join(cwd, file)) },
        },
      })
      const server = await preview({
        root: cwd,
        logLevel: 'error',
        preview: { host: '127.0.0.1', port: 0 },
      })
      try {
        for (const path of ['index.html', 'spa.html']) {
          const page = await browser.newPage({ colorScheme: 'dark' })
          page.setDefaultTimeout(6000)
          const errors = []
          page.on('pageerror', (e) => errors.push(e.message))
          page.on('console', (e) => {
            if (['error', 'warning'].includes(e.type())) errors.push(e.text())
          })
          try {
            await page.goto(server.resolvedUrls.local[0] + path)
            await page.locator('#app[data-ready]').waitFor()
            const resolved = themes.dark ? 'dark' : 'light'
            await page.getByText('system / ' + resolved, { exact: true }).click()
            await page.getByText('dark / ' + resolved, { exact: true }).waitFor()
            const output = page.locator('output')
            assert.equal(await output.innerText(), 'true / 0 / false')
            const toggle = page.getByRole('switch', { name: '알림 받기' })
            await toggle.click()
            assert.equal(await toggle.isChecked(), false)
            const save = page.getByRole('button', { name: '저장' })
            assert.equal((await save.boundingBox()).height, themes.light['control.md'])
            assert.equal(await save.locator('svg').getAttribute('width'), '16')
            await save.press('Space')
            assert.equal(await output.innerText(), 'false / 1 / false')
            await page.getByRole('link').focus()
            await page.getByText('프로덕트 디자이너').waitFor()
            assert.equal(await output.innerText(), 'false / 1 / true')
            await page.keyboard.press('Escape')
            await page.getByText('프로덕트 디자이너').waitFor({ state: 'detached' })
            assert.equal(await output.innerText(), 'false / 1 / false')
            assert.deepEqual(errors, [])
          } finally {
            await page.close()
          }
        }
      } finally {
        await server.close()
      }
      console.log('Vue', vue, 'standalone package, SPA, SSR and hydration passed')
    },
  )
} finally {
  await browser.close()
}
