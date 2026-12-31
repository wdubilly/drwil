# Recipe: create a release (tag + release note)

Goal: mark a merged workstream with a Git tag (`vX.Y.Z`) and a release
note, on GitHub (`gh`) or GitLab (`glab`), the forge being detected from
the repository, without publishing to npm and without committing any file
(compatible with a "no direct commit on the main branch" contract, if
adopted).

The release module is **installed by default** by the kit, at
installation and at update; installing it publishes nothing. On this
repository it comes from the template
(`packages/drwil/templates/common/base/.githooks/`). Like a commit or a
push, its scripts only run on the user's explicit request, never on their
own in CI.

## What is installed

In `.githooks/`: `.githooks/create-release.mjs` (if present) computes the
version, posts the tag and the release (its messages and version logic in
`.githooks/create-release-texts.mjs` (if present) and
`.githooks/create-release-version.mjs` (if present));
`.githooks/release-review.mjs` (if present) reviews `README.md`,
`docs/features.md` and `docs/architecture.md` before any tag, preview
included: a document unchanged since the latest tag must be recorded
« unchanged » with its reason, one line of `docs/release-review.md`
(if present) (`- vX.Y.Z — README.md — unchanged: <reason>`, the document's
name between backticks), and a document still carrying skeleton text
blocks the release; `.githooks/acceptance-sheet.mjs` (if present) writes
the candidate's sheet (with `.githooks/acceptance-sheet-texts.mjs`
(if present), `.githooks/acceptance-sheet-works.mjs` (if present) and
`.githooks/acceptance-sheet-ci.mjs` (if present));
`.githooks/release-verdict.mjs` (if present) and
`.githooks/release-verdict-poll.mjs` (if present) record the human
verdict; `.githooks/promote-release.mjs` (if present) promotes; and
`.githooks/recette-note.mjs` (if present) writes the acceptance note (with
`.githooks/recette-note-texts.mjs` (if present)).

