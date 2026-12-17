import { GestureHandlerRootView } from 'react-native-gesture-handler'
import contracts from '../../generated/contracts.json'
import { registerRootComponent } from 'expo'
import { useMemo, useState } from 'react'
import { Pressable, View, Text, StyleSheet, ScrollView, StatusBar, Platform } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import {
  ThemeProvider,
  Text as SpecText,
  useTheme,
  Button,
  BottomSheet,
  type BottomSheetProps,
  Switch,
  Icon,
  IconButton,
  type ThemeTokens,
  type IconProps,
  type IconName,
  type IconColor,
  type IconSize,
} from '@spec-ui/react-native'
import catalog from '../../generated/icons.json'
import {
  textSample,
  textWeights,
  examples,
  code,
  iconCode,
  type Kind,
  type Sample,
} from '../examples'

function Preview({ kind, sample }: { kind: Kind; sample: Sample<IconProps> }) {
  const s = useStyles()
  const { label, disabled, size, checked, defaultChecked, startIcon, endIcon } = sample.props
  const [calls, record] = useState(0)
  const [enabled, change] = useState(checked ?? defaultChecked ?? false)
  const [show, toggle] = useState(false)
  return (
    <>
      <View style={s.stage}>
        {kind === 'Button' ? (
          <Button
            label={label}
            size={size}
            startIcon={startIcon && <Icon {...startIcon.props} />}
            endIcon={endIcon && <Icon {...endIcon.props} />}
            disabled={disabled}
            onPress={() => record((n) => n + 1)}
          />
        ) : (
          <View style={s.row}>
            <Text style={s.label} accessible={false}>
              {label}
            </Text>
            <Switch
              label={label}
              checked={checked === undefined ? undefined : enabled}
              defaultChecked={defaultChecked}
              disabled={disabled}
              onCheckedChange={(next) => {
                change(next)
                record((n) => n + 1)
              }}
            />
          </View>
        )}
      </View>
      <View style={[s.row, s.event]} accessibilityLiveRegion="polite">
        <Text style={s.mono}>
          {kind === 'Button' ? 'onPress()' : `onCheckedChange(${enabled})`}
        </Text>
        <Text style={s.option}>{calls}회</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: show }}
        style={s.chip}
        onPress={() => toggle(!show)}
      >
        <Text style={s.option}>{show ? '−  사용 코드 접기' : '+  사용 코드'}</Text>
      </Pressable>
      {show && (
        <Text selectable style={[s.mono, s.code]}>
          {code(kind, sample)}
        </Text>
      )}
    </>
  )
}

function Panel({ kind }: { kind: Kind }) {
  const s = useStyles()
  const samples = examples<IconProps>(kind)
  const [index, select] = useState(() =>
    Math.max(
      0,
      samples.findIndex((sample) => sample.props.startIcon && sample.props.endIcon),
    ),
  )
  return (
    <View style={s.card}>
      <Text accessibilityRole="header" style={s.title}>
        {kind}
      </Text>
      <View style={s.options}>
        {samples.map(({ name }, i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityState={{ selected: i === index }}
            style={[s.chip, i === index && s.selected]}
            onPress={() => select(i)}
          >
            <Text style={s.option}>{name}</Text>
          </Pressable>
        ))}
      </View>
      <Preview key={index} kind={kind} sample={samples[index]} />
    </View>
  )
}

