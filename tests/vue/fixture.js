import { createApp, createCommentVNode, h, nextTick, ref, shallowRef } from 'vue'
import * as controls from '@spec-ui/vue'
import '@spec-ui/vue/styles.css'
import { WeightButton } from '../../packages/vue/.test-output/dist/weights/index.js'
import * as slotFixture from '../../packages/vue/.test-output/dist/slots/index.js'
import { example, preview } from './ssr.js'

const current = shallowRef()
const trial = createApp({ render: () => current.value })
trial.mount('#root')
window.mount = ({ component, props, behavior, empty }, key) => {
  const library = component === 'SlotButton' ? slotFixture : controls
  const type = component === 'WeightButton' ? WeightButton : library[component]
  const { children, startIcon, endIcon, ...attributes } = props
  const slots = {}
  if (children !== undefined) slots.default = () => children
  if (startIcon) slots['start-icon'] = () => h(library.Icon, startIcon.props)
  if (endIcon) slots['end-icon'] = () => h(library.Icon, endIcon.props)
  if (empty) slots['start-icon'] = () => [createCommentVNode('v-if'), ' ']
  window.calls = []
  const event = { action: 'onPress', toggle: 'onUpdate:checked', preview: 'onUpdate:open' }[
    behavior
  ]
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
