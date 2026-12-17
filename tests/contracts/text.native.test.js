import React from 'react'
import { Platform, StyleSheet, Text as NativeText } from 'react-native'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { Text, ThemeProvider, useTheme } from '@spec-ui/react-native'
import { External, Weights } from '../nativewind/.test-output/External.js'
import * as Fixture from '../../packages/react-native/.test-output/dist/weights/index.js'
import themes from '../../generated/themes.json'

const fonts = {
  regular: 'App-Regular',
  medium: 'App-Medium',
  semibold: 'App-SemiBold',
  bold: 'App-Bold',
}
const styleOf = (id) => StyleSheet.flatten(screen.getByTestId(id).props.style) ?? {}

test('theme typography stays read-only and independent of the selected face', async () => {
  function Sample() {
    const { typography } = useTheme()
    expect(Object.isFrozen(typography)).toBe(true)
    expect(Object.isFrozen(typography.heading)).toBe(true)
    expect(typography.heading).toEqual({ fontSize: 20, lineHeight: 28, letterSpacing: -0.4 })
    return (
      <Text testID="title" style={[typography.heading, { fontWeight: 600 }]}>
        Title
      </Text>
    )
  }
  const tree = (mode) => (
    <ThemeProvider mode={mode} fonts={fonts}>
      <Sample />
    </ThemeProvider>
  )
  await render(tree('light'))
  for (const mode of ['light', 'dark']) {
    await screen.rerender(tree(mode))
    expect(styleOf('title')).toMatchObject({
      fontSize: 20,
      lineHeight: 28,
      letterSpacing: -0.4,
      fontFamily: fonts.semibold,
    })
    expect(styleOf('title').fontWeight).toBeUndefined()
  }
})

test.each([
  [undefined, 'regular'],
  ['normal', 'regular'],
  [400, 'regular'],
  ['400', 'regular'],
  [500, 'medium'],
  ['500', 'medium'],
  [600, 'semibold'],
  ['600', 'semibold'],
  ['bold', 'bold'],
  [700, 'bold'],
  ['700', 'bold'],
])('Text maps %s to a registered %s face without synthetic weight', async (fontWeight, key) => {
  const input = Object.freeze({ fontWeight, fontSize: 19, lineHeight: 24, color: '#321234' })
  await render(
    <ThemeProvider fonts={fonts}>
      <Text testID="t" style={input}>
        Sample
      </Text>
    </ThemeProvider>,
  )
  expect(styleOf('t')).toMatchObject({
    fontFamily: fonts[key],
    fontSize: 19,
    lineHeight: 24,
    color: '#321234',
  })
  expect(styleOf('t')).not.toHaveProperty('fontWeight')
  expect(input.fontWeight).toBe(fontWeight)
})

test('no provider, partial map, unsupported weights and explicitly named faces preserve RN styling', async () => {
  await render(
    <>
      <Text testID="none">Plain</Text>
      <ThemeProvider fonts={{ regular: fonts.regular }}>
        <Text testID="default">Default</Text>
        <Text testID="missing" style={{ fontWeight: '600' }}>
          No semibold
        </Text>
        <Text testID="other" style={{ fontWeight: '900' }}>
          Heavy
        </Text>
        <Text testID="custom" style={{ fontWeight: '400', fontFamily: 'Custom' }}>
          Named
        </Text>
        <NativeText testID="native">Native</NativeText>
      </ThemeProvider>
    </>,
  )
  for (const id of ['none', 'default', 'native']) {
    for (const key of ['fontWeight', 'fontSize', 'color', 'lineHeight'])
      expect(styleOf(id)[key]).toBeUndefined()
  }
  expect(styleOf('none').fontFamily).toBeUndefined()
  expect(styleOf('native').fontFamily).toBeUndefined()
  expect(styleOf('default').fontFamily).toBe(fonts.regular)
  expect(styleOf('missing').fontFamily).toBeUndefined()
  expect(styleOf('missing').fontWeight).toBe('600')
  expect(styleOf('other').fontFamily).toBeUndefined()
  expect(styleOf('other').fontWeight).toBe('900')
  expect(styleOf('custom')).toMatchObject({ fontFamily: 'Custom', fontWeight: '400' })
})

test.each([
  ['ios', 'system-ui'],
  ['android', 'sans-serif'],
])('nested Text inherits until a new weight is requested on %s', async (os, system) => {
  const original = Platform.OS
  try {
    Platform.OS = os
    await render(
      <ThemeProvider fonts={{ regular: fonts.regular, semibold: fonts.semibold }}>
        <Text testID="outer" style={{ fontWeight: 600 }}>
          Total
          <Text testID="inherit" style={{ color: '#ff1234' }}>
            amount
            <Text testID="missing" style={{ fontWeight: '500' }}>
              Fallback
            </Text>
          </Text>
          <Text testID="reset" style={{ fontWeight: 'normal' }}>
            Regular
          </Text>
          <Text testID="family" style={{ fontFamily: 'Product', fontWeight: 'bold' }}>
            Product
          </Text>
        </Text>
      </ThemeProvider>,
    )
    expect(styleOf('outer').fontFamily).toBe(fonts.semibold)
    expect(styleOf('inherit')).toMatchObject({ color: '#ff1234' })
    expect(styleOf('inherit').fontFamily).toBeUndefined()
    expect(styleOf('inherit').fontWeight).toBeUndefined()
    expect(styleOf('reset').fontFamily).toBe(fonts.regular)
    expect(styleOf('missing')).toMatchObject({ fontFamily: system, fontWeight: '500' })
    expect(styleOf('family')).toMatchObject({ fontFamily: 'Product', fontWeight: 'bold' })
  } finally {
    Platform.OS = original
  }
})

