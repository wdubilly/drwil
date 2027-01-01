# Project: kit mechanics (files owned by the kit)

**Status**: reference — mechanics shipped at kit install time, {{date}}.

<!-- scope
files:
  - .githooks/run-checks.mjs
  - .githooks/check-docs.mjs
  - .githooks/skill-headers.mjs
  - .githooks/doc-coherence.mjs
  - .githooks/check-contract-tests.mjs
  - .githooks/contract-tests.mjs
  - .githooks/contract-tests-reporters.mjs
  - .githooks/check-architecture.mjs
  - .githooks/consumption.mjs
  - .githooks/check-control-coverage.mjs
  - .githooks/glob.mjs
  - .githooks/format-staged.mjs
  - .githooks/engine.mjs
  - .githooks/fingerprints.mjs
  - .githooks/contracts.mjs
  - .githooks/glossary.mjs
  - .githooks/risk.mjs
  - .githooks/state.mjs
  - .githooks/state-cli.mjs
  - .githooks/state-lots.mjs
  - .githooks/state-draft.mjs
  - .githooks/state-limits.mjs
  - .githooks/state-limits-texts.mjs
  - .githooks/state-cli-lots.mjs
  - .githooks/briefs-lots.mjs
  - .githooks/briefs.mjs
  - .githooks/pr-watch.mjs
  - .githooks/pr-watch-main.mjs
  - .githooks/pr-watch-held.mjs
  - .githooks/pr-watch-texts.mjs
  - .githooks/wait-command.mjs
  - .githooks/merge-auto.mjs
  - .githooks/merge-auto-forge.mjs
  - .githooks/forge-rest.mjs
  - .githooks/pr-checks-early.mjs
  - .githooks/base-checks.mjs
  - .githooks/base-overlay.mjs
  - .githooks/state-texts.mjs
  - .githooks/close.mjs
  - .githooks/close-mechanics.mjs
  - .githooks/close-done.mjs
  - .githooks/close-journal.mjs
  - .githooks/close-branches.mjs
  - .githooks/close-limits.mjs
  - .githooks/close-widening.mjs
  - .githooks/worktree.mjs
  - .githooks/closure-proof.mjs
  - .githooks/detour.mjs
  - .githooks/note.mjs
  - .githooks/scope-gate.mjs
  - .githooks/scope-gate-trailer.mjs
  - .githooks/state-evidence.mjs
  - .githooks/state-transitions.mjs
  - .githooks/state-validate.mjs
  - .githooks/state-history.mjs
  - .githooks/state-messages.mjs
  - .githooks/state-messages-en.mjs
  - .githooks/state-messages-fr.mjs
  - .githooks/state-context-texts.mjs
  - .githooks/state-reopen.mjs
  - .githooks/state-resume.mjs
  - .githooks/state-cli-commands.mjs
  - .githooks/state-acceptance.mjs
  - .githooks/state-acceptance-bullets.mjs
  - .githooks/state-acceptance-poll.mjs
  - .githooks/poll-size.mjs
  - .githooks/state-polls.mjs
  - .githooks/state-hooks.mjs
  - .githooks/engine-branch.mjs
  - .githooks/engine-launch.mjs
  - .githooks/engine-order.mjs
  - .githooks/engine-pass.mjs
  - .githooks/engine-runat.mjs
  - .githooks/engine-selftest.mjs
  - .githooks/engine-shards.mjs
  - .githooks/engine-texts.mjs
  - .githooks/run-checks-kit.mjs
  - .githooks/run-checks-lock.mjs
  - .githooks/run-checks-pr.mjs
  - .githooks/run-checks-shards.mjs
  - .githooks/run-checks-texts.mjs
  - .githooks/run-checks-verdicts.mjs
  - .githooks/detour-rules.mjs
  - .githooks/weakening.mjs
  - .githooks/weakening-tests.mjs
  - .githooks/weakening-checks.mjs
  - .githooks/weakening-contracts.mjs
  - .githooks/weakening-ci.mjs
  - .githooks/weakening-texts.mjs
  - .githooks/weakening-accord.mjs
  - .githooks/weakening-accord-except.mjs
  - .githooks/weakening-accord-texts.mjs
  - .githooks/weakening-register.mjs
  - .githooks/weakening-bullets.mjs
  - .githooks/weakening-branch.mjs
  - .githooks/detour-texts.mjs
  - .githooks/detour-resume.mjs
  - .githooks/briefs-criteria.mjs
  - .githooks/briefs-intents.mjs
  - .githooks/briefs-overlap.mjs
  - .githooks/briefs-order.mjs
  - .githooks/repeated-failures.mjs
  - .githooks/check-docs-texts.mjs
  - .githooks/check-docs-workstreams.mjs
  - .githooks/check-docs-paths.mjs
  - .githooks/close-checks.mjs
  - .githooks/close-texts.mjs
  - .githooks/consumption-format.mjs
  - .githooks/consumption-log.mjs
  - .githooks/consumption-texts.mjs
  - .githooks/consumption-split.mjs
  - .githooks/worktree-texts.mjs
  - .githooks/doc-coherence-fixes.mjs
  - .githooks/doc-coherence-texts.mjs
  - .githooks/scope-gate-kit.mjs
  - .githooks/scope-gate-merge.mjs
  - .githooks/scope-gate-package.mjs
  - .githooks/scope-gate-texts.mjs
  - .githooks/scope-derived.mjs
  - .githooks/contracts-validate.mjs
  - .githooks/check-control-coverage-jobs.mjs
  - .githooks/glossary-labels.mjs
  - .githooks/prepare-commit-msg
  - .githooks/scope.mjs
  - .githooks/pre-commit
  - .githooks/pre-push
  - .githooks/commit-msg
  - .githooks/check-file-size.mjs
  - .githooks/check-file-size.legacy.json
  - .githooks/check-kit-size.mjs
  - .githooks/check-dependencies.mjs
  - .githooks/check-dependencies-texts.mjs
  - .githooks/check-diff-coverage.mjs
  - .githooks/check-code-rules.mjs
  - .githooks/create-release.mjs
  - .githooks/create-release-texts.mjs
  - .githooks/create-release-version.mjs
  - .githooks/release-gesture.mjs
  - .githooks/release-gesture-agreement.mjs
  - .githooks/release-gesture-files.mjs
  - .githooks/release-gesture-forge.mjs
  - .githooks/release-gesture-gitlab.mjs
  - .githooks/release-gesture-plan.mjs
  - .githooks/release-gesture-texts.mjs
  - .githooks/scope-gate-release.mjs
  - .githooks/release-attestations.mjs
  - .githooks/release-attestations-list.mjs
  - .githooks/release-attestations-texts.mjs
  - .githooks/release-review.mjs
  - .githooks/acceptance-sheet.mjs
  - .githooks/acceptance-sheet-ci.mjs
  - .githooks/acceptance-sheet-texts.mjs
  - .githooks/acceptance-sheet-works.mjs
  - .githooks/release-verdict.mjs
  - .githooks/release-verdict-poll.mjs
  - .githooks/promote-release.mjs
  - .githooks/recette-note.mjs
  - .githooks/recette-note-texts.mjs
  - .githooks/dashboard.mjs
  - .githooks/dashboard-texts.mjs
  - .githooks/dashboard-read.mjs
  - .githooks/check-colors.mjs
  - .githooks/check-contrast.mjs
{{scopeCi}}
{{scopeClaude}}
-->

