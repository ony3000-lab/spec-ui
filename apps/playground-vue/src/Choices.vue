<script setup lang="ts" generic="T extends string | number">
defineProps<{ label: string; items: readonly T[] }>()
const choice = defineModel<T>({ required: true })
</script>
<template>
  <div role="group" :aria-label="label" class="options">
    <strong>{{ label }}</strong>
    <button
      v-for="item in items"
      :key="item"
      :aria-pressed="choice === item"
      @click="choice = item"
    >
      {{ item }}
    </button>
  </div>
</template>
