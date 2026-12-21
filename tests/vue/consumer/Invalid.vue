<script setup lang="ts">
import { ref } from 'vue'
import { Button, Icon, HoverCard, Switch, ThemeProvider, useTheme } from '@spec-ui/vue'
// @ts-expect-error Native-only exports
import { BottomSheet } from '@spec-ui/vue'
// @ts-expect-error Native-only exports
import { Text } from '@spec-ui/vue'
const invalid = ref('yes')
const theme = useTheme()
// @ts-expect-error Use setMode() to request a change
theme.mode.value = 'dark'
// @ts-expect-error No arbitrary typography keys
theme.typography.unknown
</script>
<template>
  <!-- @vue-expect-error -->
  <Button />
  <!-- @vue-expect-error -->
  <Button label="저장" size="huge" />
  <!-- @vue-expect-error -->
  <Button label="저장" @press="(event: MouseEvent) => event.preventDefault()" />
  <!-- @vue-expect-error -->
  <Icon name="missing-icon" />
  <!-- @vue-expect-error -->
  <Icon name="check" :size="17" />
  <!-- @vue-expect-error -->
  <Switch label="소식" v-model:checked="invalid" />
  <!-- @vue-expect-error -->
  <HoverCard label="더 보기" href="/" v-model:open="invalid">예제</HoverCard>
  <!-- @vue-expect-error -->
  <ThemeProvider v-model:mode="invalid">예제</ThemeProvider>
</template>
