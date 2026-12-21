# Spec UI 아키텍처

## 설계 목표 및 핵심 원칙

Spec UI는 같은 사양에서 React 웹, Vue 웹, React Native용 컴포넌트를 생성합니다. [Button 사양](../specs/components/button.yaml)의 레이블, 슬롯, 눌림 상태는 세 구현이 공유합니다. 활성화 이벤트는 React와 React Native의 `onPress`, Vue의 `@press`로 연결됩니다.

- **사양은 프레임워크에 독립적입니다.** `Action`, `Text`, `Slot` 같은 공통 요소를 정의하고 각 어댑터가 플랫폼에 맞는 구현을 선택합니다.
- **코드는 빌드할 때 생성합니다.** 앱은 대상 플랫폼 패키지와 그 런타임 의존성만 사용합니다.
- **같은 예제로 동작을 검증합니다.** 공통 예제는 세 구현에서 실행하고 전용 예제는 지원 플랫폼에서 실행합니다.

## 컴포넌트 생성 구조

CLI가 컴파일러를 호출하면 하나의 중간 표현(`LibraryIR`)에서 플랫폼별 소스, Tailwind 설정, API 문서, 테스트 사례가 만들어집니다.

```mermaid
flowchart TD
    accTitle: 사양에서 세 컴포넌트 패키지와 Tailwind 설정을 생성하는 과정
    accDescr: 컴파일러가 만든 공통 IR에서 웹과 네이티브 패키지, Tailwind 설정, API 문서, 아이콘 목록, 계약 테스트 사례를 생성합니다.
    subgraph Source["단일 원천 사양"]
        Components["Component Specs<br/>YAML"]
        Tokens["Design Tokens<br/>base · light · dark"]
        Assets["Icon Assets<br/>SVG"]
        Schema["JSON Schema"]
    end

    CLI["CLI"] --> Compiler
    Components --> Compiler
    Tokens --> Compiler
    Assets --> Compiler
    Schema --> Compiler

    Compiler["Compiler<br/>파싱 · 테마 병합 · 검증"] --> IR["Library IR<br/>platforms · themes · typography · icons"]

    IR --> WebFilter["platforms · web"] --> ReactGen["React Generator"]
    WebFilter --> VueGen["Vue Generator"]
    IR --> NativeFilter["platforms · native"] --> NativeGen["React Native Generator"]
    IR --> Catalog["Catalog Generator"]
    IR --> TailwindGen["Tailwind Generator"]
    TailwindGen --> Tailwind["@spec-ui/tailwind"]

    Shared["Shared Generator<br/>토큰 타입 · CSS · 벡터 JSX"]
    Shared -.-> ReactGen & VueGen & NativeGen & TailwindGen

    ReactGen --> ReactAdapter["Base UI Adapter"]
    VueGen --> VueAdapter["Reka UI Adapter"]
    NativeGen --> NativeAdapter["Zest UI Adapter"]

    ReactAdapter --> ReactPkg["@spec-ui/react<br/>공통 + HoverCard"]
    VueAdapter --> VuePkg["@spec-ui/vue<br/>공통 + HoverCard"]
    NativeAdapter --> Native["@spec-ui/react-native<br/>공통 + BottomSheet · Text"]

    Catalog --> Docs["API Documentation"]
    Catalog --> Contracts["Contract Cases<br/>platforms · behavior"]
    Catalog --> Gallery["Icon Catalog"]

    ReactPkg --> Tests["Contract Tests"]
    VuePkg --> Tests
    Native --> Tests
    Contracts --> Tests

    IR -.-> Future["Future Generators"]
```

실선은 현재의 처리 흐름을 나타냅니다. `Shared Generator`에서 나가는 점선은 각 생성기가 공유하는 기능을, `Future Generators`로 향하는 점선은 새 플랫폼을 연결할 위치를 보여 줍니다.

