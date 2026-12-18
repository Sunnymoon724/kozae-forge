# Mirror repository

Publish selected paths from the source repository's full `main` history to the destination's `main`.

## 1. Process

1. Verify destination access and read the latest source `main`. Runs targeting the same destination in this source repository are serialized.
2. Filter a temporary bare clone. Preserve author and committer details, dates and messages. Drop empty commits and redundant merges. IDs can change and original commit signatures are removed.
3. Skip an empty or unchanged result. If destination `main` exists, its tip must be an ancestor of the filtered result. Otherwise the workflow stops before uploading.
4. Transfer LFS objects reachable from the filtered history, including older versions, then push only `main` without force. Each run processes the full history.

**Migrating from 0.7.7 or earlier** — Historical files, deleted content, commit messages and author email addresses may become visible to the destination. Review the entire selected history before enabling the workflow. Existing snapshot commits such as `Update files` usually have unrelated history. For a safe migration, use a separate empty repository with no existing `main` branch. Changing path rules can also break ancestry. This workflow never resets the destination.

## 2. Usage

### Token registration

In the source repository, open Settings → Secrets and variables → Actions and register `DESTINATION_REPO_TOKEN` with Contents read/write access to the destination only. The source uses the caller's read-only token.

### Input configuration

| Input | Required | Default | Description |
|---|---:|---|---|
| `runner` | No | `ubuntu-latest` | Runner with Git, Git LFS, Node.js, Python setup support and access to PyPI |
| `destination-repository` | Yes | - | Another GitHub repository in OWNER/NAME format |
| `include-file` | No | All paths | File listing allowed paths |
| `exclude-file` | No | Built-in exclusions | File listing additional excluded paths |

Supply at least one list. An explicit include list must contain a rule. Use one repository-relative path per line. Blank lines and lines starting with `#` are ignored. Directories include descendants. `*` matches within one path component and `**` can span directories. Exclusions take precedence. The workflow always excludes `.github/workflows/` and `destination-repo/`. Include `.gitattributes` when using LFS.

Example `.github/mirror-include.list`

```text
Game/
Documents/Protos/
.gitattributes
.gitignore
```

Example `.github/mirror-exclude.list`

```text
Game/Private/
Game/**/*.local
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
      include-file: .github/mirror-include.list
      exclude-file: .github/mirror-exclude.list
    secrets:
      DESTINATION_REPO_TOKEN: ${{ secrets.DESTINATION_REPO_TOKEN }}
```

For merges performed with `GITHUB_TOKEN`, also trigger the caller after the merge workflow finishes using `workflow_run` or call the mirror as a dependent job. A push trigger alone can miss those merges.

## 3. Actions used

- `verify-repository`
- `filter-repository-history`
- `upload-git-lfs-objects`
- `push-changes`
