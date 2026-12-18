# 저장소 미러링

원본 저장소의 `main` 전체 이력에서 지정한 경로를 추출해 대상 저장소의 `main`에 반영합니다.

## 1. 처리 방법

1. 원본의 최신 `main`을 가져옵니다. 같은 원본에서 같은 대상을 향한 미러링은 한 번에 하나씩 실행합니다.
2. Node.js 24에서 경로 규칙을 Git에 전달합니다. Git의 fast-export와 fast-import로 선택한 경로의 이력을 임시 저장소에 구성합니다. 작성자와 커미터 정보, 날짜, 메시지를 유지하고 빈 커밋과 불필요해진 병합 커밋은 제거합니다. 커밋 ID는 달라질 수 있으며 기존 서명은 제거됩니다.
3. 결과가 비어 있으면 건너뜁니다. 결과가 있으면 대상 저장소 쓰기 권한을 확인하고 대상과 같으면 건너뜁니다. 대상 `main`의 마지막 커밋이 필터링한 이력에 없으면 업로드 전에 중단합니다.
4. 필터링한 이력에 포함된 과거 버전까지 LFS 객체를 전송한 뒤 `main`만 일반 푸시합니다. 매번 전체 이력을 처리합니다.

**0.7.7 이하에서 이전할 때** 과거에 삭제한 파일, 커밋 메시지, 작성자 이메일도 대상에 공개될 수 있습니다. 적용 전 선택 경로의 전체 이력을 검토하세요. 기존에 `Update files` 같은 커밋으로 동기화한 대상은 대개 이력이 달라 자동으로 이어지지 않습니다. 이 경우 별도 저장소의 비어 있는 대상에 먼저 적용하세요. 경로 목록 변경으로 이력이 달라질 때도 자동으로 덮어쓰지 않습니다.

## 2. 사용 방법

### 토큰 등록

원본의 Settings → Secrets and variables → Actions에 `DESTINATION_REPO_TOKEN`을 등록합니다. 대상 저장소에만 Contents 읽기·쓰기 권한을 부여하세요. 원본 조회에는 호출한 워크플로우의 읽기 전용 토큰을 사용합니다.

### 입력값

| 입력값 | 필수 | 기본값 | 설명 |
|---|---:|---|---|
| `runner` | 아니오 | `ubuntu-latest` | Git과 Git LFS가 설치된 러너. 워크플로우에서 Node.js 24를 설정합니다. |
| `destination-repository` | 예 | - | OWNER/NAME 형식의 다른 GitHub 저장소 |
| `mirror-file` | 예 | - | 포함할 경로와 `!` 제외 규칙을 적은 목록 파일의 저장소 기준 경로 |

미러링할 경로를 적고, 제외할 경로 앞에는 `!`를 붙입니다. 예를 들어 `Game/`과 `!Game/Content/`를 한 줄씩 적으면 모든 커밋에서 해당 Content 폴더가 빠집니다. 줄 순서와 관계없이 제외 규칙이 우선하며, 제외한 경로만 변경한 커밋은 생략합니다.

저장소 루트 기준으로 한 줄에 한 경로를 작성합니다. 빈 줄과 `#`으로 시작하는 줄은 무시합니다. 포함 경로 없이 제외 규칙만 있거나 목록이 비어 있으면 전송을 건너뜁니다. 파일이 없거나 경로 없이 `!`만 적으면 작업이 실패합니다. 폴더는 하위 경로를 포함합니다. `*`는 한 경로 구간 안에서, `**`는 여러 폴더에 걸쳐 일치합니다. 예약 경로인 `.github/workflows/`와 `destination-repo/`는 항상 제외합니다. LFS를 사용하면 `.gitattributes`도 포함하세요.

`.github/mirror.list` 예시

```text
Game/
!Game/Content/
!Game/**/*.local
Documents/Protos/
.gitattributes
.gitignore
```

### Workflow 설정

```yaml
name: Mirror repository

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

jobs:
  mirror:
    uses: Sunnymoon724/kozae-forge/.github/workflows/mirror-repository.yml@main
    with:
      destination-repository: OWNER/DESTINATION-REPOSITORY
      mirror-file: .github/mirror.list
    secrets:
      DESTINATION_REPO_TOKEN: ${{ secrets.DESTINATION_REPO_TOKEN }}
```

`GITHUB_TOKEN`으로 자동 병합하는 경우 `push`만으로는 미러링이 누락될 수 있습니다. 호출 측에 자동 병합 완료 시 실행하는 `workflow_run`을 추가하거나 병합 후속 작업으로 미러링을 호출하세요.

## 3. 사용 Action

- `filter-repository-history`
- `verify-repository`
- `upload-git-lfs-objects`
- `push-changes`
