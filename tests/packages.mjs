import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, readFileSync, existsSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'
import { checkInstalledVersions, versionPairs } from './consumer-versions.mjs'

function read(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

const react = read('apps/playground-react/package.json')
const wind = read('tests/nativewind/package.json').devDependencies
for (const versions of versionPairs({ vite: react.devDependencies.vite })) {
  checkConsumer('react', versions)
}
checkConsumer('react-native', {})
for (const versions of versionPairs({ '@babel/core': wind['@babel/core'] })) {
  checkConsumer('nativewind', versions)
}

function checkConsumer(scenario, versions) {
  const nativewind = scenario === 'nativewind'
  const target = nativewind ? 'react-native' : scenario
  const native = target === 'react-native'
  const overlay = native ? 'BottomSheet' : 'HoverCard'
  const other = native ? 'HoverCard' : 'BottomSheet'
  const lib = read(`packages/${target}/package.json`)
  const playground = read('apps/playground-' + (native ? 'native' : 'react') + '/package.json')
  const tailwind = read('packages/tailwind/package.json')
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
      name: 'consumer-' + scenario,
      private: true,
      main: 'index.tsx',
      dependencies: {
        ...playground.dependencies,
        [lib.name]: 'file:' + archive,
        ...(nativewind && { nativewind: wind.nativewind }),
      },
      devDependencies: {
        ...playground.devDependencies,
        ...versions,
        ...(nativewind && {
          '@spec-ui/tailwind':
            'file:' + resolve('dist/spec-ui-tailwind-' + tailwind.version + '.tgz'),
          tailwindcss: wind.tailwindcss,
          'babel-preset-expo': '58.0.30',
        }),
        typescript: read('package.json').devDependencies.typescript,
      },
    })
    if (nativewind) {
      write(
        'babel.config.js',
        `module.exports = {
        presets: ['babel-preset-expo'],
        plugins: [['nativewind/babel', { allowModuleTransform: ['*', '@spec-ui/react-native'] }]],
      }`,
      )
      write(
        'tailwind.config.js',
        `module.exports = {
        content: ['./index.tsx'],
        presets: [require('@spec-ui/tailwind/v3')],
      }`,
      )
    }
    write('tsconfig.json', {
      compilerOptions: {
        strict: true,
        jsx: 'react-jsx',
        module: 'esnext',
        moduleResolution: 'bundler',
        target: 'es2022',
        skipLibCheck: true,
        types: nativewind ? ['react', 'nativewind/types'] : native ? ['react'] : ['vite/client'],
      },
      include: ['index.tsx'],
    })
    write(
      'index.tsx',
      `import React, {useState} from 'react'
      import {ThemeProvider,useTheme,type ThemeMode,type ThemeContextValue,type ThemeProviderProps,type ResolvedTheme,type ThemeTokens,type TypographyStyle,type ThemeTypography,Button,Switch,Icon,IconButton,type IconName,type IconSize,type IconColor} from '${lib.name}'
      ${native ? "import {registerRootComponent} from 'expo'" : "import '@spec-ui/react/styles.css'; import {createRoot} from 'react-dom/client'"}
      import {${overlay}, type ${overlay}Props} from '${lib.name}'
      ${
        native
          ? `import {Text, type TextProps, type ThemeFonts} from '${lib.name}'
      const textRef=React.createRef<React.ComponentRef<typeof import('react-native').Text>>()
      const textProps:TextProps={ref:textRef, selectable:true, numberOfLines:2, onPress:()=>{}}
      // @ts-expect-error Native text style has no arbitrary font weights.
      const invalidText=<Text style={{fontWeight:'invalid'}} />
      const fonts:ThemeFonts={regular:'Regular',medium:'Medium',semibold:'SemiBold',bold:'Bold'}
      const partial:ThemeFonts={bold:'Bold'}
      // @ts-expect-error Registered names are strings.
      const invalidFonts:ThemeFonts={regular:400}
      // @ts-expect-error The face names are closed.
      const unknownWeight:ThemeFonts={light:'Light'}`
          : `// @ts-expect-error Text is native-only.
      import type {Text} from '${lib.name}'
      // @ts-expect-error TextProps is native-only.
      import type {TextProps} from '${lib.name}'
      // @ts-expect-error The React package has no native font map.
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
        const typography:ThemeTypography=theme.typography
        const heading:TypographyStyle=typography.heading
        const height:${native ? 'number' : 'string'}=heading.lineHeight
        // @ts-expect-error Only declared names are available.
        typography.unknown
        // @ts-expect-error The font weight is independent.
        heading.fontWeight
        if(false) {
          // @ts-expect-error Recipes are read-only.
          heading.letterSpacing=1
        }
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
              ? `<Text {...textProps} ${nativewind ? 'className="typo-sui-heading font-sui-semibold"' : 'style={[heading,{fontWeight:weight}]}'}>
            Total <Text style={{color:primary}}>42</Text>
          </Text>
          <BottomSheet ref={ref} transition={transitions[1]} triggerLabel="Show" title="Preferences" open={open} onOpenChange={change}>
          <Switch label="Alerts"/>
          </BottomSheet>
          <BottomSheet defaultOpen triggerLabel="More" title="Details">Summary</BottomSheet>`
              : `<h2 style={{...heading,fontWeight:weight}}>Title</h2>
          <HoverCard label="Profile" ref={ref} href="#user" side="right" align="end" openDelay={100} open={open} onOpenChange={change}>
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
    checkInstalledVersions(dir, {
      ...versions,
      react: playground.dependencies.react,
      ...(native
        ? {
            expo: playground.dependencies.expo,
            'react-native': playground.dependencies['react-native'],
            'react-native-svg': playground.dependencies['react-native-svg'],
          }
        : { 'react-dom': playground.dependencies['react-dom'] }),
      ...(nativewind && { nativewind: '2.0.11', tailwindcss: '3.3.2' }),
    })
    const installed = realpathSync(join(dir, 'node_modules', lib.name))
    assert(installed.startsWith(realpathSync(dir) + '/'))
    const { dependencies: deps, peerDependencies } = read(join(installed, 'package.json'))
    assert.equal(peerDependencies['react-native-safe-area-context'], native ? '^5.0.0' : undefined)
    for (const ext of ['js', 'd.ts']) {
      const entry = readFileSync(join(installed, 'dist', 'index.' + ext), 'utf8')
      assert.equal(existsSync(join(installed, 'dist', 'Text.' + ext)), native)
      assert(entry.includes(overlay) && !entry.includes(other))
      assert(existsSync(join(installed, 'dist', overlay + '.' + ext)))
      assert(!existsSync(join(installed, 'dist', other + '.' + ext)))
      assert(!existsSync(join(installed, 'dist', 'WeightButton.' + ext)))
    }
    if (!native)
      assert(!readFileSync(join(installed, 'dist', 'styles.css'), 'utf8').includes(other))
    assert.deepEqual(Object.keys(deps), native ? ['@limonify/zest-ui'] : ['@base-ui/react'])
    for (const name of ['src', 'specs', 'generated']) assert(!existsSync(join(installed, name)))
    assert.equal(existsSync(join(dir, 'node_modules/nativewind')), nativewind)
    assert(!('nativewind' in peerDependencies))
    run('exec', 'tsc', '--noEmit')
    if (nativewind) {
      // Expo can bundle an untransformed className without applying it.
      run(
        'exec',
        'node',
        '-e',
        `
        const {code}=require('@babel/core').transformFileSync('index.tsx', {
          caller: {name:'metro', platform:'android'},
        })
        const assert=require('node:assert/strict')
        assert.match(code, /StyledComponent/)
        assert.match(code, /typo-sui-heading["']?\\s*:\\s*\\{[^}]*letterSpacing["']?\\s*:\\s*-0.4/)
        assert.match(code, /font-sui-semibold["']?\\s*:\\s*\\{\\s*["']?fontWeight["']?\\s*:\\s*["']600["']/)
      `,
      )
    }
    if (native) run('exec', 'expo', 'export', '--platform', 'all', '--max-workers', '3')
    else run('exec', 'vite', 'build', '--logLevel', 'error')
    console.log(scenario, 'standalone build passed')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
