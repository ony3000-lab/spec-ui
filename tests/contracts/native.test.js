import { withSlots, buttonColors, slotColorCases } from './samples.js'
import { AccessibilityInfo, Animated, Easing, ScrollView, StyleSheet, Text } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import React from 'react'
import { act, render, screen, fireEvent } from '@testing-library/react-native'
import * as UI from '@spec-ui/react-native'
import * as WeightFixture from '../../packages/react-native/.test-output/dist/weights/index.js'
import * as SlotFixture from '../../packages/react-native/.test-output/dist/slots/index.js'
import {
  createGestureController,
  fireGestureHandler,
  getByGestureTestId,
} from 'react-native-gesture-handler/jest-utils'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import themes from '../../generated/themes.json'
import contracts from '../../generated/contracts.json'
const cases = contracts.filter((c) => c.platforms.includes('native'))

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
)

beforeEach(() => {
  jest.useFakeTimers()
})
afterEach(async () => {
  // Flush the shared Zest frame scheduler before discarding this test's fake clock.
  await act(async () => {
    jest.advanceTimersByTime(64)
  })
  jest.restoreAllMocks()
  jest.useRealTimers()
})

// The preset's native driver calls the completion callback but never updates host styles.
// Use the JS driver for drag assertions that read transforms from rendered views.
function renderSheetFrames() {
  const timing = Animated.timing
  jest
    .spyOn(Animated, 'timing')
    .mockImplementation((value, config) => timing(value, { ...config, useNativeDriver: false }))
}

async function settleSheet() {
  await act(async () => {
    jest.advanceTimersByTime(300)
  })
}

function readColors(control) {
  return control.children.map((child) =>
    child.props.accessibilityElementsHidden
      ? child.children[0].props.color
      : StyleSheet.flatten(child.props.style)?.color,
  )
}

const slotCases = Object.entries(themes).flatMap(([mode, tokens]) =>
  slotColorCases(tokens).map((item) => ({ ...item, mode })),
)
test.each(slotCases)(
  '$mode $component slot colors $name',
  async ({ mode, component, props, idle, pressed }) => {
    const library = component === 'SlotButton' ? SlotFixture : UI
    const Component = library[component]
    await render(
      <library.ThemeProvider mode={mode}>
        <Component {...withSlots(props, (icon) => <library.Icon {...icon} />)} />
      </library.ThemeProvider>,
    )
    const button = () => screen.getByRole('button', { name: props.label })
    expect(readColors(button())).toEqual(idle)
    await fireEvent(button(), 'pressIn', {})
    expect(readColors(button())).toEqual(pressed)
    await fireEvent(button(), 'pressOut', {})
    expect(readColors(button())).toEqual(idle)
  },
)

