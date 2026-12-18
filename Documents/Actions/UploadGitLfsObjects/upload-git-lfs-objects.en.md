# upload-git-lfs-objects

Uploads Git LFS objects for one branch through an already configured remote. Set up the remote with Git or `configure-lfs-remote` first.

The token is passed through a temporary authorization configuration scoped to `github.com`, and interactive credential prompts are disabled. The S3 upload URLs returned by GitHub do not receive the GitHub authorization header.

## Inputs

| Input | Required | Default | Description |
|---|---:|---|---|
| `token` | Yes | - | GitHub token with destination repository write access |
| `repository-directory` | Yes | - | Git repository directory |
| `remote-name` | No | `public` | Configured remote name |
| `branch` | No | `main` | Branch to upload |
| `all` | No | `true` | With `true`, scan the branch history even if the tip has no LFS files and push all reachable objects. With `false`, use a regular LFS push when the checkout contains LFS files. |
| `concurrent-transfers` | No | `5` | Maximum simultaneous LFS uploads |
| `max-retries` | No | `3` | Maximum retries for each LFS object |

## Input example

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
