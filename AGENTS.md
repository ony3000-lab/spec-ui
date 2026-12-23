# Codex 지침

## 구현 지침

- 새 컴포넌트의 사양을 작성하거나 구현하기 전에 [컴포넌트 추가 판단 가이드](docs/component-scope.md)를 먼저 읽고, 기존 컴포넌트를 활용·확장할지, Spec UI에 새로 추가할지, 제품 프로젝트에서 관리할지 판단한다.
- 기존 컴포넌트에 속성이나 Variant를 추가하기 전에 [컴포넌트 속성 및 Variant 확장 판단 가이드](docs/props-and-variants.md)를 먼저 읽고, 기존 API 활용, 토큰·사양 변경, 공통 API 확장, 제품 프로젝트에서의 구현 중 어떤 방법이 적절한지 판단한다.
- 작업은 논리 단위로 나눠서 구현하고, 단위별 구현이 끝날 때마다, 변경된 코드가 있으면 커밋한다.

## 디자인 토큰 정렬 지침

`specs/tokens/*.yaml`에서 디자인 토큰을 추가하거나 수정할 때 다음 규칙을 유지한다.

- `tokens`에서 마지막 점(`.`) 앞까지의 경로가 같은 키를 한 그룹으로 묶는다. 예를 들어 `font.size`와 `font.weight`는 별도 그룹이다. 그룹은 알파벳순으로 정렬하고 그룹 사이에 빈 줄을 하나 둔다.
- 그룹 안에서 단계가 없는 항목은 이름을 알파벳순으로 정렬한다. 크기·굵기·자간 등은 작은 단계부터 배치하고, 새 단계도 해당 순서에 맞춰 넣는다.
  - `control`은 `sm → md → lg`, `spacing`은 `sm → md` 순서로 둔다.
  - `font.size`와 `font.lineHeight`는 `xs → sm → base → lg → xl` 순서로 둔다.
  - `font.weight`는 `regular → medium → semibold → bold` 순서로 둔다.
  - `font.letterSpacing`은 `tight → normal → wide` 순서로 둔다.
- `font.size.sheetTitle`처럼 특정 용도의 토큰은 해당 그룹의 공통 단계 뒤에 모아 이름순으로 정렬한다.
- `typography`는 조합 이름을 알파벳순으로 정렬하고, 각 조합의 필드는 `fontSize → lineHeight → letterSpacing` 순서를 유지한다.
- `dark.yaml`이 있으면 두 테마 파일(`light.yaml`, `dark.yaml`)에서 색상 토큰의 키 순서와 그룹 사이의 빈 줄 위치를 일치시킨다.

## 커밋 지침

- 커밋은 하나의 논리적 변경만 담도록 작고 명확하게 만든다.
- 커밋 메시지는 한국어로 작성하고, 간결한 명령형 또는 작업 요약형 문장을 사용한다.
- 제목 줄 끝에는 마침표를 붙이지 않는다.
- 변경 이유, 트레이드오프, 마이그레이션 메모가 diff만으로 명확하지 않을 때만 본문을 추가한다.
- 생성 파일이나 관련 없는 변경사항을 같은 커밋에 포함하지 않는다.
- 커밋하기 전에 `git status --short`로 의도한 파일만 스테이징됐는지 확인한다.
- Codex가 변경을 도왔을 때는 GPG 서명을 생략하고 `git commit --no-gpg-sign`을 사용한다.
- Codex가 변경을 도왔을 때는 커밋 메시지에 `Co-Authored-By` trailer를 추가한다.
