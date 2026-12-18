# Mirror repository

Publish selected paths from the source repository's full `main` history to the destination's `main`.

## 1. Process

1. Read the latest source `main`. Runs targeting the same destination in this source repository are serialized.
2. Use Node.js 24 to pass path rules to Git. Export the filtered history into a temporary bare repository with Git fast-export and fast-import. Preserve author and committer details, dates and messages. Drop empty commits and redundant merges. IDs can change and original commit signatures are removed.
3. Skip an empty selection. Otherwise verify destination access and skip an unchanged result. If destination `main` exists, its tip must be an ancestor of the filtered result. Otherwise the workflow stops before uploading.
4. Transfer LFS objects reachable from the filtered history, including older versions, then push only `main` without force. Each run processes the full history.

**Migrating from 0.7.7 or earlier** — Historical files, deleted content, commit messages and author email addresses may become visible to the destination. Review the entire selected history before enabling the workflow. Existing snapshot commits such as `Update files` usually have unrelated history. For a safe migration, use a separate empty repository with no existing `main` branch. Changing path rules can also break ancestry. This workflow never resets the destination.

## 2. Usage

### Token registration

In the source repository, open Settings → Secrets and variables → Actions and register `DESTINATION_REPO_TOKEN` with Contents read/write access to the destination only. The source uses the caller's read-only token.

### Input configuration

| Input | Required | Default | Description |
|---|---:|---|---|
| `runner` | No | `ubuntu-latest` | Runner with Git and Git LFS. The workflow sets up Node.js 24. |
| `destination-repository` | Yes | - | Another GitHub repository in OWNER/NAME format |
| `mirror-file` | Yes | - | Repository-relative file containing paths to include and `!` rules to exclude |

List the paths to mirror. Prefix a path with `!` to omit it from every commit. For example, `Game/` and `!Game/Content/` keep the project without its Content subtree. Exclusions take precedence regardless of line order. Commits that only change excluded paths are dropped.

Write one repository-relative path per line. Empty lines and lines starting with `#` are ignored. Without an inclusion, publishing is skipped even if exclusions are present. A bare `!` is invalid. A missing file fails the job. Directories include descendants. `*` matches within one path component and `**` can span directories. The reserved paths `.github/workflows/` and `destination-repo/` are always omitted. Include `.gitattributes` when using LFS.

Example `.github/mirror.list`

```text
Game/
!Game/Content/
!Game/**/*.local
Documents/Protos/
.gitattributes
.gitignore
```

### Workflow configuration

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

For merges performed with `GITHUB_TOKEN`, also trigger the caller after the merge workflow finishes using `workflow_run` or call the mirror as a dependent job. A push trigger alone can miss those merges.

## 3. Actions used

- `filter-repository-history`
- `verify-repository`
- `upload-git-lfs-objects`
- `push-changes`