## 1. Need

The commit check (`.githooks/check-docs.mjs`) reports any indexed code file
not covered by a `docs/projects/` brief (scoping reminder, severity set in
`.drwil/ia-first.json` -> `scopeReminder`: `blocking` by default, `warning`
optional). Without this brief, the files the kit itself writes would be
reported from the project's very first commit (blocking if `blocking` is
chosen).

## 2. Out of scope

The project's own application code: each piece of work carries its own
`scope` block in its brief. A small task that does not deserve its own
brief attaches to the project's running-chores brief
(`docs/projects/routine-maintenance.md`).

## 3. Per-check fingerprint, generated paths and formatting

For a check's fingerprint, `.githooks/fingerprints.mjs` takes from `.drwil/ia-first.json` only that check's own
declaration and the settings outside `checks`: an added contract no longer replays the other checks. A check that
reads the other checks' declarations sets `readsChecks: true` and keeps the whole file; the closing proof keeps the
fingerprint of the whole tree. `kitPaths` (`.githooks/scope-gate-kit.mjs`) computes the paths of the checks the kit
generates (coverage pair, `e2e`) instead of `["**"]`, shared by the kit update, `drwil doctor --fix` and the scope
gate. `.githooks/format-staged.mjs`, run by `.githooks/pre-commit` before the checks, judges the formatting of the
staged files when the `format` key is declared, and rewrites nothing.

## Hand-off

- **Last state**: brief shipped at install time, nothing to hand off. If the
  kit adds a new mechanics file (`.githooks/` or an AI tool setting), add it
  here. The kit also ships `.githooks/check-control-coverage.mjs` (QUA-013),
  `.githooks/pre-push` and `.githooks/commit-msg` (shipped disabled) (their
  tests stay in the drwil repository, not shipped), as well as `.githooks/check-file-size.mjs`
  and its legacy-ceiling file `.githooks/check-file-size.legacy.json`, plus
  the empty extension point `.githooks/check-code-rules.mjs` — all three
  shipped but **opt-in** (not run until the project declares them in
  `.drwil/ia-first.json → checks`).
  The files of the release module, installed by default, and of the
  optional modules (dashboard, front quality) are covered in advance:
  enabling one by copying into `.githooks/` never blocks a commit, QUA-016
  being `blocking` by default.
