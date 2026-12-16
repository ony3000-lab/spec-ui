import { createElement } from 'react'
import { useTheme } from '@spec-ui/react'

export function ThemeProbe() {
  const theme = useTheme()
  if (typeof window !== 'undefined') {
    window.setMode = theme.setMode
    window.snapshot = () => [theme.availableThemes, theme.tokens]
  }
  return createElement('span', { id: 'theme-state' }, theme.mode + ':' + theme.resolvedTheme)
}
