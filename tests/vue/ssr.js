import { createSSRApp, h, ref } from 'vue'
import { ThemeProvider, useTheme, Button, IconButton, Icon, Switch, HoverCard } from '@spec-ui/vue'

export function preview(mode) {
  return createSSRApp({
    render: () =>
      h(ThemeProvider, { mode: mode.value }, () =>
        h('section', { id: 'scope' }, [
          h(
            HoverCard,
            { label: 'Profile', href: '#profile', openDelay: 0, closeDelay: 0 },
            () => 'Preview',
          ),
        ]),
      ),
  })
}

export function example(initialMode) {
  const mode = ref(initialMode)
  const calls = []
  const record = (...args) => calls.push(args)
  let theme
  const Sample = {
    setup() {
      theme = useTheme()
      const { mode, resolvedTheme, typography } = theme
      return () => [
        h('h2', { style: typography.heading }, mode.value + '/' + resolvedTheme.value),
        h(Icon, { name: 'search', size: 16, label: 'Search' }),
        h(
          Button,
          { label: 'Save', onPress: record },
          { 'start-icon': () => h(Icon, { name: 'check' }), 'end-icon': () => [] },
        ),
        h(IconButton, { label: 'Close', icon: 'close', onPress: record }),
        h(Switch, { label: 'Keep state', defaultChecked: true, 'onUpdate:checked': record }),
        h(Switch, {
          label: 'Controlled',
          checked: false,
          defaultChecked: true,
          'onUpdate:checked': record,
        }),
        h(ThemeProvider, { mode: 'light' }, () =>
          h('span', { id: 'inner', style: { color: 'var(--sui-action-primary)' } }),
        ),
        h(
          HoverCard,
          { label: 'Summary', href: '#summary', defaultOpen: true, 'onUpdate:open': record },
          () => 'Details',
        ),
      ]
    },
  }
  const app = createSSRApp({
    render: () =>
      h(ThemeProvider, { mode: mode.value, defaultMode: 'system', 'onUpdate:mode': record }, () =>
        h(Sample),
      ),
  })
  return {
    app,
    calls,
    mode,
    get theme() {
      return theme
    },
  }
}
