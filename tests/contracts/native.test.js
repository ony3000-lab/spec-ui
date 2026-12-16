import { withSlots, buttonColors } from './samples.js'
import { StyleSheet } from 'react-native'
import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react-native'
import * as UI from '@spec-ui/react-native'
import tokens from '../../generated/tokens.json'
import cases from '../../generated/contracts.json'

beforeEach(() => {
  jest.useFakeTimers()
})
afterEach(() => {
  jest.useRealTimers()
})

test.each(cases)('$component $name', async (c) => {
  const callback = jest.fn()
  const Component = UI[c.component]
  if (c.component === 'Icon') {
    await render(<UI.Icon {...c.props} />)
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
  await render(<Component {...props} />)
  const get = () => screen.getByRole(c.role, { name: c.label })
  const control = get()
  expect(control).toBe(screen.getByTestId('target'))
  if (c.disabled) expect(control).toBeDisabled()
  else expect(control).toBeEnabled()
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
      const thumb = get().children[0]
      expect(thumb).toHaveStyle({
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
      await screen.rerender(<Component {...props} checked={!c.checked} />)
      checkSwitch(!c.checked)
      expect(callback).toHaveBeenCalledTimes(1)
    }
  }
})
