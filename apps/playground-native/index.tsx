import { registerRootComponent } from 'expo'
import { useState } from 'react'
import { Pressable, View, Text, StyleSheet, ScrollView, StatusBar, Platform } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { Button, Switch } from '@spec-ui/react-native'
import { examples, code, type Kind, type Sample } from '../examples'

function Preview({ kind, sample }: { kind: Kind; sample: Sample }) {
  const { label, disabled, size, checked, defaultChecked } = sample.props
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
  const samples = examples(kind)
  const [index, select] = useState(0)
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
