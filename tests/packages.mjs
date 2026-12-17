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
  const overlay = native ? 'BottomSheet' : 'HoverCard'
  const other = native ? 'HoverCard' : 'BottomSheet'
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
      import {${overlay}, type ${overlay}Props} from '${lib.name}'
      ${
        native
          ? `import type {ThemeFonts} from '${lib.name}'
      const fonts:ThemeFonts={regular:'Regular',medium:'Medium',semibold:'SemiBold',bold:'Bold'}
      const partial:ThemeFonts={bold:'Bold'}
      // @ts-expect-error Registered names are strings.
      const invalidFonts:ThemeFonts={regular:400}
      // @ts-expect-error The face names are closed.
      const unknownWeight:ThemeFonts={light:'Light'}`
          : `// @ts-expect-error The web package has no native font map.
      import type {ThemeFonts} from '${lib.name}'
      // @ts-expect-error Only the native provider accepts fonts.
      const nativeFonts=<ThemeProvider fonts={{regular:'Regular'}}><Button label="Save"/></ThemeProvider>`
      }
      // @ts-expect-error The opposite platform's component is absent.
      import type {${other}} from '${lib.name}'
      // @ts-expect-error The opposite platform's props are absent.
      import type {${other}Props} from '${lib.name}'
      // @ts-expect-error Body content is required.
      const incomplete=<${overlay} ${native ? 'title="Menu" triggerLabel="Show"' : 'href="#preview" label="Link"'}/>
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
        const props:ThemeProviderProps={mode,onModeChange:setMode,${native ? 'fonts,' : ''}children:<Content/>}
        return <ThemeProvider {...props}/>
      }
      function Content(){
        const theme:ThemeContextValue=useTheme()
        const tokens:ThemeTokens=theme.tokens
        const resolved:ResolvedTheme=theme.resolvedTheme
        const primary:string=tokens['action.primary']
        const weight:400|500|600|700=tokens['action.labelWeight']
        const dark:boolean=theme.availableThemes.includes('dark')
        // @ts-expect-error The public mode is a closed union.
        const wrong:ThemeMode='auto'

        const [on,setOn]=useState(false)
        const [open,setOpen]=useState(false)
        ${
          native
            ? `const transitions: BottomSheetProps['transition'][] = ['slide', 'fade', 'none']
        // @ts-expect-error Only the declared transitions are public.
        const invalidTransition: BottomSheetProps['transition'] = 'zoom'`
            : ''
        }
        const change:NonNullable<${overlay}Props['onOpenChange']>=next=>setOpen(next)
        const ref=React.useRef<${native ? "React.ComponentRef<typeof import('react-native').View>" : 'HTMLAnchorElement'}>(null)
        return <>
          ${
            native
              ? `<BottomSheet ref={ref} transition={transitions[1]} triggerLabel="Show" title="Preferences" open={open} onOpenChange={change}>
          <Switch label="Alerts"/>
          </BottomSheet>
          <BottomSheet defaultOpen triggerLabel="More" title="Details">Summary</BottomSheet>`
              : `<HoverCard label="Profile" ref={ref} href="#user" side="right" align="end" openDelay={100} open={open} onOpenChange={change}>
          <strong>Details</strong>
          </HoverCard>`
          }
          <Button label="Save" startIcon={<Icon name={glyph} size={size}/>} endIcon={<Icon name="check" color={tone}/>} size="sm" onPress={()=>setOn(true)} ${native ? 'testID="save"' : 'className="save"'} />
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
    const { dependencies: deps, peerDependencies } = read(join(installed, 'package.json'))
    assert.equal(peerDependencies['react-native-safe-area-context'], native ? '^5.0.0' : undefined)
    for (const ext of ['js', 'd.ts']) {
      const entry = readFileSync(join(installed, 'dist', 'index.' + ext), 'utf8')
      assert(entry.includes(overlay) && !entry.includes(other))
      assert(existsSync(join(installed, 'dist', overlay + '.' + ext)))
      assert(!existsSync(join(installed, 'dist', other + '.' + ext)))
      assert(!existsSync(join(installed, 'dist', 'WeightButton.' + ext)))
    }
    if (!native)
      assert(!readFileSync(join(installed, 'dist', 'styles.css'), 'utf8').includes(other))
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