const themedCases = Object.keys(themes).flatMap((theme) => cases.map((c) => ({ ...c, theme })))
test.each(themedCases)('$theme $component $name', async (c) => {
  const tokens = themes[c.theme]
  const wrap = (element) =>
    c.theme === 'light' ? element : <UI.ThemeProvider mode={c.theme}>{element}</UI.ThemeProvider>
  const callback = jest.fn()
  const Component = UI[c.component]
  if (c.behavior === 'text') {
    await render(wrap(<Component {...c.props} />))
    expect(screen.getByText(c.label)).toBeTruthy()
    return
  }
  if (c.behavior === 'sheet') {
    const tree = (open) =>
      wrap(<UI.BottomSheet {...c.props} open={open} onOpenChange={callback} testID="sheet" />)
    await render(tree(c.props.open))
    if (c.props.triggerLabel)
      await fireEvent.press(screen.getByRole('button', { name: c.props.triggerLabel }))
    else await screen.rerender(tree(true))
    const panel = screen.getByTestId('sheet')
    await fireEvent.layout(panel, { height: 280 })
    await settleSheet()
    expect(panel).toHaveStyle({ backgroundColor: tokens['surface.raised'] ?? '#FFFFFF' })
    expect(panel.props.accessibilityViewIsModal).toBe(true)
    const heading = screen.getByText(c.label)
    expect(panel.props.accessibilityLabelledBy).toBe(heading.props.nativeID)
    expect(heading.props.nativeID).toBeTruthy()
    expect(screen.getByText(c.props.children)).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: c.props.closeLabel ?? '닫기' }))
    expect(callback.mock.calls).toEqual(c.controlled ? [[false]] : [[true], [false]])
    if (c.controlled) {
      expect(screen.getByTestId('sheet')).toBeTruthy()
      await screen.rerender(tree(false))
    }
    await settleSheet()
    expect(screen.queryByTestId('sheet')).toBeNull()
    return
  }
  if (c.component === 'Icon') {
    await render(wrap(<UI.Icon {...c.props} />))
    const { name, size = 20, color = 'inherit' } = c.props
    if (c.label) expect(screen.getByRole('image', { name: c.label })).toBeTruthy()
    else expect(screen.queryByRole('image')).toBeNull()
    expect(screen.root).toHaveStyle({ width: size, height: size })
    const svg = screen.root.children[0]
    expect(svg.props.color).toBe(tokens['icon.color.' + (color === 'inherit' ? 'default' : color)])
    if (name === 'search') expect(svg.props.vbWidth).toBe(size === 16 ? 16 : 24)
    return
  }
  const props = {
    ...withSlots(c.props, (icon) => <UI.Icon {...icon} />),
    [c.callback]: callback,
    testID: 'target',
  }
  await render(wrap(<Component {...props} />))
  const get = () => screen.getByRole(c.role, { name: c.label })
  const control = get()
  expect(control).toBe(screen.getByTestId('target'))
  if (c.disabled) expect(control).toBeDisabled()
  else expect(control).toBeEnabled()
  if (c.component === 'Button' || c.component === 'IconButton') {
    expect(control).toHaveStyle({
      backgroundColor: tokens[c.disabled ? 'action.disabled' : 'action.primary'],
    })
  }
  const colors = () => readColors(get())
  expect(screen.queryByRole('image')).toBeNull()
  if (c.component === 'Button') {
    expect(colors()).toEqual(buttonColors(c.props, false, tokens))
    expect(get().children[Number(!!c.props.startIcon)].children[0]).toBe(c.label)
  }
  if (c.component === 'IconButton') {
    expect(colors()).toEqual([tokens[c.disabled ? 'action.labelDisabled' : 'action.label']])
    if (!c.disabled) {
      await fireEvent(control, 'pressIn', {})
      expect(colors()).toEqual([tokens['action.labelPressed']])
      await fireEvent(get(), 'pressOut', {})
    }
  }
  const checkSwitch = (checked) => {
    if (checked) expect(get()).toBeChecked()
    else expect(get()).not.toBeChecked()
    if (c.component === 'Switch') {
      expect(get()).toHaveStyle({ backgroundColor: tokens[checked ? 'switch.on' : 'switch.off'] })
      const thumb = get().children[0]
      expect(thumb).toHaveStyle({
        backgroundColor: tokens['switch.thumb'],
        width: tokens['switch.diameter'],
        height: tokens['switch.diameter'],
      })
      if (checked)
        expect(thumb).toHaveStyle({ transform: [{ translateX: tokens['switch.travel'] }] })
      else expect(thumb).not.toHaveStyle({ transform: [{ translateX: tokens['switch.travel'] }] })
    }
  }
  if (c.role === 'switch') checkSwitch(c.checked)
  if (c.component === 'Button' && !c.disabled) {
    expect(control).toHaveStyle({ minHeight: tokens['control.' + (c.props.size ?? 'md')] })
    await fireEvent(control, 'pressIn', {})
    expect(get()).toHaveStyle({ backgroundColor: tokens['action.pressed'] })
    expect(colors()).toEqual(buttonColors(c.props, true, tokens))
    await fireEvent(get(), 'pressOut', {})
    expect(get()).toHaveStyle({ backgroundColor: tokens['action.primary'] })
  }
  await fireEvent.press(get(), {})
  expect(callback.mock.calls).toEqual(c.disabled ? [] : [c.role === 'button' ? [] : [!c.checked]])
  if (c.role === 'switch') {
    checkSwitch(c.controlled || c.disabled ? c.checked : !c.checked)
    if (c.component === 'Switch' && c.controlled && !c.disabled) {
      await screen.rerender(wrap(<Component {...props} checked={!c.checked} />))
      checkSwitch(!c.checked)
      expect(callback).toHaveBeenCalledTimes(1)
    }
  }
})

