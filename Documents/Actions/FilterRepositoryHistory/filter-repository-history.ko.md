# filter-repository-history

로컬 `main`의 전체 이력에서 지정한 경로만 남긴 임시 저장소를 `RUNNER_TEMP`에 만듭니다. 작업 트리가 없는 이 저장소는 원본 체크아웃과 Git 객체를 공유하므로 같은 작업 안에서 사용합니다. Git과 Python 3.12가 필요하며 pip로 임시 디렉터리에 git-filter-repo 2.47.0을 설치합니다. 결과에는 원격 저장소가 설정되어 있지 않습니다.

## 입력값

| 입력값 | 필수 | 기본값 | 설명 |
|---|---:|---|---|
| `include-file` | 아니오 | 모든 경로 | 유지할 파일과 폴더를 한 줄 이상 작성한 목록의 저장소 기준 경로 |
| `exclude-file` | 아니오 | 기본 제외 경로 | 추가로 제외할 경로 목록의 저장소 기준 경로 |

목록 파일을 하나 이상 지정합니다. [경로 규칙과 이전 방법](../../Workflows/MirrorRepository/mirror-repository.ko.md)을 확인하세요. 빈 커밋과 불필요해진 병합 커밋은 제거됩니다. 커밋 ID는 달라질 수 있고 서명은 제거됩니다.

## 출력값

| 출력값 | 기본값 | 설명 |
|---|---|---|
| `directory` | - | 임시 Git 저장소의 절대 경로 |
| `has-history` | - | 필터링 후 main 브랜치가 있으면 `true`이며 `false`이면 게시를 건너뜁니다. |

## 입력 예시

```yaml
- uses: actions/checkout@v4
  with:
    ref: main
    fetch-depth: 0
    persist-credentials: false
- uses: actions/setup-python@v5
  with:
    python-version: '3.12'
- uses: Sunnymoon724/kozae-forge/actions/filter-repository-history@main
  id: history
  with:
    include-file: .github/mirror-include.list
    exclude-file: .github/mirror-exclude.list
```

## 출력 예시

```yaml
directory: /tmp/forge-mirror-abcdef/mirror.git
has-history: 'true'
```
