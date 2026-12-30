# Spec UI 보안 정책

## 취약점 비공개 제보

**취약점의 세부 내용, 재현 코드, 로그는 공개 이슈나 PR, 댓글에 올리지 마세요.**

[Spec UI 보안 탭](https://github.com/ony3000-lab/spec-ui/security)에 **Report a vulnerability** 버튼이 보이면 해당 양식으로 제보해 주세요.

버튼이 보이지 않으면 [이슈](https://github.com/ony3000-lab/spec-ui/issues/new)에는 아래 문구만 남기고, 관리자가 안내한 비공개 경로로 세부 내용을 보내 주세요.

> 보안 문제를 비공개로 제보할 연락 방법을 알려 주세요.

## 제보 범위와 필요한 정보

`@spec-ui/react`, `@spec-ui/vue`, `@spec-ui/react-native`, `@spec-ui/tailwind`와 사양 컴파일러, 생성기, CLI, 플레이그라운드에서 발견한 보안 문제를 제보해 주세요.

비공개 제보에 다음 정보를 포함하면 문제를 확인하는 데 도움이 됩니다.

- 영향을 받는 패키지 이름과 버전 또는 저장소 커밋 해시
- 실행 환경과 문제 발생 조건, 예상 동작과 실제 영향
- 가상의 데이터로 재현할 수 있는 최소한의 절차나 예제

비공개 제보에도 실제 토큰, 비밀번호, 개인 키, 개인정보를 포함하지 마세요. 의존성 관련 문제라면 [의존성 보안과 호환성 검증](docs/dependency-security.md)을 참고해 앱에 설치된 버전도 알려 주세요.

## 커밋 전 확인

- [`.gitignore`](.gitignore)는 환경변수 파일, 개인 키, 앱 서명 파일을 이름으로 구분합니다. 공유할 `.env.example`, `.env.sample`, `.env.template`에는 예시 값만 넣으세요. 저장소에서 추적하는 `.npmrc`에 인증 토큰을 직접 적지 마세요.
- [Git의 무시 규칙](https://git-scm.com/docs/gitignore)은 이미 추적 중인 파일에 적용되지 않습니다. 커밋 전에 `git status --short`와 `git diff --cached`로 파일 목록과 내용을 확인하세요.

## 인증 정보가 노출된 경우

1. **먼저 노출된 인증 정보를 폐기하거나 교체하세요.** 파일을 삭제해도 이전 커밋에 값이 남습니다.
2. 비밀값은 제외하고 파일 경로와 관련 커밋 해시를 위의 비공개 경로로 관리자에게 알려 주세요.
3. 이력 정리가 필요하면 관리자와 함께 [GitHub의 민감한 데이터 제거 가이드](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)를 따르세요.
