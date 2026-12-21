<script setup lang="ts">
import { ref, computed } from 'vue'
import { Icon, IconButton, type IconName, type IconSize, type IconColor } from '@spec-ui/vue'
import catalog from '../../../generated/icons.json'
import Choices from './Choices.vue'
const items = catalog.items as { name: IconName; sizes: number[] }[]
const selected = ref(items.find((i) => i.name === 'search') ?? items[0])
const size = ref<IconSize>(16)
const color = ref<IconColor>('primary')
const count = ref(0)
const file = computed(
  () =>
    selected.value.name +
    (selected.value.sizes.includes(size.value) ? '.' + size.value : '') +
    '.svg',
)
</script>
<template>
  <article class="gallery">
    <div class="tools">
      <h2>Icon</h2>
      <Choices label="크기" :items="catalog.sizes as IconSize[]" v-model="size" />
      <Choices label="색상" :items="catalog.colors as IconColor[]" v-model="color" />
    </div>
    <div class="tiles" :class="{ dark: color === 'inverse' }">
      <button
        v-for="item in items"
        :key="item.name"
        class="tile"
        :aria-pressed="item.name === selected.name"
        @click="selected = item"
      >
        <span><Icon :name="item.name" :size="size" :color="color" /></span>
        {{ item.name }}
      </button>
    </div>
    <div class="inspect">
      <div>
        <code
          >&lt;Icon name="{{ selected.name }}" :size="{{ size }}" color="{{ color }}" /&gt;</code
        >
        <small>원본 · {{ file }}</small>
      </div>
      <div class="setting">
        <small aria-live="polite">IconButton · {{ count }}회</small>
        <IconButton :icon="selected.name" :label="selected.name + ' 실행'" @press="count++" />
      </div>
    </div>
  </article>
</template>
