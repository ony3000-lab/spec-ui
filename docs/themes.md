# 테마 작성과 전환

기본값은 라이트입니다. 앱이 `dark`나 `system`을 요청해도 `specs/tokens/dark.yaml`이 없으면 같은 코드로 라이트를 표시합니다. 다크 사양을 추가하거나 제거한 뒤에는 패키지를 다시 빌드하세요.

## 사양 작성

[토큰 디렉토리](../specs/tokens)의 파일명과 `name`을 일치시킵니다. [테마 스키마](../specs/schemas/theme.json)는 각 파일의 구조를 검사하고 컴파일러가 병합한 결과를 검증합니다.

| 파일         | 필수 여부 | 작성할 내용                                                      |
| ------------ | --------- | ---------------------------------------------------------------- |
| `base.yaml`  | 선택      | 공통 색상, 별칭, 모든 치수와 투명도                              |
| `light.yaml` | 필수      | 라이트 색상. 공통 파일을 생략하면 치수와 투명도도 여기에 둡니다. |
| `dark.yaml`  | 선택      | 다크 색상. 병합 후 라이트와 토큰 이름 및 타입이 같아야 합니다.   |

기존 `light.yaml` 단일 구성은 그대로 사용할 수 있습니다. 이 구성에 다크 파일만 추가하면 라이트의 치수와 투명도를 공유하며 모든 색상을 다크에도 선언해야 합니다. 두 테마에 같은 색상이나 참조가 많다면 `base.yaml`로 옮기세요.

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

## 앱에서 선택

React 웹에서는 `@spec-ui/react`와 `@spec-ui/react/styles.css`를 가져옵니다. React Native에서는 같은 이름의 컴포넌트와 훅을 `@spec-ui/react-native`에서 가져옵니다. 두 플랫폼 모두 `useTheme()`는 `ThemeProvider` 안에서 호출하세요. 기존 컴포넌트는 Provider 없이도 사용할 수 있습니다.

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

- **비제어 방식**에서는 `defaultMode`로 초기값을 지정하고 `setMode`로 전환합니다. 기본값은 `light`입니다.
- **제어 방식**에서는 아래처럼 `mode`를 전달합니다. `setMode`가 `onModeChange`에 새 모드를 요청하고 앱이 `mode`를 갱신할 때 적용됩니다. 운영체제 설정 변경은 요청 모드를 바꾸지 않습니다.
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

웹 Provider는 `display: contents`인 `div`에 요청한 `data-theme`를 씁니다. 전역 스타일만 바꾸려면 `<html data-theme="dark">`처럼 직접 지정해도 됩니다. DOM 속성은 CSS 변수에 적용되며 React Context 값을 갱신하지 않습니다. 중첩 영역에서는 안쪽 속성이 우선합니다.

`system`에서는 CSS 미디어 쿼리가 첫 화면을 결정합니다. 서버와 hydration의 첫 렌더링에서 훅은 라이트를 반환하고 이후 `matchMedia`를 구독합니다. 첫 화면부터 배경색을 맞추려면 웹에서 `background: var(--sui-surface-canvas)`처럼 CSS 변수를 사용하세요.

네이티브는 `useColorScheme`을 구독하고 현재 테마의 `StyleSheet`와 전경색을 선택합니다. Expo 앱에서 시스템 모드를 사용하려면 `npx expo install expo-system-ui`를 실행하고 `app.json`의 `expo.userInterfaceStyle`을 `"automatic"`으로 설정한 뒤 네이티브 앱을 다시 빌드합니다.

일반 요소에는 [Tailwind 가이드](tailwind.md)를 참고하세요. 웹의 `v3-web`과 `v4.css`는 같은 `data-theme`를 따릅니다. NativeWind v2에서는 정적 `v3` 프리셋과 `dark:bg-sui-dark-action-primary` 같은 클래스를 사용합니다.

## 생성과 검증

```sh
pnpm spec validate
pnpm build
pnpm spec check
pnpm test
pnpm verify:packages
pnpm verify:light
```

`pnpm spec generate`는 소스를 생성하고 `pnpm build`는 생성과 패키지 빌드를 함께 수행합니다. `generated/tokens.json`은 라이트 값, `generated/themes.json`은 제공한 테마별 값입니다. `pnpm spec watch`는 다크 파일의 추가, 수정, 삭제를 감지합니다.

`pnpm verify:light`는 임시 복사본에서 다크 사양을 제외하고 회귀 테스트, 웹·Expo 예제 빌드, 세 패키지의 독립 설치와 소비 앱 빌드를 수행합니다. 실제 배포용 파일은 원하는 사양으로 `pnpm pack:ui`를 실행해 만드세요.

[프로젝트 사용법](../README.md) · [생성 및 실행 구조](architecture.md)
