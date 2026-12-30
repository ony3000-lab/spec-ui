# 의존성 보안과 소비 앱 호환성

2026년 12월 30일에 같은 GitHub 보안 권고 자료로 두 잠금 파일을 대조했습니다. **저장소에서 일치하는 권고는 72건에서 0건으로 줄었습니다.** 네 배포 패키지의 공개 API, 런타임 의존성, 필수 peer 범위는 유지했습니다.

제품 앱은 자체 잠금 파일을 사용합니다. [pnpm의 루트 overrides](https://pnpm.io/10.x/settings#overrides)는 Spec UI의 배포 파일에 전달되지 않습니다. 특히 [Vue SSR](#vue-ssr)과 [Expo 앱](#expo-앱)은 프로젝트에서 직접 확인하세요.

## 저장소에서 수정한 경로

| 경로                                   | 변경 내용                                                                                                                                             | 해결한 권고 수 |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------------: |
| React·Vue 플레이그라운드와 계약 테스트 | [Vite](https://github.com/advisories/GHSA-p4f5-76q4-ffq7) 7.3.5 → 7.3.8, [esbuild](https://github.com/advisories/GHSA-g7r4-m6w7-qqqr) 0.27.7 → 0.28.2 |              7 |
| Tailwind와 NativeWind 검사             | Tailwind CSS와 PostCSS 플러그인 4.1.12 → 4.1.18, PostCSS 8.5.6 → 8.5.35. `@tailwindcss/oxide`에서 `tar` 7.5.24 설치 경로가 사라짐                     |             37 |
| 네이티브 변환 및 테스트                | [Babel](https://github.com/advisories/GHSA-4x5r-pxfx-6jf8) 7.28.5 → 7.29.21, Jest와 babel-jest 30.2.0 → 30.5.2, 영향받는 `glob` 10.5.0 → 14.0.9       |              2 |
| Jest·Expo의 파일 경로 처리             | `minimatch` 9.0.9 및 10.2.6 → 11.0.31                                                                                                                 |              2 |
| 사양 컴파일러                          | [Ajv](https://github.com/advisories/GHSA-2g4f-4pwh-qvx6) 8.17.1 → 8.21.0                                                                              |              1 |
| Expo CLI 및 코드 서명 도구             | `@expo/cli`와 `@expo/code-signing-certificates`가 사용하는 [node-forge](https://github.com/advisories/GHSA-6jp5-wpxx-g65c) 1.4.5 → 1.6.0              |             14 |
| 네이티브 SVG                           | `css-select` 5.2.2 → 7.0.0, `css-what` 6.2.2 → 8.1.0, `domutils` 3.2.2 → 4.1.2                                                                        |              9 |

[워크스페이스 설정](../pnpm-workspace.yaml)은 상위 패키지가 수정판을 허용하지 않는 경로에 한해 버전을 지정합니다. 이 설정 중 일부는 상위 패키지의 메이저 버전 범위를 벗어나므로, 상위 버전을 바꿀 때마다 설정을 하나씩 제거해 다시 검사합니다.

- Jest 30.5.2의 세 패키지와 `test-exclude` 7.0.2에 `glob` 14.0.9를 지정했습니다. 13.0.7은 [기존 권고](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4)를 해결하지만 [다른 권고](https://github.com/advisories/GHSA-qxr8-q827-836c)에 해당합니다. Jest 테스트 탐색·커버리지와 파일 포함·제외를 검증했습니다.
- `test-exclude` 7.0.2와 `@expo/fingerprint` 0.22.0에 `minimatch` 11.0.31을 지정했습니다. 경로 제외와 예외 처리, 디렉터리 판정을 확인했습니다.
- `react-native-svg` 15.16.0에 `css-select` 7.0.0을 지정했습니다. Jest에서 이 모듈과 하위 ESM 모듈을 변환합니다. [SVG 스타일 테스트](../tests/contracts/svg-compat.test.js)로 실제 선택자 처리를 검사합니다.

기존 테스트 도구가 사용하는 `glob` 7.2.3과 `inflight` 1.0.6은 설치 시 지원 중단 경고가 발생합니다. 이번 대조에서 두 버전에 일치하는 보안 권고는 없었습니다. 해당 경로는 `test-exclude` 6을 사용하는 도구를 갱신할 때 다시 확인합니다.

## 소비 앱에서 확인할 항목

### Vue SSR

`@spec-ui/vue`는 Vue 3.5.0 이상 3.x와 호환됩니다. 최소 버전으로 설치하면 `vue`가 가져오는 `@vue/server-renderer` 3.5.0에서 [GHSA-g2v6-rqmx-r4w6](https://github.com/advisories/GHSA-g2v6-rqmx-r4w6) **높음** 1건이 일치합니다. 외부 입력에 따라 HTML 속성 이름이 달라지는 SSR 화면에 영향을 줄 수 있습니다.

SSR 앱은 Vue와 렌더러를 함께 3.5.42 이상의 같은 버전으로 갱신하세요. 업데이트 전에는 외부 입력에서 속성 이름을 직접 만들지 마세요. 3.5.48과 Vite 7.3.8 조합에서는 일치하는 권고가 없었습니다.

### Expo 앱

Expo 58.1.3, React Native 0.88.2, `react-native-svg` 15.16.0으로 독립 설치한 일반 앱과 NativeWind 앱에서 다음 **11건**이 일치했습니다. 같은 권고를 앱마다 중복 집계하지 않았습니다. 실제 앱에서는 앱 루트에서 설치 경로와 버전을 먼저 확인하세요.

```sh
pnpm why css-what
pnpm why domutils
pnpm why minimatch
```

| 앱의 설치 경로                                     | 확인한 버전과 권고         | 영향 범위                                         |
| -------------------------------------------------- | -------------------------- | ------------------------------------------------- |
| `react-native-svg → css-select` 5.2.2 → `css-what` | 6.2.2 · 보통 3건           | 외부 CSS 선택자를 해석하거나 다시 CSS로 출력할 때 |
| `react-native-svg → css-select` 5.2.2 → `domutils` | 3.2.2 · 높음 2건, 보통 4건 | 외부 문서 트리를 탐색하거나 피드를 처리할 때      |
| `expo → @expo/fingerprint` 0.22.0 → `minimatch`    | 10.2.6 · 보통 2건          | 빌드 중 파일 경로 패턴을 처리할 때                |

Spec UI의 Icon은 빌드 중 변환한 정적 도형을 그립니다. 앱이 외부 SVG와 CSS를 직접 받는다면 신뢰할 수 있는 입력만 처리하고 문서 크기와 중첩 깊이를 제한하세요. Expo의 파일 패턴도 프로젝트가 관리하는 값으로 제한하세요. 아래 표는 버전이 일치하는 조건을 보여 줍니다. 각 함수가 실제로 호출되는지는 앱 코드에 따라 다릅니다.

<details>
<summary>Expo 앱에서 일치한 권고 11건과 관련 동작</summary>

| 패키지      | 심각도 | 권고와 관련 동작                                                                                            |
| ----------- | ------ | ----------------------------------------------------------------------------------------------------------- |
| `css-what`  | 보통   | [GHSA-2xp8-p559-r942](https://github.com/advisories/GHSA-2xp8-p559-r942) 중첩 선택자 파싱                   |
| `css-what`  | 보통   | [GHSA-4x64-245j-54h4](https://github.com/advisories/GHSA-4x64-245j-54h4) 선택자 재출력 과정의 CSS 경계 처리 |
| `css-what`  | 보통   | [GHSA-9j36-46c5-8qff](https://github.com/advisories/GHSA-9j36-46c5-8qff) 중첩 선택자 직렬화                 |
| `domutils`  | 높음   | [GHSA-42h4-gpjh-8xhf](https://github.com/advisories/GHSA-42h4-gpjh-8xhf) 큰 문서의 하위 노드 중복 제거      |
| `domutils`  | 높음   | [GHSA-67qx-9g9r-35qr](https://github.com/advisories/GHSA-67qx-9g9r-35qr) 중첩 피드 항목의 미디어 추출       |
| `domutils`  | 보통   | [GHSA-5pwf-qwq7-cwxj](https://github.com/advisories/GHSA-5pwf-qwq7-cwxj) 깊은 문서에서 단일 노드 탐색       |
| `domutils`  | 보통   | [GHSA-f3vc-4w2g-4762](https://github.com/advisories/GHSA-f3vc-4w2g-4762) 깊은 문서에서 텍스트 추출          |
| `domutils`  | 보통   | [GHSA-pvqx-4ghw-x6gp](https://github.com/advisories/GHSA-pvqx-4ghw-x6gp) 깊은 문서의 노드 위치 비교         |
| `domutils`  | 보통   | [GHSA-qx47-vpjg-465w](https://github.com/advisories/GHSA-qx47-vpjg-465w) 깊은 문서에서 여러 노드 탐색       |
| `minimatch` | 보통   | [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) 특수 문자를 포함한 경로 일치 판정  |
| `minimatch` | 보통   | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) 복잡한 패턴 처리 중 자원 소모      |

</details>

#### 같은 버전 조합에서 검증한 선택 설정

우선 상위 패키지가 수정된 의존성을 직접 지원하는지 확인하세요. 위 조합에서는 `react-native-svg`가 `css-select` 5.x를 요청하고 Expo의 fingerprint 도구는 `minimatch` 10.x를 사용합니다. 앱의 버전을 유지해야 한다면 다음 두 항목을 앱 루트의 `pnpm-workspace.yaml`에 있는 `overrides`에 병합해 시험할 수 있습니다. Spec UI를 설치하는 데 이 설정이 필요하지는 않습니다.

```yaml
overrides:
  '@expo/fingerprint@0.22.0>minimatch': 11.0.31
  'react-native-svg@15.16.0>css-select': 7.0.0
```

이 설정으로 별도 설치한 일반 Expo 앱과 NativeWind 앱(Babel 7.29.21)은 타입 검사와 iOS·Android 번들 빌드를 통과했습니다. `css-what` 8.1.0, `domutils` 4.1.2, `minimatch` 11.0.31이 설치됐고 두 잠금 파일 모두 일치하는 권고가 0건이었습니다.

두 항목은 상위 버전 범위를 벗어납니다. 적용 전 앱의 Node.js 버전과 Metro·Jest의 ESM 처리를 확인하고, 적용 후 잠금 파일을 다시 검사하세요. 특히 `react-native-svg/css`를 사용하는 앱은 [Jest 변환 설정](../tests/contracts/package.json)을 참고해 SVG 스타일과 앱의 자체 테스트를 확인하세요. Expo SDK, `@expo/fingerprint`, `react-native-svg` 또는 수정판이 바뀌면 각 지정을 제거하고 잠금 파일과 빌드를 다시 검증하세요.

## 호환성 검증

Node.js 24.22.0과 pnpm 10.15.0에서 [기존 버전](../tests/consumer-versions.mjs)과 각 테스트 프로젝트가 지정한 갱신 버전을 비교합니다. `pnpm verify:packages`는 같은 배포 파일을 11개 임시 앱에 설치합니다. 실제 설치 경로가 임시 앱 밖에 있거나 버전이 다르면 실패합니다.

| 환경                             | 검증 조합                                             | 검사 내용                                                         |
| -------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------- |
| React 19.3.0                     | Vite 7.3.5, 7.3.8                                     | TSX 타입 검사, CSS 가져오기, 프로덕션 빌드                        |
| Vue 3.5.0, 3.5.48                | 각각 Vite 7.3.5, 7.3.8                                | 엄격한 SFC 타입 검사, SPA, SSR, hydration 및 상호작용             |
| Tailwind CSS 3.4.17과 v4         | v4와 플러그인 4.1.12 + PostCSS 8.5.6, 4.1.18 + 8.5.35 | 프리셋 타입과 v3·v3-web·v4별 브라우저 계산 스타일 81개, 테마 전환 |
| Expo 58.1.3, React Native 0.88.2 | NativeWind와 Babel 직접 설치 생략                     | 타입 검사, iOS·Android 번들                                       |
| 같은 Expo 앱과 NativeWind 2.0.11 | Tailwind CSS 3.3.2에서 Babel 7.28.5, 7.29.21          | Text 스타일의 실제 Babel 변환, 타입 검사, iOS·Android 번들        |

이전 도구는 호환성 검사용입니다. Vite 7.3.5를 설치한 React 앱은 빌드만 수행합니다. Vue는 프로덕션 빌드와 `127.0.0.1`에서의 미리보기를 사용합니다. 임시 앱에서는 의존성 설치 스크립트를 끄고 저장소의 테스트 입력만 사용하며 검사 후 앱을 삭제합니다.

```sh
pnpm install --frozen-lockfile
pnpm spec validate
pnpm test
pnpm spec check
pnpm --filter @spec-ui/test-vue test:compat
pnpm --filter @spec-ui/playground-react build
pnpm --filter @spec-ui/playground-vue build
pnpm --filter @spec-ui/test-vue test:playground
pnpm --filter @spec-ui/playground-native build
pnpm verify:packages
pnpm verify:light
```

이번 검증에서 위 명령은 모두 통과했습니다. `verify:light`는 다크 테마가 없는 구성에서 독립 설치까지 반복합니다. 변경 전후 네 배포 파일을 풀어 비교한 결과, 패키지 선언·타입·코드·CSS·프리셋을 포함한 67개 파일의 경로와 내용이 같았습니다. 모바일 앱은 자동화 테스트와 번들 생성을 확인했고 실제 기기 동작은 확인하지 않았습니다.

## 권고 대조 기준

- 변경 전 `2596a00`의 패키지·버전 942개와 변경 후 `50574f6`의 940개를 비교했습니다. 변경 전에는 치명적 1건, 높음 32건, 보통 28건, 낮음 11건이 일치했습니다. 변경 후 잔여·신규 항목은 모두 0건이었습니다.
- [GitHub Advisory Database의 고정 시점](https://github.com/github/advisory-database/tree/bd93f7a073fbabbdfe078b16d1106d2cf1573336)에서 철회된 항목을 제외한 GitHub 검토 완료 npm 권고 8,075건을 사용했습니다. 각 잠금 파일의 `packages`에 있는 패키지 이름·버전을 권고의 명시 버전 및 영향 범위와 로컬에서 대조하고, 같은 GHSA ID는 한 번만 셌습니다. `importers`와 `snapshots`에서 유입 경로를 확인했습니다.
- 독립 앱 결과는 이번에 로컬 캐시로 설치한 시점의 관찰값입니다. 이전 Vite와 esbuild에 7건, 이전 Tailwind 조합의 PostCSS와 tar에 37건, 이전 Babel에 1건이 각각 일치했습니다. 저장소 잠금 파일과 임시 앱의 결과는 분리해서 관리합니다.
- 이 대조로 확인할 수 있는 범위는 해당 시점의 공개 권고와 설치 버전입니다. 런타임에서의 도달 가능성은 사용하는 기능과 입력에 따라 달라집니다. 보안 권고나 의존성이 바뀌면 동일한 새 자료로 변경 전후를 다시 비교하고, 해결되지 않은 항목은 버전·경로·영향 조건·완화책과 함께 기록하세요.