컴파일러는 모든 사양의 `platforms`를 검증하고 생략된 값은 `[web, native]`로 채웁니다. React와 Vue 생성기는 모두 [플랫폼별 선택 함수](../packages/compiler/src/output.ts)에 `web`을 전달합니다. React Native는 `native`를 전달합니다. 따라서 `platforms: [web]`인 HoverCard가 두 웹 패키지에 들어갑니다. `--target vue`는 Vue 생성기만 실행하고 공통 카탈로그도 갱신합니다. Tailwind는 모든 테마의 디자인 토큰을 사용합니다.

### 사양에서 패키지까지

1. **입력과 검증** — [컴포넌트 YAML](../specs/components)은 구조, 동작, 접근성, 예제를 정의합니다. [테마 YAML](../specs/tokens)은 스타일 값과 토큰 간 참조를, [SVG 원본](../specs/assets/icons)은 아이콘의 모양을 제공합니다. 컴파일러는 YAML을 [JSON Schema](../specs/schemas)로 검사한 뒤 속성 바인딩, 슬롯 타입, 토큰과 자산 참조를 검증합니다.
2. **공통 중간 표현** — 컴파일러는 [테마 해석기](../packages/compiler/src/theme.ts)에서 선택 파일 `base.yaml`을 필수 `light.yaml` 및 선택 파일 `dark.yaml`과 각각 병합합니다. 병합 후 각 테마에서 참조를 해석하고 SVG를 벡터 노드로 변환합니다. [LibraryIR](../packages/compiler/src/types.ts)은 검증된 컴포넌트, 테마 집합 `themes`, 공통 타이포그래피 조합 `typography`, 아이콘을 담습니다. 컴파일러는 컴포넌트 스타일의 조합 참조를 글자 크기·줄 높이·자간 토큰 참조로 펼칩니다. `theme`은 기존과 같이 `themes.light`를 가리키고 `themes.dark`는 다크 사양이 있을 때만 존재합니다. 같은 `Action`을 React는 Base UI의 `Button`으로, Vue는 HTML `button`으로, React Native는 Zest UI의 `Button`으로 구현합니다.
3. **소스 생성** — `pnpm spec generate`는 각 플랫폼 패키지의 `generated/`에 TypeScript 소스(`.ts`, `.tsx`)를 씁니다. React와 React Native는 `theme.tsx`, Vue는 `theme.ts`를 생성합니다. 세 패키지 모두 `tokens.ts`를 생성하며 두 웹 패키지는 CSS 규칙을 공유합니다. `--target`으로 특정 패키지만 선택해도 공통 문서와 사례는 함께 갱신합니다.
4. **패키지 빌드** — `pnpm build`는 소스 생성 후 세 컴포넌트 패키지의 TypeScript를 컴파일합니다. 각 패키지의 `dist/`에 JavaScript와 타입 선언을 출력하며, 웹에는 CSS도 복사합니다. Tailwind 패키지는 생성된 `v3.cjs`, `v3.d.cts`, `v3-web.cjs`, `v3-web.d.cts`, `v4.css`를 `dist/`로 복사합니다.

[Tailwind 생성기](../packages/generator-tailwind)는 `LibraryIR.themes`에서 토큰의 이름과 타입을 해석합니다. `spacing.md`를 예로 들면 v3의 `theme.extend.spacing`에 `sui-md`를, v4의 `@theme inline`에 `--spacing-sui-md`를 추가합니다. 두 버전에서 `p-sui-md`를 사용할 수 있습니다. `LibraryIR.typography`의 조합은 v3의 `addComponents`와 v4의 `@utility`를 통해 `typo-sui-*` 클래스로 제공합니다. 이 설정은 앱의 스타일 빌드 과정에서 사용합니다. [Tailwind 연동 가이드](tailwind.md)에서 플랫폼별 설정을 확인하세요.

### 문서와 검증에 쓰이는 데이터

