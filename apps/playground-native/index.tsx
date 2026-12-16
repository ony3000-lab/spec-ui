import { registerRootComponent } from 'expo'
import { useState } from 'react'
import { Pressable, View, Text, StyleSheet, ScrollView, StatusBar, Platform } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import {
  Button,
  Switch,
  Icon,
  IconButton,
  type IconProps,
  type IconName,
  type IconColor,
  type IconSize,
} from '@spec-ui/react-native'
import catalog from '../../generated/icons.json'
import { examples, code, iconCode, type Kind, type Sample } from '../examples'

function Preview({ kind, sample }: { kind: Kind; sample: Sample<IconProps> }) {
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
function Gallery() {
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
function App() {
  const [version, reset] = useState(0)
  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.page}>
        <StatusBar barStyle="dark-content" />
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
          <View key={version} style={s.stack}>
            <Gallery />
            <Panel kind="Button" />
            <Panel kind="Switch" />
          </View>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#f6f8f7' },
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
    backgroundColor: '#f5f9f8',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e3ebe7',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
  art: { height: 36, justifyContent: 'center' },
  dark: { backgroundColor: '#253f39' },
  light: { color: '#fff' },
  border: { borderColor: '#00a78a', borderWidth: 2 },
  source: { fontSize: 13, color: '#506561', marginTop: 6 },
  caption: { fontSize: 12, color: '#37544d' },
  brand: { fontWeight: '800', fontSize: 27, letterSpacing: -1, color: '#162e2b' },
  platform: { fontWeight: '600', fontSize: 11, color: '#007765', letterSpacing: 1.2, marginTop: 5 },
  stack: { gap: 16 },
  card: {
    borderColor: '#dce4e1',
    borderWidth: 1,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    padding: 18,
    paddingBottom: 8,
  },
  title: { fontSize: 22, fontWeight: '700', letterSpacing: -0.5, color: '#162e2b' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 3, marginVertical: 12 },
  chip: { minHeight: 42, paddingHorizontal: 11, justifyContent: 'center', borderRadius: 9 },
  selected: { backgroundColor: '#d9f4eb' },
  option: { color: '#31584e', fontSize: 14, fontWeight: '600' },
  stage: {
    backgroundColor: '#f5f9f8',
    borderRadius: 12,
    minHeight: 112,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 16, fontWeight: '500', color: '#162e2b' },
  mono: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 13,
    color: '#385a53',
  },
  event: { paddingVertical: 16, borderBottomColor: '#e2e8e6', borderBottomWidth: 1 },
  code: {
    backgroundColor: '#16332f',
    color: '#c9f6e3',
    padding: 16,
    borderRadius: 10,
    lineHeight: 21,
    marginBottom: 10,
  },
})
registerRootComponent(App)
