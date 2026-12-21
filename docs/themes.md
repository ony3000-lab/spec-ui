# 테마 작성과 전환

기본값은 라이트입니다. 앱이 `dark`나 `system`을 요청해도 `specs/tokens/dark.yaml`이 없으면 같은 코드로 라이트를 표시합니다. 다크 사양을 추가하거나 제거한 뒤에는 패키지를 다시 빌드하세요.

## 사양 작성

[토큰 디렉토리](../specs/tokens)의 파일명과 `name`을 일치시킵니다. [테마 스키마](../specs/schemas/theme.json)는 각 파일의 구조를 검사하고 컴파일러가 병합한 결과를 검증합니다.

| 파일         | 필수 여부 | 작성할 내용                                                                           |
| ------------ | --------- | ------------------------------------------------------------------------------------- |
| `base.yaml`  | 선택      | 공통 색상, 별칭, 모든 치수·투명도·타이포그래피·글자 굵기                              |
| `light.yaml` | 필수      | 라이트 색상. 공통 파일을 생략하면 치수·투명도·타이포그래피·글자 굵기도 여기에 둡니다. |
| `dark.yaml`  | 선택      | 다크 색상. 병합 후 라이트와 토큰 이름 및 타입이 같아야 합니다.                        |

기존 `light.yaml` 단일 구성은 그대로 사용할 수 있습니다. 이 구성에 다크 파일만 추가하면 라이트의 치수·투명도·타이포그래피·글자 굵기를 공유하며 모든 색상을 다크에도 선언해야 합니다. 두 테마에 같은 색상이나 참조가 많다면 `base.yaml`로 옮기세요.

다음 세 조각은 버튼과 스위치의 색상 관계를 보여 줍니다. 실제 사양을 편집할 때는 나머지 토큰도 유지하세요.

```yaml
# base.yaml
version: 1
name: base
tokens:
  color.teal: { type: color, value: '#007765' }
  spacing.md: { type: dimension, value: 16 }
  opacity.disabled: { type: opacity, value: 0.45 }
  switch.on: { type: color, value: $tokens.action.primary }
```

```yaml
# light.yaml
version: 1
name: light
tokens:
  action.primary: { type: color, value: $tokens.color.teal }
```

```yaml
# dark.yaml
version: 1
name: dark
tokens:
  action.primary: { type: color, value: '#5EEAD4' }
```

공통 토큰 위에 각 팔레트의 색상을 덮어쓴 다음 참조를 해석합니다. 위 예제에서 `switch.on`은 라이트에서 `#007765`, 다크에서 `#5EEAD4`입니다. 다크 색상을 라이트에서 암묵적으로 가져오지 않습니다. 다크 파일이 존재하면 빈 파일, 잘못된 타입, 누락된 키, 순환 참조는 모두 오류입니다.

앱의 배경에는 `surface.canvas`, 카드에는 `surface.raised`, 제목과 부가 설명에는 `content.default`와 `content.muted`, 경계선에는 `border.default`를 사용하세요. 기존 버튼과 스위치의 치수는 테마와 관계없이 유지됩니다.

## 타이포그래피 토큰

[공통 사양](../specs/tokens/base.yaml)의 `tokens`에 개별 값을 정의하고, 같은 파일의 최상위 `typography`에 용도별 조합을 정의합니다. `base.yaml`을 생략할 때는 두 영역을 `light.yaml`에 작성합니다. 다크 테마도 같은 값을 사용합니다.

| 토큰 경로              | 타입            | 기본 제공 값                                       |
| ---------------------- | --------------- | -------------------------------------------------- |
| `font.size.*`          | `fontSize`      | xs 12, sm 14, base 16, lg 18, xl 20, sheetTitle 19 |
| `font.lineHeight.*`    | `lineHeight`    | xs 16, sm 20, base 22, lg 26, xl 28                |
| `font.letterSpacing.*` | `letterSpacing` | tight -0.4, normal 0, wide 0.4                     |

