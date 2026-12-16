import { ThemeProbe } from './theme-probe.js'
import { withSlots } from './samples.js'
import React from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import * as controls from '@spec-ui/react'
import '@spec-ui/react/styles.css'

const root = createRoot(document.getElementById('root'))
window.mount = ({ component, props, callback }, key) => {
  const Component = controls[component]
  window.calls = []
  flushSync(() =>
    root.render(
      <Component
        key={key}
        id="target"
        className="extra"
        {...withSlots(props, (icon) => <controls.Icon {...icon} />)}
        {...(callback ? { [callback]: (...args) => window.calls.push(args) } : {})}
      />,
    ),
  )
}

window.hydrateTheme = (html) => {
  root.unmount()
  delete document.documentElement.dataset.theme
  const container = document.getElementById('root')
  container.innerHTML = html
  window.hydrationErrors = []
  const hydrated = hydrateRoot(
    container,
    <controls.ThemeProvider defaultMode="system">
      <ThemeProbe />
    </controls.ThemeProvider>,
    {
      onRecoverableError: (error) => window.hydrationErrors.push(error.message),
    },
  )
  window.requests = []
  window.showTheme = (mode) =>
    flushSync(() =>
      hydrated.render(
        <controls.ThemeProvider mode={mode} onModeChange={(mode) => window.requests.push(mode)}>
          <ThemeProbe />
          <controls.Switch label="Keep state" />
          <controls.ThemeProvider mode="light">
            <span id="inner" style={{ color: 'var(--sui-action-primary)' }} />
          </controls.ThemeProvider>
        </controls.ThemeProvider>,
      ),
    )
}