[CLI의 카탈로그 생성기](../packages/cli/src/catalog.ts)는 같은 IR에서 다음 파일을 저장소 루트의 `generated/`에 만듭니다.

| 산출물              | 사용처                                                                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 컴포넌트별 Markdown | 각 컴포넌트의 속성, 기본값, 이벤트, Vue 슬롯과 예제를 설명합니다.                                                                                       |
| `contracts.json`    | [계약 테스트](../tests/contracts)가 `platforms`와 `behavior`를 읽어 해당 플랫폼의 테스트를 실행합니다. 세 플레이그라운드도 이 파일에서 예제를 읽습니다. |
| `tokens.json`       | 라이트 테마를 사용하는 기존 소비자에게 토큰 값을 제공합니다.                                                                                            |
| `typography.json`   | 공통 조합별로 글자 크기·줄 높이·자간을 숫자로 제공합니다.                                                                                               |
| `themes.json`       | 제공되는 테마별로 계약 테스트에서 실제 색상과 크기를 해석된 토큰 값과 비교합니다.                                                                       |
| `icons.json`        | 세 플레이그라운드의 갤러리가 아이콘 목록, 선택 가능한 크기와 색상, 크기별 원본 유무를 표시합니다.                                                       |

## 애플리케이션 실행 구조

React 웹 앱은 `@spec-ui/react`, Vue 앱은 `@spec-ui/vue`와 각각의 `styles.css`를 가져옵니다. 네이티브 앱은 `@spec-ui/react-native`를 사용합니다. 두 웹 패키지는 서로 독립적입니다. [React 테스트](../tests/contracts/react.mjs)와 [Vue 테스트](../tests/vue/web.mjs)는 [공통 브라우저 계약](../tests/contracts/web-cases.mjs)으로 동작을 검증합니다.

```mermaid
flowchart TD
    accTitle: 플랫폼별 앱 실행 구조
    accDescr: React 앱은 Base UI, Vue 앱은 Reka UI를 사용합니다. 두 웹 앱은 CSS와 SVG로 표시하고 네이티브는 Zest UI와 StyleSheet, Context, react-native-svg를 사용합니다.
    subgraph Web["웹"]
        direction LR
        ReactApp["React Application"] --> ReactPackage["@spec-ui/react"]
        VueApp["Vue Application"] --> VuePackage["@spec-ui/vue"]
        ReactPackage --> BaseUI["Base UI<br/>Button · Switch · PreviewCard"]
        ReactPackage --> Assets["data-theme · CSS 변수<br/>Inline SVG"]
        VuePackage --> Assets
        VuePackage --> Button["HTML button"]
        VuePackage --> RekaUI["Reka UI<br/>Switch · HoverCard"]
        BaseUI --> DOM["Browser DOM"]
        RekaUI --> DOM
        Button --> DOM
        Assets --> DOM
    end

    subgraph Native["React Native"]
        direction LR
        NativeApp["Native Application"]
        NativePackage["@spec-ui/react-native"]
        ZestUI["Zest UI<br/>Button · Switch · Drawer"]
        Styles["Theme Context · StyleSheet"]
        RNSVG["react-native-svg"]
        Platform["iOS / Android"]

        NativeApp --> NativePackage
        NativePackage --> ZestUI
        NativePackage --> Styles
        NativePackage --> RNSVG
        NativePackage --> Insets["Safe Area Context"]
        Insets --> Platform
        ZestUI --> Platform
        Styles --> Platform
        RNSVG --> Platform
    end

    %% 두 영역을 위아래로 배치하기 위한 보이지 않는 연결선
    Web ~~~ Native
```

세 패키지는 [테마 선택 규칙](themes.md)을 공유합니다. `ThemeProvider`가 요청한 `mode`와 운영체제 설정으로 `resolvedTheme`을 계산합니다. 다크 팔레트가 없으면 라이트로 표시합니다. 웹에서는 `data-theme` 속성과 미디어 쿼리가 CSS 변수를 결정하고, 네이티브에서는 Context가 미리 생성된 스타일과 토큰을 선택합니다. 테마 변경 시 컴포넌트 트리를 유지합니다.

