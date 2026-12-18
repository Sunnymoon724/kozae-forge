# Changelog

## 0.7.11

- Run repository mirroring with Node.js 24 and native Git history filtering. Remove the Python setup step and package installation.

## 0.7.10

- Support `!` exclusions in `mirror-file` across all mirrored commits. Exclusions override inclusions in any order. Lists with only exclusions skip publishing.

## 0.7.9

- Replace the mirror workflow and history filter inputs `include-file` and `exclude-file` with one required `mirror-file`. Only listed paths are mirrored. Empty lists skip publishing.

## 0.7.8

- Mirror filtered main history with original commit metadata and historical LFS objects. Skip empty commits and reject divergent destinations. Existing snapshot destinations may need migration.

## 0.7.7

- Archive Notion page blocks sequentially and retry temporary HTTP 409 conflicts when clearing a page.

## 0.7.6

- Skip branch merges when the source and target commit trees have identical file contents, avoiding history-only merge commits.

## 0.7.5

- Isolate each generated commit file by run, attempt, tag, and date so self-hosted runners cannot reuse another member's data.

## 0.7.4

- Render inline Markdown bold text in Notion content while preserving headings, lists, and links.

## 0.7.3

- Trust only the current checkout in review-branch commit and push Git commands so self-hosted runner services can publish generated pull requests.

## 0.7.2

- Allow unauthenticated local OpenAI-compatible requests, including Ollama, while retaining API-key validation for remote providers.

## 0.7.1

- Scoped `safe.directory` to commit-collection Git commands so self-hosted runner services can read checkouts owned by another account.
- Set up Node.js 24 in each commit-content Workflow job that runs Node scripts, including self-hosted runners without `node` on `PATH`.

## 0.7.0

- Added reusable Workflows for generating content from commits and summarizing selected UTF-8 files into a single Notion database entry, with caller-provided prompts and titles.
- Added optional Notion upsert, date, and image handling in the file-summary Workflow; removed the redundant publishing wrapper.
- Split date resolution, multi-day commit collection, weekly-log collection, media linking, issue comparison, and pull-request operations into focused Actions.
- Improved reliability with author-specific artifacts, empty-result handling, UTF-8-safe AI input chunking, and guarded pull-request branch updates.
- Moved project-specific issue/Notion orchestration, weekly-report composition, and blog title handling to their caller repositories; removed superseded Forge components.
- Fixed Action metadata output descriptions so GitHub can load the branch-merge and commit-date Actions.

## 0.6.7

- Removed the GitHub issue-comment webhook Worker and disabled issue-comment events in the reusable issue-mirroring workflow.

## 0.6.6

- Added an option to exclude merge commits from reusable commit-log generation.

## 0.6.5

- Used the caller's automatically issued `GITHUB_TOKEN` directly in the reusable workflow, retaining the custom token secret only for caller compatibility.

## 0.6.4

- Removed CommonJS `require()` from the reusable workflow's ESM-detected Node.js script to prevent ambiguous module format errors.

## 0.6.3

- Fixed Node.js workflow scripts failing on Node.js 22+ by keeping `require()` and `await` inside async functions.

## 0.6.2

- Merged source branches directly into the target when conflict-free, creating a pull request and optional Discord alert only when a merge conflict occurs.
- Kept the previous build-result input for compatibility while making it optional for new callers.

## 0.6.1

- Added a reusable Windows Action for building Unreal project targets with configurable engine, project, platform, and configuration inputs.

## 0.6.0

- Added a reusable Workflow that creates or reuses a pull request, merges it after a successful caller build, and sends optional Discord notifications for build or merge exceptions.

## 0.5.0

- Added a reusable Workflow for merging multiple branches into a target branch in order.

## 0.4.24

- Disabled reasoning output for OpenAI-compatible content requests so the generated content is returned in the expected response field.

## 0.4.23

- Included the hidden `.commit-data` directory when uploading the collected commits artifact.

## 0.4.22

- Added diagnostic logs for commit collection and generated commit files.

## 0.4.21

- Always created the commit collection artifact with an empty marker when the selected range has no commits.

## 0.4.20

- Skipped downloading the commit collection artifact when the selected date range has no commits.

## 0.4.19

- Skipped Git LFS file downloads while cloning destination repositories to reduce mirror time and memory use.

## 0.4.18

- Made mirrored issue collection include the destination issue title so Notion entries can be found without a missing source-issue property.
- Updated the Project Durian mirror workflow to use the existing Notion title property.

## 0.4.17

- Changed the mirrored issue link label in Notion entries to [이슈 링크].
- Added stable source issue number lookup for Notion entries.
- Added Notion entry archiving for removed or deleted mirrored issues.
- Removed the issue-specific Notion publishing wrapper; workflows now compose the existing Notion actions directly.

## 0.4.16

- Added a composite action to sync mirrored public issues to Notion.

## 0.4.15

- Extended Notion database publishing with inferred title properties, Status fields, inline content, and Markdown block conversion.
- Kept existing plain-text publishing behavior as the default.

## 0.4.14

- Added the `issue-only` option for filtering pull request comments from `issue_comment` workflows.

## 0.4.13

- Added Notion PNG/GIF uploads and image blocks for database entries.

## 0.4.12

- Added single-issue mirroring, missing-label handling, full mirror reconciliation, and safe deletion of mirrors whose source issues were deleted.

## 0.4.11

- Fixed the `find-mirrored-issue` output description YAML so the Action can load correctly.
- Quoted comma-containing flow-style YAML descriptions so all reusable Actions load correctly.

## 0.4.10

- Added reusable review Actions for Git diffs, SHA-range commits, branch configuration checks, and open-issue collection.
- Renamed Git commit collection Actions to `collect-commits-by-time` and `collect-commits-by-sha`.
- Removed the redundant repository input from `collect-commits-by-sha`; source URLs use the running repository.

