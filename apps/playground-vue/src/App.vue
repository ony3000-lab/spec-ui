<script setup lang="ts">
import { ref } from 'vue'
import { useTheme, type ThemeMode } from '@spec-ui/vue'
import catalog from '../../../generated/icons.json'
import Controls from './Controls.vue'
import Preview from './Preview.vue'
import Gallery from './Gallery.vue'
import Typography from './Typography.vue'

const { mode, resolvedTheme, setMode, availableThemes } = useTheme()
const modes: ThemeMode[] = ['light', 'dark', 'system']
const version = ref(0)
</script>

<template>
  <div class="page">
    <header>
      <div class="wrap">
        <div class="brand">
          <svg width="31" height="31" viewBox="0 0 32 32" aria-hidden="true">
            <path
              fill="var(--sui-action-primary)"
              d="m16 1 15 8-15 8L1 9zM1 15l15 8 15-8v6l-15 8-15-8z"
            />
          </svg>
          Spec UI
        </div>
        <div class="toolbar">
          <code>@spec-ui/vue</code>
          <div
            v-if="availableThemes.includes('dark')"
            class="modes options"
            role="group"
            aria-label="테마"
          >
            <button
              v-for="choice in modes"
              :key="choice"
              :aria-pressed="mode === choice"
              @click="setMode(choice)"
            >
              {{ choice[0].toUpperCase() + choice.slice(1) }}
            </button>
          </div>
        </div>
      </div>
    </header>

    <main class="wrap">
      <div class="intro">
        <div>
          <div class="eyebrow">VUE 3 · REKA UI</div>
          <h1>컴포넌트 플레이그라운드</h1>
        </div>
        <button class="reset" @click="version++">
          <svg
            width="16"
            height="16"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            aria-hidden="true"
          >
            <path d="M3 3v5h5M3 8a7 7 0 1 1 .2 5" />
          </svg>
          초기화
        </button>
      </div>
      <div :key="version" class="grid">
        <Preview />
        <Typography />
        <Gallery />
        <Controls kind="Button" />
        <Controls kind="Switch" />
      </div>
      <footer>
        <span>{{ resolvedTheme === 'light' ? 'Light' : 'Dark' }} theme</span>
        <span>{{ catalog.items.length }} icons</span>
      </footer>
    </main>
  </div>
</template>
