# Spec UI

하나의 YAML 사양에서 React 웹, Vue 웹, React Native용 TypeScript 컴포넌트와 스타일, API 문서, 테스트 사례를 생성합니다. 앱은 사용하는 프레임워크에 맞는 패키지를 설치합니다.

> [아키텍처 살펴보기](docs/architecture.md) · 사양 정의부터 코드 생성, 플랫폼별 실행 구조까지
>
> [Vue 3 통합 가이드](docs/vue.md) · 설치, 이름 있는 `v-model`, 아이콘 슬롯, 테마와 SSR
>
> [의존성 보안과 호환성 검증](docs/dependency-security.md) · 저장소의 수정 범위와 소비 앱에서 확인할 Vue·Expo 의존성
>
> [보안 정책](SECURITY.md) · 취약점 비공개 제보 방법과 인증 정보 노출 시 대응
>
> [컴포넌트 추가 판단 가이드](docs/component-scope.md) · Spec UI와 제품 프로젝트의 책임을 구분하는 기준과 사례
>
> [컴포넌트 속성 및 Variant 확장 판단 가이드](docs/props-and-variants.md) · 기존 컴포넌트에 새 선택지를 추가할 때의 판단 기준

| 패키지                  | 기반 라이브러리                                              | 스타일                   | 컨트롤 전용 추가 속성         |
| ----------------------- | ------------------------------------------------------------ | ------------------------ | ----------------------------- |
| `@spec-ui/react`        | [Base UI](https://base-ui.com/react/handbook/composition)    | CSS 변수와 상태 선택자   | `className`, `id`, `ref`      |
| `@spec-ui/vue`          | [Reka UI](https://reka-ui.com/docs/components/switch) 2.11.0 | CSS 변수와 상태 선택자   | `class`, `id`, 이름 있는 슬롯 |
| `@spec-ui/react-native` | [Zest UI](https://github.com/limonify/zest-ui) 0.12.8        | `StyleSheet`와 상태 함수 | `style`, `testID`, `ref`      |

세 컴포넌트 패키지는 Button, IconButton, Switch, Icon을 공유합니다. **HoverCard는 React와 Vue 웹**, **BottomSheet와 Text는 네이티브** 패키지에서만 제공합니다. [플랫폼별 사양 작성 가이드](docs/platforms.md)에서 `platforms`, `children`과 제어 방식의 예제를 확인하세요.

앱의 일반 요소에도 같은 디자인 토큰을 적용하려면 독립 패키지 `@spec-ui/tailwind`를 사용하세요. [Tailwind CSS v3·v4 및 NativeWind v2 연동 가이드](docs/tailwind.md)에서 설정과 클래스 이름을 확인할 수 있습니다.

기본 테마는 라이트입니다. [테마 작성과 전환](docs/themes.md)에서 선택 파일 `dark.yaml`, 두 플랫폼의 `ThemeProvider`와 `useTheme`, 시스템 모드의 동작을 확인할 수 있습니다.

## 시작하기

Node.js 24.22.0과 pnpm 10.15.0을 사용합니다. 프로젝트 루트에서 실행합니다.

```sh
nvm use
pnpm install --frozen-lockfile
pnpm build
pnpm react
```

`pnpm react`로 React, `pnpm vue`로 Vue, `pnpm native`로 Expo 플레이그라운드를 시작합니다. 동시에 비교하려면 별도 터미널에서 실행하세요. Expo에서는 SDK 58과 호환되는 Expo Go 또는 개발 빌드를 사용하세요.

다크 사양이 있으면 세 예제에서 Light, Dark, System을 선택할 수 있습니다. 웹에서 HoverCard의 위치와 정렬을 바꾸고 Expo에서 BottomSheet의 기본 버튼, 외부 제어와 긴 본문을 비교하세요. 갤러리에서 아이콘 크기와 색상을 바꾸고 선택된 SVG 파일명을 확인할 수 있습니다. 버튼의 아이콘 배치와 크기, 스위치 제어 방식에 따른 결과, 이벤트 횟수와 프레임워크별 사용 코드를 확인할 수 있습니다.

| 명령                                       | 동작                                                                              |
| ------------------------------------------ | --------------------------------------------------------------------------------- |
| `pnpm spec validate`                       | 모든 사양의 스키마, 참조, 타입, 동작 검증                                         |
| `pnpm spec generate`                       | 컴포넌트 소스, Tailwind 설정, 문서, 테스트 사례 생성                              |
| `pnpm spec generate --target react`        | 공통 문서·사례와 React 웹 소스만 생성                                             |
| `pnpm spec generate --target react-native` | 공통 문서·사례와 네이티브 소스만 생성                                             |
| `pnpm spec generate --target vue`          | 공통 문서·사례와 Vue 웹 소스만 생성                                               |
| `pnpm spec check`                          | 재생성 결과와 현재 생성 파일 비교. 차이가 있으면 수정 없이 실패                   |
| `pnpm spec watch`                          | 사양 및 SVG 변경 시 재생성 및 예제용 패키지 컴파일                                |
| `pnpm build`                               | 컴포넌트 패키지 세 개와 Tailwind 패키지 빌드                                      |
| `pnpm test`                                | 타입 검사와 빌드, 웹 SSR·hydration, 컴포넌트 계약과 Tailwind·NativeWind 동작 검증 |
| `pnpm pack:ui`                             | 설치 파일 네 개를 루트 `dist/`에 생성                                             |
| `pnpm verify:packages`                     | 기존·갱신 도구로 독립 앱 설치, 타입·계산 스타일·웹·SSR·iOS·Android 빌드 검증      |
| `pnpm verify:light`                        | 다크 사양 없는 임시 복사본에서 테스트, 세 예제 빌드, 네 패키지 독립 설치 검증     |

`pnpm verify:packages`는 Vite, Tailwind CSS·PostCSS와 Babel의 업데이트 전후 버전을 별도 임시 앱에 설치합니다. [검증 조합과 재실행 방법](docs/dependency-security.md#호환성-검증)에서 실제 설치 버전과 검사 범위를 확인하세요.

`validate`, `generate`, `check`, `watch`에 `--target react`, `--target vue`, `--target react-native` 또는 `--target tailwind`를 붙일 수 있습니다. `watch`는 오류가 발생하면 다음 수정을 기다립니다. 개발 중인 예제 서버와 별도 터미널에서 실행하세요. 사양을 삭제한 뒤에는 `pnpm build`로 배포 디렉토리도 정리하세요.

## 다른 프로젝트에서 사용하기

`pnpm pack:ui` 실행 후 필요한 패키지의 설치 파일을 앱 폴더에 복사하세요. 레지스트리 게시가 필요하지 않습니다.

### React 웹

React 19 및 React DOM 19 프로젝트에서 `pnpm add ./spec-ui-react-0.1.0.tgz`를 실행합니다. 스타일을 앱 진입점에서 한 번 가져옵니다.

```tsx
import { Button, Icon, IconButton, Switch } from '@spec-ui/react'
import '@spec-ui/react/styles.css'
```

### Vue 3 웹

Vue 3.5.0 이상 3.x 프로젝트에서 `pnpm add ./spec-ui-vue-0.1.0.tgz`를 실행합니다. 앱 진입점에서 `import '@spec-ui/vue/styles.css'`를 한 번 추가합니다.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Button, Icon, Switch } from '@spec-ui/vue'

const enabled = ref(false)
const saves = ref(0)
</script>

<template>
  <Switch label="알림 받기" v-model:checked="enabled" />
  <Button label="저장" @press="saves++">
    <template #start-icon><Icon name="check" :size="16" /></template>
  </Button>
  <output>저장 {{ saves }}회</output>
</template>
```

[Vue 통합 가이드](docs/vue.md)에서 `v-model:open`, `v-model:mode`, 기본 슬롯, 테마 값과 SSR 예제를 확인하세요.

### React Native

React 19, React Native 0.79 이상, Gesture Handler 2.32 이상, `react-native-svg` 15.16.0 이상, `react-native-safe-area-context` 5.x가 필요합니다. 예제는 React Native 0.88.2, React 19.3.0, Gesture Handler 3.3.0, `react-native-svg` 15.16.0, `react-native-safe-area-context` 5.11.1로 검증합니다. Expo에서는 SDK에 맞는 네이티브 의존성을 설치하세요.

```sh
npx expo install react-native-gesture-handler react-native-svg react-native-safe-area-context
pnpm add ./spec-ui-react-native-0.1.0.tgz
```

```tsx
import { Button, Icon, IconButton, Switch, Text } from '@spec-ui/react-native'
```

기존 앱을 업데이트할 때도 `react-native-safe-area-context` 5.x가 필요합니다. `GestureHandlerRootView`로 앱을 감싸고 네이티브 모듈을 새로 설치했다면 개발 빌드를 갱신하세요.

### 플랫폼 전용 API

```tsx
// React
import { HoverCard } from '@spec-ui/react'
import '@spec-ui/react/styles.css'

export function ProfileLink() {
  return (
    <HoverCard label="홍길동" href="/users/gildong">
      <strong>홍길동</strong>
      <p>프로덕트 디자이너</p>
    </HoverCard>
  )
}
```

```tsx
// React Native
import { BottomSheet, Switch } from '@spec-ui/react-native'

export function Preferences() {
  return (
    <BottomSheet triggerLabel="설정 열기" title="알림 설정">
      <Switch label="알림 받기" />
    </BottomSheet>
  )
}
```

위 React 웹과 React Native 예제는 `open`, `defaultOpen`, `onOpenChange`를 지원합니다. Vue의 HoverCard는 `v-model:open`과 기본 슬롯을 사용합니다. HoverCard 안에는 링크의 목적지에서도 확인할 수 있는 보조 정보를 넣으세요. BottomSheet를 외부에서 열려면 `triggerLabel`을 생략하고 `open`을 제어하세요.

### 테마 선택

위에서 선택한 패키지에서 `ThemeProvider`와 `useTheme`를 가져오세요. 아래 예제는 운영체제 설정을 따릅니다. 기존 앱은 Provider를 추가하지 않아도 라이트로 표시됩니다.

```tsx
<ThemeProvider defaultMode="system">
  <App />
</ThemeProvider>
```

`specs/tokens/dark.yaml`을 제외하고 `pnpm build`를 실행해도 같은 코드를 사용할 수 있습니다. 이때 `useTheme().mode`는 요청한 모드를 유지하고 `resolvedTheme`은 항상 `light`입니다. Vue 스크립트에서는 `mode.value`와 `resolvedTheme.value`로 읽습니다. 웹에서는 `<html data-theme="dark">`로 CSS 전역 테마를 설정할 수도 있습니다.

### 타이포그래피

두 플랫폼 모두 `ThemeProvider` 안에서 `useTheme().typography`로 `caption`, `body`, `label`, `heading`을 읽습니다. 각 조합은 글자 크기·줄 높이·자간을 함께 설정합니다. 글자 굵기는 독립적으로 선택합니다.

```tsx
// React Native
import { Text, useTheme } from '@spec-ui/react-native'

function OrderTitle() {
  const { typography, tokens } = useTheme()
  return (
    <Text style={[typography.heading, { fontWeight: tokens['font.weight.bold'] }]}>주문 내역</Text>
  )
}
```

React에서는 `<h2 style={typography.heading}>주문 내역</h2>`처럼, Vue에서는 `<h2 :style="typography.heading">주문 내역</h2>`처럼 사용합니다. 같은 제목을 Tailwind로 표현하려면 `typo-sui-heading font-sui-bold`를 사용하세요. [타이포그래피 토큰 작성법](docs/themes.md#타이포그래피-토큰)과 [클래스 조합 예제](docs/tailwind.md#타이포그래피-조합)를 참고하세요.

### React Native 앱의 폰트 사용

제품 앱에서 등록한 폰트 이름을 `@spec-ui/react-native`의 `ThemeProvider`에 전달하세요. Expo에서는 `expo-font`로 로드한 이름을, 일반 React Native 앱에서는 iOS와 Android에 등록한 이름을 사용합니다.

```tsx
import { Text, ThemeProvider, type ThemeFonts } from '@spec-ui/react-native'

const fonts: ThemeFonts = {
  regular: 'Pretendard-Regular',
  bold: 'Pretendard-Bold',
}

export function Root() {
  return (
    <ThemeProvider defaultMode="system" fonts={fonts}>
      <Text>주문 내역</Text>
      <Text style={{ fontWeight: 700 }}>결제 금액</Text>
      <App />
    </ThemeProvider>
  )
}
```

이 예제에서 “주문 내역”과 일반 Button, 시트 본문에는 `regular`가 적용됩니다. “결제 금액”과 시트 제목에는 `bold`가 적용됩니다. `semibold`를 생략했으므로 시트 열기·닫기 버튼은 시스템 폰트 600을 유지합니다. [앱 폰트 등록과 굵기별 적용](docs/themes.md#react-native-앱-폰트)에서 Expo 로딩 예제와 중첩 설정을 확인하세요.

[NativeWind v2 설정](docs/tailwind.md#spec-ui-text와-nativewind-v2)을 적용하면 같은 `Text`에서 굵기 클래스를 사용할 수 있습니다. 아래 예제는 앱이 등록한 세미볼드 폰트를 선택합니다.

```tsx
<ThemeProvider fonts={{ semibold: 'Pretendard-SemiBold' }}>
  <Text className="font-sui-semibold text-sui-base">저장하기</Text>
</ThemeProvider>
```

`react-native`에서 직접 가져온 `Text`도 클래스의 굵기와 크기를 받지만 `ThemeProvider.fonts`를 읽지 않습니다. Spec UI의 `Text`는 NativeWind 없이도 `style`을 지원합니다.

### Button과 Switch

React 웹과 React Native에서는 아래 JSX를 사용합니다. [Vue](docs/vue.md)에서는 `@press`와 `v-model:checked`를 사용합니다.

```tsx
import { useState } from 'react'

export function Notifications({ save }: { save: () => void }) {
  const [enabled, setEnabled] = useState(false)
  return (
    <>
      <Switch label="알림 받기" checked={enabled} onCheckedChange={setEnabled} />
      <Button label="저장" size="md" onPress={save} />
    </>
  )
}
```

- Button은 `sm`, `md`(기본), `lg`를 지원합니다. `onPress()`는 인자를 받지 않습니다.
- Switch의 `label`은 접근 가능한 이름입니다. 화면에 보이는 설명은 예제 앱처럼 컨트롤 옆에 배치합니다.
- 제어형은 `checked`를 넘기고 `onCheckedChange(next)`에서 부모 값을 갱신합니다. 비제어형은 `defaultChecked`로 초기값을 지정합니다. 기본값은 꺼짐입니다.
- Button, IconButton, Switch 모두 `disabled`일 때 콜백을 호출하지 않습니다. 플랫폼별 이벤트 객체는 공통 콜백에 전달하지 않습니다.

## 아이콘과 슬롯

세 컴포넌트 패키지는 `Icon`, `IconButton`, `IconName`, `IconSize`, `IconColor`, `IconProps`를 내보냅니다.

```tsx
<Icon name="search" size={16} color="primary" label="검색" />

<Button
  label="다운로드"
  startIcon={<Icon name="download" />}
  endIcon={<Icon name="arrow-right" />}
  onPress={download}
/>

<IconButton icon="close" label="닫기" onPress={close} />
```

- `Icon.name`은 SVG 목록에서 생성한 `IconName`입니다. `size`는 숫자 `12 | 16 | 20 | 24 | 32` 중 하나이며 기본값은 `20`입니다. 문자열 `"16"`은 허용하지 않습니다.
- 독립된 아이콘에 의미가 있다면 `label`을 지정합니다. 레이블이 없으면 접근성 트리에서 숨깁니다. `IconButton`은 `icon`에 이름을 받아 크기 20의 아이콘만 표시합니다. 스크린 리더에서 동작을 알 수 있도록 `label`은 필수입니다.
- `Button`은 항상 `label`을 표시합니다. React와 React Native에서는 `startIcon`과 `endIcon` 속성에, Vue에서는 `#start-icon`과 `#end-icon` 슬롯에 같은 패키지의 `<Icon />`을 전달합니다. 비어 있는 슬롯은 자리와 간격을 차지하지 않습니다. 행의 시작과 끝은 쓰기 방향을 따릅니다. 오른쪽에서 왼쪽으로 읽는 환경에서는 시작 아이콘이 오른쪽에 옵니다.
- 버튼 안의 아이콘은 `label`이 지정돼도 장식으로 처리합니다. 버튼의 접근 가능한 이름은 버튼 자체의 `label`입니다.

### SVG 원본 추가

[아이콘 디렉토리](specs/assets/icons)에 파일을 추가한 뒤 `pnpm build`를 실행합니다. `pnpm spec watch` 실행 중에는 SVG 추가·변경·삭제도 감지합니다. 파일 목록에서 세 컴포넌트 패키지의 이름 타입과 세 갤러리가 함께 생성됩니다.

| 파일            | 선택 기준                                                             |
| --------------- | --------------------------------------------------------------------- |
| `search.svg`    | 필수 기본 원본입니다. 전용 원본이 없는 모든 크기에 사용합니다.        |
| `search.16.svg` | 선택 원본입니다. `<Icon name="search" size={16} />`에서만 사용합니다. |

예를 들어 `size={12}`이면 `search.svg`의 `viewBox`를 12에 맞춰 그립니다. 작은 크기에서 선이 가늘어 보이면 `search.12.svg`를 추가해 선 두께와 경로를 직접 조정합니다. 생성기는 선택한 원본의 `stroke-width`와 경로를 보존합니다.

- 이름은 영문 소문자로 시작하며 소문자, 숫자, 단어 사이 하이픈을 사용합니다. 크기 접미사는 [Icon 사양](specs/components/icon.yaml)의 `size.values`에 있는 숫자만 허용합니다. `search.16`은 별도의 아이콘 이름으로 등록되지 않습니다.
- 루트 `svg`에 너비와 높이가 양수인 `viewBox`가 필요합니다. 표시할 크기는 `size`로 정합니다. 좌표와 선 두께에는 단위를 붙이지 않습니다.
- `g`, `path`, `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`을 지원합니다. `fill`과 `stroke`에는 `currentColor` 또는 `none`을 권장합니다. 단일 HEX 색상(3자리 또는 6자리), `black`, `white`도 전경색으로 변환합니다. 선 아이콘의 내부를 비워 두려면 `fill="none"`을 명시합니다.
- 한 파일에는 `none`을 제외하고 한 가지 색만 씁니다. 다색, 그라디언트, 마스크, `style`, 외부 참조, 스크립트는 지원하지 않습니다. 벡터 파서는 지원하지 않는 요소나 속성을 발견하면 파일 이름과 함께 오류를 냅니다.

### 사양에서 슬롯과 색상 지정

[Button 사양](specs/components/button.yaml)에서 슬롯과 전경색 상속을 보여 주는 축약 예제입니다. `slot`의 `accepts`에 허용할 컴포넌트를 지정하고 `Slot.source`에 해당 속성을 연결합니다. 예제의 `component`와 `props`는 컴파일할 때 대상 사양과 자산 목록에 맞춰 검증합니다.

```yaml
version: 1
name: Button
props:
  label: { type: string, required: true }
  startIcon: { type: slot, accepts: Icon }
  endIcon: { type: slot, accepts: Icon }
  disabled: { type: boolean, default: false }
events:
  press: { payload: void }
behavior: { type: action, disabled: $props.disabled, emit: press }
accessibility: { role: button, label: $props.label }
structure:
  type: Action
  id: root
  layout: { direction: row, align: center }
  styles:
    background: $tokens.action.primary
    color: $tokens.action.label
    gap: $tokens.spacing.sm
  children:
    - { type: Slot, id: startIcon, source: $props.startIcon }
    - { type: Text, id: label, content: $props.label }
    - { type: Slot, id: endIcon, source: $props.endIcon }
states:
  pressed:
    root: { background: $tokens.action.pressed, color: $tokens.action.labelPressed }
  disabled:
    root: { background: $tokens.action.disabled, color: $tokens.action.labelDisabled }
examples:
  - name: 양쪽 아이콘
    props:
      label: 다운로드
      startIcon: { component: Icon, props: { name: download } }
      endIcon: { component: Icon, props: { name: arrow-right, color: inherit } }
```

아이콘 색상은 다음 순서로 결정합니다.

1. `Icon`에 명시한 `default`, `muted`, `primary`, `inverse` 중 하나를 적용합니다. 기본값인 `inherit` 또는 생략은 다음 단계로 넘어갑니다.
2. 해당 `Slot`이나 사양 안의 `Icon` 요소에 지정한 `color`를 적용합니다.
3. 가장 가까운 부모의 최종 전경색을 상속합니다. `Text`도 자신에게 지정한 색상이 없으면 같은 전경색을 사용합니다.
4. 상속할 색상이 없으면 `$tokens.icon.color.default`를 사용합니다.

각 요소에서 기본 스타일, `variants`, 현재 상태의 순서로 전경색을 계산합니다. `disabled`일 때는 눌림 스타일을 적용하지 않습니다. 토글은 `checked`와 `disabled`를 지원합니다.

기본 `Button`에서 아이콘의 `color`를 생략하거나 `color="inherit"`로 지정하면 앞뒤 아이콘과 레이블이 모두 버튼의 전경색을 상속합니다. 두 테마 모두 기본 상태에서는 `action.label`, 누르는 동안에는 `action.labelPressed`, 비활성 상태에서는 `action.labelDisabled`를 사용합니다.

웹은 CSS 변수 `--sui-foreground`를 상속하고 인라인 SVG의 `currentColor`에 반영합니다. 네이티브는 상태별 색상을 텍스트 스타일과 내부 Context에 전달하고 `react-native-svg`로 그립니다.

### 사용자 정의 사양에서 슬롯 색상 재정의하기

사용자 정의 버튼에서 누르는 동안 뒤쪽 아이콘만 강조하려면 `states.pressed`에 해당 슬롯의 ID인 `endIcon`을 추가합니다.

```yaml
states:
  pressed:
    root: { background: $tokens.action.pressed, color: $tokens.action.labelPressed }
    endIcon: { color: $tokens.action.accentPressed }
```

이 버튼을 누르면 앞쪽 아이콘과 레이블은 `action.labelPressed`를 상속하고, 뒤쪽 아이콘은 `action.accentPressed`를 사용합니다. 뒤쪽 `Icon`에 `color="inverse"`를 지정하면 슬롯의 강조색보다 `icon.color.inverse`가 우선합니다.

## 새 컴포넌트 만들기

사양을 작성하기 전에 [컴포넌트 추가 판단 가이드](docs/component-scope.md)를 확인하세요. 아래 `Send`는 사양 작성 예제입니다. 전송 문구와 동작만 필요하면 앱에서 `<Button label="보내기" onPress={send} />`를 사용하세요.

[Button](specs/components/button.yaml)과 [Switch](specs/components/switch.yaml)가 기준 예제입니다. 다음 내용을 `specs/components/send.yaml`로 저장하고 `pnpm build`를 실행하면 세 컴포넌트 패키지가 `Send`와 `SendProps`를 내보냅니다. `pnpm test`는 새 예제도 실행합니다.

```yaml
# yaml-language-server: $schema=../schemas/component.json
version: 1
name: Send
props:
  title: { type: string, required: true }
  locked: { type: boolean, default: false }
events:
  submit: { payload: void }
behavior: { type: action, disabled: $props.locked, emit: submit }
accessibility: { role: button, label: $props.title }
structure:
  type: Action
  id: root
  layout: { direction: row, align: center, justify: center }
  styles:
    background: $tokens.action.primary
    minHeight: $tokens.control.md
    paddingInline: $tokens.spacing.md
    radius: $tokens.radius.md
  children:
    - type: Box
      id: body
      children:
        - type: Text
          id: text
          content: $props.title
          styles:
            color: $tokens.action.label
            typography: $typography.body
            fontWeight: $tokens.action.labelWeight
states:
  pressed:
    root: { background: $tokens.action.pressed }
    text: { fontWeight: $tokens.font.weight.bold }
  disabled:
    root: { opacity: $tokens.opacity.disabled }
    text: { fontWeight: $tokens.font.weight.regular }
examples:
  - name: 전송
    props: { title: 보내기 }
```

React와 React Native에서는 `<Send title="보내기" onSubmit={send} />`, Vue에서는 `<Send title="보내기" @submit="send" />`로 사용합니다. 새 컴포넌트를 플레이그라운드에 전시하려면 해당 앱에도 추가하세요.

위 예제에서 글자 크기 16, 줄 높이 22, 자간 0은 모든 상태에서 유지됩니다. 글자 굵기는 기본 600, 누르는 동안 700, 비활성 상태에서 400입니다. `styles.fontWeight`에는 [글자 굵기 토큰](docs/themes.md#글자-굵기-토큰)을 참조하세요. 웹은 CSS 변수로, 네이티브는 최종 굵기에 대응하는 `ThemeProvider.fonts`의 등록 이름이나 시스템 폰트로 표시합니다. 앱의 일반 요소에서도 [Tailwind 유틸리티](docs/tailwind.md#글자-굵기)로 같은 토큰을 사용할 수 있습니다.

### 작성 규칙

- 파일 하나에 컴포넌트 하나를 작성합니다. 이름은 영문 대문자로 시작하고 속성, 이벤트, 요소 ID는 영문 소문자로 시작합니다. 전체 필드 목록은 [JSON Schema](specs/schemas/component.json)에 있습니다.
- `platforms: [web]` 또는 `platforms: [native]`로 지원 대상을 지정합니다. `web`은 React와 Vue를 함께 선택합니다. 생략하면 두 플랫폼에서 생성합니다.
- 속성 타입은 `string`, `boolean`, `number`, `enum`, `asset`, `slot`, `content`입니다. `content`는 `preview`, `sheet`, `text`의 `children`에 사용합니다. 한 enum에는 문자열 또는 숫자 한 종류만 사용합니다. `variants`는 enum 값별로 요소 ID에 스타일을 연결합니다. 기본 스타일 → 선언 순서의 변형 → pressed 또는 checked → disabled 순서로 적용합니다.
- 기본 컨트롤은 루트가 `Action`인 `action`과 `Toggle`인 `toggle`을 지원합니다. 전자는 `void`, 후자는 `boolean` 이벤트 하나를 선언합니다. `action`의 `emit: submit`은 React와 React Native에서는 `onSubmit`, Vue에서는 `@submit`에 연결합니다. Vue의 `toggle`은 제어 속성을 이름 있는 `v-model`로 제공합니다.
- `static`은 이벤트와 상태가 없는 Icon에 사용합니다. `Box`, `Text`, `Icon`, `Slot`을 하위 요소로 조합합니다. [IconButton](specs/components/icon-button.yaml)처럼 아이콘 이름만 받으려면 `type: asset`과 `collection: icons`를 선언하고 `Icon.source`에 연결합니다. Toggle에는 `ToggleThumb`이 하나 필요합니다. 루트 안에 다른 동작 요소를 중첩할 수 없습니다. 컨트롤 안의 Text에는 고정 문자열이나 `$props.title` 같은 문자열 바인딩을 사용합니다.
- [네이티브 Text 사양](specs/components/text.yaml)은 `behavior.type: text`와 루트 `Text`를 사용합니다. 본문과 접근성 이름을 `$props.children`에 연결합니다.
- [테마 스키마](specs/schemas/theme.json)에 맞춰 [공통 토큰](specs/tokens/base.yaml)에 치수·투명도·타이포그래피·글자 굵기·공통 색상을, [라이트](specs/tokens/light.yaml)와 선택 파일 `dark.yaml`에 색상을 정의합니다. 기존 `light.yaml` 단일 파일도 지원합니다. 색상은 6자리 HEX, 치수는 0 이상의 숫자, 투명도는 0~1, 글자 굵기는 400·500·600·700 중 하나입니다. 같은 타입의 토큰끼리 참조할 수 있습니다. 예를 들어 `color.teal`을 변경하면 생성 시 라이트 테마의 버튼과 켜진 스위치가 함께 변경됩니다.
- 치수는 CSS px와 네이티브 논리 단위로 변환합니다. 스위치 손잡이 이동 거리는 트랙 너비에서 손잡이 지름과 양쪽 여백을 뺀 값입니다. 운영체제별 글꼴과 터치 피드백에는 차이가 있습니다.

## 구현과 검증

`specs` → `packages/compiler` → 공통 IR → 각 생성기의 어댑터 → 플랫폼 패키지 순서로 빌드합니다. 컴파일러가 참조와 동작을 검증하고, 생성기가 일반 TypeScript 소스를 만듭니다. 런타임 사양 해석기는 필요하지 않습니다.

- `packages/generator-react`는 Base UI의 Button과 Switch를 조합하고 키보드와 포커스 처리를 유지합니다.
- `packages/generator-vue`는 Vue 렌더 함수로 버튼과 인라인 SVG를 만들고 Reka UI의 Switch와 HoverCard를 조합합니다.
- `packages/generator-react-native`는 Zest UI 하위 경로에서 두 컨트롤을 가져옵니다. 스위치가 꺼져도 손잡이가 보이도록 어댑터에서 `keepMounted`를 설정합니다.
- `packages/generator-shared`가 세 패키지의 토큰 타입과 테마 값을 생성합니다. 두 웹 생성기는 CSS 규칙을 공유하고 두 React 생성기는 속성 타입과 벡터 JSX를 공유합니다. SVG 파서와 원본 파일은 앱에 필요하지 않습니다.
- `packages/generator-tailwind`는 해석된 테마를 v3 프리셋과 타입 선언, v4 테마 CSS로 변환합니다.
- `generated/`에는 컴포넌트별 Markdown, `contracts.json`, 갤러리용 `icons.json`, 라이트 값 `tokens.json`, 제공되는 모든 테마의 값 `themes.json`, 해석된 조합 `typography.json`이 생성됩니다. 패키지의 `generated/`에는 소스가, `dist/`에는 배포 파일이 생성됩니다. 생성 전용 디렉토리는 다시 생성할 때 덮어쓰거나 정리되므로 직접 수정하지 않습니다.
- 새 동작이나 요소를 추가할 때는 스키마와 IR, 검증기, 지원 대상 어댑터, 계약 테스트를 같이 확장합니다. 새 플랫폼을 연결할 때는 `generatorTargets`와 플랫폼 분류, 생성기와 출력 패키지, 빌드·검증 명령을 확장합니다.

Chromium을 처음 설치할 때는 `pnpm --filter @spec-ui/contracts exec playwright install chromium`을 실행합니다. 로컬 Chrome을 사용하려면 `CHROME_CHANNEL=chrome pnpm test`로 실행할 수 있습니다.

`pnpm test`는 YAML 예제에서 생성한 사례를 플랫폼별로 선택해 Playwright와 React Native Testing Library에서 실행합니다. 실제 기기의 VoiceOver·TalkBack과 조작감을 확인하려면 `pnpm native`에서 예제별 접근 가능한 이름, 켜짐·꺼짐과 비활성 안내를 점검하세요.

## 라이선스

Spec UI 저장소와 `@spec-ui/react`, `@spec-ui/vue`, `@spec-ui/react-native`, `@spec-ui/tailwind` 패키지에 [MIT 라이선스](LICENSE)를 적용합니다. `pnpm pack:ui`로 만든 각 패키지에는 저장소 루트의 `LICENSE` 파일이 포함됩니다.