describe('native theme fonts', () => {
  const fonts = {
    regular: 'Product-Regular',
    medium: 'Product-Medium',
    semibold: 'Product-SemiBold',
    bold: 'Product-Bold',
  }
  function expectFont(text, family, weight) {
    const style = StyleSheet.flatten(screen.getByText(text).props.style)
    expect(style.fontFamily).toBe(family)
    expect(style.fontWeight).toBe(weight)
  }

  test('weight tokens resolve once after variant and state changes', async () => {
    const tree = (props, faces) => (
      <WeightFixture.ThemeProvider fonts={faces}>
        <WeightFixture.WeightButton label="Weight" {...props} />
      </WeightFixture.ThemeProvider>
    )
    const small = { size: 'sm' }
    const partial = { regular: fonts.regular, semibold: fonts.semibold }
    await render(tree({}))
    const metrics = (fontSize, lineHeight, letterSpacing) =>
      expect(screen.getByText('Weight')).toHaveStyle({ fontSize, lineHeight, letterSpacing })
    metrics(17, 24, -0.4)
    expectFont('Weight', undefined, '500')
    await screen.rerender(tree({}, fonts))
    expectFont('Weight', fonts.medium)
    await screen.rerender(tree(small, partial))
    metrics(14, 20, 0)
    expectFont('Weight', fonts.semibold)
    const target = () => screen.getByRole('button', { name: 'Weight' })
    await fireEvent(target(), 'pressIn', {})
    metrics(17, 24, 0.5)
    expectFont('Weight', undefined, '700')
    await screen.rerender(tree(small, fonts))
    expectFont('Weight', fonts.bold)
    await fireEvent(target(), 'pressOut', {})
    metrics(14, 20, 0)
    expectFont('Weight', fonts.semibold)
    await screen.rerender(tree({ ...small, disabled: true }, partial))
    metrics(14, 20, 0)
    expectFont('Weight', fonts.regular)
    await screen.rerender(tree({ ...small, disabled: true }))
    expectFont('Weight', undefined)
  })

  test.each([
    ['without a provider', null],
    ['without fonts', undefined],
    ['all faces', fonts],
    ['regular only', { regular: fonts.regular }],
    ['bold only', { bold: fonts.bold }],
    ['no semibold', { regular: fonts.regular, bold: fonts.bold }],
  ])('%s uses only exact weight matches', async (_, faces) => {
    const sheet = (
      <UI.BottomSheet
        title="Title"
        triggerLabel="Show"
        closeLabel="Close"
        transition="none"
        testID="sheet"
      >
        Body
        <Text style={{ fontFamily: 'App-Font', fontWeight: '500' }}>Custom</Text>
        <UI.Button label="Save" />
      </UI.BottomSheet>
    )
    await render(
      faces === null ? sheet : <UI.ThemeProvider fonts={faces}>{sheet}</UI.ThemeProvider>,
    )
    expectFont('Show', faces?.semibold, faces?.semibold ? undefined : '600')
    await fireEvent.press(screen.getByRole('button', { name: 'Show' }), {})
    await fireEvent.layout(screen.getByTestId('sheet'), { height: 280 })
    expectFont('Title', faces?.bold, faces?.bold ? undefined : '700')
    expectFont('Close', faces?.semibold, faces?.semibold ? undefined : '600')
    expectFont('Body', faces?.regular)
    expectFont('Save', faces?.regular)
    for (const [label, fontSize] of [
      ['Show', 16],
      ['Close', 16],
      ['Title', 19],
    ]) {
      const style = StyleSheet.flatten(screen.getByText(label).props.style)
      expect(style.fontSize).toBe(fontSize)
      expect(style.lineHeight).toBeUndefined()
    }
    expect(screen.getByText('Save')).toHaveStyle({ fontSize: 16, lineHeight: 22 })
    expectFont('Custom', 'App-Font', '500')
    expect(screen.getByText('Save')).toHaveStyle({
      fontSize: themes.light['font.size.base'],
      lineHeight: themes.light['font.lineHeight.base'],
    })
  })

  test('nested overrides, theme changes and font removal preserve the open sheet and control state', async () => {
    const change = jest.fn()
    const tree = (outer, inner, mode = 'light') => (
      <UI.ThemeProvider fonts={outer}>
        <UI.ThemeProvider mode={mode} fonts={inner}>
          <UI.BottomSheet
            defaultOpen
            title="Title"
            transition="none"
            testID="sheet"
            onOpenChange={change}
          >
            Body
            <UI.Button label="Save" />
            <UI.Switch label="Alerts" />
          </UI.BottomSheet>
        </UI.ThemeProvider>
      </UI.ThemeProvider>
    )
    const override = { bold: 'Inner-Bold' }
    await render(tree(fonts, override))
    await fireEvent.layout(screen.getByTestId('sheet'), { height: 280 })
    await fireEvent.press(screen.getByRole('switch'), {})
    expectFont('Title', override.bold)
    expectFont('Body', fonts.regular)
    expectFont('닫기', fonts.semibold)
    await screen.rerender(tree(fonts, override, 'dark'))
    expectFont('Title', override.bold)
    expectFont('Save', fonts.regular)
    const tokens = themes.dark ?? themes.light
    expect(screen.getByText('Save')).toHaveStyle({ color: tokens['action.label'] })
    await screen.rerender(tree({ ...fonts, regular: 'New-Regular' }))
    expectFont('Title', fonts.bold)
    expectFont('Save', 'New-Regular')
    await screen.rerender(tree())
    expectFont('Title', undefined, '700')
    expectFont('닫기', undefined, '600')
    expectFont('Save', undefined)
    expect(screen.getByRole('switch')).toBeChecked()
    expect(change).not.toHaveBeenCalled()
  })
})