test('RN props and ref survive nested provider font updates, mode switches and font removal', async () => {
  const press = jest.fn()
  const ref = React.createRef()
  const tree = (outer, inner, mode = 'light') => (
    <ThemeProvider fonts={outer}>
      <ThemeProvider mode={mode} fonts={inner}>
        <Text
          ref={ref}
          onPress={press}
          selectable
          accessibilityRole="link"
          accessibilityLabel="Open"
          numberOfLines={2}
          testID="link"
          style={{ fontWeight: '600' }}
        >
          Details
        </Text>
        <Text testID="body">Body</Text>
      </ThemeProvider>
    </ThemeProvider>
  )
  await render(tree(fonts, { semibold: 'Override' }))
  const node = ref.current
  expect(node).toBeTruthy()
  const link = screen.getByRole('link', { name: 'Open' })
  expect(link.props).toMatchObject({ numberOfLines: 2, selectable: true })
  await fireEvent.press(link)
  expect(press).toHaveBeenCalledTimes(1)
  expect(styleOf('link').fontFamily).toBe('Override')
  expect(styleOf('body').fontFamily).toBe(fonts.regular)
  await screen.rerender(tree(fonts, undefined, 'dark'))
  expect(styleOf('link').fontFamily).toBe(fonts.semibold)
  await screen.rerender(tree(undefined, undefined))
  expect(styleOf('link').fontFamily).toBeUndefined()
  expect(styleOf('link').fontWeight).toBe('600')
  expect(ref.current).toBe(node)
})

test('inline styles override the token weight of a generated text root before matching faces', async () => {
  await render(
    <Fixture.ThemeProvider fonts={fonts}>
      <Fixture.WeightText testID="heading">Heading</Fixture.WeightText>
      <Fixture.WeightText testID="override" style={{ fontWeight: 500 }}>
        Medium
      </Fixture.WeightText>
    </Fixture.ThemeProvider>,
  )
  expect(styleOf('heading').fontFamily).toBe(fonts.bold)
  expect(styleOf('override').fontFamily).toBe(fonts.medium)
})

// The legacy single-file verification intentionally removes all weight tokens.
if (themes.light['font.weight.semibold']) {
  test('NativeWind v2 converts class names on the actual package import and keeps the app face', async () => {
    await render(
      <ThemeProvider fonts={fonts}>
        <Weights />
      </ThemeProvider>,
    )
    for (const [label, key] of Object.entries({
      Regular: 'regular',
      Medium: 'medium',
      Action: 'semibold',
      Heading: 'bold',
      Bold: 'bold',
      Standard: 'semibold',
      Composed: 'semibold',
    })) {
      const style = StyleSheet.flatten(screen.getByText(label).props.style)
      expect(style.fontFamily).toBe(fonts[key])
      expect(style.fontWeight).toBeUndefined()
    }
    expect(screen.getByText('Composed')).toHaveStyle({
      fontSize: 20,
      lineHeight: 28,
      letterSpacing: 0.4,
    })
    expect(screen.getByText('Product')).toHaveStyle({ fontFamily: 'App-Face', fontWeight: '600' })
  })
  test('NativeWind passes ref and style arrays, preserving its cached class across overrides', async () => {
    const ref = React.createRef()
    const tree = (style, faces = fonts) => (
      <ThemeProvider fonts={faces}>
        <External ref={ref} testID="external" style={style}>
          Save
        </External>
      </ThemeProvider>
    )
    await render(tree())
    expect(ref.current).toBeTruthy()
    expect(styleOf('external')).toMatchObject({
      fontFamily: fonts.semibold,
      color: themes.light['action.label'],
      fontSize: themes.light['font.size.base'],
      lineHeight: themes.light['font.lineHeight.base'],
    })
    const input = Object.freeze({ fontWeight: '700' })
    await screen.rerender(tree([null, [false, input]]))
    expect(styleOf('external').fontFamily).toBe(fonts.bold)
    expect(styleOf('external').fontWeight).toBeUndefined()
    await screen.rerender(tree({ fontFamily: 'Own' }))
    expect(styleOf('external')).toMatchObject({ fontFamily: 'Own', fontWeight: '600' })
    await screen.rerender(tree(undefined, {}))
    expect(styleOf('external').fontFamily).toBeUndefined()
    expect(styleOf('external').fontWeight).toBe('600')
  })
}
