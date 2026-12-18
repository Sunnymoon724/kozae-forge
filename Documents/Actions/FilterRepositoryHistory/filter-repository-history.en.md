# filter-repository-history

Build a filtered copy of the full local `main` history under `RUNNER_TEMP`. The bare repository shares Git objects with the checkout and is valid only while that checkout exists. Filtering uses Git and Python 3.12 with pip to install git-filter-repo 2.47.0 in the temporary directory. No remote is configured in the result.

## Inputs

| Input | Required | Default | Description |
|---|---:|---|---|
| `mirror-file` | Yes | - | Repository-relative file containing paths to include and `!` rules to exclude |

For example, add `Game/` and `!Game/Content/` on separate lines. Exclusions take precedence over inclusions across the entire history. A list without inclusions returns `has-history: false` and an empty directory output. A missing file fails the action. See [path rules and migration](../../Workflows/MirrorRepository/mirror-repository.en.md). Empty commits and redundant merges are pruned. Commit IDs can change and original signatures are lost.

## Outputs

| Output | Default | Description |
|---|---|---|
| `directory` | - | Absolute path of the temporary bare repository |
| `has-history` | - | `true` when a filtered main branch exists. Skip publishing when `false`. |

## Input example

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
    mirror-file: .github/mirror.list
```

## Output example

```yaml
directory: /tmp/forge-mirror-abcdef/mirror.git
has-history: 'true'
```