test('system changes, light fallback, nested and controlled requests preserve Switch state', async () => {
  const system = jest
    .spyOn(require('react-native/Libraries/Utilities/useColorScheme'), 'default')
    .mockReturnValue('dark')
  try {
    let outer, inner
    function Probe() {
      outer = UI.useTheme()
      return <UI.Switch label="Keep state" />
    }
    function Nested() {
      inner = UI.useTheme()
      return null
    }
    const onChange = jest.fn()
    const tree = (mode) => (
      <UI.ThemeProvider mode={mode} defaultMode="system" onModeChange={onChange}>
        <Probe />
        <UI.ThemeProvider mode="light">
          <Nested />
        </UI.ThemeProvider>
      </UI.ThemeProvider>
    )
    await render(tree())
    const dark = themes.dark ? 'dark' : 'light'
    expect(outer).toMatchObject({
      mode: 'system',
      availableThemes: Object.keys(themes),
      resolvedTheme: dark,
      tokens: themes[dark],
    })
    expect(inner.tokens).toEqual(themes.light)
    const control = () => screen.getByRole('switch')
    await fireEvent.press(control(), {})
    for (const scheme of ['light', null]) {
      system.mockReturnValue(scheme)
      await screen.rerender(tree())
      expect(outer.resolvedTheme).toBe('light')
    }
    expect(onChange).not.toHaveBeenCalled()
    await act(async () => {
      outer.setMode('dark')
    })
    expect(outer.mode).toBe('dark')
    expect(outer.resolvedTheme).toBe(dark)
    expect(control()).toHaveStyle({ backgroundColor: themes[dark]['switch.on'] })
    await screen.rerender(tree('light'))
    await act(async () => {
      outer.setMode('dark')
    })
    expect(outer.mode).toBe('light')
    expect(onChange.mock.calls).toEqual([['dark'], ['dark']])
    await screen.rerender(tree('dark'))
    expect(outer.resolvedTheme).toBe(dark)
    expect(control().props.accessibilityState.checked).toBe(true)
  } finally {
    system.mockRestore()
  }
})

