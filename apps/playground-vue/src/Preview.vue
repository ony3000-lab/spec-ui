<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { HoverCard, type HoverCardProps } from '@spec-ui/vue'
import contracts from '../../../generated/contracts.json'
import Choices from './Choices.vue'
import Snippet from './Snippet.vue'
const sample = contracts.find((c) => c.behavior === 'preview' && c.platforms.includes('web'))!.props
const mode = ref<'기본' | '제어형'>('기본')
const side = ref<NonNullable<HoverCardProps['side']>>('bottom')
const align = ref<NonNullable<HoverCardProps['align']>>('center')
const open = ref(false)
const calls = ref(0)
const controlled = computed(() => mode.value === '제어형')
watch(mode, () => {
  open.value = false
  calls.value = 0
})
function change(next: boolean) {
  open.value = next
  calls.value++
}
// Reka's close delay can expire while the pointer or Space key is held down.
const openAtPointerDown = ref(false)
const openAtSpaceDown = ref<boolean>()
function toggle(event: MouseEvent) {
  const wasOpen =
    event.detail === 0 ? (openAtSpaceDown.value ?? open.value) : openAtPointerDown.value
  openAtSpaceDown.value = undefined
  open.value = !wasOpen
}
const source = computed(
  () => `<HoverCard
  label="${sample.label}"
  href="${sample.href}"
  side="${side.value}"
  align="${align.value}"
  ${controlled.value ? 'v-model:open="open"' : '@update:open="change"'}
>
  <strong>${sample.label}</strong>
  <p>${sample.children}</p>
</HoverCard>`,
)
</script>
<template>
  <article class="gallery preview-demo" id="preview">
    <div class="tools">
      <h2>HoverCard</h2>
      <Choices label="방식" :items="['기본', '제어형'] as const" v-model="mode" />
      <Choices label="위치" :items="['top', 'right', 'bottom', 'left'] as const" v-model="side" />
      <Choices label="정렬" :items="['start', 'center', 'end'] as const" v-model="align" />
    </div>
    <div class="stage">
      <div class="byline">
        <span class="avatar" aria-hidden="true">{{ sample.label?.[0] }}</span>
        <div>
          <small>디자인 시스템 기여자</small>
          <HoverCard
            :key="mode"
            :label="sample.label!"
            :href="sample.href!"
            :side="side"
            :align="align"
            :open="controlled ? open : undefined"
            @update:open="change"
          >
            <div class="profile-card">
              <div class="identity">
                <span class="avatar" aria-hidden="true">{{ sample.label?.[0] }}</span>
                <div>
                  <strong>{{ sample.label }}</strong
                  ><small>{{ sample.children }}</small>
                </div>
              </div>
              <p>팀에서 함께 쓰는 디자인 시스템을 만들고 있습니다.</p>
            </div>
          </HoverCard>
        </div>
      </div>
    </div>
    <div class="inspect">
      <small>이름에 마우스를 올리거나 Tab으로 포커스하세요.</small>
      <div class="setting">
        <button
          v-if="controlled"
          class="reset"
          @pointerdown.stop="openAtPointerDown = open"
          @keydown.space="openAtSpaceDown ??= open"
          @blur="openAtSpaceDown = undefined"
          @click="toggle"
        >
          {{ open ? '닫기' : '열기' }}
        </button>
        <small aria-live="polite">{{ open ? '열림' : '닫힘' }} · update:open {{ calls }}회</small>
      </div>
    </div>
    <Snippet :source="source" />
    <section id="profile" tabindex="-1">
      <div class="profile-card">
        <strong>{{ sample.label }} · {{ sample.children }}</strong>
        <p>팀에서 함께 쓰는 디자인 시스템을 만들고 있습니다.</p>
      </div>
      <a href="#preview">예제로 돌아가기</a>
    </section>
  </article>
</template>
