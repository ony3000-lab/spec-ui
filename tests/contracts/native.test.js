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
  const props = { ...c.props, [c.callback]: callback, testID: 'target' }
  await render(<Component {...props} />)
  const get = () => screen.getByRole(c.role, { name: c.label })
  const control = get()
  expect(control).toBe(screen.getByTestId('target'))
  if (c.disabled) expect(control).toBeDisabled()
  else expect(control).toBeEnabled()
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