test.each(['back', 'outside', 'swipe'])(
  'sheet %s dismisses once and inner controls do not dismiss',
  async (method) => {
    if (method === 'swipe') renderSheetFrames()
    expect(UI.HoverCard).toBeUndefined()
    const change = jest.fn()
    const action = jest.fn()
    const tree = (mode) => (
      <UI.ThemeProvider mode={mode}>
        <UI.BottomSheet
          defaultOpen
          title="Menu"
          closeLabel="Done"
          testID="sheet"
          onOpenChange={change}
        >
          <UI.Switch label="Inside" onCheckedChange={action} />
        </UI.BottomSheet>
      </UI.ThemeProvider>
    )
    await render(tree('light'))
    await fireEvent.layout(screen.getByTestId('sheet'), { height: 240 })
    await settleSheet()
    await fireEvent.press(screen.getByRole('switch'), {})
    expect(action).toHaveBeenCalledWith(true)
    await screen.rerender(tree('dark'))
    expect(screen.getByRole('switch').props.accessibilityState.checked).toBe(true)
    expect(screen.getByTestId('sheet')).toHaveStyle({
      backgroundColor: (themes.dark ?? themes.light)['surface.raised'] ?? '#FFFFFF',
    })
    expect(change).not.toHaveBeenCalled()
    if (method === 'back') {
      let modal = screen.getByTestId('sheet')
      while (modal && !modal.props.onRequestClose) modal = modal.parent
      await fireEvent(modal, 'requestClose', {})
    }
    if (method === 'outside') {
      // The outside press target is behind the modal and hidden from screen readers.
      await fireEvent.press(
        screen.getByTestId('sheet-viewport', { includeHiddenElements: true }),
        {},
      )
    }
    if (method === 'swipe') {
      const drag = async (translationY) =>
        act(async () => {
          fireGestureHandler(getByGestureTestId('sheet'), [
            { translationY: 0, translationX: 0 },
            { translationY, translationX: 0 },
          ])
        })
      const pan = createGestureController(getByGestureTestId('sheet'))
      await act(async () => {
        pan.begin()
        pan.activate({ translationY: 2, translationX: 0 })
        pan.update({ translationY: 12, translationX: 0 })
      })
      await act(async () => {
        jest.advanceTimersByTime(40)
      })
      expect(screen.getByTestId('sheet')).toHaveStyle({ transform: [{ translateY: 12 }] })
      await act(async () => {
        pan.end({ translationY: 12, translationX: 0 })
      })
      await settleSheet()
      expect(change).not.toHaveBeenCalled()
      expect(screen.getByTestId('sheet')).toHaveStyle({ transform: [{ translateY: 0 }] })
      await drag(100)
    }
    await settleSheet()
    expect(change.mock.calls).toEqual([[false]])
    expect(screen.queryByTestId('sheet')).toBeNull()
  },
)
// Gesture Handler's Jest utilities dispatch to a recognizer directly and skip hit testing.
// Look up the actual detector in the tree to catch a pan attached to the whole panel.
function insideSheetPan(element) {
  const pan = getByGestureTestId('sheet')
  for (let node = element.unstable_fiber; node; node = node.return) {
    if (node.type === GestureDetector && node.memoizedProps.gesture === pan) return true
  }
  return false
}

