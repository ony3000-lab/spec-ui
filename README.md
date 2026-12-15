# Spec UI

YAML로 작성한 컴포넌트 사양에서 React 웹과 React Native용 TypeScript 컴포넌트, 스타일, API 문서, 테스트 사례를 생성합니다. 애플리케이션은 해당 플랫폼의 패키지만 설치합니다.

| 패키지                  | 기반 라이브러리                                           | 스타일                   | 플랫폼별 추가 속성       |
| ----------------------- | --------------------------------------------------------- | ------------------------ | ------------------------ |
| `@spec-ui/react`        | [Base UI](https://base-ui.com/react/handbook/composition) | CSS 변수와 상태 선택자   | `className`, `id`, `ref` |
| `@spec-ui/react-native` | [Zest UI](https://github.com/limonify/zest-ui) 0.12.8     | `StyleSheet`와 상태 함수 | `style`, `testID`, `ref` |

## 시작하기

Node.js 24.22.0과 pnpm 10.15.0을 사용합니다. 프로젝트 루트에서 실행합니다.

```sh
nvm use
pnpm install --frozen-lockfile
pnpm build
pnpm web
```

별도 터미널에서 `pnpm native`를 실행하면 Expo가 시작됩니다. SDK 58과 호환되는 Expo Go 또는 개발 빌드를 사용하세요. 두 예제에서 버튼 크기와 스위치 제어 방식에 따른 결과, 발생한 이벤트 수, JSX를 확인할 수 있습니다.

| 명령                                       | 동작                                                                                        |
| ------------------------------------------ | ------------------------------------------------------------------------------------------- |
| `pnpm spec validate`                       | 모든 사양의 스키마, 참조, 타입, 동작 검증                                                   |
| `pnpm spec generate`                       | 양쪽 패키지 소스, 문서, 테스트 사례 생성                                                    |
| `pnpm spec generate --target react-native` | 공통 문서·사례와 네이티브 소스만 생성                                                       |
| `pnpm spec check`                          | 재생성 결과와 현재 생성 파일 비교. 차이가 있으면 수정 없이 실패                             |
| `pnpm spec watch`                          | 사양 저장 시 재생성 및 예제용 패키지 컴파일                                                 |
| `pnpm build`                               | 생성 후 두 패키지의 JS·타입 선언·웹 CSS 빌드                                                |
| `pnpm test`                                | 타입 검사와 빌드, 컴파일러·CLI·브라우저·네이티브 동작 검증                                  |
| `pnpm pack:ui`                             | 두 설치 파일을 루트 `dist/`에 생성                                                          |
| `pnpm verify:packages`                     | 설치 파일을 생성하고 두 임시 프로젝트에서 독립 설치, 타입 검사, 웹 및 iOS·Android 번들 검증 |

`generate`, `check`, `watch`에 `--target react` 또는 `--target react-native`를 붙일 수 있습니다. `watch`는 오류가 발생하면 다음 수정을 기다립니다. 개발 중인 예제 서버와 별도 터미널에서 실행하세요. 사양을 삭제한 뒤에는 `pnpm build`로 배포 디렉토리도 정리하세요.

## 다른 프로젝트에서 사용하기

`pnpm pack:ui` 실행 후 생성된 해당 플랫폼의 파일을 앱 폴더에 복사하세요. 레지스트리 게시가 필요하지 않습니다.

### React 웹

React 19 및 React DOM 19 프로젝트에서 `pnpm add ./spec-ui-react-0.1.0.tgz`를 실행합니다. 스타일을 앱 진입점에서 한 번 가져옵니다.

```tsx
import { Button, Switch } from '@spec-ui/react'
import '@spec-ui/react/styles.css'
```

### React Native

React 19, React Native 0.79 이상, Gesture Handler 2.32 이상이 필요합니다. 예제는 React Native 0.88.2, React 19.3.0, Gesture Handler 3.3.0으로 검증합니다. Expo에서는 SDK에 맞는 Gesture Handler를 설치하세요.

```sh
npx expo install react-native-gesture-handler
pnpm add ./spec-ui-react-native-0.1.0.tgz
```

```tsx
import { Button, Switch } from '@spec-ui/react-native'
```

### 공통 API

위에서 선택한 플랫폼의 import와 함께 사용합니다.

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
- 두 컴포넌트 모두 `disabled`일 때 콜백을 호출하지 않습니다. 플랫폼별 이벤트 객체는 공통 콜백에 전달하지 않습니다.

## 새 컴포넌트 만들기

[Button](specs/components/button.yaml)과 [Switch](specs/components/switch.yaml)가 기준 예제입니다. 다음 내용을 `specs/components/send.yaml`로 저장하고 `pnpm build`를 실행하면 두 패키지가 `Send`와 `SendProps`를 내보냅니다. `pnpm test`는 새 예제도 실행합니다.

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
          styles: { color: $tokens.action.label }
states:
  pressed:
    root: { background: $tokens.action.pressed }
  disabled:
    root: { opacity: $tokens.opacity.disabled }
examples:
  - name: 전송
    props: { title: 보내기 }
```

`<Send title="보내기" onSubmit={send} />`로 사용할 수 있습니다. 데모 화면은 Button과 Switch에 맞춰 구성되어 있으므로 새 컴포넌트를 화면에 전시하려면 앱에도 추가하세요.

### 작성 규칙

- 파일 하나에 컴포넌트 하나를 작성합니다. 이름은 영문 대문자로 시작하고 속성, 이벤트, 요소 ID는 영문 소문자로 시작합니다. 전체 필드 목록은 [JSON Schema](specs/schemas/component.json)에 있습니다.
- 속성 타입은 `string`, `boolean`, `enum`입니다. `variants`는 enum 값별로 요소 ID에 스타일을 연결합니다. 기본 스타일 → 선언 순서의 변형 → pressed 또는 checked → disabled 순서로 적용합니다.
- v1은 루트가 `Action`인 `action`과 `Toggle`인 `toggle`을 지원합니다. 전자는 `void`, 후자는 `boolean` 이벤트 하나를 선언합니다. `emit: submit`은 `onSubmit`이 됩니다.
- `Box`, `Text`를 하위 요소로 조합합니다. Toggle에는 `ToggleThumb`이 하나 필요합니다. 루트 안에 다른 동작 요소를 중첩할 수 없습니다. Text에는 고정 문자열이나 `$props.title` 같은 문자열 바인딩을 사용합니다.
- [기본 테마](specs/tokens/light.yaml)를 수정하거나 [테마 스키마](specs/schemas/theme.json)에 맞는 파일 하나로 교체합니다. 색상은 6자리 HEX, 치수는 0 이상의 숫자, 투명도는 0~1입니다. 같은 타입의 토큰끼리 참조할 수 있습니다. 예를 들어 `color.teal`을 변경하면 생성 시 버튼과 켜진 스위치가 함께 변경됩니다.
- 치수는 CSS px와 네이티브 논리 단위로 변환합니다. 스위치 손잡이 이동 거리는 트랙 너비에서 손잡이 지름과 양쪽 여백을 뺀 값입니다. 운영체제별 글꼴과 터치 피드백에는 차이가 있습니다.

## 구현과 검증

`specs` → `packages/compiler` → 공통 IR → 각 생성기의 어댑터 → 플랫폼 패키지 순서로 빌드합니다. 컴파일러가 참조와 동작을 검증하고, 생성기가 일반 TypeScript 소스를 만듭니다. 런타임 사양 해석기는 필요하지 않습니다.

- `packages/generator-react`는 Base UI의 Button과 Switch를 조합하고 키보드와 포커스 처리를 유지합니다.
- `packages/generator-react-native`는 Zest UI 하위 경로에서 두 컨트롤을 가져옵니다. 스위치가 꺼져도 손잡이가 보이도록 어댑터에서 `keepMounted`를 설정합니다.
- `generated/`에는 컴포넌트별 Markdown, `contracts.json`, 해석된 `tokens.json`이 생성됩니다. 패키지의 `generated/`에는 소스가, `dist/`에는 배포 파일이 생성됩니다. 생성 전용 디렉토리는 다시 생성할 때 덮어쓰거나 정리되므로 직접 수정하지 않습니다.
- 새 동작이나 요소를 추가할 때는 스키마와 IR, 검증기, 두 어댑터, 공통 테스트를 같이 확장합니다. 새 플랫폼을 연결할 때는 `Generator` 타입, CLI의 대상 목록, 생성기와 출력 패키지, 빌드·검증 명령을 확장합니다.

Chromium을 처음 설치할 때는 `pnpm --filter @spec-ui/contracts exec playwright install chromium`을 실행합니다. 로컬 Chrome을 사용하려면 `CHROME_CHANNEL=chrome pnpm test`로 실행할 수 있습니다.

`pnpm test`는 YAML 예제에서 생성한 동일한 사례를 Playwright와 React Native Testing Library에서 실행합니다. 실제 기기의 VoiceOver·TalkBack과 조작감을 확인하려면 `pnpm native`에서 예제별 접근 가능한 이름, 켜짐·꺼짐과 비활성 안내를 점검하세요.