## 0.4.9

- Extended `generate-commit-log` to process one date or a date range and combine generated files into one artifact.

## 0.4.8

- Fixed input normalization order in 20 Actions so hyphenated inputs are available before each Action reads them.

## 0.4.7

- Fixed `request-content` input normalization so hyphenated inputs such as `api-base` and `api-key` are available before the API request starts.

## 0.4.6

- Scoped Git LFS authorization headers to `github.com` so GitHub credentials are not sent to presigned S3 upload URLs.

## 0.4.5

- Forced the Git LFS upload process to use HTTP/1.1 to avoid self-hosted Runner S3 upload failures caused by HTTP/2 transport incompatibility.

## 0.4.4

- Increased the default Git LFS concurrent uploads to five while keeping three retries per object.

## 0.4.3

- Set balanced Git LFS upload defaults of three concurrent transfers and three retries per object to avoid long-running failed mirror jobs.

## 0.4.2

- Reduced Git LFS uploads to one concurrent transfer, increased per-object retry handling, and extended the upload timeout for unreliable self-hosted Runner networks.

## 0.4.1

- Fixed GitHub Token input forwarding and replaced token-bearing Git URLs with authorization headers for clone, LFS upload, and push operations.
- Renamed the destination repository Secret from `PUBLIC_REPO_TOKEN` to `DESTINATION_REPO_TOKEN` for public and private destinations.
- Reused an existing open pull request when generated-content synchronization runs again for the same branch.
- Added non-interactive authentication and a timeout to destination repository cloning.
- Changed Git HTTPS authentication to Basic authorization headers for GitHub token compatibility without exposing the token in repository URLs.
- Updated related English and Korean documentation.

## 0.4.0

- Replaced the `sync-files` Action with `copy-folder` and added exclusion-list support.
- Converted all reusable Actions to single Node.js 24 Actions that run on Linux and Windows.
- Added an optional `runner` input to every reusable Workflow, defaulting to `ubuntu-latest`.
- Replaced the remaining Bash file staging step in `refine-documents` with the cross-platform `copy-file` Action.
- Fixed hyphenated input handling across all Node.js Actions and added a non-interactive push timeout.
- Replaced token-bearing Git URLs with HTTP authorization headers for clone, LFS upload, and push operations.
- Updated related workflows, English and Korean documentation, and README entries.

## 0.3.16

- Added `copy-file`, `copy-folder`, `validate-npm-build`, and `notify-webhook` Actions.
- Updated `generate-commit-log` to create generated files in the job workspace root and pass them through the `generated-content` artifact.
- Organized the English and Korean README feature lists by category.

## 0.3.15

- Removed the single-author input from Git commit collection and commit log generation.

## 0.3.14

- Used a non-hidden directory for refined document artifacts.

## 0.3.13

- Used the calling repository token when collecting source issues for issue mirroring.

## 0.3.12

- Fixed YAML input metadata for the Git commit collection Action.

## 0.3.11

- Removed the redundant content artifact download Action.

## 0.3.10

- Consolidated Git LFS initialization into remote configuration.

## 0.3.9

- Consolidated file reading into content preparation and file writing or copying into content saving.

## 0.3.8

- Removed duplicate commit collection and content file copy Actions.

## 0.3.7

- Fixed YAML output metadata for the Git commit collection Action.

## 0.3.6

- Added metadata descriptions for the Git commit collection Action inputs and outputs.

## 0.3.5

- Added metadata descriptions for content request, content preparation, and Notion page lookup Actions.

## 0.3.4

- Added descriptions for content-size validation Action inputs.

## 0.3.3

- Standardized Action metadata descriptions in English.

## 0.3.2

- Renamed `upload-lfs` to `upload-git-lfs-objects`.

## 0.3.1

- Renamed focused Actions to match their responsibilities and removed the duplicate `generate-content` Action.

## 0.3.0

- Added reusable Notion page and database entry publishing Workflows.

## 0.2.11

- Separated document source collection from document target mapping.

## 0.2.10

- Separated content generation, Notion publishing, and Git LFS remote configuration responsibilities.

## 0.2.9

- Separated Git commit collection from date-range calculation.

## 0.2.8

- Separated destination repository cloning from Git LFS initialization.
- Added focused content preparation, content-size validation, and AI request Actions.

## 0.2.6

- Renamed the Notion URL input to `source-url`.

## 0.2.5

- Renamed the Notion URL input to `data-source-url` to match the public Action interface.

## 0.2.4

- Replaced `publish-notion-database`'s `data-source-id` input with a Notion `database-url` input.

## 0.2.3

- Replaced `generate-commit-log`'s `output-file` input with `output-directory` and `tag` inputs.

## 0.2.2

- Updated `save-content` to save a provided source file without downloading artifacts.

## 0.2.1

- Always upload generated commit logs as the `generated-content` artifact, including when `output-file` is set.

## 0.2.0

- Updated repository Workflows and Actions.

## 0.1.2

- Improved `publish-notion-database` to create or update entries by title.
- Added grouping and optional date property inputs for Notion database entries.
- Added trash-page handling and detailed Notion API error diagnostics.
- Updated Notion API block handling for `2026-03-11`.
- Added author filtering and author names to `collect-commits` output.
- Updated commit author display to `forge-bot`.

## 0.1.1

- Added reusable commit log generation and content saving Workflows.
- Added reusable content, commit, push, copy, and commit collection Actions.
- Added Korean and English documentation for Workflows and Actions.
- Added configurable AI API, model, prompt, time range, and output options.

## 0.1.0

- Initial release
- Added reusable GitHub Actions for repository mirroring and file synchronization