const items = catalog.items as { name: IconName; sizes: number[] }[]
function TextDemo() {
  const s = useStyles()
  const { tokens, mode, typography } = useTheme()
  const names = Object.keys(typography) as (keyof typeof typography)[]
  const [name, select] = useState<keyof typeof typography>('body')
  const style = typography[name]
  const [custom, setCustom] = useState(true)
  const regular = Platform.OS === 'ios' ? 'Menlo-Regular' : 'monospace'
  return (
    <View style={s.card}>
      <Text accessibilityRole="header" style={s.title}>
        Text · Typography
      </Text>
      <View style={s.options}>
        {names.map((item) => (
          <Pressable
            key={item}
            accessibilityRole="button"
            accessibilityState={{ selected: item === name }}
            style={[s.chip, item === name && s.selected]}
            onPress={() => select(item)}
          >
            <Text style={s.option}>{item}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={s.caption} accessibilityLiveRegion="polite">
        크기 {style.fontSize} · 줄 높이 {style.lineHeight} · 자간 {style.letterSpacing}
      </Text>
      <View style={[s.row, s.options]}>
        <Text style={s.option}>regular · {regular}</Text>
        <Switch label="기본 굵기에 고정폭 폰트 사용" checked={custom} onCheckedChange={setCustom} />
      </View>
      <ThemeProvider mode={mode} fonts={custom ? { regular } : undefined}>
        <View style={s.typeSamples}>
          {textWeights.map((face) => {
            const fontWeight = tokens[`font.weight.${face}`]
            return (
              <View key={face} style={s.row}>
                <Text style={s.caption}>
                  {fontWeight} · {face}
                </Text>
                <SpecText style={[s.sampleText, style, { fontWeight }]}>{textSample}</SpecText>
              </View>
            )
          })}
          <SpecText style={[s.sampleText, style]}>
            Total <SpecText style={s.amount}>12,000</SpecText>{' '}
            <SpecText style={{ fontWeight: tokens['font.weight.bold'] }}>KRW</SpecText>
          </SpecText>
        </View>
      </ThemeProvider>
      <Text style={s.hint}>금액은 상위 폰트를 상속하고 KRW는 시스템 굵기 700을 사용합니다.</Text>
    </View>
  )
}

function Gallery() {
  const s = useStyles()
  const [name, select] = useState<IconName>('search')
  const [size, resize] = useState<IconSize>(16)
  const [color, recolor] = useState<IconColor>('primary')
  const [count, press] = useState(0)
  const selected = items.find((item) => item.name === name) ?? items[0]
  const file = selected.name + (selected.sizes.includes(size) ? '.' + size : '') + '.svg'
  return (
    <View style={s.card}>
      <Text style={s.title} accessibilityRole="header">
        Icon
      </Text>
      <View style={s.options}>
        {(catalog.sizes as IconSize[]).map((v) => (
          <Pressable
            key={v}
            accessibilityRole="button"
            accessibilityLabel={'크기 ' + v}
            accessibilityState={{ selected: v === size }}
            onPress={() => resize(v)}
            style={[s.chip, size === v && s.selected]}
          >
            <Text style={s.option}>{v}</Text>
          </Pressable>
        ))}
      </View>
      <View style={s.chips}>
        {(catalog.colors as IconColor[]).map((v) => (
          <Pressable
            key={v}
            accessibilityRole="button"
            accessibilityState={{ selected: v === color }}
            onPress={() => recolor(v)}
            style={[s.chip, color === v && s.selected]}
          >
            <Text style={s.option}>{v}</Text>
          </Pressable>
        ))}
      </View>
      <View style={s.tiles}>
        {items.map((item) => (
          <Pressable
            key={item.name}
            accessibilityRole="button"
            accessibilityState={{ selected: item.name === selected.name }}
            onPress={() => select(item.name)}
            style={[
              s.tile,
              selected.name === item.name && s.selected,
              color === 'inverse' && s.dark,
              selected.name === item.name && s.border,
            ]}
          >
            <View style={s.art}>
              <Icon name={item.name} size={size} color={color} />
            </View>
            <Text style={[s.caption, color === 'inverse' && s.light]}>{item.name}</Text>
          </Pressable>
        ))}
      </View>
      <Text selectable style={s.mono}>
        {iconCode(selected.name, size, color)}
      </Text>
      <Text style={s.source}>원본 · {file}</Text>
      <View style={[s.row, s.event]}>
        <Text accessibilityLiveRegion="polite" style={s.mono}>
          IconButton · {count}회
        </Text>
        <IconButton
          icon={selected.name}
          label={selected.name + ' 실행'}
          onPress={() => press((n) => n + 1)}
        />
      </View>
    </View>
  )
}

const sheets = contracts.filter(
  (c) => c.behavior === 'sheet' && c.platforms.includes('native'),
) as { name: string; props: BottomSheetProps }[]
type SheetTransition = NonNullable<BottomSheetProps['transition']>
const effects: Record<SheetTransition, string> = { slide: 'Slide', fade: 'Fade', none: 'None' }

function SheetDemo() {
  const s = useStyles()
  const [index, select] = useState(0)
  const [transition, setTransition] = useState<SheetTransition>('slide')
  return (
    <View style={s.card}>
      <Text accessibilityRole="header" style={s.title}>
        BottomSheet
      </Text>
      <View style={s.options}>
        {sheets.map(({ name }, i) => (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityState={{ selected: index === i }}
            style={[s.chip, index === i && s.selected]}
            onPress={() => select(i)}
          >
            <Text style={s.option}>{name}</Text>
          </Pressable>
        ))}
      </View>
      <View style={s.effects}>
        <Text style={s.label}>전환 효과</Text>
        <View style={s.modes}>
          {(Object.keys(effects) as SheetTransition[]).map((effect) => (
            <Pressable
              key={effect}
              accessibilityRole="button"
              accessibilityState={{ selected: transition === effect }}
              style={[s.chip, s.mode, transition === effect && s.active]}
              onPress={() => setTransition(effect)}
            >
              <Text style={[s.option, transition === effect && s.light]}>{effects[effect]}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <SheetSample key={index} example={sheets[index]} transition={transition} />
    </View>
  )
}
function SheetSample({
  example,
  transition,
}: {
  example: (typeof sheets)[number]
  transition: SheetTransition
}) {
  const s = useStyles()
  const { availableThemes, resolvedTheme, setMode } = useTheme()
  const { title, children, triggerLabel, open: initial } = example.props
  const controlled = initial !== undefined
  const [open, setOpen] = useState(initial ?? false)
  const [notices, notify] = useState(false)
  const [choice, choose] = useState('')
  const [calls, count] = useState(0)
  const [show, toggle] = useState(false)
  const long = example.name === '긴 본문'
  return (
    <>
      <View style={s.stage}>
        {controlled && <Button label="설정 열기" onPress={() => setOpen(true)} />}
        <BottomSheet
          title={title}
          triggerLabel={triggerLabel}
          transition={transition}
          open={controlled ? open : undefined}
          onOpenChange={(next) => {
            setOpen(next)
            count((n) => n + 1)
          }}
        >
          {children}
          {controlled ? (
            <View style={s.row}>
              <Text style={s.label}>알림 받기</Text>
              <Switch label="알림 받기" checked={notices} onCheckedChange={notify} />
            </View>
          ) : long ? (
            catalog.sizes.flatMap((size) =>
              items.map((item) => (
                <View key={item.name + size} style={s.row}>
                  <Icon name={item.name} size={size as IconSize} color="primary" />
                  <Text style={s.mono}>
                    {item.name} · {size}
                  </Text>
                </View>
              )),
            )
          ) : (
            ['링크', '메시지'].map((label) => (
              <Button
                key={label}
                label={label}
                endIcon={choice === label ? <Icon name="check" /> : undefined}
                onPress={() => choose(label)}
              />
            ))
          )}
          {availableThemes.includes('dark') && (
            <View style={s.row}>
              <Text style={s.label}>다크 모드</Text>
              <Switch
                label="다크 모드"
                checked={resolvedTheme === 'dark'}
                onCheckedChange={(dark) => setMode(dark ? 'dark' : 'light')}
              />
            </View>
          )}
        </BottomSheet>
      </View>
      <View style={[s.row, s.event]} accessibilityLiveRegion="polite">
        <Text style={s.mono}>{open ? '열림' : '닫힘'} · onOpenChange</Text>
        <Text style={s.label}>{calls}회</Text>
      </View>
      <Pressable
        style={s.chip}
        accessibilityRole="button"
        accessibilityState={{ expanded: show }}
        onPress={() => toggle(!show)}
      >
        <Text style={s.option}>{show ? '−  사용 코드 접기' : '+  사용 코드'}</Text>
      </Pressable>
      {show && (
        <Text
          selectable
          style={[s.mono, s.code]}
        >{`<BottomSheet\n  title="${title}"\n  transition="${transition}"\n  ${controlled ? 'open={open}' : 'triggerLabel="' + triggerLabel + '"'}\n  onOpenChange={setOpen}>\n  ${children}\n</BottomSheet>`}</Text>
      )}
    </>
  )
}

function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <Playground />
      </ThemeProvider>
    </GestureHandlerRootView>
  )
}
function Playground() {
  const s = useStyles()
  const { mode, setMode, resolvedTheme, availableThemes } = useTheme()
  const [version, reset] = useState(0)
  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.page}>
        <StatusBar barStyle={resolvedTheme === 'dark' ? 'light-content' : 'dark-content'} />
        <ScrollView contentContainerStyle={s.wrap}>
          <View style={s.row}>
            <View>
              <Text style={s.brand}>Spec UI</Text>
              <Text style={s.platform}>REACT NATIVE · ZEST UI</Text>
            </View>
            <Pressable
              style={s.chip}
              accessibilityRole="button"
              onPress={() => reset((v) => v + 1)}
            >
              <Text style={s.option}>초기화</Text>
            </Pressable>
          </View>
          {availableThemes.includes('dark') && (
            <View style={s.modes}>
              {(['light', 'dark', 'system'] as const).map((choice) => (
                <Pressable
                  key={choice}
                  accessibilityRole="button"
                  accessibilityState={{ selected: mode === choice }}
                  style={[s.chip, s.mode, mode === choice && s.active]}
                  onPress={() => setMode(choice)}
                >
                  <Text style={[s.option, mode === choice && s.light]}>
                    {choice[0].toUpperCase() + choice.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
          <View key={version} style={s.stack}>
            <SheetDemo />
            <TextDemo />
            <Gallery />
            <Panel kind="Button" />
            <Panel kind="Switch" />
          </View>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

function useStyles() {
  const { tokens } = useTheme()
  return useMemo(() => makeStyles(tokens), [tokens])
}
function makeStyles(tokens: ThemeTokens) {
  const primary = tokens['action.primary']
  const colors: Record<string, string | number> = { ...tokens }
  const canvas = String(colors['surface.canvas'] ?? '#f6f8f7')
  const raised = String(colors['surface.raised'] ?? '#ffffff')
  const border = String(colors['border.default'] ?? '#d7e0dd')
  const content = String(colors['content.default'] ?? tokens['icon.color.default'])
  const muted = String(colors['content.muted'] ?? '#536c68')
  return StyleSheet.create({
    modes: {
      flexDirection: 'row',
      borderRadius: 12,
      borderColor: border,
      borderWidth: 1,
      padding: 3,
      backgroundColor: raised,
    },
    mode: { flex: 1, alignItems: 'center' },
    active: { backgroundColor: primary },
    page: { flex: 1, backgroundColor: canvas },
    wrap: { gap: 20, padding: 18, maxWidth: 600, width: '100%', alignSelf: 'center' },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      flexWrap: 'wrap',
    },
    tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 15 },
    tile: {
      width: '31%',
      minHeight: 82,
      gap: 4,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: canvas,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: border,
    },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
    art: { height: 36, justifyContent: 'center' },
    dark: { backgroundColor: content },
    light: { color: tokens['action.label'] },
    border: { borderColor: primary, borderWidth: 2 },
    typeSamples: { backgroundColor: canvas, gap: 10, padding: 12, borderRadius: 12 },
    sampleText: { color: content },
    amount: { color: primary },
    hint: { fontSize: 13, lineHeight: 19, color: muted, marginVertical: 12 },
    source: { fontSize: 13, color: muted, marginTop: 6 },
    caption: { fontSize: 12, color: muted },
    brand: { fontWeight: '800', fontSize: 27, letterSpacing: -1, color: content },
    platform: { fontWeight: '600', fontSize: 11, color: primary, letterSpacing: 1.2, marginTop: 5 },
    stack: { gap: 16 },
    card: {
      borderColor: border,
      borderWidth: 1,
      borderRadius: 20,
      backgroundColor: raised,
      padding: 18,
      paddingBottom: 8,
    },
    title: { fontSize: 22, fontWeight: '700', letterSpacing: -0.5, color: content },
    options: { flexDirection: 'row', flexWrap: 'wrap', gap: 3, marginVertical: 12 },
    chip: { minHeight: 42, paddingHorizontal: 11, justifyContent: 'center', borderRadius: 9 },
    selected: { backgroundColor: primary + '20' },
    option: { color: content, fontSize: 14, fontWeight: '600' },
    effects: { gap: 8, marginBottom: 14 },
    stage: {
      backgroundColor: canvas,
      borderRadius: 12,
      minHeight: 112,
      padding: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    label: { fontSize: 16, fontWeight: '500', color: content },
    mono: {
      fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
      fontSize: 13,
      color: muted,
    },
    event: { paddingVertical: 16, borderBottomColor: border, borderBottomWidth: 1 },
    code: {
      backgroundColor: canvas,
      color: primary,
      padding: 16,
      borderRadius: 10,
      lineHeight: 21,
      marginBottom: 10,
    },
  })
}
registerRootComponent(App)