[Vue](vue.md)는 `provide`와 `inject`로 테마를 연결하고 `mode`, `resolvedTheme`, `tokens`를 읽기 전용 ref로 제공합니다. `v-model:mode`, `v-model:checked`, `v-model:open`은 각각 `update:mode`, `update:checked`, `update:open`으로 변경을 요청합니다. 서버는 링크를 먼저 렌더링하고 브라우저는 마운트 후 미리보기 포털과 운영체제 색상 설정 구독을 연결합니다.

예를 들어 버튼의 시작 슬롯에 `Icon`을 넣고 버튼을 누르면 레이블과 아이콘이 눌림 상태의 전경색을 따릅니다.

- **웹**에서는 두 생성기가 각 구현에 맞는 CSS 상태 선택자를 적용합니다. 켜진 스위치는 Base UI의 `[data-checked]`와 Reka UI의 `[data-state="checked"]`로 구분합니다. 텍스트는 `color`를 상속하고, 인라인 SVG는 상속된 `--sui-foreground`를 `currentColor`에 반영해 채움과 선을 그립니다.
- **네이티브**에서는 Zest UI가 전달한 상태에 따라 `StyleSheet` 스타일과 전경색을 결정합니다. 텍스트에 색상을 직접 적용하고, 아이콘에는 내부 Context로 색상을 전달해 `react-native-svg`로 그립니다.

[플랫폼 전용 컴포넌트](platforms.md)도 같은 테마를 사용합니다. 네이티브 [Text](themes.md#text의-폰트-선택)는 React Native의 Text에 최종 굵기와 일치하는 등록 폰트를 적용합니다. [NativeWind v2](tailwind.md#spec-ui-text와-nativewind-v2)는 소비 앱에서 클래스 이름을 스타일로 변환합니다. HoverCard는 링크의 가장 가까운 `data-theme`를 포털 위치 요소에 반영합니다. BottomSheet는 Zest UI의 모달 안에서 안전 영역과 사용 가능한 높이를 측정하고 현재 테마의 스타일을 적용합니다.

컴포넌트의 구조와 벡터 도형은 이미 JavaScript에 포함되어 있습니다. 앱을 실행할 때 컴파일러와 생성기를 설치하거나 YAML과 SVG 원본을 읽을 필요가 없습니다. 플레이그라운드가 예제 선택과 갤러리에 사용하는 JSON도 일반 앱에는 필요하지 않습니다.

## 패키지별 책임과 의존 관계

| 패키지                                                                  | 책임                                                                             | 주요 의존 관계                                                                                                                                     |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`@spec-ui/cli`](../packages/cli)                                       | 검증, 생성, 변경 감지, 생성 결과 비교를 조율합니다.                              | 컴파일러를 호출하고 선택한 생성기를 동적으로 불러옵니다.                                                                                           |
| [`@spec-ui/compiler`](../packages/compiler)                             | 사양과 자산을 검증하고 공통 IR을 만듭니다.                                       | `yaml`, `ajv`, `saxes`, `svg-pathdata`                                                                                                             |
| [`@spec-ui/generator-shared`](../packages/generator-shared)             | 공개 속성 타입, 내보내기 코드, 테마 API, CSS 범위, 슬롯과 벡터 JSX를 생성합니다. | 컴파일러의 IR 타입과 공통 함수                                                                                                                     |
| [`@spec-ui/generator-react`](../packages/generator-react)               | Base UI 어댑터로 React 컴포넌트와 CSS를 생성합니다.                              | 컴파일러, 공통 생성기                                                                                                                              |
| [`@spec-ui/generator-vue`](../packages/generator-vue)                   | 웹 사양에서 Vue 렌더 함수, 슬롯, 이벤트, 테마와 CSS를 생성합니다.                | 컴파일러, 공통 생성기                                                                                                                              |
| [`@spec-ui/generator-react-native`](../packages/generator-react-native) | Zest UI 어댑터로 네이티브 컴포넌트와 스타일을 생성합니다.                        | 컴파일러, 공통 생성기                                                                                                                              |
| [`@spec-ui/generator-tailwind`](../packages/generator-tailwind)         | 토큰을 유틸리티 이름에 연결하고 이름 충돌을 검사합니다.                          | 컴파일러의 테마 IR과 공통 생성기의 CSS 범위                                                                                                        |
| [`@spec-ui/tailwind`](../packages/tailwind)                             | v3 정적·웹 프리셋, 타입 선언, v4 테마 CSS를 제공합니다.                          | 런타임 의존성이 없습니다.                                                                                                                          |
| [`@spec-ui/react`](../packages/react)                                   | React 앱에 컴포넌트, 타입, CSS를 제공합니다.                                     | `@base-ui/react`에 의존하며 앱에서 React와 React DOM을 제공합니다.                                                                                 |
| [`@spec-ui/vue`](../packages/vue)                                       | Vue 앱에 컴포넌트, 타입, CSS를 제공합니다.                                       | `reka-ui` 2.11.0에 의존하며 앱이 Vue 3.5.0 이상 3.x를 제공합니다.                                                                                  |
| [`@spec-ui/react-native`](../packages/react-native)                     | 네이티브 앱에 컴포넌트와 타입을 제공합니다.                                      | `@limonify/zest-ui`에 의존하며 앱에서 React, React Native, Gesture Handler, `react-native-svg`, `react-native-safe-area-context` 5.x를 제공합니다. |

