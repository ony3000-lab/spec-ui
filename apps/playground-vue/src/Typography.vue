<script setup lang="ts">
import { computed, ref } from 'vue'
import { useTheme } from '@spec-ui/vue'
import { textSample, textWeights } from '../../examples'
import Choices from './Choices.vue'

const { typography, tokens } = useTheme()
const names = Object.keys(typography) as (keyof typeof typography)[]
const name = ref<keyof typeof typography>('body')
const style = computed(() => typography[name.value])
const samples = computed(() =>
  textWeights.map((face) => ({
    face,
    fontWeight: tokens.value[`font.weight.${face}`],
  })),
)
</script>
<template>
  <article class="gallery">
    <div class="tools">
      <h2>Typography</h2>
      <Choices label="용도" :items="names" v-model="name" />
    </div>
    <div class="type-samples">
      <div v-for="{ face, fontWeight } in samples" :key="face">
        <code>{{ fontWeight }} · {{ face }}</code>
        <span :style="[style, { fontWeight }]">{{ textSample }}</span>
      </div>
    </div>
    <div class="inspect" aria-live="polite">
      <code>typography.{{ name }}</code>
      <small
        >크기 {{ style.fontSize }} · 줄 높이 {{ style.lineHeight }} · 자간
        {{ style.letterSpacing }}</small
      >
    </div>
  </article>
</template>