function sheetScrollView(child) {
  let scroll = child.parent
  while (scroll && !scroll.props.contentContainerStyle) scroll = scroll.parent
  expect(scroll).toBeTruthy()
  return scroll
}

test('only the sheet header owns the dismiss pan, including during scroll and overscroll', async () => {
  const change = jest.fn()
  const action = jest.fn()
  const scrolled = jest.fn()
  const tree = (mode) => (
    <UI.ThemeProvider mode={mode}>
      <UI.BottomSheet title="List" defaultOpen testID="sheet" onOpenChange={change}>
        <UI.Button label="Action" onPress={action} />
        <ScrollView testID="app-scroll" style={{ height: 160 }} onScroll={scrolled}>
          <Text>{'item '.repeat(300)}</Text>
        </ScrollView>
        {'row '.repeat(500)}
      </UI.BottomSheet>
    </UI.ThemeProvider>
  )
  await render(tree('light'))
  const panel = screen.getByTestId('sheet')
  const button = screen.getByRole('button', { name: 'Action' })
  const scroll = sheetScrollView(button)
  const inner = screen.getByTestId('app-scroll')
  // A JS responder above the scroll view can prevent native iOS scrolling.
  expect(panel.props.onStartShouldSetResponder).toBeUndefined()
  expect(
    screen.getByTestId('sheet-viewport', { includeHiddenElements: true }),
  ).not.toContainElement(panel)
  expect(insideSheetPan(screen.getByText('List'))).toBe(true)
  for (const node of [panel, scroll, inner, button, screen.getByRole('button', { name: '닫기' })]) {
    expect(insideSheetPan(node)).toBe(false)
  }

  await fireEvent.press(button, {})
  expect(action).toHaveBeenCalledTimes(1)
  const move = (view, y) => fireEvent.scroll(view, { nativeEvent: { contentOffset: { x: 0, y } } })
  await move(scroll, 240)
  await screen.rerender(tree('dark'))
  expect(sheetScrollView(screen.getByRole('button', { name: 'Action' }))).toBe(scroll)
  expect(screen.getByTestId('app-scroll')).toBe(inner)
  for (const y of [120, 0, -90, 0, -120, 0]) {
    await move(scroll, y)
    await move(inner, y)
    expect(panel).toHaveStyle({ transform: [{ translateY: 0 }] })
  }
  expect(scrolled).toHaveBeenCalledTimes(6)
  expect(change).not.toHaveBeenCalled()
  expect(screen.getByTestId('sheet')).toBe(panel)
})

test('sheet resets after cancellation, threshold drags and unaccepted controlled dismissals', async () => {
  renderSheetFrames()
  const change = jest.fn()
  await render(
    <UI.BottomSheet title="Controlled" open testID="sheet" onOpenChange={change}>
      Short body
    </UI.BottomSheet>,
  )
  await fireEvent.layout(screen.getByTestId('sheet'), { height: 180 })
  await settleSheet()
  expect(insideSheetPan(screen.getByText('Short body'))).toBe(false)
  const panel = screen.getByTestId('sheet')
  async function drag(translationY, cancel = false) {
    const pan = createGestureController(getByGestureTestId('sheet'))
    const event = { translationX: 0, translationY }
    await act(async () => {
      pan.begin()
      pan.activate({ translationX: 0, translationY: 6 })
      pan.update(event)
    })
    expect(panel).toHaveStyle({ transform: [{ translateY: Math.max(0, translationY) }] })
    await act(async () => {
      if (cancel) pan.cancel(event)
      else pan.end(event)
    })
    await settleSheet()
    expect(panel).toHaveStyle({ transform: [{ translateY: 0 }] })
  }
  await drag(-70)
  await drag(40)
  await drag(100, true)
  expect(change).not.toHaveBeenCalled()
  await drag(41)
  expect(change.mock.calls).toEqual([[false]])
  expect(screen.getByTestId('sheet')).toBe(panel)
})

