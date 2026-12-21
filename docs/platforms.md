# 플랫폼 전용 컴포넌트 작성하기

같은 디자인 시스템에서 관리하는 UI라도 플랫폼마다 제공할 컴포넌트를 선택할 수 있습니다. [HoverCard 사양](../specs/components/hover-card.yaml)과 [BottomSheet 사양](../specs/components/bottom-sheet.yaml)은 서로 다른 플랫폼에서 열림 상태와 본문을 다루는 예입니다.

## 지원 플랫폼 선택

먼저 [어떤 UI 규칙을 Spec UI에서 관리할지](component-scope.md) 정한 뒤 지원 플랫폼을 선택하세요. 아래 `OpenSettings`는 플랫폼 지정 예제입니다. 실제 설정 화면으로 이동하는 처리는 앱에서 `Button`의 `onPress`에 연결할 수 있습니다.

| YAML                       | `@spec-ui/react` | `@spec-ui/vue` | `@spec-ui/react-native` |
| -------------------------- | ---------------- | -------------- | ----------------------- |
| `platforms` 생략           | 포함             | 포함           | 포함                    |
| `platforms: [web]`         | 포함             | 포함           | 제외                    |
| `platforms: [native]`      | 제외             | 제외           | 포함                    |
| `platforms: [web, native]` | 포함             | 포함           | 포함                    |

기존 동작을 조합한 컴포넌트에도 같은 규칙을 적용합니다. 예를 들어 아래 사양을 `specs/components/open-settings.yaml`에 저장하면 네이티브 패키지에서만 `OpenSettings`와 `OpenSettingsProps`를 내보냅니다.

```yaml
version: 1
name: OpenSettings
platforms: [native]
props:
  label: { type: string, required: true }
  disabled: { type: boolean, default: false }
events:
  press: { payload: void }
behavior: { type: action, emit: press, disabled: $props.disabled }
accessibility: { role: button, label: $props.label }
structure:
  type: Action
  id: root
  styles:
    background: $tokens.action.primary
    color: $tokens.action.label
    padding: $tokens.spacing.md
    radius: $tokens.radius.md
  children:
    - { type: Text, id: label, content: $props.label }
examples:
  - name: 기본
    props: { label: 설정 열기 }
```

플랫폼 이름은 `web`과 `native`를 허용합니다. `web`에 React와 Vue가 모두 포함됩니다. 빈 목록이나 중복된 값은 검증에 실패합니다. Icon을 슬롯이나 자산으로 사용하는 컴포넌트라면 Icon이 같은 플랫폼에서 제공되어야 합니다.

`pnpm spec generate --target vue`는 웹 사양에서 Vue 소스를 생성하고 공통 카탈로그를 갱신합니다. `pnpm spec generate --target react-native`는 네이티브 생성기와 공통 카탈로그만 실행합니다. 어떤 생성기를 선택해도 컴파일러는 전체 사양을 검증합니다. 지원 플랫폼을 변경한 뒤에는 `pnpm build`로 모든 패키지를 새로 만들어 이전 플랫폼의 소스와 배포 파일까지 정리하세요.

## 네이티브 Text

[Text 사양](../specs/components/text.yaml)은 `platforms: [native]`와 `behavior: { type: text }`를 사용합니다. 선택 속성 `children`의 타입은 `content`입니다. 루트 `Text`의 `content`와 `accessibility.label`은 모두 `$props.children`에 연결합니다. 사양 예제에는 문자열을 넣고 앱에서는 중첩 텍스트도 전달할 수 있습니다.

