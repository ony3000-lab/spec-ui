import { createApp, createCommentVNode, h, nextTick, ref, shallowRef } from 'vue'
import * as controls from '@spec-ui/vue'
import '@spec-ui/vue/styles.css'
import { WeightButton } from '../../packages/vue/.test-output/dist/weights/index.js'
import * as slotFixture from '../../packages/vue/.test-output/dist/slots/index.js'
import { example, preview } from './ssr.js'

const current = shallowRef()
const trial = createApp({ render: () => current.value })
trial.mount('#root')
window.mount = ({ component, props, behavior, callback, empty }, key) => {
  const library = component === 'SlotButton' ? slotFixture : controls
  const type = component === 'WeightButton' ? WeightButton : library[component]
  const attributes = {}
  const slots = {}
  for (const [key, value] of Object.entries(props)) {
    if (key === 'children') slots.default = () => value
    else if (value?.component === 'Icon') {
      const slot = key.replace(/[A-Z]/g, (char) => '-' + char.toLowerCase())
      slots[slot] = () => h(library.Icon, value.props)
    } else attributes[key] = value
  }
  if (empty) slots['start-icon'] = () => [createCommentVNode('v-if'), ' ']
  window.calls = []
  const event = { action: callback, toggle: 'onUpdate:checked', preview: 'onUpdate:open' }[behavior]
  if (event) attributes[event] = (...args) => window.calls.push(args)
  current.value = h(type, { key, id: 'target', class: 'extra', ...attributes }, slots)
  return nextTick()
}

window.hydratePreview = (html) => {
  const target = document.createElement('div')
  document.body.append(target)
  target.innerHTML = html
  const mode = ref('light')
  const app = preview(mode)
  window.previewErrors = []
  app.config.warnHandler = (message) => window.previewErrors.push(message)
  app.mount(target)
  window.previewLink = () => target.querySelector('a')
  window.setPreviewTheme = (next) => {
    mode.value = next
  }
  window.removePreview = () => {
    app.unmount()
    target.remove()
  }
}

window.hydrate = (html) => {
  trial.unmount()
  delete document.documentElement.dataset.theme
  document.getElementById('root').innerHTML = html
  const demo = example()
  demo.app.mount('#root')
  window.demo = demo
}
