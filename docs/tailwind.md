# Tailwind CSS에서 Spec UI 토큰 사용하기

`@spec-ui/tailwind`를 앱의 Tailwind 설정에 한 번 추가하면 `bg-sui-action-primary`, `p-sui-md` 같은 클래스를 일반 요소에 사용할 수 있습니다. 이 패키지는 React, Vue, React Native 컴포넌트 패키지에 의존하지 않습니다.

## 설치

저장소 루트에서 `pnpm pack:ui`를 실행하고 `dist/spec-ui-tailwind-0.1.0.tgz`를 앱 폴더에 복사합니다. 이미 설치 파일을 받았다면 앱에서 다음 명령만 실행합니다.

```sh
pnpm add -D ./spec-ui-tailwind-0.1.0.tgz
```

앱의 기존 Tailwind 빌드 환경을 유지합니다. 아래 표에서 해당하는 설정 한 가지만 적용하세요.

| 환경                         | 추가할 설정                         | 검증 버전                             |
| ---------------------------- | ----------------------------------- | ------------------------------------- |
| React·Vue 웹 + Tailwind v3   | `@spec-ui/tailwind/v3-web` 프리셋   | Tailwind CSS 3.4.17                   |
| React·Vue 웹 + Tailwind v4   | `@spec-ui/tailwind/v4.css` 가져오기 | Tailwind CSS 4.1.18, 기존 4.1.12      |
| React Native + NativeWind v2 | `@spec-ui/tailwind/v3` 프리셋       | NativeWind 2.0.11, Tailwind CSS 3.3.2 |

### Tailwind CSS v3

기존 `tailwind.config.js`의 `presets` 배열에 추가합니다. 프로젝트가 ES 모듈 형식이면 아래 CommonJS 예제는 `tailwind.config.cjs`에서 사용할 수 있습니다.

```js
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,vue}'],
  presets: [require('@spec-ui/tailwind/v3-web')],
}
```

`v3-web`은 `@tailwind base;`에서 색상별 RGB 변수를 선언합니다. `bg-sui-action-primary/50`처럼 불투명도를 함께 지정할 수 있습니다. 기존 `@spec-ui/tailwind/v3`는 색상을 고정해야 하는 앱에서도 계속 사용할 수 있습니다.

두 v3 프리셋 모두 `addComponents`로 타이포그래피 조합을 등록합니다. 웹 CSS 진입점에 `@tailwind components;`를 포함하고 개별 유틸리티를 그 다음에 배치하세요.

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

