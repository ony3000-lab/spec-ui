# Tailwind CSS에서 Spec UI 토큰 사용하기

`@spec-ui/tailwind`를 앱의 Tailwind 설정에 한 번 추가하면 `bg-sui-action-primary`, `p-sui-md` 같은 클래스를 일반 요소에 사용할 수 있습니다. 이 패키지는 React와 React Native 컴포넌트 패키지에 의존하지 않습니다.

## 설치

저장소 루트에서 `pnpm pack:ui`를 실행하고 `dist/spec-ui-tailwind-0.1.0.tgz`를 앱 폴더에 복사합니다. 이미 설치 파일을 받았다면 앱에서 다음 명령만 실행합니다.

```sh
pnpm add -D ./spec-ui-tailwind-0.1.0.tgz
```

앱의 기존 Tailwind 빌드 환경을 유지합니다. 아래 표에서 해당하는 설정 한 가지만 적용하세요.

| 환경                         | 추가할 설정                         | 검증 버전                             |
| ---------------------------- | ----------------------------------- | ------------------------------------- |
| React 웹 + Tailwind v3       | `@spec-ui/tailwind/v3` 프리셋       | Tailwind CSS 3.4.17                   |
| React 웹 + Tailwind v4       | `@spec-ui/tailwind/v4.css` 가져오기 | Tailwind CSS 4.1.12                   |
| React Native + NativeWind v2 | `@spec-ui/tailwind/v3` 프리셋       | NativeWind 2.0.11, Tailwind CSS 3.3.2 |

### Tailwind CSS v3

기존 `tailwind.config.js`의 `presets` 배열에 추가합니다. 프로젝트가 ES 모듈 형식이면 아래 CommonJS 예제는 `tailwind.config.cjs`에서 사용할 수 있습니다.

```js
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  presets: [require('@spec-ui/tailwind/v3')],
}
```