이 동작은 별도 이벤트나 상태를 선언하지 않습니다. 앱의 텍스트 속성은 React Native로 전달하고 최종 굵기에 맞춰 [등록한 폰트](themes.md#text의-폰트-선택)를 선택합니다.

## 본문과 열림 상태

`preview`와 `sheet`는 다음 선언을 공유합니다. 실제 동작에는 각각 `type: preview` 또는 `type: sheet`를 지정하세요.

```yaml
props:
  children: { type: content, required: true }
  open: { type: boolean }
  defaultOpen: { type: boolean, default: false }
events:
  openChange: { payload: boolean }
behavior:
  type: preview
  open: $props.open
  defaultOpen: $props.defaultOpen
  emit: openChange
```

- 본문이 들어갈 위치에 `{ type: Content, id: body, source: $props.children }`을 배치합니다. 사양 예제에는 문자열을, React와 React Native에서는 `children`에 `ReactNode`를, Vue에서는 기본 슬롯에 콘텐츠를 전달합니다. 네이티브 시트는 문자열과 숫자를 `Text`로 감쌉니다.
- `open`을 넘기면 앱이 열림 상태를 제어합니다. React와 React Native에서는 `onOpenChange(next)`, Vue에서는 `@update:open`에서 앱 상태를 갱신해야 화면이 바뀝니다. 콜백은 boolean 값 하나를 받습니다.
- `open`을 생략하면 컴포넌트가 열림 상태를 관리합니다. `defaultOpen`은 초기값이며 기본값은 `false`입니다. YAML 예제에 `open`과 `defaultOpen`을 함께 지정할 수 없습니다.
- `content`는 본문용입니다. Button의 `startIcon`과 `endIcon`에는 계속 Icon 요소를 전달합니다. Vue에서는 `#start-icon`과 `#end-icon`을 사용합니다.

## HoverCard 사용하기

Vue에서는 다음처럼 `v-model:open`으로 열림 상태를 연결합니다. `open`은 `ref(false)`로 초기화할 수 있습니다. [Vue 통합 가이드](vue.md)에 전체 예제가 있습니다.

```vue
<HoverCard label="홍길동" href="/users/gildong" v-model:open="open">
  프로덕트 디자이너
</HoverCard>
```

React에서는 `open`과 `onOpenChange`를 사용합니다.

```tsx
import { useState } from 'react'
import { HoverCard } from '@spec-ui/react'
import '@spec-ui/react/styles.css'

export function ProfileLink() {
  const [open, setOpen] = useState(false)
  return (
    <HoverCard
      label="홍길동"
      href="/users/gildong"
      open={open}
      onOpenChange={setOpen}
      side="bottom"
      align="center"
    >
      <strong>홍길동</strong>
      <p>프로덕트 디자이너</p>
    </HoverCard>
  )
}
```

`Preview` 아래에 `PreviewTrigger`와 `PreviewPopup`을 순서대로 두고 팝업 안에 `Content`를 넣습니다. `PreviewTrigger.source`와 접근성 이름은 `$props.label`에 연결합니다. `href`는 실제 이동할 주소입니다. `className`, `id`, `ref`는 링크에 적용됩니다.

| 속성         | 허용값                           | 기본값   |
| ------------ | -------------------------------- | -------- |
| `side`       | `top`, `right`, `bottom`, `left` | `bottom` |
| `align`      | `start`, `center`, `end`         | `center` |
| `openDelay`  | 0 이상, 밀리초                   | 600      |
| `closeDelay` | 0 이상, 밀리초                   | 300      |

화면 가장자리에서는 위치가 자동으로 달라질 수 있습니다. 마우스를 링크에서 카드로 옮기는 동안 유지되며 Escape로 닫을 수 있습니다. 링크는 클릭과 Enter 키로 이동합니다. 포털은 링크에 가장 가까운 `data-theme`를 따릅니다.

[Base UI Preview Card 사용 지침](https://base-ui.com/react/components/preview-card#usage-guidelines)에 따라 보조 정보만 미리 보여 주세요. 본문은 포커스와 스크린 리더 탐색에서 제외합니다. 링크 목적지에서도 모든 정보를 볼 수 있어야 하며 카드 안에 버튼이나 입력창을 두지 마세요.

## BottomSheet 사용하기

기존 앱도 `react-native-safe-area-context` 5.x를 설치해야 합니다. Expo 예제는 5.11.1을 사용합니다. 앱 루트를 `GestureHandlerRootView`로 감싸세요. 패키지 설치 후 필요한 경우 네이티브 개발 빌드를 다시 만드세요.

```sh
npx expo install react-native-gesture-handler react-native-safe-area-context react-native-svg
```

```tsx
import { useState } from 'react'
import { BottomSheet, Button, Switch } from '@spec-ui/react-native'

export function Settings() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button label="설정 열기" onPress={() => setOpen(true)} />
      <BottomSheet title="알림 설정" open={open} onOpenChange={setOpen}>
        <Switch label="알림 받기" />
      </BottomSheet>
    </>
  )
}
```

기본 버튼으로 열려면 `<BottomSheet title="공유 방법" triggerLabel="공유하기">공유할 방법을 선택하세요.</BottomSheet>`처럼 사용합니다. `triggerLabel`을 생략할 때는 외부 버튼에서 `open`을 제어합니다.

`Sheet`에는 `SheetTrigger`, `SheetBackdrop`, `SheetPanel`을 순서대로 선언합니다. 패널에는 `SheetTitle`, `Content`, `SheetClose`를 두고 각각 `title`, `children`, `closeLabel`에 연결합니다. 어댑터가 제목과 닫기 버튼을 헤더에 배치합니다. `title`은 필수이며 `closeLabel`의 기본값은 `닫기`입니다.

- `style`, `testID`와 `ref`는 패널의 View에 적용합니다. 패널 이동과 높이 제한은 어댑터가 관리합니다.
- 모달에서 측정한 안전 영역을 적용합니다. 시트는 콘텐츠에 맞춰 열리고 가용 높이의 90%를 넘는 본문은 스크롤됩니다.
- **손잡이나 제목**에서 아래로 끌기 시작하면 시트가 손가락을 따라 움직입니다. 아래로 이동한 거리가 40pt(iOS) 또는 40dp(Android)를 넘었을 때 손을 떼면 닫기를 요청합니다. 짧게 끌거나 동작을 취소하면 원위치로 돌아옵니다.
- **본문**에서 시작한 스크롤이나 터치로는 시트가 닫히지 않습니다. 목록이 맨 위에 도달한 뒤 계속 당기거나 맨 위에서 다시 당겨도 마찬가지입니다. 짧은 본문과 앱이 직접 넣은 스크롤 영역에도 같은 규칙을 적용합니다.
- 닫기 버튼, 배경 터치, Android 뒤로가기로도 닫을 수 있습니다. 여러 높이에서 멈추는 동작은 제공하지 않습니다.

### 전환 효과 선택하기

기본 효과가 `fade`에서 `slide`로 바뀌었습니다. 기존 페이드를 유지하려면 `transition="fade"`를 지정하세요.

```tsx
<BottomSheet title="공유 방법" triggerLabel="공유하기" transition="slide">
  <Button label="링크 복사" onPress={copyLink} />
</BottomSheet>
```

| `transition`     | 시트                                                           | 배경              |
| ---------------- | -------------------------------------------------------------- | ----------------- |
| `slide` (기본값) | 열릴 때 시트 높이만큼 올라오고 닫힐 때 화면 아래로 내려갑니다. | 제자리에서 페이드 |
| `fade`           | 제자리에서 나타나고 사라집니다.                                | 제자리에서 페이드 |
| `none`           | 즉시 표시하거나 숨깁니다.                                      | 즉시 전환         |

열릴 때는 250ms 동안 점차 느려지고 닫힐 때는 200ms 동안 점차 빨라집니다. 기기에서 **동작 줄이기**를 켜면 진행 중인 전환도 즉시 끝납니다. 손잡이와 제목은 계속 직접 끌 수 있습니다.

`slide`에서 손을 놓으면 그 위치에서 닫기가 이어집니다. 드래그를 취소하거나 제어 방식에서 부모가 닫기 요청을 받아들이지 않으면 200ms 동안 원래 위치로 돌아옵니다. `none`과 동작 줄이기에서는 즉시 돌아옵니다.

`onOpenChange`는 열림 상태의 변경 요청을 알립니다. 제어 방식에서는 `open`이 변경되면 전환이 시작됩니다. 닫기 효과가 끝까지 보이도록 `BottomSheet`를 계속 렌더링하고 `open`만 변경하세요. 전환 중 다시 열면 현재 위치에서 이어집니다.

Expo 플레이그라운드에서 **전환 효과**를 선택하면 사용 코드도 갱신됩니다. **BottomSheet → 긴 본문 → 전체 보기**에서 목록을 끝까지 내렸다가 맨 위로 올려 보세요. 본문을 여러 번 당긴 뒤 손잡이로 닫으면 `onOpenChange` 횟수는 열기와 닫기를 합쳐 2회 증가합니다.

## 검증과 배포

```sh
pnpm spec validate
pnpm build
pnpm spec check
pnpm test
pnpm verify:packages
pnpm verify:light
```

`generated/HoverCard.md`와 `generated/BottomSheet.md`에는 지원 플랫폼, 속성, 열림 상태와 접근성 안내가 있습니다. `generated/contracts.json`의 `platforms`와 `behavior`를 사용해 테스트와 예제를 선택합니다. React와 Vue는 같은 웹 계약을 실행합니다. 패키지 검증은 반대 플랫폼의 컴포넌트와 타입을 가져올 수 없는지 확인합니다.

웹에서는 포인터 이동, Tab, Escape, 링크 이동과 테마 전환을 확인하세요. 네이티브 실기기에서는 긴 본문 스크롤과 드래그를 구분하고, 회전 시 여백, VoiceOver·TalkBack의 제목 안내와 닫기 버튼 접근, Android 뒤로가기를 확인하세요.

[사용법](../README.md) · [아키텍처](architecture.md) · [테마 작성](themes.md)