글자 크기와 줄 높이는 양수입니다. 자간에는 음수와 0도 사용할 수 있습니다. 단위 없이 유한한 숫자를 쓰거나 같은 타입의 토큰을 참조하세요. 조합에는 세 속성을 모두 토큰 참조로 작성합니다. 굵기와 다른 속성은 조합에 넣을 수 없습니다.

```yaml
tokens:
  font.size.base: { type: fontSize, value: 16 }
  font.lineHeight.base: { type: lineHeight, value: 22 }
  font.letterSpacing.normal: { type: letterSpacing, value: 0 }
  article.size: { type: fontSize, value: $tokens.font.size.base }

typography:
  body:
    fontSize: $tokens.font.size.base
    lineHeight: $tokens.font.lineHeight.base
    letterSpacing: $tokens.font.letterSpacing.normal
```

| 조합      | 글자 크기 | 줄 높이 | 자간 |
| --------- | --------: | ------: | ---: |
| `caption` |        12 |      16 |    0 |
| `body`    |        16 |      22 |    0 |
| `label`   |        14 |      20 |    0 |
| `heading` |        20 |      28 | -0.4 |

### 컴포넌트 사양에서 적용

컴파일러가 `$typography.*`를 세 속성으로 펼칩니다. 같은 선언의 개별 속성이 YAML 작성 순서와 관계없이 우선합니다. 이 규칙은 기본 스타일과 각 변형 및 상태에 따로 적용됩니다.

```yaml
# Text 요소의 기본 스타일
styles:
  typography: $typography.body
  letterSpacing: $tokens.font.letterSpacing.tight
  fontWeight: $tokens.font.weight.semibold
```

위 텍스트는 크기 16, 줄 높이 22, 자간 -0.4, 굵기 600입니다. 예를 들어 `states.pressed.label`에 `typography: $typography.label`을 지정하면 누르는 동안 크기 14, 줄 높이 20, 자간 0이 적용되고 굵기는 600으로 유지됩니다. 텍스트를 표시하는 요소에만 이러한 스타일을 지정할 수 있습니다.

일부 속성만 필요하면 개별 토큰을 사용하세요. [Button](../specs/components/button.yaml)은 크기와 줄 높이만 지정하고, [BottomSheet](../specs/components/bottom-sheet.yaml) 제목은 크기 19와 굵기 700을 지정해 줄 높이를 기기 기본값에 맡깁니다. 웹 CSS에서는 `var(--sui-font-size-base)`, `var(--sui-font-lineHeight-base)`, `var(--sui-font-letterSpacing-tight)`처럼 참조합니다.

### 앱에서 조합 사용

`ThemeProvider` 하위에서 `useTheme().typography`를 읽으세요. 세 패키지는 사양의 이름을 키로 갖는 읽기 전용 `ThemeTypography`와 각 조합의 타입 `TypographyStyle`을 내보냅니다. React 웹에서는 줄 높이에만 `px`가 붙습니다. Vue에서는 `:style`에 바로 쓸 수 있도록 세 길이 모두 `px`가 붙습니다. 네이티브에서는 세 값 모두 숫자입니다.

