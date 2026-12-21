<script setup lang="ts">
import { ref } from 'vue'
import {
  Button,
  HoverCard,
  Icon,
  IconButton,
  Switch,
  ThemeProvider,
  type ThemeMode,
} from '@spec-ui/vue'
import Heading from './Heading.vue'

const mode = ref<ThemeMode>('system')
const enabled = ref(true)
const open = ref(false)
const saves = ref(0)
</script>

<template>
  <ThemeProvider v-model:mode="mode">
    <Heading />
    <Switch label="알림 받기" v-model:checked="enabled" />
    <Button label="저장" @press="saves++">
      <template #start-icon><Icon name="check" :size="16" /></template>
    </Button>
    <HoverCard label="홍길동" href="#profile" v-model:open="open"> 프로덕트 디자이너 </HoverCard>
    <IconButton label="닫기" icon="close" @press="open = false" />
    <output>{{ enabled }} / {{ saves }} / {{ open }}</output>
  </ThemeProvider>
</template>
