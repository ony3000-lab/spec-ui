import { withSlots, buttonColors } from './samples.js'
import { ScrollView, StyleSheet, Text } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import React from 'react'
import { act, render, screen, fireEvent } from '@testing-library/react-native'
import * as UI from '@spec-ui/react-native'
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
  jest.useRealTimers()
})

const themedCases = Object.keys(themes).flatMap((theme) => cases.map((c) => ({ ...c, theme })))
test.each(themedCases)('$theme $component $name', async (c) => {
  const tokens = themes[c.theme]
  const wrap = (element) =>
    c.theme === 'light' ? element : <UI.ThemeProvider mode={c.theme}>{element}</UI.ThemeProvider>
  const callback = jest.fn()
  const Component = UI[c.component]
  if (c.behavior === 'sheet') {
    const tree = (open) =>
      wrap(<UI.BottomSheet {...c.props} open={open} onOpenChange={callback} testID="sheet" />)
    await render(tree(c.props.open))
    if (c.props.triggerLabel)
      await fireEvent.press(screen.getByRole('button', { name: c.props.triggerLabel }))
    else await screen.rerender(tree(true))
    const panel = screen.getByTestId('sheet')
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
  const colors = () =>
    get().children.map((child) =>
      child.props.accessibilityElementsHidden
        ? child.children[0].props.color
        : StyleSheet.flatten(child.props.style)?.color,
    )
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
      expect(change).not.toHaveBeenCalled()
      expect(screen.getByTestId('sheet')).toHaveStyle({ transform: [{ translateY: 0 }] })
      await drag(100)
    }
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
  const change = jest.fn()
  await render(
    <UI.BottomSheet title="Controlled" open testID="sheet" onOpenChange={change}>
      Short body
    </UI.BottomSheet>,
  )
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
