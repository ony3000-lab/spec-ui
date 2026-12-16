import { withSlots, buttonColors } from './samples.js'
import { StyleSheet } from 'react-native'
import React from 'react'
import { act, render, screen, fireEvent } from '@testing-library/react-native'
import * as UI from '@spec-ui/react-native'
import themes from '../../generated/themes.json'
import contracts from '../../generated/contracts.json'
const cases = contracts.filter((c) => c.platforms.includes('native'))

beforeEach(() => {
  jest.useFakeTimers()
})
afterEach(() => {
  jest.useRealTimers()
})

const themedCases = Object.keys(themes).flatMap((theme) => cases.map((c) => ({ ...c, theme })))
test.each(themedCases)('$theme $component $name', async (c) => {
  const tokens = themes[c.theme]
  const wrap = (element) =>
    c.theme === 'light' ? element : <UI.ThemeProvider mode={c.theme}>{element}</UI.ThemeProvider>
  const callback = jest.fn()
  const Component = UI[c.component]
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
