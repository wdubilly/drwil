# 4. The check lives in git, not in the tool

Section 4 of the "IA first" description, read on its own. The summary,
`docs/ia-first.md`, gives the file of every section.

This is the repo's structuring decision. Checks live in `.githooks/`
(versioned), wired through `core.hooksPath`, not in an assistant setting:

- `AGENTS.md` assumes it: the hook applies to whoever commits or pushes
  (human in a terminal, AI assistant…);
- `.githooks/run-checks.mjs` carries the argument as a comment: a real git
  hook runs regardless of what invoked `git commit`, unlike a tool-specific
  hook. An assistant with no local configuration is thus subject to the
  same checks as a human.

A project holds the kit's code in one file, `.githooks/drwil.mjs` (if present),
in plain text, one section per **module**; the documented commands are short
files next to it. Where this description names a module, search for its name in
that file; it runs as `node .githooks/drwil.mjs <module>`. A module the project
calls by its path gets a file of its own, written by `npx drwil init`.

What `.githooks/run-checks.mjs` chains, in order: secrets (gitleaks, if
installed), doc references (QUA-011), tests cited by the contracts
(QUA-029), the architecture map (QUA-040: every code folder cited in
`docs/architecture.md`, except one holding only the kit's own files), the brief's scope (QUA-016), the main branch
(QUA-017), tests of the checks themselves (if any), CI coverage of each
check (QUA-013, if there is a CI), then the project's own checks declared
in `.drwil/ia-first.json` (`checks` key).

The tests of the checks exercise drwil's own code: they stay in the drwil
repository and are not shipped, so they never slow down the project's
commits (the check reports "not applicable"). A requirement added by a kit
version released after the project was installed (today: a cited path that
only exists as a file ignored by Git) follows the `newRequirements`
setting of `.drwil/ia-first.json`: `blocking` for a fresh install,
`warning` for a project that was already set up without it — an
upgrade never breaks a commit that used to pass; `drwil init` never
hardens this setting, the project switches it to `blocking` when it wants.

To keep commits fast, a project check that declares `paths` (patterns,
e.g. `["src/**"]`) runs **at commit time** only if a staged file matches one
of them; otherwise it ends up "not run", never hidden. Push
(`.githooks/pre-push`), CI and a manual run of `.githooks/run-checks.mjs`
always run it. Without `paths`, it runs on every commit. Also list in
`paths` the files the check depends on outside its folder (root dependency
manifest and lockfile, `.drwil/ia-first.json`…): otherwise a commit touching
only them reruns it only on push.

A slow check can also be **reserved** with `runAt`, a list among `commit`,
`push`, `verify` and `ci` (default: all four, so a check without it behaves as
before). `runAt: ["verify", "ci"]` keeps it out of every commit and push: it ends
up "not run" there (a warning that blocks neither the commit nor the push), never "passed", and `drwil verify` and CI always play it, so
its absence or failure still blocks the closing and the merge (QUA-013). Add
`commit` or `push` to play it there too. `verify` and `ci` must both be listed,
or `ci` alone: `runAt: ["ci"]` leaves the check to the CI of the pull request
(GitHub) or merge request (GitLab). It runs neither at commit, nor at push, nor
in `drwil verify`; each output says it is "left to CI", never "passed", and
`drwil verify` then reads `GOVERNANCE: PASS (CI pending)`, naming the checks
waiting for CI (the evidence and `--json` too); the closing is acquired only
once `node .githooks/pr-watch.mjs` (through `gh` or `glab`) or `node .githooks/close.mjs` sees
that CI green, and the workstream stays in CLOSING otherwise. The CI shipped
for GitHub and GitLab plays a pushed commit once, even with a pull or merge
request open. `--with-ci-checks` (on `drwil verify` and `run-checks`) also
plays them locally, to reproduce a CI failure, and says so. `["ci"]` is refused
without a declared GitHub or GitLab CI in `ciFiles`; an unknown or malformed
`runAt` is refused with a message, never ignored. The
setting is part of the check's own fingerprint (the reuse of its last verdict)
and, being an execution field, leaves an attestation citing the check
untouched: only a change of its command, tests or `paths` makes it lapse.

A check's fingerprint covers its own declaration and the settings, not the
other checks' declarations: adding or changing one check does not rerun the
others. A check that reads every declaration (a coverage-of-the-checks
tool, for instance) sets `readsChecks: true`, so any change to
`.drwil/ia-first.json` reruns it.

The `parallel` setting (`"parallel": true` at the top of
`.drwil/ia-first.json`, off by default) starts the project's command checks
together, at most half the cores (two at least), and reports them in the
declared order, as a sequential pass would. A check that cannot share the
machine (a fixed port, a shared database…) sets `parallel: false` and keeps
running alone; an update never turns the setting on.

A short check that often fails (a file size, a linter) can set `first: true`:
`.githooks/run-checks.mjs` plays it before every other one, at commit, at push and
by hand. If it fails, nothing else starts: the pass is refused at once and
says how many checks were "not run"; if it passes, or does not run, everything is played as
usual. In CI and in `drwil verify` the setting has no effect: every check is played.

One pass at a time runs in a folder: a second one (by hand, at commit, at
push, in CI or by `drwil verify`) is refused at once, says which process
holds the folder and since when, and touches none of its files. Wait for
the first one to end, then run the same command again. A pass launched by a
check of the running one is part of it. A killed pass or a restarted
machine blocks nothing: the system no longer answers for that process, and
the next pass takes the folder over (the `run-checks-lock` module).

The `format` setting checks the formatting before each commit
(the `format-staged` module, run by `.githooks/pre-commit`):
`{ "stdin": "<command printing {file} formatted from stdin>", "write":
"<command that formats>", "paths": ["src/**"] }`. Each staged file matching
`paths` is read from the index, piped to `stdin` and compared; one
difference refuses the commit and names the `write` command with the files.
Nothing is rewritten or re-staged: format, then stage again. An optional
`"check"` (a command that checks the files it is given, such as `npx
--no-install prettier --check`) judges in one call the staged files whose
working copy equals the index; on any failure or silence, each file goes
through `stdin`. Without the key, the commit is unchanged; an incomplete key
or a formatter that cannot run refuses the commit.

One detail makes this check actually run rather than get bypassed: **a
check that did not run is visible** (QUA-013) — a check that cannot run on
a workstation (missing tool) ends up "not run", never hidden as a silent
success. At commit time it stays a warning; on push and in CI
(`.githooks/run-checks.mjs`) a check that did not run **fails** — only the
stale-audit reminder stays a warning. A **degradable** check (e.g. secrets, without gitleaks) must also
have a CI job triggered on the same paths:
the `check-control-coverage` module verifies this by re-reading the CI
file, not merely noting the job exists (a job that exists but never
triggers covers nothing). The same hook replays on push
(`.githooks/pre-push`), to catch a commit made with `--no-verify`.

*(AI-tool-specific safety net, in addition to and never instead of git
hooks: see the "Scoping reminder" section further down for what the kit
already tools up with Claude Code.)*