// RN's native driver mock skips intermediate frames. Sample the real Animated.Values
// before delivering each completion so interruptions and stale completions are observable.
describe('BottomSheet motion', () => {
  let runs
  beforeEach(() => {
    runs = []
    jest.spyOn(Animated, 'timing').mockImplementation((value, config) => ({ value, config }))
    jest.spyOn(Animated, 'parallel').mockImplementation((tracks) => {
      const stop = jest.fn()
      return {
        stop,
        start(complete) {
          const from = tracks.map(({ value }) => value.__getValue())
          runs.push({
            stop,
            complete,
            from,
            targets: tracks.map(({ config }) => config.toValue),
            configs: tracks.map(({ config }) => config),
            async sample(fraction) {
              await act(async () => {
                tracks.forEach(({ value, config }, i) =>
                  value.setValue(from[i] + fraction * (config.toValue - from[i])),
                )
                if (fraction === 1) complete({ finished: true })
              })
            },
          })
        },
      }
    })
  })
  const panel = () => screen.getByTestId('sheet')
  const scrim = () => screen.getByTestId('sheet-scrim', { includeHiddenElements: true })
  const measure = (height = 300) => fireEvent.layout(panel(), { height })
  const close = () => fireEvent.press(screen.getByRole('button', { name: '닫기' }))
  const sheet = (props = {}) => (
    <UI.BottomSheet title="Sheet" testID="sheet" defaultOpen {...props}>
      Body
    </UI.BottomSheet>
  )
  const position = (translateY) => expect(panel()).toHaveStyle({ transform: [{ translateY }] })

  test.each([164, 540])(
    'slide travels the measured height %i and keeps the scrim stationary',
    async (height) => {
      const change = jest.fn()
      await render(sheet({ onOpenChange: change }))
      expect(panel()).toHaveStyle({ opacity: 0 })
      expect(runs).toHaveLength(0)
      await measure(height)
      const enter = runs[0]
      expect(enter.from).toEqual([0, height])
      expect(enter.targets).toEqual([1, 0])
      for (const config of enter.configs) {
        expect(config).toMatchObject({ duration: 250, useNativeDriver: true })
        expect(config.easing(0.25)).toBeCloseTo(Easing.out(Easing.ease)(0.25))
      }
      await enter.sample(0.5)
      position(height / 2)
      expect(scrim()).toHaveStyle({ opacity: 0.5 })
      expect(StyleSheet.flatten(scrim().props.style).transform).toBeUndefined()
      await enter.sample(1)
      await measure(height + 8)
      await close()
      const exit = runs[1]
      expect(exit.targets).toEqual([0, height + 8])
      for (const config of exit.configs) {
        expect(config).toMatchObject({ duration: 200, useNativeDriver: true })
        expect(config.easing(0.25)).toBeCloseTo(Easing.in(Easing.ease)(0.25))
      }
      await exit.sample(0.5)
      position((height + 8) / 2)
      await fireEvent.press(screen.getByTestId('sheet-viewport', { includeHiddenElements: true }))
      expect(change.mock.calls).toEqual([[false]])
      await exit.sample(1)
      expect(screen.queryByTestId('sheet')).toBeNull()
    },
  )

  test('fade changes both opacities without moving the panel', async () => {
    await render(sheet({ transition: 'fade' }))
    await measure()
    await runs[0].sample(0.5)
    for (const view of [panel(), scrim()]) expect(view).toHaveStyle({ opacity: 0.5 })
    position(0)
    await runs[0].sample(1)
    await close()
    await runs[1].sample(0.75)
    expect(panel()).toHaveStyle({ opacity: 0.25 })
    position(0)
    await runs[1].sample(1)
    expect(screen.queryByTestId('sheet')).toBeNull()
  })

  test('closing during entry and reopening during exit reuse the current position', async () => {
    const change = jest.fn()
    const tree = (open, mode = 'light') => (
      <UI.ThemeProvider mode={mode}>
        {sheet({ open, defaultOpen: undefined, onOpenChange: change })}
      </UI.ThemeProvider>
    )
    await render(tree(true))
    const original = panel()
    await measure()
    await runs[0].sample(0.5)
    await screen.rerender(tree(false))
    expect(runs[0].stop).toHaveBeenCalled()
    expect(runs[1].from).toEqual([0.5, 150])
    await runs[1].sample(0.5)
    await screen.rerender(tree(true))
    expect(runs[1].stop).toHaveBeenCalled()
    expect(runs[2].from).toEqual([0.25, 225])
    await act(async () => runs[1].complete({ finished: true }))
    await screen.rerender(tree(true, 'dark'))
    expect(runs).toHaveLength(3)
    expect(panel()).toBe(original)
    await runs[2].sample(1)
    position(0)
    expect(change).not.toHaveBeenCalled()
  })

  test.each([false, true])('drag continues from release when controlled=%s', async (controlled) => {
    const change = jest.fn()
    await render(sheet({ open: controlled ? true : undefined, onOpenChange: change }))
    await measure()
    await runs[0].sample(1)
    await act(async () => {
      fireGestureHandler(getByGestureTestId('sheet'), [
        { translationY: 0, translationX: 0 },
        { translationY: 92, translationX: 0 },
      ])
    })
    expect(change.mock.calls).toEqual([[false]])
    position(92)
    const next = runs[1]
    expect(next.targets).toEqual(controlled ? [0] : [0, 300])
    expect(next.configs.at(-1).duration).toBe(200)
    await next.sample(0.5)
    position(controlled ? 46 : 196)
    await next.sample(1)
    if (controlled) position(0)
    else expect(screen.queryByTestId('sheet')).toBeNull()
  })

  test.each(['none', 'fade', 'slide'])(
    '%s shows and hides immediately when motion is disabled',
    async (transition) => {
      AccessibilityInfo.isReduceMotionEnabled.mockResolvedValueOnce(transition !== 'none')
      await render(sheet({ transition }))
      expect(panel()).toHaveStyle({ opacity: 0 })
      expect(scrim()).toHaveStyle({ opacity: 0 })
      await measure()
      expect(scrim()).toHaveStyle({ opacity: 1 })
      position(0)
      await close()
      expect(screen.queryByTestId('sheet')).toBeNull()
      expect(runs).toHaveLength(0)
    },
  )

  test.each(['enter', 'exit'])(
    'reduce motion during %s completes the transition immediately',
    async (phase) => {
      await render(sheet())
      await measure()
      if (phase === 'exit') {
        await runs[0].sample(1)
        await close()
      }
      const run = runs.at(-1)
      await run.sample(0.5)
      const listener = AccessibilityInfo.addEventListener.mock.calls.findLast(
        ([event]) => event === 'reduceMotionChanged',
      )[1]
      await act(async () => listener(true))
      expect(run.stop).toHaveBeenCalled()
      if (phase === 'enter') {
        position(0)
        expect(scrim()).toHaveStyle({ opacity: 1 })
        await close()
      }
      expect(screen.queryByTestId('sheet')).toBeNull()
    },
  )
})

test('sheet uses modal safe area, caps its height and scrolls content', async () => {
  useSafeAreaInsets.mockReturnValue({ top: 20, bottom: 30, left: 6, right: 10 })
  try {
    await render(
      <UI.BottomSheet title="Long" open testID="sheet" style={{ borderWidth: 2 }}>
        {'text '.repeat(400)}
      </UI.BottomSheet>,
    )
    expect(screen.getByTestId('sheet')).toHaveStyle({
      maxHeight: (640 - 20 - 30) * 0.9,
      borderWidth: 2,
    })
    const body = screen.getByText('text '.repeat(400))
    const scroll = sheetScrollView(body)
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle)).toMatchObject({
      paddingBottom: 30,
      paddingLeft: 6,
      paddingRight: 10,
    })
  } finally {
    useSafeAreaInsets.mockReturnValue({ top: 0, bottom: 0, left: 0, right: 0 })
  }
})
