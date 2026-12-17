import { ThemeProbe } from './theme-probe.js'
import { withSlots } from './samples.js'
import React from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import * as controls from '@spec-ui/react'
import '@spec-ui/react/styles.css'
import { WeightButton } from '../../packages/react/.test-output/dist/weights/index.js'
import * as slotFixture from '../../packages/react/.test-output/dist/slots/index.js'

const root = createRoot(document.getElementById('root'))
window.mount = ({ component, props, callback }, key) => {
  const library = component === 'SlotButton' ? slotFixture : controls
  const Component = component === 'WeightButton' ? WeightButton : library[component]
  window.calls = []
  flushSync(() =>
    root.render(
      <Component
        key={key}
        id="target"
        className="extra"
        {...withSlots(props, (icon) => <library.Icon {...icon} />)}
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

// Separate root so preview hydration can be checked without disturbing the other probes.
window.hydratePreview = (html) => {
  const target = document.createElement('div')
  document.body.append(target)
  target.innerHTML = html
  const link = React.createRef()
  const view = (mode) => (
    <controls.ThemeProvider mode={mode}>
      <section id="scope">
        <controls.HoverCard label="Profile" href="#profile" ref={link} openDelay={0} closeDelay={0}>
          Preview
        </controls.HoverCard>
      </section>
    </controls.ThemeProvider>
  )
  window.previewErrors = []
  const app = hydrateRoot(target, view('light'), {
    onRecoverableError: (e) => window.previewErrors.push(e.message),
  })
  window.previewLink = () => link.current
  window.setPreviewTheme = (mode) => flushSync(() => app.render(view(mode)))
  window.removePreview = () => {
    app.unmount()
    target.remove()
  }
}