프리셋은 [`theme.extend` 병합 규칙](https://v3.tailwindcss.com/docs/presets)을 사용합니다. 앱에서 사용하는 다른 프리셋, `content`, `theme.extend`, `plugins`는 그대로 유지하세요. `sui-`는 추가한 테마 값의 이름에만 붙습니다. Tailwind 전체의 `prefix` 설정은 바뀌지 않습니다.

### Tailwind CSS v4

앱의 전역 CSS에서 기존 Tailwind 가져오기 다음에 한 줄을 추가합니다.

```css
@import 'tailwindcss';
@import '@spec-ui/tailwind/v4.css';
```

공유 CSS의 [`@theme` 선언](https://tailwindcss.com/docs/theme#sharing-across-projects)이 기본 테마에 변수를 추가합니다. 예를 들어 `--color-sui-action-primary`에서 `bg-sui-action-primary`와 `text-sui-action-primary`를 사용할 수 있습니다.

### NativeWind v2

기존 `nativewind/babel` 플러그인을 유지하고 앱의 `tailwind.config.js`에 v3 프리셋을 추가하세요. `content`에는 클래스가 작성된 실제 파일 경로가 포함되어야 합니다.

```js
module.exports = {
  content: ['./App.{js,jsx,ts,tsx}', './src/**/*.{js,ts,jsx,tsx}'],
  presets: [require('@spec-ui/tailwind/v3')],
}
```

`Use process(css).then(cb)` 오류가 발생하면 `pnpm list nativewind tailwindcss`로 설치 버전을 확인하세요. [NativeWind v2의 호환성 이슈](https://github.com/nativewind/nativewind/issues/498)를 고려해 이 저장소의 네이티브 테스트는 Tailwind CSS 3.3.2를 사용합니다.

## 같은 클래스 사용하기

React 웹에서는 일반 HTML 요소에 적용합니다.

```tsx
<div className="rounded-sui-md bg-sui-action-primary p-sui-md">
  <span className="text-sui-base leading-sui-base text-sui-action-label">저장</span>
</div>
```

React Native에서는 NativeWind가 처리하는 `View`와 `Text`에 적용합니다.

```tsx
<View className="rounded-sui-md bg-sui-action-primary p-sui-md">
  <Text className="text-sui-base leading-sui-base text-sui-action-label">저장</Text>
</View>
```

기본 테마에서 두 예제는 배경색 `#007765`, 안쪽 여백 16, 모서리 반경 10, 글자 크기 16, 줄 높이 22를 사용합니다. 컴포넌트 패키지를 함께 설치해도 `@spec-ui/react`의 스타일시트는 별도로 가져옵니다. `@spec-ui/react-native`의 컴포넌트에는 기존 `style` 속성을 사용합니다.

## 토큰 이름과 값

| 원본 예시             | v3 `theme.extend` | v4 변수                            | 유틸리티 예시                   |
| --------------------- | ----------------- | ---------------------------------- | ------------------------------- |
| `color.teal`          | `colors`          | `--color-sui-teal`                 | `bg-sui-teal`                   |
| `action.primary`      | `colors`          | `--color-sui-action-primary`       | `bg-sui-action-primary`         |
| `action.labelPressed` | `colors`          | `--color-sui-action-label-pressed` | `text-sui-action-label-pressed` |
| `focus.ring`          | `colors`          | `--color-sui-focus-ring`           | `ring-sui-focus-ring`           |
| `icon.color.muted`    | `colors`          | `--color-sui-icon-color-muted`     | `text-sui-icon-color-muted`     |
| `spacing.sm`          | `spacing`         | `--spacing-sui-sm`                 | `gap-sui-sm`                    |
| `spacing.md`          | `spacing`         | `--spacing-sui-md`                 | `p-sui-md`                      |
| `radius.md`           | `borderRadius`    | `--radius-sui-md`                  | `rounded-sui-md`                |
| `radius.round`        | `borderRadius`    | `--radius-sui-round`               | `rounded-sui-round`             |
| `control.md`          | `spacing`         | `--spacing-sui-control-md`         | `h-sui-control-md`              |
| `switch.width`        | `spacing`         | `--spacing-sui-switch-width`       | `w-sui-switch-width`            |
| `text.size`           | `fontSize`        | `--text-sui-base`                  | `text-sui-base`                 |
| `text.height`         | `lineHeight`      | `--leading-sui-base`               | `leading-sui-base`              |
| `opacity.disabled`    | `opacity`         | `--opacity-sui-disabled`           | `opacity-sui-disabled`          |

- 토큰 경로의 점과 camelCase 단어 경계를 하이픈으로 바꾸고 소문자로 표기합니다. 해당 분류의 맨 앞에 있는 `color.`, `spacing.`, `radius.`, `opacity.`는 생략합니다.
- `text.size`와 `text.height`는 각각 기본 글자 크기와 줄 높이입니다. 반경과 이 두 값을 제외한 치수는 `spacing`으로 매핑합니다. `control`과 `switch` 같은 경로는 이름에 남습니다.
- 색상은 HEX, 치수는 `px`, 투명도는 단위 없는 값으로 생성합니다. 별칭은 자신의 이름을 유지합니다. `color.teal`과 이를 참조하는 `action.primary`는 값이 같아도 서로 다른 클래스를 제공합니다.
- `action.labelPressed`와 `action.label.pressed`처럼 같은 클래스 이름을 만드는 토큰은 검증 단계에서 두 이름과 함께 오류를 표시합니다. 원본 토큰 이름을 구분하고 참조도 갱신하세요.
- 플랫폼에서 지원하는 스타일 속성에 맞는 클래스를 사용하세요. 예를 들어 `ring-sui-focus-ring`은 웹 포커스 표시용입니다.

## 토큰 변경과 검증

```mermaid
flowchart TD
    accTitle: 디자인 토큰과 Tailwind 설정의 생성 흐름
    accDescr: 세 생성기가 같은 테마를 사용합니다. Tailwind 패키지는 v3 프리셋과 v4 CSS를 각각 필요한 앱에 제공합니다.
    Tokens["Design Tokens<br/>YAML"] --> Compiler["Compiler"]
    Compiler --> IR["Resolved Theme IR"]
    IR --> WebGen["React Generator"]
    IR --> NativeGen["React Native Generator"]
    IR --> TailwindGen["Tailwind Generator"]
    WebGen --> Web["@spec-ui/react"]
    NativeGen --> Native["@spec-ui/react-native"]
    subgraph Package["@spec-ui/tailwind"]
        Preset["Tailwind v3 Preset"]
        Theme["Tailwind v4 Theme CSS"]
    end
    TailwindGen --> Preset
    TailwindGen --> Theme
    Preset --> React3["React + Tailwind v3"]
    Preset --> NW["React Native + NativeWind v2"]
    Theme --> React4["React + Tailwind v4"]
```

저장소의 `specs/tokens/light.yaml`을 수정한 후 실행합니다.

```sh
pnpm spec validate
pnpm spec generate --target tailwind
pnpm spec check --target tailwind
pnpm --filter @spec-ui/tailwind build
```

개발 중에는 `pnpm spec watch --target tailwind`로 설정 파일과 타입 선언을 자동 갱신합니다. `pnpm build`는 두 컴포넌트 패키지와 Tailwind 설정을 함께 갱신합니다. 값은 빌드 시점에 결정되므로 설치 파일을 사용하는 앱에는 새 패키지를 설치한 뒤 앱의 스타일 빌드를 다시 실행하세요.

`pnpm test`는 두 Tailwind 버전의 브라우저 계산 스타일과 NativeWind의 Babel 변환 결과를 확인합니다. `pnpm verify:packages`는 설치 파일을 빈 프로젝트에 설치해 타입 선언과 두 형식의 설정을 검증합니다.
