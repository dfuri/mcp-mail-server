# Issue tracker: Local Markdown

Issues and PRDs for this repo live as markdown files in `docs/issues/`.

## Conventions

- One feature per directory: `docs/<feature-slug>/`
- The PRD is `docs/prd/<feature-slug>.md`
- Implementation issues are `docs/issues/<feature-slug>/feat-<feature-slug>-<NNN>.md`, numbered from `001`
- Triage state is recorded as a `Status:` line near the top of each issue file (see `triage-labels.md` for the role strings)
- Comments and conversation history append to the bottom of the file under a `## Comments` heading

## When a skill says "publish to the issue tracker"

Create a new file under `docs/issues/<feature-slug>/` (creating the directory if needed).

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path. The user will normally pass the path or the issue number directly.

## When a skill says "push the issues to {git}"

Push the created issues under `docs/issues/<feature-slug>` to the given {git} repository using the filename as title.
