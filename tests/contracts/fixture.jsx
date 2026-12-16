import { withSlots } from './samples.js'
import React from 'react'
import { createRoot } from 'react-dom/client'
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
