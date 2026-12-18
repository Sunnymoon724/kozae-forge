# Mirror repository

Publish selected paths from the source repository's full `main` history to the destination's `main`.

## 1. Process

1. Read the latest source `main`. Runs targeting the same destination in this source repository are serialized.
2. Filter a temporary bare clone. Preserve author and committer details, dates and messages. Drop empty commits and redundant merges. IDs can change and original commit signatures are removed.
3. Skip an empty selection. Otherwise verify destination access and skip an unchanged result. If destination `main` exists, its tip must be an ancestor of the filtered result. Otherwise the workflow stops before uploading.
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
| `mirror-file` | Yes | - | Repository-relative path to the single list of files and directories to mirror |

Only listed paths are mirrored. Replace previous path inputs with `mirror-file`. For a partial directory, list just the subdirectories and files you want. Review the resulting paths before switching.

Write one repository-relative path per line. Empty lines and lines starting with `#` are ignored. An empty list skips publishing. A missing file fails the job. Directories include descendants. `*` matches within one path component and `**` can span directories. The reserved paths `.github/workflows/` and `destination-repo/` are always omitted. Include `.gitattributes` when using LFS.

Example `.github/mirror.list`

```text
Game/Source/
Game/Config/
Game/Game.uproject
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
