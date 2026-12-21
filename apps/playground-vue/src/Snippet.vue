<script setup lang="ts">
import { ref, onUnmounted } from 'vue'
const props = defineProps<{ source: string }>()
const message = ref('복사')
let timer: number
async function copy() {
  try {
    await navigator.clipboard.writeText(props.source)
    message.value = '복사됨'
  } catch {
    message.value = '코드를 선택해 복사하세요'
  }
  window.clearTimeout(timer)
  timer = window.setTimeout(() => (message.value = '복사'), 1800)
}
onUnmounted(() => window.clearTimeout(timer))
</script>
<template>
  <details>
    <summary>사용 코드</summary>
    <div class="snippet">
      <pre>{{ source }}</pre>
      <button @click="copy">{{ message }}</button>
    </div>
  </details>
</template>
<style scoped>
.snippet pre {
  padding-top: 42px;
}
</style>
