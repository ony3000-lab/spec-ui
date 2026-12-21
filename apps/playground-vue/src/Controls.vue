<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Button, Icon, Switch, type IconProps } from '@spec-ui/vue'
import { examples, type Kind } from '../../examples'
import Snippet from './Snippet.vue'

const { kind } = defineProps<{ kind: Kind }>()
const items = examples<IconProps>(kind)
const index = ref(
  Math.max(
    0,
    items.findIndex((c) => c.props.startIcon && c.props.endIcon),
  ),
)
const sample = computed(() => items[index.value].props)
const enabled = ref(false)
const calls = ref(0)
watch(
  sample,
  (p) => {
    enabled.value = p.checked ?? p.defaultChecked ?? false
    calls.value = 0
  },
  { immediate: true },
)
function update(value: boolean) {
  enabled.value = value
  calls.value++
}
const source = computed(() => {
  const { label, size, startIcon, endIcon, disabled, checked, defaultChecked } = sample.value
  const attrs = [`label="${label}"`]
  if (size) attrs.push(`size="${size}"`)
  if (disabled) attrs.push('disabled')
  if (kind === 'Switch') {
    if (defaultChecked) attrs.push('default-checked')
    attrs.push(checked !== undefined ? 'v-model:checked="enabled"' : '@update:checked="update"')
  } else attrs.push('@press="save"')
  const tag = `<${kind}\n  ${attrs.join('\n  ')}`
  if (!startIcon && !endIcon) return tag + '\n/>'
  function slot(name: string, icon: IconProps) {
    const attrs = Object.entries(icon).map(
      ([k, v]) => `${typeof v === 'number' ? ':' : ''}${k}="${v}"`,
    )
    return `  <template #${name}>\n    <Icon ${attrs.join(' ')} />\n  </template>`
  }
  return [
    tag + '\n>',
    startIcon && slot('start-icon', startIcon.props),
    endIcon && slot('end-icon', endIcon.props),
    '</Button>',
  ]
    .filter(Boolean)
    .join('\n')
})
</script>
<template>
  <article>
    <h2>{{ kind }}</h2>
    <div role="group" :aria-label="kind + ' 예제'" class="options">
      <button v-for="(item, i) in items" :key="i" :aria-pressed="index === i" @click="index = i">
        {{ item.name }}
      </button>
    </div>
    <div :key="index" class="stage">
      <Button
        v-if="kind === 'Button'"
        :label="sample.label"
        :size="sample.size"
        :disabled="sample.disabled"
        @press="calls++"
      >
        <template v-if="sample.startIcon" #start-icon
          ><Icon v-bind="sample.startIcon.props"
        /></template>
        <template v-if="sample.endIcon" #end-icon><Icon v-bind="sample.endIcon.props" /></template>
      </Button>
      <div v-else class="setting">
        <span>{{ sample.label }}</span>
        <Switch
          v-if="sample.checked !== undefined"
          v-model:checked="enabled"
          :label="sample.label"
          :disabled="sample.disabled"
          @update:checked="calls++"
        />
        <Switch
          v-else
          :label="sample.label"
          :default-checked="sample.defaultChecked"
          :disabled="sample.disabled"
          @update:checked="update"
        />
      </div>
    </div>
    <div class="event" aria-live="polite">
      <span
        ><b aria-hidden="true" />
        {{ kind === 'Button' ? 'press()' : `update:checked(${enabled})` }}</span
      >
      <strong>{{ calls }}회</strong>
    </div>
    <Snippet :source="source" />
  </article>
</template>
