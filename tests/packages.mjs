import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, readFileSync, existsSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'

function read(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

for (const target of ['react', 'react-native']) {
  const native = target === 'react-native'
  const lib = read(`packages/${target}/package.json`)
  const playground = read('apps/playground-' + (native ? 'native' : 'web') + '/package.json')
  const archive = resolve(`dist/spec-ui-${target}-${lib.version}.tgz`)
  const dir = mkdtempSync(join(tmpdir(), 'spec-ui-consumer-'))
  const write = (name, file) =>
    writeFileSync(join(dir, name), typeof file === 'string' ? file : JSON.stringify(file))
  const run = (...args) =>
    execFileSync('pnpm', args, {
      cwd: dir,
      stdio: 'inherit',
      env: { ...process.env, CI: '1', EXPO_NO_TELEMETRY: '1' },
    })
  try {
    write('package.json', {
      name: 'consumer-' + target,
      private: true,
      main: 'index.tsx',
      dependencies: { ...playground.dependencies, [lib.name]: 'file:' + archive },
      devDependencies: {
        ...playground.devDependencies,
        typescript: read('package.json').devDependencies.typescript,
      },
    })
    write('tsconfig.json', {
      compilerOptions: {
        strict: true,
        jsx: 'react-jsx',
        module: 'esnext',
        moduleResolution: 'bundler',
        target: 'es2022',
        skipLibCheck: true,
        types: native ? ['react'] : ['vite/client'],
      },
      include: ['index.tsx'],
    })
    write(
      'index.tsx',
      `import React, {useState} from 'react'
      import {ThemeProvider,useTheme,type ThemeMode,type ThemeContextValue,type ThemeProviderProps,type ResolvedTheme,type ThemeTokens,Button,Switch,Icon,IconButton,type IconName,type IconSize,type IconColor} from '${lib.name}'
      ${native ? "import {registerRootComponent} from 'expo'" : "import '@spec-ui/react/styles.css'; import {createRoot} from 'react-dom/client'"}
      const glyph:IconName='search'
      const size:IconSize=16
      const tone:IconColor='primary'
      // @ts-expect-error Only configured sizes are supported.
      const invalid=<Icon name="check" size={18} />
      // @ts-expect-error The size is numeric.
      const stringSize=<Icon name="check" size="16" />
      // @ts-expect-error Size variants are not independent names.
      const badName=<Icon name="search.16" />
      // @ts-expect-error Only icon elements are accepted.
      const badSlot=<Button label="X" startIcon="check"/>
      function App(){
        const [mode,setMode]=useState<ThemeMode>('system')
        const props:ThemeProviderProps={mode,onModeChange:setMode,children:<Content/>}
        return <ThemeProvider {...props}/>
      }
      function Content(){
        const theme:ThemeContextValue=useTheme()
        const tokens:ThemeTokens=theme.tokens
        const resolved:ResolvedTheme=theme.resolvedTheme
        const primary:string=tokens['action.primary']
        const dark:boolean=theme.availableThemes.includes('dark')
        // @ts-expect-error The public mode is a closed union.
        const wrong:ThemeMode='auto'

        const [on,setOn]=useState(false)
        return <><Button label="Save" startIcon={<Icon name={glyph} size={size}/>} endIcon={<Icon name="check" color={tone}/>} size="sm" onPress={()=>setOn(true)} ${native ? 'testID="save"' : 'className="save"'} />
          <IconButton icon="close" label="Close" onPress={()=>theme.setMode(resolved==="light"?"dark":"light")}/>
          <Switch checked={on} onCheckedChange={setOn} label="Notify" /></>
      }
      ${native ? 'registerRootComponent(App)' : 'createRoot(document.body).render(<App />)'}`,
    )
    if (native)
      write('app.json', {
        expo: {
          userInterfaceStyle: 'automatic',
          name: 'Standalone',
          slug: 'standalone',
          platforms: ['ios', 'android'],
        },
      })
    else write('index.html', '<script type="module" src="/index.tsx"></script>')
    run('install', '--prefer-offline', '--reporter=append-only', '--ignore-scripts')
    const installed = realpathSync(join(dir, 'node_modules', lib.name))
    assert(installed.startsWith(realpathSync(dir) + '/'))
    const deps = read(join(installed, 'package.json')).dependencies
    assert.deepEqual(Object.keys(deps), native ? ['@limonify/zest-ui'] : ['@base-ui/react'])
    for (const name of ['src', 'specs', 'generated']) assert(!existsSync(join(installed, name)))
    run('exec', 'tsc', '--noEmit')
    if (native) run('exec', 'expo', 'export', '--platform', 'all', '--max-workers', '3')
    else run('exec', 'vite', 'build', '--logLevel', 'error')
    console.log(lib.name, 'standalone build passed')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
