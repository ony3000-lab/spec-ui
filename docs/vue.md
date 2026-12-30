# Vue 3 프로젝트에 Spec UI 연결하기

Vue 3.5.0 이상 3.x에서 `@spec-ui/vue`를 사용합니다. [웹 사양](platforms.md)을 React와 공유하며, Vue 패키지에는 `Button`, `IconButton`, `Switch`, `Icon`, `HoverCard`가 들어 있습니다.

서버에서 렌더링한다면 [속성 이름 처리 관련 보안 수정](https://github.com/advisories/GHSA-g2v6-rqmx-r4w6)이 포함된 Vue와 `@vue/server-renderer` 3.5.42 이상을 같은 버전으로 사용하세요. [호환성 검증](dependency-security.md#호환성-검증)은 최소 버전 3.5.0과 수정판을 포함하는 3.5.48에서 실행합니다.

## 설치

Spec UI 저장소에서 `pnpm pack:ui`를 실행합니다. 생성한 `dist/spec-ui-vue-0.1.0.tgz` 파일을 Vue 앱 폴더로 복사한 뒤 앱에서 설치합니다.

```sh
pnpm add ./spec-ui-vue-0.1.0.tgz
```

Vue는 앱이 제공합니다. [Reka UI Switch](https://reka-ui.com/docs/components/switch)와 [Hover Card](https://reka-ui.com/docs/components/hover-card)를 조합하는 데 필요한 `reka-ui` 2.11.0은 함께 설치됩니다. 버튼은 네이티브 HTML 버튼이고, 아이콘은 인라인 SVG입니다. 앱에 React, 사양 파일, 코드 생성 도구를 설치할 필요가 없습니다.

앱 진입점에서 CSS를 한 번 가져옵니다. Vite SPA의 `src/main.ts` 예제입니다.

```ts
import { createApp } from 'vue'
import App from './App.vue'
import '@spec-ui/vue/styles.css'

createApp(App).mount('#app')
```

## 다섯 컴포넌트 사용하기

다음 두 파일은 [독립 설치 테스트](../tests/vue/standalone.mjs)에서 타입 검사와 SPA·SSR 빌드에 사용하는 예제입니다. 링크의 `#profile`은 앱의 실제 프로필 주소로 바꾸세요.

### App.vue

```vue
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
```

### Heading.vue

`useTheme()`는 가장 가까운 상위 `ThemeProvider`의 설정을 읽습니다. Provider를 렌더링하는 컴포넌트의 자식에서 호출하세요.

```vue
<script setup lang="ts">
import { useTheme } from '@spec-ui/vue'
const { mode, resolvedTheme, setMode, tokens, typography } = useTheme()
</script>

<template>
  <h2 :style="[typography.heading, { fontWeight: tokens['font.weight.bold'] }]">알림 설정</h2>
  <button @click="setMode('dark')">{{ mode }} / {{ resolvedTheme }}</button>
</template>
```

## 이벤트와 상태

| 컴포넌트           | 제어 방식         | 비제어 초기값             | 앱에 전달되는 이벤트                               |
| ------------------ | ----------------- | ------------------------- | -------------------------------------------------- |
| Button, IconButton | —                 | —                         | 인자 없는 `@press`                                 |
| Switch             | `v-model:checked` | `:default-checked="true"` | `@update:checked`에 boolean                        |
| HoverCard          | `v-model:open`    | `:default-open="true"`    | `@update:open`에 boolean                           |
| ThemeProvider      | `v-model:mode`    | `default-mode="system"`   | `@update:mode`에 `light`, `dark`, `system` 중 하나 |

[이름 있는 v-model](https://vuejs.org/guide/components/v-model.html#v-model-arguments)을 속성과 이벤트로 풀어 쓰면 변경 요청을 조건부로 수락할 수 있습니다.

```vue
<Switch label="알림 받기" :checked="enabled" @update:checked="updateNotifications" />
```

`updateNotifications(next)`에서 `enabled`를 갱신할 때 화면에 반영됩니다. `:checked="false"`도 제어 방식입니다. 제어 속성을 생략하면 컴포넌트가 값을 관리하고 기본값은 스위치 꺼짐, 미리보기 닫힘, 라이트 테마입니다. 제어 속성과 초기값 중 하나를 지정하세요. 초기 렌더링이나 부모의 값 변경에는 이벤트가 발생하지 않습니다.

- **버튼**은 클릭, Enter 또는 Space로 활성화할 때 한 번 알립니다. `disabled`를 설정한 버튼과 스위치는 동작하지 않습니다.
- **아이콘**의 크기는 숫자로 지정합니다. `:size="16"`이면 해당 크기의 SVG 원본을 우선합니다. 의미 있는 단독 아이콘과 아이콘 버튼에는 `label`을 지정합니다.
- **버튼 슬롯**은 `#start-icon`, `#end-icon` 각각에 같은 패키지의 `Icon` 하나를 받습니다. 빈 슬롯은 간격을 남기지 않습니다. 앞뒤 위치는 글 방향을 따릅니다. 슬롯 안의 아이콘은 장식으로 처리하고 버튼의 접근성 이름은 `label`에서 가져옵니다. `color`를 생략하면 누름·비활성 상태에 따른 전경색을 상속합니다.
- **스위치**의 `label`은 접근성 이름입니다. 화면에 보이는 설명은 옆에 배치하세요.
- **링크 미리보기**는 기본 슬롯에 보조 정보를 넣습니다. 링크 목적지에서도 해당 정보를 확인할 수 있게 하고 조작 요소는 카드에서 제외하세요. 기본 위치는 아래쪽 가운데이며 `side`와 `align`으로 바꿉니다. `openDelay`와 `closeDelay`의 기본값은 각각 600ms와 300ms입니다. Tab이나 호버로 열고 Escape로 닫습니다. 클릭과 Enter는 원래 링크로 이동합니다.

## 테마와 타이포그래피

- `mode`, `resolvedTheme`, `tokens`는 읽기 전용 ref입니다. 구조 분해한 뒤 스크립트에서는 `tokens.value['action.primary']`처럼 읽고, 템플릿에서는 `tokens['action.primary']`처럼 씁니다. `setMode('dark')`로 변경을 요청합니다.
- `availableThemes`와 `typography`는 테마에 따라 바뀌지 않는 읽기 전용 값입니다. `dark.yaml`이 빠진 빌드에서 다크를 요청해도 `mode.value`는 `'dark'`, `resolvedTheme.value`는 `'light'`입니다.
- `typography.heading`의 기본값은 글자 크기 `20px`, 줄 높이 `28px`, 자간 `-0.4px`입니다. Vue 인라인 스타일에 바로 적용할 수 있도록 세 길이에 단위를 붙입니다. 글자 굵기는 위 예제처럼 별도로 선택합니다.
- 일반 컴포넌트는 Provider 없이도 사용할 수 있습니다. `<html data-theme="dark">`로 전역 CSS를 선택하거나 중첩 영역마다 `data-theme`를 지정할 수 있습니다. 직접 설정한 DOM 속성은 CSS에만 영향을 줍니다. 포털로 옮긴 미리보기도 링크에 가장 가까운 테마를 사용합니다.

## 서버 렌더링과 hydration

[Vue SSR](https://vuejs.org/guide/scaling-up/ssr.html)에서는 요청마다 앱과 상태를 새로 만듭니다. 서버와 브라우저의 초기 속성을 일치시키고 CSS를 첫 화면에 포함하세요. 다음 코드는 각각 서버와 클라이언트 진입점입니다.

```ts
// entry-server.ts
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import App from './App.vue'

export function render() {
  return renderToString(createSSRApp(App))
}
```

```ts
// entry-client.ts
import { createSSRApp } from 'vue'
import App from './App.vue'
import '@spec-ui/vue/styles.css'

createSSRApp(App).mount('#app')
```

서버가 `render()`의 결과를 `#app` 안에 넣어 보냅니다. 서버 HTML에는 미리보기 링크가 포함되고, 팝업은 마운트 후 포털에 표시됩니다. `system` 모드에서 첫 화면의 색상은 CSS 미디어 쿼리가 결정합니다. 서버와 hydration 시작 시 `resolvedTheme`은 라이트이고 마운트 후 운영체제 설정을 구독합니다. 첫 화면 색상에는 `var(--sui-surface-canvas)`처럼 CSS 변수를 쓰세요.

## 저장소에서 확인하기

- `pnpm vue`로 [플레이그라운드](../apps/playground-vue)를 실행합니다. 사양을 편집할 때는 다른 터미널에서 `pnpm spec watch --target vue`를 실행합니다.
- `pnpm spec generate --target vue`는 Vue 소스와 공통 카탈로그를 갱신합니다. 이어서 `pnpm --filter @spec-ui/vue build`로 패키지를 빌드합니다. 사양의 `platforms: [web]`은 React와 Vue 웹을 함께 지원합니다.
- `pnpm test`는 두 웹 구현에 공통 브라우저 테스트를 적용합니다. `pnpm verify:packages`는 Vue 3.5.0과 3.5.48을 각각 Vite 7.3.5와 7.3.8에 조합해 `vue-tsc`, SPA, SSR과 hydration을 확인합니다. `pnpm verify:light`는 다크 사양을 제외한 구성도 검증합니다. 별도 Nuxt 통합은 검증 범위에 포함하지 않습니다.

[README](../README.md) · [아키텍처](architecture.md) · [테마](themes.md) · [Tailwind](tailwind.md)