**A version of the project is never overwritten.** A file of the module that
`drwil init` never installed and that differs from every published version (the
project's own script, a manual copy changed since) is left as it is; `init` then
writes **no** file of the module and says which files hold it back. To move to
the kit's version: on a branch, move or delete those files, commit, then run
`npx drwil init` again. An untouched manual copy is refreshed; a file installed
by the kit then changed by the project is kept and reported.

Human attestations first: none due nor refused (recipe « attest a contract », 3).

## Publication green light

Creating the release (step 3 below) posts a tag and a note that everyone
sees: by default it is a gesture **after agreement** — the agent shows
the `--dry-run` result and waits for the human's yes before creating
anything.

The human can give that yes **at launch** instead, so that a queue of
workstreams run by sub-agents (which cannot ask a question) publishes
without stopping: an explicit sentence in the request that launches the
workstream or the queue, naming the version — e.g. « publication green
light: v1.4.0 ». The agent that orchestrates passes it verbatim to the
sub-agent in charge of the release. With that green light, the agent
runs the `--dry-run`, then creates the release only if the computed
version is the one named and the script refused nothing; otherwise, or
without a green light, it stops after the `--dry-run` and gives the human
the exact command to run. The green light covers one release, never the
following ones, and never an npm publication (see « Assumed limits »).

## Required OS: green CI before the release

On this repository, `release.requiredOs` in `.drwil/ia-first.json` lists
`ubuntu-latest`, `windows-latest` and `macos-latest`: a pull request and a
push on master only test Ubuntu (QUA-045), the three OS are tested on a
release tag and on a manual run of the workflow.
`node .githooks/create-release.mjs` (direct release or `--candidate`) and
`node .githooks/promote-release.mjs` refuse,
without creating any tag or release, as long as one of those OS has no
successful job of the test suite that really ran its steps on the commit
concerned (`HEAD`, or the candidate's commit); a job whose test steps were
skipped never counts, nor in the acceptance sheet. The suite is
`release.testJobs`, here `kit-tests` and its matrix: a green CodeQL proves
no OS. The refusal names the missing
OS and the command; `gh` unavailable is a refusal too, never a release
guessed green; `--dry-run` says it without refusing. The setting is
absent by default in the kit's template (an update never adds it). On
GitLab no OS can be proven: the refusal says so without calling `gh`;
empty the setting to publish. On GitHub, the order is then:

1. Run the workflow on the commit to release:
   `gh workflow run ia-first.yml --ref master`.
2. Wait for the three OS to be green on that commit (`gh run watch`).
3. Create the release (method below). A candidate's tag push also runs
   the three OS on its commit: wait for it before the promotion.

## Method

On GitLab the release is created by `glab release create` (never over an
existing one), so `glab` must be installed and logged in; `gh` plays that
part on GitHub.

1. Preview without creating anything: `node .githooks/create-release.mjs
   --dry-run` — shows the last tag, the detected bump (major/minor/patch)
   and the next version.
2. The version: when there are publishable npm packages (tracked
   package.json, with a `name`, without `"private": true`), the tag is
   **`v` + their `version`** — single source, decided in a PR with
   `npm version patch|minor|major --no-git-tag-version`. The script refuses
   (exit 1, `--dry-run` included) a tag that already exists, a version that
   does not increase, or packages that disagree. Without an npm package,
   the version is computed *best-effort* from commit messages since the
   last tag, Conventional-Commits style (`feat:` → minor, announced
   breaking change → major, otherwise patch by default); with packages,
   that computation is only a displayed suggestion. In the same PR, if the
   project keeps a `CHANGELOG.md` (if present), its « Unreleased » section, fed by the
   last increment of each workstream's BUILD, is renamed to that version (a new empty
   « Unreleased » above it).
3. Create for real, after the human's agreement or with the green light
   given at launch (see above): `node .githooks/create-release.mjs`
   (annotated tag pushed to `origin`, then `gh release create` or
   `glab release create`, with `--notes-file <acceptance note>`, if the
   tool is available and authenticated; the note « without verdict » is the
   body of the release).
4. If the repo contains one or more publishable npm packages (tracked
   package.json, with a `name`, without `"private": true`), a tarball
   (`npm pack`) is built for each and attached as a downloadable asset on
   the GitHub release — handy to hand the package to someone to try
   without publishing to npm (that is the case of `packages/drwil` on this
   repository). `--dry-run` lists the packages that would be packed
   without building anything.
5. Wrong version for once (miscalculated tag): delete the tag (`git tag
   -d vX.Y.Z && git push origin :refs/tags/vX.Y.Z`) and rerun once the
   fix is in place — never rewrite shared history.

## A release published without its tarball (this repository)

A release created from the GitHub page carries no file. On this repository,
`.github/workflows/paquet-release.yml` (if present) starts when a release is
published and attaches `drwil-X.Y.Z.tgz` itself (QUA-350 to QUA-355):

- it waits for the CI of the tag, green on the three required OS (90 minutes
  at most), then builds the tarball on the tag's commit, prints its sha256 and
  attaches it; until then the release has no tarball, and the README address
  answers 404;
- a release that already carries the tarball is left as it is;
- it fails, attaching nothing, when the CI of the tag is red or when the tag
  is not `v` + the version of `packages/drwil/package.json` (a candidate
  `vX.Y.Z-rc.N` included: `.githooks/create-release.mjs` attaches its tarball, so the
  red run changes nothing).

To catch up on a release already published, or after rerunning a red CI:
`gh workflow run paquet-release.yml -f tag=vX.Y.Z` (or « Run workflow » on
the Actions page). A tag with no CI run needs one first:
`gh workflow run ia-first.yml --ref vX.Y.Z`.

## Acceptance before publication (candidate, verdict, promotion)

GitHub only: candidates, their verdict and their promotion are not
supported on GitLab, which has no pre-release. There, `--candidate`
(preview included), the verdict and the promotion say so and stop before
any call to the forge; `team` mode has no path there yet.

When an acceptance team that does not read the repository validates each
version, its approval conditions the publication: it tests the tarball
before the final release.

1. Candidate: `node .githooks/create-release.mjs --candidate --dry-run`
   shows the version and the generated acceptance sheet without building
   or publishing anything; without `--dry-run` (after the human's yes or
   the publication green light, as above), the tag `vX.Y.Z-rc.N` is pushed
   and a GitHub **pre-release** carries the tarball and the sheet (attached
   and as its note). The sheet is generated, never written by hand: on top,
   the points to validate (human criteria of each brief in its last
   version, known limits — « not tried for real yet » when the limit says
   so —, attestations to redo), each with a stable ID `vX.Y.Z-P<n>` and its
   workstream's PR; below, the non-regression already proven (`drwil
   verify` verdict, not counting the rule against direct work on the main
   branch where the release is created, contracts proven by a test, OS
   tested by the CI, tarball fingerprint).
2. Verdict — **a human gesture, never run by an agent**, like `drwil
   attest`: `node .githooks/release-verdict.mjs vX.Y.Z-rc.N --approve`, or
   `--reserve <point>` / `--refuse <point>` for each point concerned. It is
   recorded on the pre-release with who gave it and when (no commit); each
   reserve and each refusal becomes an issue, which the agent sorts with
   the recipe « fix a defect » (defect to fix or intent).
   From the chat (Claude Code), the human gives the same verdict by
   answering a poll: the agent prepares it with
   `node .githooks/release-verdict-poll.mjs vX.Y.Z-rc.N` and the same
   options (it runs the same checks and writes nothing), then asks the
   printed `drwil-verdict` poll unchanged, with no answer, default or
   recommendation. Only the human's answer, read by the hook, records the
   verdict, as in the terminal; a sheet changed during the question records
   nothing. The terminal stays possible. Under Copilot CLI, the printed
   poll goes through `node .claude/hooks/copilot-polls.mjs` (pipe) and its
   output is given to `ask_user` as is.
3. Promotion: `node .githooks/promote-release.mjs vX.Y.Z-rc.N --dry-run`,
   then without `--dry-run` (same green light as a release). Refused without a
   verdict, when refused, or, except in `team` mode, while an attestation is due;
   otherwise the final release `vX.Y.Z` is created on the same commit with the
   same tarball (fingerprint checked), the reserves listed in its note. It becomes
   `releases/latest`, which never shows a pre-release: a README links there once.
4. Acceptance note: right after the release, the promotion opens a pull
   request carrying the version note, one file per version, named after it, in the `recettes` folder under `docs` (sheet, verdict, reserves,
   who and when, tarball fingerprint) on a dedicated branch
   `recette/vX.Y.Z` — built without touching the working tree, the index
   or the current branch, and never overwriting an existing remote branch.
   The tag and the release never depend on that PR: if it fails, the script
   says so with the catch-up command (`node .githooks/recette-note.mjs
   vX.Y.Z <note file>`, or `gh pr create` when only the PR failed) and the
   note is kept in a file. A version released directly, without a
   candidate (mode `solo`), gets the same note marked « without verdict »
   (with a « to complete » block for the human) as the **body of its
   release** (`gh release create --notes-file`, or
   `glab release create --notes-file` on GitLab): no branch, no PR.
   `--dry-run` shows the note and where it goes, without creating anything.

## From the version bump to the release, in one run

`.githooks/release-gesture.mjs` (if present) chains the whole path for
`release.mode` `solo` on GitHub or GitLab: the version (the one the packages already
carry past the latest tag, otherwise computed from the commits), the
changelog (the entries of « Unreleased » move under the version), the
documents you prepared without committing them (the review of the previous
section must be done), a version commit on a branch `release/vX.Y.Z`, the
project's trial, a pull request, its CI, the merge of the very commit
tested, the CI of the main branch on the merge commit, the required OS (it
runs the workflow itself), then the tag and the release.

- `node .githooks/release-gesture.mjs` **only shows the announcement**:
  version, content and files. It publishes nothing.
- **The gesture**: one human answer, given on that announcement, leads to
  the published release. It is recorded only in one of two ways, never by
  an option, an argument or a piped text, and the agent can neither give it
  nor replace it:
  - from the chat, `node .githooks/release-gesture.mjs poll` prints the
    `drwil-release` poll (it writes nothing); the agent asks it unchanged
    (Copilot CLI: piped through `node .claude/hooks/copilot-polls.mjs`),
    and only the human's answer, read by the tool's hook
    (`.claude/hooks/release-poll.mjs` (if present)), records the agreement.
    No `[drwil]` message after the answer: nothing is recorded, use the
    terminal;
  - without a poll in the tool, **the human** runs
    `node .githooks/release-gesture.mjs agree` in an interactive terminal
    and types the announced version; it records the agreement and publishes
    at once.
- After the poll, `node .githooks/release-gesture.mjs run` (in the
  background: each step waits up to an hour) publishes what was agreed.
  A changed version or content stops it.
- The agreement is kept in the governance state: a resuming session reads
  it in the state reminder and runs `run` again. After an interruption that
  left a tag, `run` says whether the release is published or incomplete.
  It is cleared once published or failed: a new attempt needs a new answer.
  Starting a workstream drops it; so does
  `node .githooks/release-gesture.mjs cancel`, which, during a run, stops
  it before the tag.
- It starts from the main branch, up to date, in `SCOPING`, with nothing
  modified but the release documents and changelogs.
- **Safe stops**: a failing check, a red or missing CI, a missing required
  OS, a failing trial, another version or content than announced, a main
  branch that moved: nothing is published and the cause is said. The pull
  request not merged is closed, its branch kept, your prepared documents put
  back. After a merge, the version stays on the main branch without a tag:
  fix the cause (through a pull request if it is the code) and run it again.
  It never fixes code.
- **On GitLab** (not tried for real: tested against a simulated `glab`
  only) the path is the same, through `glab`: a merge request, its
  pipeline, its merge through the API held to the commit tested, the push
  pipelines of the main branch, then the tag and the release
  (`.githooks/release-gesture-gitlab.mjs` (if present)). It needs merge
  commits (« Merge method »: merge commit, with or without semi-linear
  history; fast-forward is refused before merging), and `release.requiredOs`
  must be absent: no required OS can be proven on GitLab, so the gesture
  refuses at once.
- **Incomplete publication** (tag without its release, release left a
  draft or missing a file, or state unknown): exit code 3 and the catch-up
  command. It is never reported as a success.
- Optional setting `release.trial` in `.drwil/ia-first.json`: a command of
  the project, run on the version commit before anything is pushed; it must
  succeed and leave the working tree clean.

`.githooks/create-release.mjs` (if present) also exits with code 1 when the release fails
after the tag (the catch-up command is given), and removes a tag it could
not push.

## Assumed limits

- The one-run path needs a CI that runs on pushes to the main branch and
  merge commits allowed; without either, it stops and publishes nothing.
- Candidates, the acceptance verdict, the promotion and the proof of
  `release.requiredOs` read GitHub only; on GitLab, publish directly
  (`release.mode` `solo`).
- Never publishes to npm: a separate decision, out of scope for this
  recipe.