프리셋은 [`theme.extend` 병합 규칙](https://v3.tailwindcss.com/docs/presets)을 사용합니다. 앱에서 사용하는 다른 프리셋, `content`, `theme.extend`, `plugins`는 그대로 유지하세요. `sui-`는 추가한 테마 값의 이름에만 붙습니다. Tailwind 전체의 `prefix` 설정은 바뀌지 않습니다.

### Tailwind CSS v4

앱의 전역 CSS에서 기존 Tailwind 가져오기 다음에 한 줄을 추가합니다.

```css
@import 'tailwindcss';
@import '@spec-ui/tailwind/v4.css';
```

공유 CSS의 [`@theme inline` 선언](https://tailwindcss.com/docs/theme#sharing-across-projects)이 기본 테마에 변수를 추가합니다. 예를 들어 `--color-sui-action-primary`에서 `bg-sui-action-primary`와 `text-sui-action-primary`를 사용할 수 있습니다.

`v3-web`과 `v4.css` 모두 같은 클래스로 색상을 전환합니다. 아래 예제의 `system`을 `light`나 `dark`로 바꾸거나, `html` 또는 상위 요소에서 지정하세요. `@spec-ui/react`와 `@spec-ui/vue`의 [ThemeProvider](themes.md)도 이 속성을 설정합니다.

```html
<section data-theme="system" class="bg-sui-surface-canvas text-sui-content-default">
  <p>운영체제 설정을 따릅니다.</p>
  <div data-theme="light" class="bg-sui-surface-raised text-sui-content-default">
    이 영역은 라이트입니다.
  </div>
</section>
```

다크 사양이 빠진 빌드에서는 세 모드가 모두 라이트로 보입니다. 다크 전용 미디어 쿼리도 생성하지 않습니다.

### NativeWind v2

기존 `nativewind/babel` 플러그인을 유지하고 앱의 `tailwind.config.js`에 v3 프리셋을 추가하세요. `content`에는 클래스가 작성된 실제 파일 경로가 포함되어야 합니다.

```js
module.exports = {
  content: ['./App.{js,jsx,ts,tsx}', './src/**/*.{js,ts,jsx,tsx}'],
  presets: [require('@spec-ui/tailwind/v3')],
}
```

NativeWind v2는 Babel 변환 때 색상값을 확정합니다. `dark:` 조건에 `sui-dark-` 색상을 명시하세요. 치수·투명도·타이포그래피·글자 굵기는 두 모드가 공유합니다.

```tsx
<View className="bg-sui-surface-canvas p-sui-md dark:bg-sui-dark-surface-canvas">
  <Text className="text-sui-content-default dark:text-sui-dark-content-default">저장</Text>
</View>
```

`dark.yaml`이 없어도 `sui-dark-` 이름은 유지되고 라이트 값으로 연결됩니다. `dark:`는 NativeWind의 색상 설정을 따릅니다. 앱에서 직접 모드를 고르는 경우 아래 컴포넌트를 최상위 `ThemeProvider` 안에 한 번 렌더링하면 NativeWind도 실제 적용된 테마를 따릅니다. 이 설정은 앱 전체에 영향을 주므로 중첩된 각 영역에 두지 마세요.

```tsx
import { useEffect } from 'react'
import { useColorScheme } from 'nativewind'
import { useTheme } from '@spec-ui/react-native'

function NativeWindTheme() {
  const { resolvedTheme } = useTheme()
  const { setColorScheme } = useColorScheme()
  useEffect(() => {
    setColorScheme(resolvedTheme)
  }, [resolvedTheme, setColorScheme])
  return null
}
```

`Use process(css).then(cb)` 오류가 발생하면 `pnpm list nativewind tailwindcss`로 설치 버전을 확인하세요. [NativeWind v2의 호환성 이슈](https://github.com/nativewind/nativewind/issues/498)를 고려해 이 저장소의 네이티브 테스트는 Tailwind CSS 3.3.2를 사용합니다.

## 같은 클래스 사용하기

React 웹에서는 일반 HTML 요소에 `className`을, [Vue](vue.md) 템플릿에서는 `class`를 사용합니다. Tailwind v3의 `content`에는 `.vue` 파일을 포함하세요.

```vue
<div class="rounded-sui-md bg-sui-action-primary p-sui-md">
  <span class="typo-sui-body text-sui-action-label">저장</span>
</div>
```

React에서도 같은 클래스를 사용합니다.

```tsx
<div className="rounded-sui-md bg-sui-action-primary p-sui-md">
  <span className="text-sui-base leading-sui-base text-sui-action-label">저장</span>
</div>
```

React Native에서 라이트 색상을 고정하는 예제입니다. NativeWind가 처리하는 `View`와 `Text`에 적용합니다.

```tsx
<View className="rounded-sui-md bg-sui-action-primary p-sui-md">
  <Text className="text-sui-base leading-sui-base text-sui-action-label">저장</Text>
</View>
```

기본 테마에서 위 예제는 배경색 `#007765`, 안쪽 여백 16, 모서리 반경 10, 글자 크기 16, 줄 높이 22를 사용합니다. 컴포넌트 패키지를 함께 설치해도 `@spec-ui/react/styles.css` 또는 `@spec-ui/vue/styles.css`는 별도로 가져옵니다. `@spec-ui/react-native`의 컴포넌트는 기존 `style`을 지원합니다. `Text`에서 `className`을 사용하려면 [Babel 설정](#spec-ui-text와-nativewind-v2)을 추가하세요.

### 타이포그래피 조합

`typo-sui-caption`, `typo-sui-body`, `typo-sui-label`, `typo-sui-heading`은 [용도별 조합](themes.md#타이포그래피-토큰)의 글자 크기·줄 높이·자간만 설정합니다. 굵기는 `font-sui-*`로 따로 선택합니다. v4에서는 가져온 CSS의 `@utility`가 이 조합을 제공합니다.

```tsx
<Text className="typo-sui-heading font-sui-bold">주문 내역</Text>
<Text className="typo-sui-body font-sui-regular">주문 정보를 확인하세요.</Text>
<Text className="typo-sui-body tracking-sui-tight font-sui-semibold">결제 금액</Text>
```

**NativeWind v2에서는 재정의할 클래스를 조합 뒤에 작성하세요.** 클래스 순서대로 스타일을 병합하므로 마지막 예제의 자간은 -0.4가 됩니다. [Spec UI Text](#spec-ui-text와-nativewind-v2)는 최종 굵기 600에 등록된 폰트를 선택합니다. 웹에서는 같은 클래스 이름을 `<p>`나 `<span>`에 적용할 수 있습니다.

조합 없이 `text-sui-base leading-sui-base tracking-sui-normal`을 사용하면 `typo-sui-body`와 동일한 세 값을 지정합니다. 크기와 줄 높이에는 `xs`, `sm`, `base`, `lg`, `xl`이 있고, 자간에는 `tight`, `normal`, `wide`가 있습니다.

### 글자 굵기

v3, v3-web, v4에서 아래 클래스를 사용할 수 있습니다. `font-semibold` 등 Tailwind 기본 클래스도 유지됩니다.

| 토큰                   | 유틸리티                       | 기본값 |
| ---------------------- | ------------------------------ | ------ |
| `font.weight.regular`  | `font-sui-regular`             | 400    |
| `font.weight.medium`   | `font-sui-medium`              | 500    |
| `font.weight.semibold` | `font-sui-semibold`            | 600    |
| `font.weight.bold`     | `font-sui-bold`                | 700    |
| `heading.weight`       | `font-sui-heading-weight`      | 700    |
| `action.labelWeight`   | `font-sui-action-label-weight` | 600    |

```tsx
<Text className="text-sui-base font-sui-action-label-weight">저장</Text>
```

위 클래스는 [별칭 토큰](themes.md#글자-굵기-토큰)에서 굵기를 가져옵니다. 예를 들어 `action.labelWeight`의 참조를 `$tokens.font.weight.medium`으로 바꾸고 패키지와 앱을 다시 빌드하면 같은 클래스로 500을 적용합니다.

### Spec UI Text와 NativeWind v2

`react-native`의 `Text`에 `font-sui-semibold`를 지정하면 NativeWind가 `fontWeight: '600'`을 전달합니다. [제품 앱에서 등록한 폰트](themes.md#react-native-앱-폰트)를 자동으로 선택하려면 [네이티브 패키지](../README.md#react-native)도 설치하고 `Text`를 `@spec-ui/react-native`에서 가져오세요.

**설치한 패키지**의 경우 NativeWind 2.0.11은 기본 설정에서 이 경로의 JSX를 변환하지 않습니다. 기존 `babel.config.js`의 `plugins` 배열에서 `nativewind/babel` 항목을 아래처럼 갱신하세요. 별도의 허용 목록을 사용한다면 그 목록에 `@spec-ui/react-native`만 추가하세요.

```js
// babel.config.js (Expo 예제)
module.exports = {
  presets: ['babel-preset-expo'],
  plugins: [['nativewind/babel', { allowModuleTransform: ['*', '@spec-ui/react-native'] }]],
}
```

**워크스페이스에서 직접 연결한 패키지**의 진입 파일이 `node_modules` 밖에 있으면 NativeWind v2는 이를 로컬 소스로 처리합니다. 패키지를 먼저 빌드한 다음 앱의 기존 `content` 목록에 `require.resolve('@spec-ui/react-native')`를 추가하세요.

```js
// tailwind.config.js
module.exports = {
  content: [
    './App.{js,jsx,ts,tsx}',
    './src/**/*.{js,ts,jsx,tsx}',
    require.resolve('@spec-ui/react-native'),
  ],
  presets: [require('@spec-ui/tailwind/v3')],
}
```

```tsx
import { Text, ThemeProvider } from '@spec-ui/react-native'

export function SaveLabel() {
  return (
    <ThemeProvider fonts={{ semibold: 'Pretendard-SemiBold', bold: 'Pretendard-Bold' }}>
      <Text className="text-sui-base font-sui-semibold">저장하기</Text>
      <Text className="font-sui-semibold" style={{ fontWeight: 700 }}>
        변경 사항 저장
      </Text>
    </ThemeProvider>
  )
}
```

첫 문구는 `semibold`, 두 번째 문구는 인라인 스타일이 우선하여 `bold`를 사용합니다. `font-semibold`이나 `font-sui-action-label-weight`도 최종 굵기가 600이면 동일한 폰트를 선택합니다. 클래스 또는 인라인 스타일에서 `fontFamily`를 직접 지정하면 그 폰트와 굵기를 유지합니다.

Spec UI의 `TextProps`에는 `className`이 포함됩니다. 일반 React Native 요소에서도 `className`을 사용하고 `tsconfig.json`의 `compilerOptions.types`를 직접 지정하는 앱은 기존 목록에 `nativewind/types`를 추가하세요.

`className`이 적용되지 않으면 해당 JSX 파일이 `content`에 포함되는지 확인하세요. 설정 변경 후 Expo에서는 `npx expo start --clear`로 Metro 캐시를 비우고 다시 시작할 수 있습니다. Spec UI는 클래스 이름을 직접 해석하지 않으며 NativeWind를 사용하지 않는 앱에서는 `style={{ fontWeight: 600 }}`으로 같은 폰트를 선택할 수 있습니다.

## 토큰 이름과 값

| 원본 예시                  | v3 `theme.extend` | v4 변수                            | 유틸리티 예시                   |
| -------------------------- | ----------------- | ---------------------------------- | ------------------------------- |
| `color.teal`               | `colors`          | `--color-sui-teal`                 | `bg-sui-teal`                   |
| `action.primary`           | `colors`          | `--color-sui-action-primary`       | `bg-sui-action-primary`         |
| `action.labelPressed`      | `colors`          | `--color-sui-action-label-pressed` | `text-sui-action-label-pressed` |
| `focus.ring`               | `colors`          | `--color-sui-focus-ring`           | `ring-sui-focus-ring`           |
| `icon.color.muted`         | `colors`          | `--color-sui-icon-color-muted`     | `text-sui-icon-color-muted`     |
| `spacing.sm`               | `spacing`         | `--spacing-sui-sm`                 | `gap-sui-sm`                    |
| `spacing.md`               | `spacing`         | `--spacing-sui-md`                 | `p-sui-md`                      |
| `radius.md`                | `borderRadius`    | `--radius-sui-md`                  | `rounded-sui-md`                |
| `radius.round`             | `borderRadius`    | `--radius-sui-round`               | `rounded-sui-round`             |
| `control.md`               | `spacing`         | `--spacing-sui-control-md`         | `h-sui-control-md`              |
| `switch.width`             | `spacing`         | `--spacing-sui-switch-width`       | `w-sui-switch-width`            |
| `font.size.base`           | `fontSize`        | `--text-sui-base`                  | `text-sui-base`                 |
| `font.letterSpacing.tight` | `letterSpacing`   | `--tracking-sui-tight`             | `tracking-sui-tight`            |
| `font.lineHeight.base`     | `lineHeight`      | `--leading-sui-base`               | `leading-sui-base`              |
| `font.weight.semibold`     | `fontWeight`      | `--font-weight-sui-semibold`       | `font-sui-semibold`             |
| `opacity.disabled`         | `opacity`         | `--opacity-sui-disabled`           | `opacity-sui-disabled`          |

- 토큰 경로의 점과 camelCase 단어 경계를 하이픈으로 바꾸고 소문자로 표기합니다. 해당 분류의 맨 앞에 있는 `color.`, `spacing.`, `radius.`, `opacity.`, `font.size.`, `font.lineHeight.`, `font.letterSpacing.`, `font.weight.`는 생략합니다.
- `font.size.sheetTitle`은 `text-sui-sheet-title`로 사용할 수 있습니다. 반경을 제외한 `dimension` 토큰은 `spacing`으로 매핑합니다. `control`과 `switch` 같은 경로는 이름에 남습니다.
- 정적 프리셋의 색상은 HEX, 웹 테마 색상은 CSS 변수, 치수와 크기·줄 높이·자간은 `px`, 투명도와 글자 굵기는 단위 없는 값으로 생성합니다. 별칭은 자신의 이름을 유지합니다. 라이트의 `color.teal`과 이를 참조하는 `action.primary`는 값이 같아도 서로 다른 클래스를 제공합니다.
- `action.labelPressed`와 `action.label.pressed`처럼 같은 클래스 이름을 만드는 토큰은 검증 단계에서 두 이름과 함께 오류를 표시합니다. 원본 토큰 이름을 구분하고 참조도 갱신하세요.
- 플랫폼에서 지원하는 스타일 속성에 맞는 클래스를 사용하세요. 예를 들어 `ring-sui-focus-ring`은 웹 포커스 표시용입니다.

## 토큰 변경과 검증

```mermaid
flowchart TD
    accTitle: 디자인 토큰과 Tailwind 설정의 생성 흐름
    accDescr: 네 생성기가 같은 테마를 사용합니다. Tailwind 패키지는 v3 프리셋과 v4 CSS를 각각 필요한 앱에 제공합니다.
    Tokens["Design Tokens<br/>YAML"] --> Compiler["Compiler"]
    Compiler --> IR["Light + optional Dark"]
    IR --> ReactGen["React Generator"]
    IR --> VueGen["Vue Generator"]
    IR --> NativeGen["React Native Generator"]
    IR --> TailwindGen["Tailwind Generator"]
    ReactGen --> ReactPackage["@spec-ui/react"]
    VueGen --> VuePackage["@spec-ui/vue"]
    NativeGen --> Native["@spec-ui/react-native"]
    subgraph Package["@spec-ui/tailwind"]
        Preset["v3 · 정적 팔레트"]
        WebPreset["v3-web · CSS 변수"]
        Theme["Tailwind v4 Theme CSS"]
    end
    TailwindGen --> Preset
    TailwindGen --> Theme
    TailwindGen --> WebPreset
    WebPreset --> WebAppsV3["React · Vue + Tailwind v3"]
    Preset --> NW["React Native + NativeWind v2"]
    Theme --> WebAppsV4["React · Vue + Tailwind v4"]
```

저장소의 [테마 작성 규칙](themes.md)에 따라 `specs/tokens`의 공통 토큰이나 팔레트를 수정한 후 실행합니다.

```sh
pnpm spec validate
pnpm spec generate --target tailwind
pnpm spec check --target tailwind
pnpm --filter @spec-ui/tailwind build
```

개발 중에는 `pnpm spec watch --target tailwind`로 설정 파일과 타입 선언을 자동 갱신합니다. `pnpm build`는 세 컴포넌트 패키지와 Tailwind 설정을 함께 갱신합니다. 값은 빌드 시점에 결정되므로 설치 파일을 사용하는 앱에는 새 패키지를 설치한 뒤 앱의 스타일 빌드를 다시 실행하세요.

`pnpm test`는 워크스페이스에서 Tailwind의 브라우저 계산 스타일과 NativeWind로 변환한 Text의 폰트 선택을 검증합니다. `pnpm verify:packages`는 같은 설치 파일을 다음 조합별로 별도 앱에 설치합니다.

- 웹은 Tailwind CSS와 `@tailwindcss/postcss` 4.1.18에 PostCSS 8.5.35를 사용합니다. 기존 4.1.12와 PostCSS 8.5.6 조합도 검사합니다. 두 환경에서 Tailwind CSS 3.4.17을 함께 설치하고 v3 프리셋의 타입 선언과 `v3`, `v3-web`, `v4.css`의 브라우저 계산 스타일을 확인합니다.
- NativeWind 2.0.11과 Tailwind CSS 3.3.2에서는 `@babel/core` 7.28.5와 7.29.21로 각각 Text 변환 결과와 iOS·Android 번들을 확인합니다. NativeWind를 설치하지 않은 Expo 앱도 빌드합니다.

이전 버전은 호환성 테스트에만 사용합니다. [의존성 보안 가이드](dependency-security.md)에서 Expo 앱의 잠금 파일에 남을 수 있는 권고와 선택 가능한 설정을 확인하세요.
