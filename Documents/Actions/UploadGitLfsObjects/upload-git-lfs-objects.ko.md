# upload-git-lfs-objects

구성된 원격 저장소로 한 브랜치의 Git LFS 객체를 업로드합니다. 먼저 Git 또는 `configure-lfs-remote`로 원격 저장소를 설정합니다.

Token은 `github.com`에 한정된 Git의 임시 인증 설정으로 전달하며, 대화형 자격 증명 입력은 비활성화됩니다. GitHub가 반환한 S3 업로드 URL에는 GitHub 인증 헤더를 보내지 않습니다.

## 입력값

| 입력값 | 필수 | 기본값 | 설명 |
|---|---:|---|---|
| `token` | 예 | - | 대상 저장소 쓰기 권한이 있는 GitHub Token |
| `repository-directory` | 예 | - | Git 저장소 디렉터리 |
| `remote-name` | 아니오 | `public` | 구성된 원격 이름 |
| `branch` | 아니오 | `main` | 업로드할 브랜치 |
| `all` | 아니오 | `true` | `true`이면 최신 버전에 LFS 파일이 없어도 브랜치 이력 전체의 객체를 업로드합니다. `false`이면 체크아웃에 LFS 파일이 있을 때 일반 LFS 푸시를 실행합니다. |
| `concurrent-transfers` | 아니오 | `5` | 동시에 업로드할 최대 LFS 객체 수 |
| `max-retries` | 아니오 | `3` | LFS 객체별 최대 재시도 횟수 |

## 입력 예시

```yaml
- uses: Sunnymoon724/kozae-forge/actions/upload-git-lfs-objects@main
  with:
    token: ${{ secrets.DESTINATION_REPO_TOKEN }}
    repository-directory: .
    remote-name: public
    branch: main
    all: false
    concurrent-transfers: 5
    max-retries: 3
```
