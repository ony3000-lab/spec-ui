import { createSSRApp, h, ref } from 'vue'
import {
  SwitchRoot,
  SwitchThumb,
  HoverCardRoot,
  HoverCardTrigger,
  HoverCardPortal,
  HoverCardContent,
} from 'reka-ui'
export function app() {
  return createSSRApp({
    setup() {
      const calls = ref(0)
      return () =>
        h('section', [
          h(
            SwitchRoot,
            { 'aria-label': 'Alerts', 'onUpdate:modelValue': () => calls.value++ },
            () => h(SwitchThumb),
          ),
          h('output', String(calls.value)),
          h(HoverCardRoot, { openDelay: 0, closeDelay: 0 }, () => [
            h(HoverCardTrigger, { href: '#profile' }, () => 'Profile'),
            h(HoverCardPortal, null, () => h(HoverCardContent, null, () => 'Preview')),
          ]),
        ])
    },
  })
}
