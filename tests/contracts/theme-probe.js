import { createElement, useLayoutEffect } from 'react'
import { useTheme } from '@spec-ui/react'

export function ThemeProbe() {
  const theme = useTheme()
  useLayoutEffect(() => {
    window.setMode = theme.setMode
    window.snapshot = () => [theme.availableThemes, theme.tokens]
  }, [theme])
  return createElement(
    'span',
    { id: 'theme-state', style: theme.typography.heading },
    theme.mode + ':' + theme.resolvedTheme,
  )
}