[Vue 예제](vue.md#headingvue)처럼 `const { typography, tokens } = useTheme()`로 꺼낸 뒤 템플릿에서 사용합니다.

```vue
<h2 :style="[typography.heading, { fontWeight: tokens['font.weight.bold'] }]">주문 내역</h2>
```

```tsx
import { useTheme } from '@spec-ui/react'

function ReactTitle() {
  const { typography, tokens } = useTheme()
  return (
    <h2 style={{ ...typography.heading, fontWeight: tokens['font.weight.bold'] }}>주문 내역</h2>
  )
}
```

```tsx
import { Text, useTheme } from '@spec-ui/react-native'

function NativeTitle() {
  const { typography, tokens } = useTheme()
  return (
    <Text style={[typography.heading, { fontWeight: tokens['font.weight.bold'] }]}>주문 내역</Text>
  )
}
```

네이티브 예제에서는 `ThemeProvider.fonts.bold`가 등록돼 있으면 해당 폰트를 사용합니다. [Tailwind 조합 클래스](tailwind.md#타이포그래피-조합)로도 같은 스타일을 적용할 수 있습니다.

## 글자 굵기 토큰

`fontWeight` 토큰은 단위 없는 숫자 400, 500, 600, 700 또는 같은 타입의 토큰 참조를 받습니다. [기본 토큰](../specs/tokens/base.yaml)은 네 가지 굵기와 두 가지 용도별 별칭을 제공합니다.

```yaml
tokens:
  font.weight.regular: { type: fontWeight, value: 400 }
  font.weight.medium: { type: fontWeight, value: 500 }
  font.weight.semibold: { type: fontWeight, value: 600 }
  font.weight.bold: { type: fontWeight, value: 700 }
  heading.weight: { type: fontWeight, value: $tokens.font.weight.bold }
  action.labelWeight: { type: fontWeight, value: $tokens.font.weight.semibold }
```

컴포넌트의 `styles.fontWeight`에는 토큰 참조만 허용합니다. 아래처럼 레이블에 별칭을 지정하면 `action.labelWeight`의 참조를 바꿔 해당 별칭을 사용하는 모든 레이블의 굵기를 조절할 수 있습니다.

```yaml
- type: Text
  id: label
  content: $props.label
  styles:
    fontSize: $tokens.font.size.base
    lineHeight: $tokens.font.lineHeight.base
    fontWeight: $tokens.action.labelWeight
```

- `Text`, `SheetTrigger`, `SheetTitle`, `SheetClose`, `PreviewTrigger`, `Content`에 지정합니다. 예를 들어 버튼의 글자 굵기는 `Action` 안의 `Text`에 둡니다.
- 일반 컨트롤은 기본 스타일, 선언 순서의 `variants`, `pressed` 또는 `checked`, `disabled` 순서로 굵기를 결정합니다. [사양 예제](../README.md#새-컴포넌트-만들기)에서 상태별 설정을 확인하세요.
- 웹은 `font-weight: var(--sui-font-weight-semibold)`처럼 표시합니다. 굵기를 생략한 Button과 HoverCard는 기존 CSS 상속을 유지합니다.
- 네이티브는 최종 숫자에 맞춰 [앱 폰트](#react-native-앱-폰트)를 선택합니다. 굵기를 생략한 일반 텍스트는 400을 사용합니다. 기존 시트 사양에 굵기가 없어도 제목 700, 열기·닫기 600, 본문 400을 유지합니다.

굵기를 참조하는 사양을 기존 단일 테마에 추가할 때는 해당 토큰도 `light.yaml`에 정의하세요. `pnpm spec validate`로 참조와 타입을 확인한 뒤 `pnpm build`로 패키지를 다시 생성합니다.

## 앱에서 선택

React 웹에서는 `@spec-ui/react`와 `@spec-ui/react/styles.css`를 가져옵니다. Vue에서는 `@spec-ui/vue`와 `@spec-ui/vue/styles.css`를 사용합니다. React Native에서는 같은 이름의 컴포넌트와 훅을 `@spec-ui/react-native`에서 가져옵니다. `useTheme()`는 `ThemeProvider` 안에서 호출하세요. 기존 컴포넌트는 Provider 없이도 사용할 수 있습니다.

```tsx
import { Button, ThemeProvider, useTheme } from '@spec-ui/react'
import '@spec-ui/react/styles.css'

function ThemeSettings() {
  const { availableThemes, resolvedTheme, setMode } = useTheme()
  if (!availableThemes.includes('dark')) return null
  const dark = resolvedTheme === 'dark'
  return (
    <Button
      label={dark ? '라이트로 전환' : '다크로 전환'}
      onPress={() => setMode(dark ? 'light' : 'dark')}
    />
  )
}

export function App() {
  return (
    <ThemeProvider defaultMode="system">
      <ThemeSettings />
    </ThemeProvider>
  )
}
```

| 요청한 `mode`     | 운영체제 설정         | 두 테마를 제공할 때 `resolvedTheme` | 라이트 전용 |
| ----------------- | --------------------- | ----------------------------------- | ----------- |
| 생략 또는 `light` | 모두                  | `light`                             | `light`     |
| `dark`            | 모두                  | `dark`                              | `light`     |
| `system`          | 다크                  | `dark`                              | `light`     |
| `system`          | 라이트 또는 확인 불가 | `light`                             | `light`     |

`useTheme()`의 반환 타입은 `ThemeContextValue`입니다. `mode`는 요청한 `ThemeMode`를 유지하고, `tokens`는 실제 `resolvedTheme`에 해당하는 `ThemeTokens`를 제공합니다. 예를 들어 `tokens['action.primary']`로 현재 색상을 읽습니다. `availableThemes`에는 `'light'`와 빌드에 포함된 경우에만 `'dark'`가 들어갑니다. `system`은 선택 방식이므로 이 목록에 없습니다.

Vue에서 `mode`, `resolvedTheme`, `tokens`는 읽기 전용 ref입니다. 구조 분해한 뒤 스크립트에서 `tokens.value['action.primary']`, 템플릿에서 `tokens['action.primary']`로 읽습니다. `availableThemes`와 `typography`는 `.value` 없이 사용합니다.

- **비제어 방식**에서는 `defaultMode`로 초기값을 지정하고 `setMode`로 전환합니다. 기본값은 `light`입니다.
- **제어 방식**에서는 Vue의 `<ThemeProvider v-model:mode="mode">` 또는 아래 React 예제처럼 `mode`를 전달합니다. `setMode`가 Vue의 `update:mode` 이벤트나 React의 `onModeChange` 콜백으로 변경을 요청하고 앱이 `mode`를 갱신할 때 적용됩니다. 운영체제 설정 변경은 요청 모드를 바꾸지 않습니다.
- **중첩**할 때는 가장 가까운 Provider가 해당 영역을 제어합니다. 테마를 `key`로 사용하면 하위 컴포넌트가 다시 마운트되므로 상태와 포커스를 유지하려면 `mode`만 변경합니다.
- **선택값 저장**은 앱에서 처리합니다. 사용자가 `system`을 선택했다면 `resolvedTheme` 대신 `mode`를 저장하세요.

```tsx
const [mode, setMode] = useState<ThemeMode>('system')
return (
  <ThemeProvider mode={mode} onModeChange={setMode}>
    <ThemeSettings />
    <ThemeProvider mode="light">
      <Button label="항상 라이트" />
    </ThemeProvider>
  </ThemeProvider>
)
```

## 플랫폼 동작

웹 Provider는 `display: contents`인 `div`에 요청한 `data-theme`를 씁니다. 전역 스타일만 바꾸려면 `<html data-theme="dark">`처럼 직접 지정해도 됩니다. DOM 속성은 CSS 변수에 적용되며 React Context나 Vue의 `useTheme()` 반환값을 갱신하지 않습니다. 중첩 영역에서는 안쪽 속성이 우선합니다.

`system`에서는 CSS 미디어 쿼리가 첫 화면을 결정합니다. 서버와 hydration의 첫 렌더링에서 훅은 라이트를 반환하고 이후 `matchMedia`를 구독합니다. 첫 화면부터 배경색을 맞추려면 웹에서 `background: var(--sui-surface-canvas)`처럼 CSS 변수를 사용하세요.

네이티브는 `useColorScheme`을 구독하고 현재 테마의 `StyleSheet`와 전경색을 선택합니다. Expo 앱에서 시스템 모드를 사용하려면 `npx expo install expo-system-ui`를 실행하고 `app.json`의 `expo.userInterfaceStyle`을 `"automatic"`으로 설정한 뒤 네이티브 앱을 다시 빌드합니다.

일반 요소에는 [Tailwind 가이드](tailwind.md)를 참고하세요. 웹의 `v3-web`과 `v4.css`는 같은 `data-theme`를 따릅니다. NativeWind v2에서는 정적 `v3` 프리셋과 `dark:bg-sui-dark-action-primary` 같은 클래스를 사용합니다.

## React Native 앱 폰트

`@spec-ui/react-native`의 `ThemeProvider`는 선택 속성 `fonts`로 앱에 등록된 폰트 이름을 받습니다. 폰트 파일과 라이선스, 등록과 로딩은 제품 앱에서 관리합니다. 제품별로 Spec UI를 다시 빌드할 필요가 없습니다.

| `ThemeFonts` 키 | 시스템 기본 굵기 | 적용 위치                                                     |
| --------------- | ---------------- | ------------------------------------------------------------- |
| `regular`       | 400              | Button 레이블, 공통 Text 요소, BottomSheet의 문자열·숫자 본문 |
| `medium`        | 500              | 사양에서 500으로 지정한 텍스트                                |
| `semibold`      | 600              | BottomSheet 열기·닫기 버튼                                    |
| `bold`          | 700              | BottomSheet 제목                                              |

각 키에는 **해당 굵기까지 구분하는 등록 이름**을 넣으세요. 예를 들어 `bold`에 `Pretendard-Bold`를 전달하면 내부 Text에는 `fontFamily`만 지정합니다. 같은 패밀리 이름을 네 키에 반복해도 Spec UI가 별도로 `fontWeight`를 지정하지 않습니다.

**빠진 굵기는 시스템 폰트와 원래 굵기를 유지합니다.** 앱 최상위에서 `regular`만 설정하면 제목은 시스템 700, 시트 버튼은 시스템 600으로 표시됩니다. 폰트 설정이 전혀 없으면 기존 스타일을 유지합니다. 시트 본문에서도 `react-native`의 `Text`는 앱 스타일을 따르고 `@spec-ui/react-native`의 `Text`는 Provider 설정을 사용합니다.

### Text의 폰트 선택

```tsx
import { Text, ThemeProvider, type TextProps } from '@spec-ui/react-native'

const amount: TextProps = { selectable: true, numberOfLines: 1 }

export function Total() {
  return (
    <ThemeProvider fonts={{ regular: 'Pretendard-Regular', semibold: 'Pretendard-SemiBold' }}>
      <Text {...amount} style={{ fontWeight: 600 }}>
        합계 <Text style={{ color: '#007765' }}>12,000원</Text>
        <Text style={{ fontWeight: '700' }}> (세금 포함)</Text>
      </Text>
    </ThemeProvider>
  )
}
```

“합계”는 `semibold`를 사용합니다. 금액에는 색상만 지정했으므로 같은 폰트를 상속합니다. “(세금 포함)”은 굵기를 다시 지정했고 `bold`가 등록되지 않아 시스템 폰트 700으로 표시됩니다.

- 최상위 Text에서 굵기를 생략하면 `regular`를 사용합니다. 글자 크기, 줄 높이, 색상은 React Native의 기본 동작을 따릅니다.
- 숫자와 문자열 굵기를 모두 받습니다. `normal`은 400, `bold`는 700에 대응합니다. 네 가지 지원 값 밖의 굵기는 원래 값을 유지합니다.
- [NativeWind 클래스](tailwind.md#spec-ui-text와-nativewind-v2)와 `style`을 합친 결과에 `fontFamily`가 있으면 앱이 지정한 폰트와 굵기를 보존합니다. 등록 폰트를 선택한 경우에만 `fontWeight`를 제거합니다.
- 중첩된 Spec UI Text는 굵기와 폰트를 생략하면 상위 텍스트를 상속합니다. 굵기를 지정하면 가장 가까운 Provider의 등록 목록에서 다시 선택합니다.
- `TextProps`는 React Native의 텍스트 속성과 `ref`를 지원합니다. `onPress`, `accessibilityLabel`, `selectable` 등은 그대로 전달됩니다.

Expo 플레이그라운드의 **Text · Typography** 카드에서 `regular` 스위치를 전환하면 기기 내장 고정폭 폰트와 시스템 폰트의 차이를 확인할 수 있습니다.

### Expo에서 등록하기

앱이 이미 폰트를 로드한다면 기존 이름을 재사용하세요. 처음 등록할 때는 제품 앱에서 `npx expo install expo-font`를 실행합니다. 아래 예제의 파일 경로는 앱에 맞게 변경하세요. [Expo 폰트 가이드](https://docs.expo.dev/develop/user-interface/fonts/)에서 빌드 시 폰트를 포함하는 방법도 확인할 수 있습니다.

```tsx
import { useFonts } from 'expo-font'
import { Button, ThemeProvider, type ThemeFonts } from '@spec-ui/react-native'

const fonts: ThemeFonts = {
  regular: 'Pretendard-Regular',
  medium: 'Pretendard-Medium',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
}

export default function App() {
  const [loaded, error] = useFonts({
    'Pretendard-Regular': require('./assets/fonts/Pretendard-Regular.otf'),
    'Pretendard-Medium': require('./assets/fonts/Pretendard-Medium.otf'),
    'Pretendard-SemiBold': require('./assets/fonts/Pretendard-SemiBold.otf'),
    'Pretendard-Bold': require('./assets/fonts/Pretendard-Bold.otf'),
  })
  if (!loaded && !error) return null

  return (
    <ThemeProvider defaultMode="system" fonts={loaded ? fonts : undefined}>
      <Button label="저장" />
    </ThemeProvider>
  )
}
```

이 예제는 폰트 로딩에 실패하면 기본 스타일로 렌더링합니다. Spec UI는 전달받은 이름의 등록 여부를 검사하지 않으므로 로딩 성공 여부는 앱에서 확인하세요.

### 일반 React Native 앱에서 등록하기

- **iOS**에서는 Xcode 앱 타깃에 폰트 파일을 포함하고 `Info.plist`의 `UIAppFonts` 배열에 확장자를 포함한 파일명을 등록하세요. [Apple의 앱 폰트 등록 안내](https://developer.apple.com/documentation/uikit/adding-a-custom-font-to-your-app)에 따라 실제 폰트 이름을 확인하세요.
- **Android**에서는 [기존 React Native 프로젝트의 폰트 등록 방법](https://docs.expo.dev/develop/user-interface/fonts/)에 따라 `android/app/src/main/assets/fonts/`에 굵기별 파일을 넣습니다. 예를 들어 `Pretendard-Bold.ttf`의 등록 이름은 `Pretendard-Bold`입니다.

파일을 추가한 뒤 앱을 다시 빌드하고 각 플랫폼에서 `<Text style={{ fontFamily: 'Pretendard-Bold' }}>제목</Text>`로 확인한 이름을 전달하세요. 이름이 다르면 앱에서 `Platform.select`로 선택할 수 있습니다.

### 중첩과 변경

안쪽 Provider는 지정한 굵기만 재정의합니다. 아래 시트는 제목에 SUIT-Bold, 본문에 상위 Provider의 Pretendard-Regular, 열기·닫기 버튼에 시스템 600을 사용합니다.

```tsx
<ThemeProvider fonts={{ regular: 'Pretendard-Regular', bold: 'Pretendard-Bold' }}>
  <ThemeProvider fonts={{ bold: 'SUIT-Bold' }}>
    <BottomSheet title="설정" triggerLabel="열기">
      설정을 변경하세요.
    </BottomSheet>
  </ThemeProvider>
</ThemeProvider>
```

실행 중에는 Provider의 `key`를 유지하고 `fonts`만 변경하세요. 재정의를 제거하면 상위 설정으로 돌아가며, 상위에도 해당 굵기가 없으면 시스템 폰트를 사용합니다. 색상 모드 전환은 폰트 설정에 영향을 주지 않습니다.

## 생성과 검증

```sh
pnpm spec validate
pnpm build
pnpm spec check
pnpm test
pnpm verify:packages
pnpm verify:light
```

`pnpm spec generate`는 소스를 생성하고 `pnpm build`는 생성과 패키지 빌드를 함께 수행합니다. `generated/tokens.json`은 라이트 값, `generated/themes.json`은 제공한 테마별 값입니다. `generated/typography.json`에는 세 속성을 숫자로 해석한 조합이 담깁니다. `pnpm spec watch`는 다크 파일의 추가, 수정, 삭제를 감지합니다.

`pnpm verify:light`는 임시 복사본에서 다크 사양을 제외하고 회귀 테스트, React 웹·Vue·Expo 예제 빌드, 네 패키지의 독립 설치와 소비 앱 빌드를 수행합니다. 실제 배포용 파일은 원하는 사양으로 `pnpm pack:ui`를 실행해 만드세요.

[프로젝트 사용법](../README.md) · [생성 및 실행 구조](architecture.md)