## 확장 방법

`generated/`와 `dist/`는 다시 생성되는 디렉터리입니다. 변경하려는 동작에 따라 아래의 원본을 수정합니다.

| 추가할 대상                 | 변경할 계층                                                                                                                    | 확인 방법                                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| 기존 요소를 조합한 컴포넌트 | `specs/components/`에 YAML과 예제를 추가합니다.                                                                                | `pnpm test`로 대상 패키지의 생성 결과와 새 예제를 확인합니다.                                      |
| 기본 요소                   | 스키마와 IR 타입, 검증기, 지원 대상 어댑터를 확장하고 계약 테스트를 추가합니다.                                                | `pnpm test`로 잘못된 사양의 거부와 지원 플랫폼의 렌더링을 확인합니다.                              |
| 디자인 토큰                 | 공통 파일 또는 사용 중인 모든 색상 팔레트에 토큰을 정의하고 컴포넌트 스타일 또는 Tailwind 클래스에서 사용합니다.               | `pnpm spec validate`로 타입, 참조, 유틸리티 이름 충돌을 검사하고 `pnpm test`로 값을 확인합니다.    |
| 아이콘                      | `specs/assets/icons/`에 기본 `{name}.svg`를 추가합니다. 특정 크기에서 도형이 다르면 `{name}.{size}.svg`도 추가합니다.          | `pnpm build` 후 `IconName`과 갤러리에서 크기별 원본 선택을 확인합니다.                             |
| 기존 플랫폼의 새 프레임워크 | 기존 `platforms` 값을 사용하고 `generatorTargets`, 생성기, 어댑터, 패키지와 빌드 명령을 추가합니다.                            | 동일 플랫폼의 계약 테스트를 공유하고 별도 앱에서 타입 검사와 번들 빌드를 실행합니다.               |
| 플랫폼                      | `platforms` 허용값과 기본값, `generatorTargets`를 확장합니다. 생성기, 어댑터, 출력 패키지, 빌드 명령과 검증 절차를 추가합니다. | 공통 계약 사례를 실행하고 `pnpm verify:packages`로 새 패키지의 독립 설치와 번들 빌드를 검증합니다. |

설치 명령과 사양 작성 예제는 [README](../README.md)에서 확인할 수 있습니다.
