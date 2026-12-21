<script setup lang="ts">
import { useTheme } from '@spec-ui/vue'
const { mode, resolvedTheme, setMode, tokens, typography } = useTheme()
</script>

<template>
  <h2 :style="[typography.heading, { fontWeight: tokens['font.weight.bold'] }]">알림 설정</h2>
  <button @click="setMode('dark')">{{ mode }} / {{ resolvedTheme }}</button>
</template>
