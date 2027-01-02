# Changelog

## Unreleased

Each workstream that changes what a user sees adds its line here, in the
last increment of its build (the closing scope gate refuses this file); the
release renames this section to its version.

### Added

- `npx drwil due` (`--json`): the human attestations due before the release,
  computed from the registry without running a check. Exit 0: none; 1: some; 2:
  the list cannot be established.
- `release.attestationsInCi` in `.drwil/ia-first.json`: set to `true`, the CI
  (GitHub and GitLab) also refuses a version pull request or a version tag while
  an attestation is due, which a release published by hand from the forge's page
  meets too. `team` mode is left to its acceptance sheet, when the main branch
  is in that mode too. Absent by default: an update changes nothing in your CI's
  verdict.
- A scoping session for a new project (`/drwil-adopt`, recipe
  `docs/recipes/scope-a-new-project.md`): every question is asked before any
  code (users, first version, business rules, accounts and roles, personal
  data, hosting, load, budget), in grouped polls with a recommendation. A point
  you leave unanswered gets a default choice, written, dated and shown to you.
  The session ends with an ordered series of ready briefs, the first one giving
  an application that starts, with its end-to-end test. You read the series
  again, then launch it: your yes is your agreement to its criteria. An existing
  project is adopted as before. The hosting question says that a private GitHub
  repository on the free plan has no branch protection, which the mandatory
  guarantees require, and gives the ways out. This is guidance: no check proves
  that the agent asked every question.
- The start poll can offer « All ready briefs (N) », beyond the four options a
  poll shows: one answer starts the first ready brief and queues the others, in
  the order of the index. The question lists them; if that list is wrong, or
  changed before you answer, nothing starts and the message says why. Claude
  Code and Copilot CLI.
- When the same check fails three passes in a row on a brief, its output and the
  state tell the agent to stop and explain to you what fails, what was tried and
  what is expected of you, instead of trying again. The check's verdict does not
  change. Stopping, and any other repeated failure, remain guidance to the agent.
- The agent can no longer write a human attestation itself by mistake or as a
  shortcut: an edit, or a shell command that names the folder of the
  attestations, is refused, and drwil's hook says what to propose to you
  instead. Your answer to the poll and `npx drwil attest` in your terminal write
  it as before; reading, staging and committing stay allowed. This is not a
  guarantee: a script that builds the path is not seen. Tried under Claude Code,
  where the settings refuse an edit first, with their own message; delivered but
  not tried under Copilot CLI and Gemini CLI, and on the shell only under Codex;
  nothing under Cursor (`docs/ia-first/6-limits-and-tool-compatibility.md`).
- The CI of a version pull request or tag lists the human attestations given,
  renewed or removed since the last version: the contract in clear, the date,
  what was to judge and what was tried. In the job summary on GitHub, in the job
  output on GitLab. A display: it refuses nothing, needs no extra right, and
  says so when the list cannot be established. Not seen yet on a real version
  pull request.
- When a workstream changes what a user goes through, the agent lists the
  end-to-end tests on that path and decides, for each one, to keep, adapt,
  complete or remove it, with the reason in the brief; a removal is yours to
  decide. The brief model asks for it at scoping, the review before closing
  checks it (`docs/recipes/add-an-e2e-test.md`). A project without end-to-end
  tests has nothing to do. No check refuses a missing decision.
- A dependency audit for npm and Python projects (`SEC-006`, which shipped
  without a check). `npx drwil guarantees` declares it (`npm audit`,
  `pip-audit`) and has `SEC-006` cite it: a high or critical flaw blocks the
  commit, the push and the CI, a moderate or low one is shown. An audit that
  could not run (tool or lock file missing, unreadable output, no network) is
  « not run », never passed: it fails, at commit too. One exception: a commit
  while the registry cannot be reached (offline) only warns. For Python,
  install `pip-audit` on each machine and in the CI; the severity is read on
  api.osv.dev by the public id of the flaw, and one that cannot be read counts
  as high.
- `npx drwil doctor` proposes that audit to a project already installed, with
  the exact lines to add, and names the audit command of other stacks (pnpm,
  Yarn, Bun, Go, Rust, PHP, Ruby, .NET, Java, Gradle, Dart). An update adds
  nothing by itself, and an audit you already declare is neither doubled nor
  replaced. The scoping recipe of a new project plans the audit in the first
  brief and advises the Dependabot alerts.
- `init`, `npx drwil doctor`, `npx drwil verify` and each pass of the checks now
  say when nothing tests the project's code, and what to do. A warning only: no
  exit code nor verdict changes. It stops once a check of the project is
  declared (a dependency audit does not count), or once the mandatory
  guarantees are enforced.
- A check can set `"first": true` in `.drwil/ia-first.json`, for a short one
  that often fails (a linter, a file size). `run-checks` plays it before every
  other check, at commit, at push and by hand. If it fails, nothing else starts:
  the pass is refused at once and says how many checks were not run. In CI and
  in `drwil verify` nothing changes, every check is played. Nothing is declared
  for you.

### Changed

- Claude Code no longer asks for your yes when the agent pushes a `workstream/`
  or `cadrage/` branch to `origin` by the plain command (`git push [-u] origin
  <branch>`). Every other push is asked, whatever the permission mode: another
  branch or remote, forced, to the main branch, of a tag, of a deletion, of
  several branches. The shell guard (`.claude/hooks/bash-guard.mjs`) refuses any
  push surrounded by something else (`cd … &&`, `| tail`, `sh -c "…"`), and the
  agent runs it again alone without asking you. A compound command that only
  quotes a push is refused too: its text goes into a file. If you changed
  `.claude/settings.json`, your line `Bash(git push:*)` stays under `ask` after
  the update, and every push is asked until you remove it.
- The end of a workstream has one written order (`docs/ia-first.md`, section 7,
  « Order of the end »): one full pass that replays everything
  (`run-checks.mjs --tout-rejouer`), the closing proof right after it, which
  reuses its verdicts instead of playing every test again, then only the changes
  of activity. Guidance to the agent: another order is not refused, it costs a
  second pass.
- One pass of checks at a time runs in a folder. A second one (`run-checks`,
  commit, push, `drwil verify`) now stops at once with exit code 1 (2 for
  `verify`), says which process holds the folder, and touches nothing. Before,
  each deleted the other's files and both could fail for no reason. A killed
  pass or a restarted machine blocks nothing.
- No real trial of Copilot CLI, Gemini CLI, Codex or Cursor is asked of a human
  any more before a release of drwil. They stay installed and tested
  automatically; the compatibility matrix (`docs/ia-first.md`, section 6) keeps
  the date of each trial made and says « not tried for real » for the rest.

- A missing human attestation no longer holds a workstream: when every check
  passes, `drwil verify` reads `GOVERNANCE: MANUAL REVIEW REQUIRED (to attest
  before the release)`, the closing and the queue go on, and nothing is reported
  as proven (the exit code stays 1, the closing proof names what is still to
  attest). A check that failed, is in error or did not run holds the closing as
  before.
- The release waits for your attestations instead. `create-release.mjs`, the
  one-gesture release and, outside `team` mode, the promotion of a candidate
  publish nothing while one is due, while the list cannot be established, or
  when, nothing being due, `drwil verify` still does not pass (a check failed, or
  one that does not apply here leaves a rule without proof); the refusal names each contract and
  prepares the polls, four contracts at most in each. This needs drwil installed
  in the project (`node_modules/drwil`). A candidate and `team` mode are not
  concerned: their acceptance sheet lists what to attest again.
- Declining an attestation in its poll now has an effect: the hook opens an
  intent that holds the release until you remove it, once corrected. In a poll
  on several contracts, a contract left unticked is declined, and the poll says
  so; to decide later, close it without answering. In a terminal, `node
  .githooks/release-attestations.mjs refused <ID> --fact "<reason>"` opens it.
- With Claude Code, the agent no longer waits for your yes on a change of the
  rules that weakens nothing: a modified contract, a detour, the fix of a
  reopened workstream, a limit that blocks the workstream or shares its cause.
  Two conditions: `node .githooks/weakening.mjs` finds nothing weakened (test,
  threshold, check, contract, setting, CI step), and a new subagent with a
  fresh context, `drwil-reviewer`, agrees on the exact diff; one byte changed
  afterwards takes a new review. A weakening, a disagreement or a doubt comes
  back to you, as does everything in a tool without that reviewer. A
  peripheral limit is recorded as an intent without a question. The journal
  entry lists each agreement given without you, and its fact. An installed
  project keeps its own `AGENTS.md`: the update leaves its lines on limits,
  detours and reopenings as they are, to align by hand with section 8 of
  `docs/ia-first.md`.
- The scope gate now replays that check at push, in `npx drwil verify` and in
  the CI, with the main branch's own rules: a branch that weakens a protection
  fails unless its brief says you approved it, and cannot loosen the check for
  itself. The reviewer's agreement is a local file, a help and not a proof of
  identity: this replay is the real barrier. It starts once the update is
  merged into your main branch.
- A weakening you accepted no longer sends every other change of the branch back
  to you: the reviewer judges the rest, and its agreement names what it does not
  cover. Only a « Modified contracts » bullet whose exact text you accepted
  counts, by starting the workstream on the committed brief or by the
  `drwil-accept` poll; a bullet the agent adds or changes afterwards opens
  nothing. That poll now shows, besides the criteria, only the bullets on a
  weakening or a changed contract of the branch, not accepted yet. The reviewer
  is also given the bullets you accepted, so that a contract you agreed to
  soften no longer makes it disagree. In a detour or a reopened workstream, any
  weakening still asks for your yes at commit.
- The `drwil-accept` poll no longer repeats the criteria you already accepted: it
  counts them, and shows those that are new, changed or removed.
- `pr-watch` no longer waits up to 30 minutes for a scheduled merge the forge
  holds. A green pull request in that case now stops the follow-up with **exit
  code 1** (before: 2, at the time limit) and says why, with the next step:
  unresolved discussion thread with its file, missing approval, branch behind or
  in conflict, required check missing, automatic merge disabled during the wait;
  otherwise « held, cause not read », never a guess. A script that reads the
  exit code: 1 no longer means only a red CI. A green pull request whose merge
  is not scheduled still exits 0, and now says so. `pr-watch` schedules,
  resolves and merges nothing. Tested with simulated forges only.
- The documents that present the one-gesture release now say that it was not
  tried for real on GitLab; its code and its tests stay.
- `npx drwil init` refuses before writing anything when git has no identity, also
  in a new folder, and gives the commands to run. Before, it installed the kit and
  left a commit the hooks then refused.
- A project now receives fewer than 30 files in `.githooks/`, instead of 132 in
  0.11.4: the kit's code is one readable file, `.githooks/drwil.mjs`, and each
  command a file of a few lines. Every command keeps its name, its output and its
  exit code. The pull request of this update is long, once: about a hundred files
  of the kit leave and the common file arrives. The CI replays it with your
  current hooks, and `git revert` brings the former files back.
- What that update does with the files of `.githooks/`: one left as it was
  installed is removed; one you modified stays, and `init` then `npx drwil doctor`
  say when nothing uses it any more; a module that your checks, scripts or hooks
  call by its name keeps a file there; your own files are not touched, even one
  that bears the name of a hook of the kit, which `init` now leaves as it is and
  names.
- Every machine and CI needs the new version once the update is merged: an older
  `drwil` cannot read such a project (`GOVERNANCE: VERIFY ERROR`, check engine
  missing). Do not run its `init`; install the version recorded in
  `.drwil/install.json`.
- The dependency audit has no file of its own in a project: its command is `node
  .githooks/drwil.mjs check-dependencies <targets>`, which `npx drwil guarantees`
  declares and `npx drwil doctor` gives to copy.
- `.githooks/check-file-size.legacy.json`, shipped empty, is no longer shipped:
  without it, no ceiling is inherited. The one you filled in stays and still
  counts.

### Removed

- The git hook `.githooks/commit-msg`, shipped disabled, is no longer shipped. The
  update removes it when you neither changed nor enabled it; otherwise it stays,
  and `init` says so. `init` used to silence a git warning for it: a clone made
  before this version keeps that setting, which `git config --unset
  advice.ignoredHook` removes.

### Fixed

- The guards of human attestations, of the git hooks (`--no-verify`,
  `core.hooksPath`) and of whole reads of the registry misread a `$'…\'…'` or
  `$"…"` string: what followed it in the command was not seen. The last two
  also misread an apostrophe in a comment or a heredoc, and a line cut by `\`.
- The closing proof, the acceptance sheet of a release and the criteria table of
  `drwil verify` dropped the last code name of a criterion, even in the middle
  of a sentence (« through `foo` and the rest » became « through and the
  rest »). They now show every word; only the proof that ends the criterion is
  left out. An acceptance already given stays valid.
- `npx drwil init` in a Git repository without any commit (`git init`, or the
  clone of an empty remote) left the kit uncommitted, and the first commit was
  refused. It now commits the kit on `workstream/kit-installation`. A repository
  already blocked this way is unblocked by running `npx drwil init` again. Code
  not committed yet is never taken into that commit: `init` refuses and gives the
  command to run first.
- A first installation in a repository whose main branch is neither `main` nor
  `master` is now committed too, on a branch cut from the current one. The update
  of such a project still needs `git remote set-head origin -a` first.
- Claude Code refuses to show a question over about 2,000 characters: a brief with
  many criteria could not be accepted from the chat. The poll is now cut into up
  to four questions, and nothing is recorded unless you accept them all. A poll
  that cannot be cut (attestation, transition, verdict, release) is refused with
  the terminal's command; a release with a long changelog is one of them.
- Words written after a criterion's proof ("Writes are refused — `CTR-012`,
  except in trial mode") were neither shown by the `drwil-accept` poll nor
  compared with what you had accepted. They now are, as is text stuck under a
  criterion or a bullet, or indented after a blank line. Filling in or changing
  a contract ID still asks nothing. After the update, a workstream already
  accepted with such an ending, or with a proof that does not end with a number
  (`lint`), asks for your acceptance once more before its closing.
- The shell guard no longer takes the JavaScript spread `...env` for a secrets
  file: it asked for your yes for nothing, and the agent waited. A real `.env`
  file still asks.
- `docs/ia-first/7-scope-barrier.md` said that `drwil init` writes `scopeGate`
  as `warning`. A new install writes `blocking`, and already did.
- `npx drwil doctor` no longer proposes a grouped line that would lose part of a
  contract check: a chained command, an option, a variable, a narrower filter,
  an argument or a subfolder used to vanish from the line to copy. It now gives
  a line only when that line keeps everything; otherwise it names the check, to
  group by hand while keeping the rest.
- `npx drwil doctor --fix` refuses more forms for the same reason: a command on
  several lines, an `npm test` with a `pretest` or `posttest` script, a test
  file it cannot read, or one that writes the ID elsewhere than at the start of
  a test's name (`-t "APP-001"` also plays « case of APP-001 », which the
  grouped form does not judge). A comment that cites the ID is enough: group
  that check by hand.
- Grouping a check changes its command, which makes the human attestations of
  the contracts that cite it obsolete. `npx drwil doctor` now names those
  contracts before anything is rewritten, and `--fix` names the ones whose
  attestation it dropped, to attest again. It never writes an attestation, and
  what makes one obsolete does not change.

## 0.11.4 (2026-12-28)

### Added

- Before closing a workstream, the agent now rereads its own diff against the
  brief's acceptance criteria (recipe `docs/recipes/review-before-closing.md`,
  installed for every tool and named by the BUILD reminder; skill
  `/review-before-closing` where the kit installs its skills): bugs, uncovered
  criteria, optimisation, performance, security and documentation, 10 findings
  at most per pass, each with a severity and a real piece of evidence. The
  agent must fix what it finds within the scope, without asking you, then
  review again, three passes at most; the other findings are put to you by the limits poll. It never
  blocks the closing or the merge, and the journal entry sums up what became
  of each finding.
- Each limit put to you by the limits poll now says how it relates to the
  workstream's problem: blocking, related or peripheral, with the fact
  behind it. The category is mandatory: an agent whose poll leaves it out is
  now refused before the poll is shown, with the expected line, in every
  supported tool. It is kept in the state with your answer, and decides
  nothing: the two answers stay the same, none recommended. At closing,
  `node .githooks/close.mjs` writes in the journal entry how many paths were
  added to the brief's scope since the start, which ones, and each limit
  with its category and your answer (`--check` announces it without writing).
  There is no threshold and no refusal; what cannot be measured is said "not
  measured", with the reason.
- A recipe for end-to-end tests, `docs/recipes/add-an-e2e-test.md`, named by
  `AGENTS.md` and the contracts catalog: before writing one, the agent lists
  the existing ones, completes the closest when it covers the same path, and
  says why it completes or creates. It is guidance: no check refuses a
  duplicate.

### Fixed

- In a Claude Code cloud session, where GitHub refuses GraphQL and so nearly
  every `gh pr` command, the kit no longer gives up with "gh unreachable".
  `merge-auto` schedules the merge and reads it back, `pr-watch` follows the
  pull request, its checks and the main branch, reopening a closed workstream
  cancels its scheduled merge first, and squash-merged branches are
  recognized, all through the REST API. Where a merge cannot be scheduled,
  the message says so and leaves the merge to you. Publishing a release is
  forbidden there: it is now refused before any question, commit or tag, with
  the steps to follow and a prefilled link to GitHub's release page.
  Elsewhere, and on GitLab, nothing changes. Scheduling and following were
  tried on a real pull request; cancelling, with a simulated `gh` only.
- A merge commit made during a workstream (`git merge -m`, `git merge
  --no-edit`) keeps a readable `Drwil-Brief` trailer with an old git (seen
  with 2.43): git hands the hook a message without a final newline, to which
  that version glued the trailer, so CI could not tell the commit's brief.
- With `release.requiredOs` set, a green job unrelated to the tests (static
  analysis, for instance) no longer proves its OS: it let a release through
  with a red test suite. The new optional `release.testJobs` setting names
  the jobs of the suite, the only ones counted. Without it, only a fully
  green run of the workflow in `ciFiles` counts: a project whose suite is in
  another workflow, or whose run is red elsewhere, is now refused, and the
  message says which setting to fill in.
- `npm install -D <drwil>` then `npx drwil init` works in one go, at the
  installation as at an update: `init` commits `package.json` and
  `package-lock.json` with the kit when nothing but drwil, and the packages
  drwil alone brings, changes in them. No more `git stash`, nor a commit
  before `init`. The scope gate admits the two files in that commit only,
  after comparing their content itself: a script, another dependency, another
  key or another package's lock entry is refused, with or without the
  trailer. It does not judge where drwil itself comes from: the review of the
  pull request does. Any other change is refused before anything is written,
  and the message now names what is in the way (a `node_modules/` git does
  not ignore included). With a modified `pnpm-lock.yaml` or `yarn.lock`,
  `init` refuses and gives the commands to run.
- Updating from 0.11.3 or earlier, `package.json` and its lock file stay
  modified in the working tree one last time, and `init` says why: the CI
  replays the scope gate of your main branch, which does not know the rule
  yet. The next update commits them.
- `npx drwil init` run again before the installation is merged (to add a CI,
  a tool, another language) goes on on the installation branch: your settings
  are kept and the change is committed on top. It used to start again from
  the main branch, lose the language and the tools chosen, and install the
  five tools on a second branch. The same holds in a new repository, created
  by `init` and still without a main branch: the change used to stay
  uncommitted in the working tree. It still does, with the reason said,
  when that tree already holds changes of yours.
- A GitHub CI can be added after the installation (`npx drwil init --ci
  github`) without touching the architecture map: the map check no longer
  requires a folder holding only files of the kit, and the map installed by
  the kit names its CI file from the start. This holds for a project
  installed with an earlier version too, once the update is merged: add the
  CI in a second pass, `init` says so if you ask for both at once.
- Updating the kit no longer drops the steps a project added inside the
  `checks` or `shards` job of the kit's CI file (0.11.1 and later): they are
  moved into that job's project zones and named, before or after the checks,
  even when a step of the kit was edited too. That one goes back to the
  kit's version, as before. On GitLab, script lines are moved when the rest of
  the job is untouched.
- `drwil uninstall` no longer deletes the kit's CI file when your own jobs or
  steps are in its project zones: it keeps the file, names it and says what
  is left to remove by hand.
- When `init` refuses a `package-lock.json` where other packages change, the
  message names the usual cause, another version of npm, and what to run.

## 0.11.3 (2026-12-25)

### Added

- Release in one gesture (`/drwil-release`, `release.mode` `solo`), on
  GitHub and GitLab: one human answer, given on the proposed version and its
  content, leads from the version bump to the published release (version,
  changelog, release documents, pull or merge request, CI, merge, tag,
  release). The answer comes from a chat poll or is typed at a terminal; an
  agent can neither give it nor replace it. At the first doubt nothing is
  published and the cause is said; a tag without its release is never
  reported as a success. An optional `release.trial` command is run before
  anything is pushed. On GitLab it needs merge commits, and refuses a set
  `release.requiredOs`. Tried for real once on a throwaway private project on
  each forge (2026-11-29); everything else with simulated forges.
- On GitLab, the GitHub-only paths now say so and stop before any call to
  `gh`: `--candidate` (preview included) is refused before any tarball or
  tag (before, it posted the tag then failed), as are the verdict, its poll
  and the promotion. With `release.requiredOs` set, the refusal asks to
  empty it, instead of proposing a `gh` command. `team` mode has no path on
  GitLab yet, and its refusal no longer advises `--candidate`.
- Under Copilot CLI, the `drwil-release` poll is read like the other
  prepared polls: pipe it through `node .claude/hooks/copilot-polls.mjs` and
  give the output to `ask_user`. Tried with fictitious events only.

### Changed

- The release module is now installed by default, at installation and at
  update; installing it publishes nothing. If your project has its own
  version of one of its files, `init` writes none of the module and says how
  to move to the kit's one.
- On GitLab, `.githooks/create-release.mjs` now creates the GitLab release
  (through `glab`) after the tag; before, only the tag was posted.
  Candidates, the acceptance verdict and the promotion remain GitHub only.
- `.githooks/create-release.mjs` exits with code 1 when the release fails
  after the tag, and removes a tag it could not push.
- The scope gate accepts a version commit made by the release gesture, for
  the files a version bump explains only, judged on their content.

### Fixed

- A GitHub workflow with a top-level `concurrency` key of the project gets
  its CI update again: `drwil init` keeps the key as it is (just before
  `jobs:`) and updates the rest; replaying `init` changes nothing. Before, the
  whole file was left as it was, with a message saying the kit defined the
  key too. In a marked file, an `on:` that differs from the template is still
  replaced by the kit's, and `init` now says so. Any other top-level key of the
  project with no place still leaves the file as it is, named as the
  project's own.
- A project with a sliced check (`shards`) can update the kit through a pull
  request again: the slices of such a pull request are played with the main
  branch's hooks, and the first aggregation refused their fingerprint ("played
  on other files or another declaration of the check") as soon as the pull
  request changed the engine, whatever the number of reruns. The aggregation
  now also accepts the fingerprint computed with the main branch's hooks on
  the same files and the same declaration; another commit, other files,
  another declaration, a missing, doubled or failed slice stay refused.
- `pr-watch` no longer waits out its 3-minute grace period after a green CI
  that skips jobs inside the pull request run itself, as the delivered GitHub
  workflow does (the release gesture waits through it too). It still waits when
  that run is not seen finished, or when the runs cannot be listed.
- `pr-watch` no longer gives up on a single failed read of a pull request it
  was already following: it gives up after three failures in a row, and now
  shows the error of each failed forge call.
- `state.mjs reopen` no longer takes a pattern of the brief's scope block
  (`folder/*`) for a file to restore, which brought back files the branch had
  moved or deleted and made the reopening fail.
- GitHub CI: a pull request could be merged before its own `checks` had run.
  The branch push on the same commit reported the same required name: skipped
  in favor of the open pull request it succeeded without playing anything,
  and a push tested before the pull request was opened succeeded for real.
  Now only a pull request run and a push to the default branch report
  `checks`; any other run reports `checks (push)`. Nothing is run twice, and
  a branch without a pull request is still tested.
- What the update changes for you (GitHub only; the GitLab pipeline is
  unchanged):
  - The required name stays `checks`: your branch rule keeps working.
  - `drwil init` adds the `name:` line to the `checks` job (the kit part of
    `.github/workflows/ia-first.yml`; your project zones are kept). When it
    leaves your CI file as it is because of a conflict, add the line by hand
    from the kit's template.
  - A push runs the workflow file of the pushed branch: a branch created
    before the update keeps reporting `checks` from its pushes until you
    merge the updated default branch into it. Do so before merging its pull
    request.
  - A commit that gets no pull request run no longer gets `checks` from a
    push: a rule or a tool that expected it from there (for instance a pull
    request opened by a workflow with `GITHUB_TOKEN`, which starts no pull
    request run, or a merge queue you added yourself) waits for it.
  - Required checks of your own jobs are not renamed: if a push run can
    report one of them before the pull request run does, rename it the same
    way.

## 0.11.2 (2026-11-25)

### Added

- Formatting checked before commit, opt-in: with a `format` key in
  `.drwil/ia-first.json` (`stdin`, `write`, `paths`), the pre-commit hook
  pipes each staged file of `paths`, read from the index, to the formatter
  and refuses the commit on a difference, naming the files and the exact
  command that formats them; nothing is rewritten. Without the key, the
  commit is unchanged; the adoption skill proposes it, an update never
  adds it.
- Faster checks at the adopter: the adoption skill proposes `"parallel": true`
  on a project with several checks (a check that cannot share the machine
  keeps `"parallel": false`) and `drwil doctor` reports its absence; an
  update never turns it on. `drwil doctor` also reports a kit older than the
  per-check fingerprint, and the shipped checks page now describes the
  `format`, `readsChecks` and `parallel` keys. The formatter is called once
  for all staged files.
- A `paths` entry of a check can start with `!` to exclude files, as in
  `.gitignore`: the last matching entry decides, and without a positive
  entry nothing matches.
- Claude Code's shell guard refuses a `while` or `until` loop that waits on
  `pgrep` (it sees itself and never ends) and points to
  `node .githooks/wait-command.mjs`, which waits within a bound.
- The brief model and the launch skill recommend a real acceptance run from
  the first increment of a workstream that changes what users install or
  update: the update installed on a copy of a real project, never the
  original, replayed at each increment that touches it.

- Every human gesture can now be made from the chat, by a prepared poll
  that only the hook reads, with the terminal still available: attestation
  by batch (`drwil attest-poll ID1 ID2 …`, one multiple-choice poll under
  Claude Code, one attestation per ticked contract with its own proof
  fingerprint; `drwil attest ID1 ID2 …` asks them one by one in the
  terminal), acceptance of the criteria (`node .githooks/state.mjs poll
  accept`, `drwil-accept`), the acceptance verdict of a release candidate
  (`node .githooks/release-verdict-poll.mjs`, `drwil-verdict`), the
  transitions reserved to the human and the human's yes to a detour or a
  reopening's fix (`state.mjs poll move` / `poll detour`, `drwil-move` /
  `drwil-detour`). Each poll refuses, cause named, a missing or expired
  preparation, a recommendation, an added field, a changed summary or an
  unreadable answer. Under Copilot CLI, these five polls are read too:
  `ask_user`'s real form (`message`, `requestedSchema`, `toolCalls` before
  the call) is translated by `.claude/hooks/copilot-polls.mjs`, which also
  converts a preparation (`attest-poll --tool copilot`, or a pipe); its real
  interactive trial is still pending. The refusals of a
  human transition outside a terminal and of a closing on changed criteria
  now name the chat poll as well as the terminal.
- `node .githooks/pr-watch.mjs` no longer says « green » while the PR's
  automatic merge is scheduled: it waits for the merge, within the same
  30 minutes, and sees it as soon as the PR's head is contained in the
  remote main branch after `git fetch`, without waiting for the forge's
  state (GitHub and GitLab alike); a PR the forge says closed, its head not
  in the main branch, stays « closed without merge ». The scoping skill
  (`/drwil-scope`) groups the scoping edits of a conversation on one branch
  and one PR by default, and schedules its merge only when a start needs
  one of its briefs, when the human asks, or offered at the end of the
  exchange; an edit is never pushed on a branch whose merge is scheduled.
- A file derived from a file of the active brief's scope is admitted as if
  it were listed, by the scope barrier (commit, push, CI), check-docs and
  Claude Code's write guard, in four closed cases only: a test citing a
  scoped module, a file of the `Périmètre` or `Tests` field of a contract
  the brief cites, a new split of a scoped file that imports it, the
  template source of a scoped copy (`scopeMirrors`). A rules file (hooks,
  contracts registry, `.drwil/ia-first.json`, CI, the assistants'
  instructions and settings) is never admitted, and its refusal says so.
  Each admission is shown at the commit that uses it, whatever `scopeGate`;
  `node .githooks/close.mjs` counts and lists them in the workstream's
  journal entry, and `--check` announces them.
- A workstream's consumption is split by activity: `node .githooks/consumption.mjs`
  assigns each request (Claude Code and Copilot CLI) to production (`BUILD`),
  verification (`EVIDENCE`, `VERIFY`) or governance (scoping, `CLOSING`, a
  `BUILD` after a reopening) from the governance state's history of
  transitions, which it now keeps; a request whose activity is unknown is
  said « unattributed », never guessed. `--record` adds the split to the
  closing line (`activities`), the existing fields unchanged; the report
  counts the split workstreams out of the 10 expected before a review, then
  gives each activity's mean share. `drwil serve` shows each workstream's
  split; an older line is said « not split ».
- Copilot CLI's consumption is measured like Claude Code's:
  `node .githooks/consumption.mjs` also reads Copilot CLI's local session
  logs (`~/.copilot/session-state`, only the calls made in the project) and
  `--record` writes the closing line with `"source": "copilot-cli-logs"`. A
  workstream led with both tools gets one line, the two consumptions summed,
  `source` naming both and `tools` giving each tool's part. `drwil serve`
  shows, for each workstream, its consumption per tool; an older line
  without a named tool counts as « unknown tool ».
- The automatic merge and the cleanup of merged branches work on GitLab:
  `merge-auto` reads, updates (`glab mr rebase`) and schedules the merge
  request (`glab mr merge --auto-merge`) through `glab`, and a merge request
  merged by squash is recognised when deleting branches, resuming a detour or
  reopening a workstream. The state reminder says « MR !n » on GitLab.
- Scoping during a workstream: in `BUILD`, a brief (`docs/projects/`) or an
  intention (`docs/intentions/`) is created or edited in the workstream's
  folder, on its branch, with no worktree; it is committed without changing
  the state or the active brief, never widens the workstream's scope, and
  merges with its PR (`/drwil-scope` and section 7 of the description say
  so). The contracts registry stays refused outside the active brief's scope.
  An intention added by such a scoping commit (briefs and intents only, the
  active brief untouched) no longer needs, at closing, the « Record as
  intent » answer of the limits poll; one answered « Handle now » is still
  refused.
- Faster checks of an adopted project: the contracts' checks declared as
  `node .githooks/contract-tests.mjs <ID> [files…]` (adoption recipe) start
  their test runner (Vitest, Jest or `node --test`) once per pass for all the
  contracts sharing it, each verdict read from the tests named with its ID
  (none found, or a run that played nothing: a failure); an e2e check
  declared with its `paths` is no longer replayed by the second CI pass;
  `drwil doctor` warns, without writing anything, about contract checks
  filtered by ID (with their grouped form), checks left to CI without
  `paths`, and a coverage pair that runs the tests twice, a hand-tuned
  Vitest pair included (with its single command); `drwil doctor --fix`
  writes these corrections into `.drwil/ia-first.json` when the rewrite is
  safe (a bare runner filtered by one ID, a missing `paths`, a pair with the
  same `cwd`, `runAt` and `paths` whose `coverage-<layer>` no contract
  cites), leaves anything else reported with its line, and writes nothing on
  a second run; `drwil guarantees` also merges the generated pair of a
  layer at 100 %, and an existing layer measured at 100 % now passes
  `drwil verify` with its single `coverage-<layer>` check (it used to
  require an undeclared `coverage-diff-<layer>`). The delivered GitLab CI now
  matches the GitHub one: a main-branch pipeline whose tree the merged
  branch's green pipeline proved skips its checks and still keeps the
  verdicts the next merge request reuses, the date of the restored verdicts
  is logged, and a test keeps both CIs on par.
- A slow e2e check is split into parallel CI slices from the start. For a
  tool of the kit's e2e table (Playwright, Vitest, Jest, found by its e2e
  configuration file at the root or in a layer), `npx drwil guarantees`
  declares the `e2e` check itself, setup included, with `shards: "auto"`:
  the CI plan counts the tests at each run and sets the number of slices
  (one per 5 tests, 2 to 16; a single pass under 2), so it follows the
  suite as it grows; a count that fails makes the plan fail, never pass.
  An existing `e2e` check is never rewritten by `guarantees`, and a tool
  outside the table keeps a single pass. `npx drwil doctor` flags an `e2e`
  check of a tool of the table declared without `shards` or with a fixed
  number, and `npx drwil doctor --fix` sets `"auto"` on it, whoever wrote
  it, keeping its other fields; a kit update writes nothing on it and its
  report invites you to run `npx drwil doctor --fix`.

### Changed

- During an increment, the shipped conduct (`AGENTS.md`, conduct rules,
  launch skill, `drwil-checks` agent, branches recipe) runs only the commit
  and, after a failure, the failed check or `drwil verify --failed`; the
  full pass stays required before VERIFY and at closing, and CI stays full.
- A check's fingerprint now covers its own declaration and the settings
  outside `checks`, not the whole `.drwil/ia-first.json`: an added contract
  no longer replays the other checks (a check that reads the others' sets
  `readsChecks: true`). The first update from an earlier version says so in
  its report: first full pass, then reuse of the verdicts.
- The checks the kit generates (coverage pair, `e2e`) get the paths of the
  code and its configuration instead of `paths: ["**"]`, so they can reuse
  their verdict. An update rewrites the ones still on `["**"]` (the coverage
  pair even when edited, `e2e` only as the kit declared it) and names each
  one in its report; `drwil doctor` reports a kit check still on `["**"]`
  and `--fix` applies the same rule.

- `drwil init` on an existing git repository (commits present, no kit) now
  commits the kit itself on a `workstream/kit-installation` branch cut from
  the main branch, with the `Drwil-Kit-Update` trailer, and says to merge it
  through a pull request: the scope gate recognises it by the kit manifest
  (the configuration it creates is accepted as long as no guard is switched
  off), so it is no longer refused in SCOPING. It refuses before writing in
  the update's cases (dirty tree, no git identity, main branch behind the
  remote, branch already present).
- On a GitHub or GitLab CI file, with or without markers, at installation as
  at update, `init` rewrites the kit's part and moves every job and GitLab
  stage that is not the kit's into a project zone (a new `stages` zone in the
  GitLab template), naming what it moved: no project line is lost, and a
  second run changes nothing. A global key both define with a different
  content (GitLab `workflow`, `default`, `variables`, `include`; GitHub `on`,
  `env`, `permissions`) leaves the file as it is, the key named with what to
  do. The message names an update branch only when there is one. In a CI
  file without markers from an older kit (0.1 to 0.11.0), the steps the
  project added inside the kit's `checks` job are moved, unchanged and in
  their order, into a project zone and the kit's jobs are updated: a job or
  step is the kit's when it is identical to the one of a shipped version. A
  step that cannot be established either way leaves the file as it is, named
  with its job. The CI templates have two new preparation zones, `setup` in
  the `checks` job and `shard-setup` in the slices job, before the kit's
  checks run: the project's steps found before the kit's checks (installing
  dependencies, a tool, a browser) go there, in both jobs, and those found
  after stay in the `steps` zone at the end of `checks`; a `shard-steps` zone
  ends the slices job (to publish what a sharded check wrote). An already
  marked file keeps its `steps` zone as it is and receives the new zones,
  empty. On GitHub, a project step moved into `checks` receives the kit's
  `if: needs.plan.outputs.skip != 'true'`, so a skipped run skips it too; a
  step with its own condition is kept as it is and named.
- The commit `init` makes (installation or update) no longer has a 60-second
  limit that cut it, and shows the hooks' output while it runs. When the kit
  manifest explains every file of that commit, the project's checks that
  declare `paths` are « not run » at pre-commit, and at pre-push when every
  pushed commit is such a kit commit (`.githooks/pre-push` now passes the
  pushed commits); the CI replays them. A single project file or commit and
  they run as before.
- `node .githooks/close.mjs --fix` now only writes the proposed corrections,
  in `CLOSING` as elsewhere (no closing proof, no brief deleted, no index or
  consumption touched), and says to run `node .githooks/close.mjs` next. A
  closing run again after it was done says « closing already done » with
  what was done, exit 0, rewriting nothing. `--check` (and the move from
  `BUILD` to `EVIDENCE`) reports acceptance criteria changed since their
  acceptance, with the closing's own refusal text. A citation of the closing
  brief is redirected to the journal only in a plain pointer (in
  parentheses, after « voir », « see » or « cf. », after a dash ending the
  line); in any other sentence it is reported « to rewrite by hand », with
  no correction proposed.
- A refused attestation poll in Claude Code now names its cause (unexpected
  field, several questions, recommendation, summary different from the
  preparation, missing or expired preparation, unreadable answer, proof or
  coverage changed) and what to redo; the human's own « Decline » is told as
  such. The last refused payload, redacted, is kept in
  `.drwil/evidence/attest-poll-refused.json` to be replayed. A recommendation
  is only looked for in the options, so a contract that quotes the word no
  longer refuses its own poll, and the hook's `AskUserQuestion` entries
  declare a 600-second timeout for the re-run of `verify`.
- On a Node layer with coverage debt, the tests run once for coverage instead
  of twice: `drwil guarantees` declares a single `coverage-diff-<layer>` check
  that deletes the cobertura report, runs `npm test` under c8 at the measured
  threshold (ratchet), then passes that report to `diff-cover` (100 % on new
  or changed code); `coverage-<layer>` is no longer declared and `drwil verify`
  only requires `coverage-diff-<layer>`. An existing pair exactly as the kit
  generates it is merged into that single check; a pair changed by hand is
  never rewritten, and `drwil doctor` reports « Coverage run twice » with the
  single command to set, keeping the requester's options. Python and a layer
  at 100 % are unchanged.
- `node .githooks/detour.mjs resume` no longer rewrites a workstream branch
  already pushed: it merges the fixed main branch into it (a plain push is
  enough, never a forced push), rebases only a branch never pushed, and takes
  as it is a branch that already contains the main branch. A conflict limited
  to the journal, both sides having only appended an entry, is settled by
  keeping both entries, the main branch's first; any other conflict is still
  refused with nothing lost.
- The automatic merge is now the default behaviour, with no poll and no
  authorisation: `/drwil-start` no longer asks the `drwil-merge` question,
  `node .githooks/state.mjs start` in a terminal no longer asks « Type MERGE »,
  and `/drwil-scope` no longer asks what to do with a scoping PR. Every PR, code
  or documentation, is put in automatic merge by `.githooks/merge-auto.mjs`,
  which only schedules the PR of the current git branch and refuses while a
  failed reopening's merge cancellation is in the state. The `merge-poll` hook
  and `.githooks/state-merge.mjs` are removed; a state written with the legacy
  `auto_merge`, `queue_merge` or `scoping_merge` marks stays valid. A retired
  contract stays in the registry, marked « **Retiré** », never counted PASS or
  ATTESTED by `drwil verify`.

- The « Unreleased » line of the changelog is now asked in the build, in the
  last increment, instead of the closing commit, which the closing scope
  gate refused: the build reminder says so, the closing reminder no longer
  asks for it, and `close.mjs --check` warns, without blocking, about a
  branch that changes shipped code without touching « Unreleased » in the
  changelog of its folder (nothing without a changelog).

- `run-checks` no longer replays four long checks on every pass: the tests of
  the hooks themselves (`checks-self-test`), `tests-qua-039`, `tests-qua-047`
  and `miroirs-gabarit` are reused as long as the files they read are
  unchanged (a project or intention sheet no longer replays them), and
  replayed as soon as one of those files changes. `miroirs-gabarit` only runs
  the mirror check and its own test. A static test refuses a check whose
  command cites a script outside its `paths`.
- The delivered GitHub CI saves the verdicts cache again on every merge: a
  push on the main branch whose checks are skipped because a green pull
  request CI proved its tree now saves, under its own commit, the verdicts
  that pull request's pass wrote (carried with the `proven-tree` artifact,
  read only after the trees are compared). Before, a skipped push saved
  nothing, and every pull request restored an ever older cache and replayed
  almost everything. Missing or unreadable verdicts are warned about, never
  failing the CI.
- On a pull request, the delivered GitHub CI says in its log which commit the
  restored verdicts cache comes from and how many commits it lags behind the
  base (or that none was restored), without ever failing.

### Fixed

- The delivered GitLab pipeline's `plan` script runs under bash 3.2 (the one macOS ships): the
  `case` that finds the merged branch had unparenthesized patterns inside a `$( )`, a syntax error
  there; a test now refuses that construction.
- The first update to this version no longer fails the adopter's CI: the
  update narrows the `paths` of the kit's `coverage-<layer>`,
  `coverage-diff-<layer>` and `e2e` checks only if the project's own scope
  guard, from before the update, already admits it (it exports
  `kitPathsOf`). Otherwise they stay on `["**"]`, the report says so under
  "Left to decide", and `drwil doctor --fix` (or the next update) narrows
  them once the new guard is on the main branch.
- On Windows, the e2e brief written by `drwil guarantees` shows a nested
  configuration path with `/` (`test/jest-e2e.json`), no longer with `\`.
- Under Copilot CLI, the outcome of the `/drwil-start` poll (started,
  worktree created, or refused with its cause) now reaches the agent: the
  hook also gives it as a top-level `additionalContext`, the only form
  Copilot reads after a tool. A refused « This folder » start used to look
  like nothing at all.
- A brief present on disk is no longer replaced, in the scope gate's
  coverage, by its version the branch deleted at the same path: the files it
  cites are no longer « outside any brief » after a reinstallation or a
  reopened workstream (QUA-173).
- A human attestation no longer falls when only the launcher of a cited check
  changes for an equivalent one: `node outils/tests-par-fichier.mjs` and the
  shipped contract-tests launcher under .githooks/ (optionally with
  `--runner node`, its `--all` matching `--tous`) give the same fingerprint,
  their launcher files in `paths` included. Any other change (ID, test files,
  folder, other paths, another launcher) still makes it obsolete (QUA-183,
  QUA-184).

- The start's warning about undeclared hooks (QUA-137) now names each file of
  `.githooks/` as the scope block cites it: a test file is named as a test,
  no longer renamed to its module, and the bullet it proposes names that
  file. It says « the scope block cites », that a modified test is declared
  by its own name or by its module's, and that a file only mentioned in the
  brief's text, outside the scope block, needs no bullet.
- The `[humain]` (`[human]`) mark no longer changes the fingerprint of the
  accepted criteria wherever it stands, between the dash and the proof
  included (« — [humain] `QUA-013` »): adding, removing or moving it no
  longer refuses the closing. A workstream accepted before the update still
  closes without a new acceptance: the former fingerprint is read as a
  fallback, never written.
- A refused start chained at the prompt now says why (dirty tree included,
  with what to do) instead of being dropped, and the « ✗ » refusal of the
  `/drwil-start` poll is shown to the human too. Several calls attached to
  the same command in `wait-command` all receive its verdict instead of
  crashing.
- `init` marks `[IA]` what an agent can do: the guarantee briefs' increment
  and index line carry `[IA]` (versioning, set on the forge, stays
  `[humain]`), under the « Incréments » heading the increment chain reads.
- `pr-watch` no longer says « green » before the PR's own CI has run: a
  skipped or neutral check never counts as passed, a verdict is only given on
  the PR head equal to the local commit of its branch, and a CI not yet
  registered is waited for up to 3 minutes (inside the 30-minute limit, GitHub
  and GitLab) before « not run ». At the time limit, checks still queued
  (never started) are named apart from those running. Every `gh` or `glab`
  call of `pr-watch` and `merge-auto` now has a time limit; a call cut at it
  is « not run », never a success.
- `wait-command` passes a piped stdin on to the command (`git commit -F -`)
  and runs a command of several words as is, without a shell: a `-m` with
  quotes or parentheses no longer breaks; a missing program is a failure
  with its reason in the log.

### Updating to 0.11.2

- The first update of an adopting project to 0.11.2 replays all its checks
  once, because the fingerprint of a check is now computed per check; the
  report of `npx drwil init` says so (« first full pass, then reuse of the
  verdicts »). Later passes reuse the verdicts.

### Known limits

- The gain of `"parallel": true` is not demonstrated on a real adopting
  project: on a copy of marinade-poulet, 442 s with 2 failures (a shared
  `coverage/` directory), then 639 s with 1 failure, against 574 s in series.
  On the drwil repository itself the speed-up is small. This is why an update
  never turns it on.
- A `stdin` format command fed more than 128 KB crashes the formatter with a
  raw trace instead of a message; the commit is refused all the same.

## 0.11.1 (2026-11-10)

### Added

- A slow check can be split into parallel slices in CI: declare `shards: N`
  (2 to 16) on a check of `.drwil/ia-first.json` whose command reads
  `DRWIL_SHARD_INDEX` (1 to N) and `DRWIL_SHARD_TOTAL`. The GitHub and GitLab
  CI plan the slices, play one per job and aggregate their verdicts in the
  required `checks` job, whose name is unchanged; a missing, duplicated,
  failed or other-commit slice fails the aggregation. Locally, `run-checks`
  and `drwil verify` still play the check in one single pass. GitLab runs up
  to 16 slice jobs, those beyond N being « not applicable ».

- On a pull request, a slow check (sliced, or longer than
  `DRWIL_PR_SLOW_MS`, 60 s by default) is no longer replayed when its files
  are unchanged since the previous push of the same pull request: its
  verdict is reused, checked against its fingerprint, the commit and a
  checksum, and replayed at the slightest doubt (other pull request, fork,
  changed hooks or configuration).

- `drwil doctor` warns, after the fact, of what an upgrade removed or left
  behind (an "Upgrade traces" point): installed kit files now missing, `.bak`
  files, an empty `stack` while layers are declared, a CI file without project
  zone. The keys of the project in `.drwil/ia-first.json` are kept and a new
  key gets a safe value, as before.

- `drwil init` handles by itself the kit files modified by hand: in a
  terminal it shows the diff of each (mechanics, skills, settings) and
  replaces it only on your yes, with no `.bak` (the update branch keeps the old
  version); without a terminal or a yes, the file is left as it is and named.
  `AGENTS.md`, the recipes, `docs/intentions/README.md` and
  `docs/contracts-catalog.md` modified by the project are never rewritten, and
  the project's keys of `.drwil/ia-first.json` and `.drwil/state.json` are left as they are.

- `drwil init` refuses to run, before writing anything, with a version older
  than the one recorded in `.drwil/install.json` (it would downgrade the
  mechanics), naming both versions and the command to run instead;
  `--allow-older` goes ahead anyway, and `--target-version <v>` refuses any
  other version. An update leaves no `.bak` file: the commit of the update
  branch keeps the old version.

- The CI file `drwil init` ships (GitHub and GitLab) has two project zones,
  between `# drwil-project-begin steps|jobs` and `# drwil-project-end
  steps|jobs` markers: an update rewrites everything outside them and keeps
  the zones as they are. A CI file without markers, modified since it was
  installed, is never replaced silently: `init` names the jobs and steps that
  would disappear and, in a terminal, shows the removed lines and asks first.

- `drwil serve [--host] [--port] [--detach]`: a live, read-only view of the
  current project, on `127.0.0.1` by default. Anywhere else the server refuses
  to start without a token (`DRWIL_SERVE_TOKEN`) and refuses any request
  without it; no API response carries a personal name, login, email or
  secret; each project or worktree has its single server, whose record lives
  in the user's cache, never in the repository. The CI, PR and MR views work
  alike on GitHub (`gh`) and GitLab (`glab`), the forge being detected; the
  event journal is per project and lives in the user's cache; a view with no
  source stays empty and says what is missing. The page is mobile first (no
  horizontal scrolling at 360 px) and in the project's language (French or
  English), with the CI measures and their trends, the audit reports with their
  staleness warning, the index checkboxes, every file of the briefs folder, the
  contract catalog and the models used per workstream; a contract registry
  written as a table reads like one written in headings; a PR or MR link
  goes through a server redirect, never a forge address in a response body.
- `/drwil-serve` and `drwil serve --welcome`: start the view if needed and print
  its link. `drwil init` offers to start it at each session, off unless the
  human says yes (`--serve-autostart`, `--no-serve-autostart`); a session-start
  hook then shows the link through `systemMessage`, which never reaches the
  model (Claude Code, Gemini CLI, Codex; Copilot CLI has no such channel and
  uses `/drwil-serve`). It only ever listens on `127.0.0.1`; with Tailscale and
  HTTPS on, the port is published with `tailscale serve` and the private-network
  link is given. Tailscale is never required.
- Release module: an optional `release.requiredOs` setting (absent by
  default, never added by an update) makes `.githooks/create-release.mjs`
  (direct release or `--candidate`) and `.githooks/promote-release.mjs` refuse, without
  creating anything, as long as one of the listed OS has no green CI job
  that really ran its tests on the commit; the refusal names the missing OS
  and the `gh workflow run` command, `--dry-run` only says it. A job whose
  test steps were skipped no longer counts as a tested OS in the acceptance
  sheet either.
- Limits are handled during the workstream: a limit within the brief's scope
  is handled on the spot; one outside it goes to the human at the end of
  BUILD, before VERIFY, through a `drwil-limite` poll (« Handle now » or
  « Record as intent », one question per limit, read by the hook and
  recorded in the state). `node .githooks/close.mjs` refuses, before writing
  anything, an intent brief added by the branch without the « Record as
  intent » answer for its path, and names the poll to ask.
- The automatic merge can be given back (or withdrawn) during a workstream,
  from BUILD to CLOSING, by a standalone `drwil-merge` poll (« Automatic
  merge » or « Manual merge ») read by the hook — e.g. after
  `state.mjs resume`, which never rebuilds it and now says how to give it
  back. No command line writes it.
- The `drwil-limite` and `drwil-merge` polls are read by the hook under
  Gemini CLI (`ask_user`), Codex (`request_user_input`) and the dedicated
  Cursor client (`drwil cursor-acp`), with the same refusals as under Claude
  Code; Copilot CLI keeps reading them through `.claude/settings.json`.
- A slow check can run once, in CI only: `"runAt": ["ci"]` (refused without a
  declared GitHub or GitLab CI). It never runs at commit, at push or in
  `drwil verify`; every output says « left to CI », never « passed », and
  `drwil verify` answers `GOVERNANCE: PASS (CI pending)`, naming the pending
  checks. `--with-ci-checks` (on `verify` and `run-checks`) runs them locally
  to reproduce a failure. `pr-watch` and the closing read the CI of the pull
  request (GitHub) or merge request (GitLab, through `glab`): the closing is
  only achieved once it is green. The delivered CI no longer runs twice on
  the push of a branch with an open pull or merge request, and the adoption
  recipe proposes `["ci"]` for the e2e check.
- `node .githooks/state.mjs resume` rebuilds the local governance state on
  another clone or machine from the workstream branch's history: `BUILD` on
  its brief, or `CLOSING` when the closing is committed and the pull request
  not merged; the current lot comes from the new `Drwil-Lot: N` commit
  trailer. It never rebuilds a human decision (automatic merge, queue,
  reopening) and refuses, writing nothing, when the history proves nothing.
- The delivered CI (GitHub and GitLab) reuses, on a pull or merge request,
  the verdict of the main branch's last CI for each check whose files and
  command are unchanged, and replays the others: `run-checks` reuses a
  verdict in CI only when the CI asks for it (`DRWIL_CI_REUSE=1`). Only the
  main branch saves these verdicts (GitHub: Actions cache; GitLab: the
  `checks` job artifact, downloaded with the job token); without them,
  everything is replayed.
- A queue of workstreams waits for a green main branch: once the pull request
  is merged, `node .githooks/pr-watch.mjs <n>` also follows the main branch's
  CI on the merge commit and the « CI broken on the main branch » alert issue,
  says green, red, still running or issue open, and records it in
  `.drwil/evidence/`; `node .githooks/state.mjs next` (and the chaining at the
  merge) refuses to start the next workstream without a green proof for the
  tip of the up-to-date main branch, and says why. A human `start` is not
  blocked. `pr-watch` exits with 1 when the main branch's CI is red after the
  merge, 2 when it was not followed to the end. Only on GitHub: with `origin`
  on another forge (GitLab…), no proof is possible, so `next` and the chaining
  are not blocked and say in one line that the main branch's CI is to be
  checked by hand.
- A human attestation is proposed first as the attestation poll in the chat,
  the terminal as fallback: `drwil verify --agent` (and `drwil verify`), the
  `MANUAL` state message and VERIFY reminder, the `drwil` skill, the
  conduct rules, the `drwil-checks` instructions and `AGENTS.md` give the
  preparation `drwil attest-poll <ID> --tried "…"` before
  `drwil attest <ID>`, never the terminal alone. The new recipe
  `docs/recipes/attest-a-contract.md` says, tool by tool, how to prepare and
  ask the poll, with no answer, default or recommendation.

### Removed

- `drwil resolve-drift`: `drwil init` now does it (see Added). It rewrote
  files with the templates of the version that ran it, even an older one.

### Changed

- `taille-kit`: `.claude/settings.json` and `.gemini/settings.json` now have
  their own ceiling of 250 lines; every other ceiling stays the same.

### Fixed

- Reopening a closed workstream (`state.mjs reopen`) also restores, in the
  brief's commit, the files the brief cites that the branch deleted (the
  original intention first), so the cited-paths check no longer refuses it.
  A hook test (`.githooks/*.test.mjs`) added or fixed no longer waits for the
  human's yes at a detour or a reopening; one that removes or weakens a
  contract's test (fewer `assert`) still does, and the refusal names it
  (QUA-116, QUA-117, QUA-050).
- The attestation poll answered « Attest » in Claude Code is recorded again:
  the hook now tolerates, after the answer only, the `answers` and
  `annotations` keys Claude Code adds to the tool input, and never reads
  them; any other added key is still refused.
- `node .githooks/close.mjs` no longer counts, as a second journal entry,
  another workstream's entry that merely cites the branch: the branch only
  identifies an entry on its closing line (« Clôturé par », « Closed by »).
- `node .githooks/state.mjs briefs` and `node .githooks/state.mjs resume` no
  longer exit with code 13 ("unsettled top-level await") without writing
  anything, so `/drwil-start` lists the briefs again; `start` into a new
  worktree, `.githooks/detour.mjs` and `.githooks/release-verdict.mjs` are
  launched the same way,
  without a top-level await.
- `drwil init` on an already equipped project no longer gets its update commit
  refused by the scope gate when it completes a file of the kit manifest
  (`.gitignore`, the kit mechanics brief): an intact file gets its new
  fingerprint in the manifest; a file modified by hand keeps its install
  fingerprint (never removed by `uninstall`) and its fingerprint after
  completion is noted in `.drwil/completed-files.json`, accepted by the gate
  for that update commit only.

## 0.11.0 (2026-11-05)

### Added

- `drwil contracts add [ID] [--title] [--rule]` writes the skeleton of a
  contract of the project's own (next free `PRJ-<n>` without an ID) and
  refuses, writing nothing, an ID already defined in the registry or the
  catalog, a malformed ID, an invalid registry, or outside the active brief's
  scope in BUILD.
- `drwil contracts adopt <ID>` moves a contract from the catalog to the
  registry in one command (no prefix, catalog line removed, the catalog's
  proof as its manual part) and refuses, writing nothing, an ID already
  defined, absent from the catalog, without proposed check, an invalid
  registry, or outside the active brief's scope in BUILD.
- `drwil init` on an already equipped project now commits the update itself, on
  its own `workstream/kit-update` branch cut from the main branch, with a
  `Drwil-Kit-Update` trailer that the scope gate (local, pre-push, CI) accepts
  only for the files of the kit manifest: a project in SCOPING is no longer
  blocked by its own update, and a mechanics file edited by hand is still
  refused. `init` refuses before writing, and says what to do, on a dirty tree,
  without a git identity, or when the main branch is behind the remote; it ends
  by saying what it did, what is left to decide and the next command.
- `drwil attest-poll <ID> --tried <text> [--renew]` prepares a Claude Code
  attestation poll without attesting. Only the human's tool response, read by
  the hook and tied to the unchanged proof, can record it; refusals, prefilled
  answers and replays cannot. The interactive terminal remains the fallback.
- `attest-poll --tool copilot|gemini` prepares each tool's native question.
  Their hooks correlate the exact poll and native session with a one-use
  random nonce, atomically reserve/consume it, rerun checks and compare the
  proof snapshot. Claude's adapter is unchanged. All three have fictitious
  event tests only; real trials remain outstanding.
- `attest-poll --tool codex` prepares `request_user_input`; native hooks bind
  the session, call, one-use nonce, exact question and proof through the same
  portable engine. Codex-only installs receive shared hook scripts without
  Claude settings or agents. Official Codex 0.166.0 schemas and fictitious
  events are tested, not a real interactive trial.
- `attest-poll --tool cursor` and `drwil cursor-acp`: an explicitly authorised
  dedicated human TTY client for Cursor's official stdio ACP question method.
  It launches separately installed/authenticated `agent acp`, displays choices,
  reads human input only, shares one-use session/nonce/proof reservations and
  binds `toolCallId`. No response flag, redirected-input confirmation, new npm
  dependency or automatic Cursor installation. This is a different interface,
  not guaranteed integration with usual Cursor chat. Local fake-server tests
  only; five-tool interactive parity is not established.

- `drwil report` prints a privacy-safe kit defect report from the last local
  check snapshot, with CLI/installed versions and normalized built-in failure
  messages. No raw project data, file writes, check execution or forge calls;
  unread inputs and the snapshot's unverified freshness are explicit. A recipe
  explains how to add a fictitious reproduction before manually opening an issue.

- New-project closing: coverage and e2e are explicitly not yet applicable on a layer without
  code, and become blocking as soon as code appears. `guarantees` and `verify` share their
  judge, and `init` records the new/existing project origin. Closing adds the proof link to
  the journal and removes the brief's index entry; verification accepts only the active
  workstream's future proof. In BUILD, `close.mjs --check` names references requiring a
  separately committed scope extension. Human classification markers no longer change the
  accepted criteria fingerprint, and a marker quoted in code remains literal text.
- Assistant hooks without `node` in their PATH (fnm and other per-shell version managers): the hooks shipped for
  Claude Code and Copilot CLI, and for Gemini CLI outside Windows (through the new launcher
  `.gemini/hooks/drwil-node.sh`), now say "node not found in the PATH of this assistant. Restart it from a
  shell where which node answers." instead of a mute exit 127. Claude Code's `PreToolUse` guards still refuse,
  Copilot's hooks still never block, and nothing changes when `node` is present. On Windows, Gemini keeps a
  plain `node` command, without the message. `INSTALL.md` describes the prerequisite and the fnm pitfall.
- Workstream cycle parity across tools (lot 3): the queue reminder no longer tells a tool without a usable
  subagent to run everything in the same session. Claude Code and Copilot CLI keep one subagent per
  workstream; for any other tool the agent stops after a closing and merge and offers the human a new
  conversation for the next workstream (`node .githooks/state.mjs next` runs there on an explicit yes).
  The compatibility matrix gains a "Workstream cycle parity" table, every cell "not tested" until a human
  trial dates it.
- `drwil init --tools codex` now installs `.codex/hooks.json` (state at session start, state reminder at each
  message, from Codex's documentation). Codex runs it only in a trusted project after the human reviews it with
  `/hooks`; no write-blocking hook is delivered, and Codex stays "not tested" in the matrix.
- Queue built by chained single-choice polls (QUA-037): under a tool that reads only a single choice
  reliably (Copilot CLI), the human builds a queue with `drwil-file` polls, one brief added per answer
  (nothing starts), then « Finish the queue » starts the first brief and queues the others, with the merge
  decision read from the same poll. The hook reads every answer and refuses a poll that is already answered,
  preselected or multiple; a brief that is not ready is refused when added; `node .githooks/state.mjs queue stop`
  drops a queue under construction. The state gains `queue_draft` (SCOPING only).
- `drwil init` on an empty folder now commits the kit itself, on the `workstream/kit-installation`
  branch it creates and before enabling the hooks, so the first workstream no longer starts on a
  refused commit (`scopeGate` blocking). A folder that is already a git repository is left untouched;
  without a git identity, `init` says the commit was not made.
- Release module: new setting `release.mode` in `.drwil/ia-first.json`, `solo` (the
  default) or `team`. Behaviour change for projects that have the module: without
  the key, `solo` applies, and `team` is the way to keep the candidate, verdict and
  promotion path. In   `team`, `.githooks/create-release.mjs` without `--candidate` is refused
  and points to `--candidate`; in `solo` it publishes the version directly. An
  existing value is kept by an update, and any other value is refused
  (QUA-199 to QUA-201). In `solo`, the « no verdict » acceptance note is now the
  body of the GitHub release (`--notes-file`), with no `recette/vX.Y.Z` branch
  nor pull request; `--dry-run` shows it and where it goes (QUA-079).
- `/drwil-scope` (skill `scope-a-workstream`, listed in the `/drwil` menu): at the
  end of a pushed scoping, a poll asks what to do with its PR — « Automatic merge »,
  « Manual merge » or « Continue scoping » (PR left open, next scopings on the same
  branch) — with no default or recommended answer. The human's answer, read by the
  poll hook, is the only way to authorise `.githooks/merge-auto.mjs` in SCOPING,
  and only for the PR of that branch (QUA-187 to QUA-189).
- `**Covers**` (`**Couvre**`) accepts `` `aucun` `` (or `` `none` ``) with its reason for a
  contract that judges a conduct: it counts as declared for `verify` and
  `doctor`, and covers no file. The attested contracts of this repository now
  all declare what they cover (QUA-185).
- An attestation (version 4) is bound to the effect of the checks its contract
  cites (command, targeted tests, `paths`), no longer to their execution fields:
  adding `build`, `needsBuild`, `parallel` or `reuse` to checks no longer makes
  attestations stale, while a changed command, test or path still does and
  `verify` names the check. Attestations of version 1, 2 and 3 stay readable;
  the next `drwil attest` writes version 4 (QUA-183, QUA-184).
- A reopening (`state.mjs reopen`) that fails after cancelling the automatic
  merge now says the merge is cancelled and not scheduled again, that the tool
  never reschedules it by itself and that the human does; the state context and
  reminder say it again in CLOSING until a reopening succeeds or the state goes
  back to SCOPING (QUA-181). The full cycle of a reopened workstream is also
  played on Windows, with a launchable simulated `gh` (QUA-182).
- The brief life cycle no longer needs workarounds: the contracts registry is
  written in SCOPING like a brief, in the same commit as the brief that cites
  a new contract; a code file already delivered on the main branch stays
  covered after its brief is closed (a new or modified file still needs a
  brief); the criteria the human accepts at start are fingerprinted, said in
  the closing proof, and a criterion modified afterwards refuses the closing
  until the human accepts again with `node .githooks/state.mjs accept`
  (interactive terminal only); the start names every `.githooks/` file the
  scope cites without a « Modified contracts » bullet; the closing removes the
  index line of a brief even when it also cites another document of `docs/`.
- The queue now waits for the merge: reading the state in CLOSING whose pull
  request is merged brings it back to SCOPING and says so (open or unknown
  pull request, `gh` absent: it stays CLOSING and says so); `node
  .githooks/state.mjs next` refuses to start the head of the queue until the
  previous workstream's pull request is merged; a queue decided at start goes
  on by itself when the merge is seen at a prompt of the running session,
  while a queue resumed in a new session still waits for the human's yes.
- Starting a workstream in « This folder » now creates and switches to
  `workstream/<brief>`, cut from the up-to-date main branch (kept if you are
  already on it); it is refused, with what to do, when the current branch is not
  merged, the working tree is dirty or the branch already exists.
- The `/drwil-start` poll under Copilot CLI now asks for the brief as a single
  choice (one brief per poll), the only form read reliably (the multiple choice
  field came back empty); the hook still reads a multiple choice field if
  another tool sends one.
- A brief with several lots (bullets « **Lot N — title** [IA|human] » of its
  « Increments » section) is now carried lot by lot: `node .githooks/state.mjs
  lot` names the current lot, the lots done and those left, and `lot next`
  moves on once the lot is committed (never past the last one). The state's
  reminder names the current lot and says to work on it only; a [human] lot is
  skipped and recalled at the closing; the closing stays single and is refused
  while an [IA] lot is not done. The launch skill tells the agent to give each
  lot a fresh subagent (Claude Code, Copilot CLI), the hand-over going through
  the commits and the brief's hand-off section. A brief with one lot, or none,
  runs as before.
- With Copilot CLI, the `/drwil-start` poll now offers a multiple-choice
  field of briefs (a queue, optionally in parallel): the start hook reads a
  field of type `array` (values in `items.enum`) like the single-choice one,
  in the poll's order of options, and the launch skill tells the agent to ask
  it. The exact shape of Copilot's answer is still to be confirmed by a real
  run.
- `node .githooks/merge-auto.mjs <pr>` schedules the automatic merge of a pull
  request in the safe order, instead of a list of `gh` commands left to the
  agent: it waits until GitHub has computed the PR, updates it if it is
  behind the main branch, runs `gh pr merge --auto --merge`, then checks that
  the merge is really scheduled. It runs only with the "Automatic merge"
  authorisation given at start, and says "not scheduled" on a state not
  computed in time, a conflict, `gh` missing or a repository that does not
  allow auto-merge. The state's procedure and the launch skill now call it;
  following the PR (`pr-watch`) is unchanged.
- The scoping reminder now warns, never blocking, when a code file listed in
  a brief's scope is 180 lines or more (90 % of the 200-line ceiling, read
  from the same source): the brief should list upfront the files its split
  will create. The brief model also reminds to list the architecture map and
  `docs/projects/kit-mechanics.md` when a code file or a hook is added.
- A size check for the files the kit installs (`.githooks/check-kit-size.mjs`,
  declared as `taille-kit` in `.drwil/ia-first.json` by `drwil init`, without
  touching the project's own checks): ceilings in lines of 200 for code, hooks
  and settings, 100 for `AGENTS.md`, 400 for on-demand documents, 250 for
  recipes. In an installed project an overrun is a warning naming the file and
  its ceiling, never a blocker; the project's own code is never measured.
  `kitSizeLegacy` in `.drwil/ia-first.json` tolerates a file already above its
  ceiling, which can only shrink.
- `drwil verify --failed` replays only the contracts that were not `PASS` or
  `ATTESTED` at the last evidence, to check a fix without a full pass. The
  verdict is partial (`GOVERNANCE: PARTIAL (--failed) — NOT A VERDICT`, never
  exit 0, no evidence written, never a closing proof); a contract awaiting an
  attestation is named, not replayed; the VERIFY reminder suggests it after a
  `FAIL`, then the full `verify --evidence`.

### Changed

- `docs/ia-first.md` is now a short summary (under 100 lines) that keeps the
  section numbering and gives the file of each section in `docs/ia-first/`
  (one per section, and one per subsection of section 7), each under the
  400-line ceiling and readable on its own: an agent loads only the section it
  needs. The most-read pointers (`AGENTS.md`, the `drwil` skill, the brief
  model, the project index, routine maintenance) name the exact section file;
  the others go through the summary. `drwil init` installs the folder and an
  update refreshes its files like the rest of the kit's prose, keeping a
  section the project adapted (QUA-190).
- Pointers left behind by that split now lead to their target: the scope gate
  hook's header cites the "Scope barrier" section, and no section file sends
  the reader to "this document" or to a title "below" that lives in another
  file; a package test proves both, hook comments included (QUA-190).
- The shipped recipe `docs/recipes/working-with-branches.md` now says that a
  start in "This folder" creates `workstream/<brief>` from the up-to-date main
  branch, and when the start is refused (QUA-179).
- The `/drwil-start` poll (`state.mjs briefs`) now lists the briefs in the
  realisation order of the index's "Fiches cadrées" section, not by priority:
  a brief that is not ready keeps its place, and the briefs the index does not
  cite come after, in the previous order.

- A new install writes the scope gate (`scopeGate`) as `blocking` instead of
  `warning`. A project already installed keeps its setting, and `warning`
  when it had none: an update never blocks a commit that used to pass.
- `drwil doctor` prints the protection level the project really holds
  (1 diagnosis only, 2 local governance active, 3 CI checks active, 4 forge
  protection verified), each proved by a check; a level it cannot verify is
  "not verified", never reached. It gives the command to the next level
  (`protection` in `--json`).
- Under the mandatory guarantees, `drwil verify` is FAIL while `scopeGate`
  is not `blocking`, and names the command that hardens it.

## 0.10.0 (2026-10-27)

### Changed

- The agent hooks installed in `.claude/hooks/` that exceeded 200 lines are
  split, none above 200 lines, with no change of behavior: `.claude/hooks/bash-guard.mjs`
  now imports `.claude/hooks/shell-split.mjs`, and `.claude/hooks/prompt-hook.mjs` imports `.claude/hooks/start-poll.mjs`.
  A project already equipped gets both new files on update; the hooks stay
  scripts run by Claude Code, Gemini CLI and Copilot CLI alike.
- The `AGENTS.md` installed by the kit is now a short switchboard (93 lines
  instead of 247, about half the context read at every request): one line per
  conduct rule that no machine checks, the contracts to know and the "if you
  touch… read first" table. The full text of each rule moved to section 8 of
  `docs/ia-first.md`, read by section. A project's `AGENTS.md` is never lost on
  update: a file the project modified is reported as drift and replaced only
  after the per-file diff is confirmed (`.bak` backup), and a project with its
  own `AGENTS.md` keeps it. A project that kept the former long `AGENTS.md` moves
  to the short one with `npx drwil resolve-drift`, rule by rule from the diff.
- Code files are capped at 200 lines in the drwil repository (QUA-001), files
  above it being capped at their measured size; the kit now proposes 200 lines
  when a project adopts the file-size check (adoption recipe, catalog, script
  example). The script's default without a ceiling stays 400, so no adopted
  project breaks on update.
- The 17 base hooks installed in `.githooks/` that exceeded 200 lines are split
  into smaller modules (`state-*`, `engine-*`, `run-checks-*`, `detour-*`,
  `briefs-*`, `check-docs-*`, `close-*`, `consumption-*`, `worktree-texts`,
  `doc-coherence-*`, `scope-gate-*`, `contracts-validate`,
  `check-control-coverage-jobs`, `glossary-labels`), none above 200 lines, with no
  change of behavior. No compatibility with an earlier installation is kept: a
  project already equipped runs `npx drwil uninstall --yes`, then installs the kit
  again. (Corrected on 2026-12-28: a plain `npx drwil init` is enough, tried
  from 0.9.0.)
- The optional modules are split the same way, none above 200 lines, with no
  change of behavior: release (`create-release-texts`, `create-release-version`,
  `acceptance-sheet-texts`, `acceptance-sheet-works`, `recette-note-texts`) and
  dashboard (`dashboard-texts`, `dashboard-read`). A project that already enabled
  one of them copies every `.mjs` file of the module into `.githooks/` again (each
  module's README lists them), and may list the new files in its
  `docs/projects/kit-mechanics.md`.

## 0.9.0 (2026-10-26)

### Added

- A queue of workstreams can run in parallel (QUA-147 to QUA-149): a
  `drwil-parallel` question of the `/drwil-start` poll ("Parallel queue" /
  "Sequential queue", sequential staying the default) makes the hook launch
  each ticked brief in its own worktree, at most `maxParallel` active at once
  (`.drwil/ia-first.json`, 3 by default); briefs whose `scope` blocks overlap
  are refused, nothing being created. The main session runs one subagent per
  worktree and keeps only the reports; a workstream that needs a human stops
  its own subagent without interrupting the others, and the queue summary
  gives the state of each. `QUA-037` (a queue decided in one gesture) now
  distinguishes the two modes.

- One workstream per worktree (QUA-142 to QUA-146): the `/drwil-start` poll
  can carry a `drwil-worktree` question ("New worktree" / "This folder"); the
  human's answer, read by the hook, creates the sibling folder
  `../<repository>-<brief>` and its branch from the up-to-date main branch,
  runs the optional `worktreeInstall` command of `.drwil/ia-first.json` there
  and starts the workstream in it, the origin folder's state unchanged.
  Starting a brief already active in another worktree is refused with that
  worktree's path; the state reminder names the main repository and lists the
  open worktrees, so an agent never takes one for a separate repository;
  `close.mjs --check` reports a branch behind the main branch and the command
  to update it, without refusing the closing. New hook `.githooks/worktree.mjs`.

- `drwil verify` no longer replays what `run-checks` has just played (QUA-140):
  a `run-checks` pass outside any hook records each check's verdict with a
  fingerprint of the tree (commit, branch, uncommitted and untracked changes)
  and of `.drwil/ia-first.json`; `verify` takes the verdict of a check whose
  fingerprint is identical, says so contract by contract (« reused from
  run-checks of … » or « replayed », in the reasons, in `verify --evidence` and
  as a count in `--agent`), and replays any other check — different
  fingerprint, missing verdict, a check that did not run, or one declared
  `"reuse": false` because it reads the network, the forge or the clock. CI
  always replays everything, and `drwil verify --no-reuse` replays
  everything on demand. QUA-013 now says why a reused verdict is a check that
  ran, not a stale proof.

- `run-checks` and `drwil verify` reuse a verdict check by check while you
  iterate (QUA-141): a check that declares `paths` has its own fingerprint
  (its declaration and the files its `paths` match); outside a hook and CI, a
  check whose last verdict is `ok` on the same fingerprint is not replayed, and
  the output says so (« reused (check files unchanged) »). Checks without
  `paths`, declared `"reuse": false` or `"reuse": "tree"`, or failed, are
  replayed; `run-checks --replay-all` replays everything. The closing proof
  (`verify --evidence`) and `--no-reuse` keep the fingerprint of the whole tree.

- The pre-push reuses a verdict check by check (QUA-152): a check that declares
  `paths` whose own fingerprint is that of an `ok` verdict (of `run-checks` or of
  a previous pre-push, in `.drwil/evidence/pre-push-verdicts.json`, ignored by
  `verify`) is not replayed, and the output says « reused » or « replayed ». A
  working tree that is not the pushed commit, a check without `paths`, failed,
  or declared `"reuse": false` / `"reuse": "tree"`, is replayed in full; CI
  always replays everything.

- `drwil verify` plays its checks in parallel (QUA-139): with the `parallel`
  setting, the command checks the contracts cite start together (same limit as
  `run-checks`) and are read in registry order, so each contract gets the same
  verdict and reasons as a serial pass. Without the setting, nothing changes.

- A hook modified by the branch without being declared is reported before the
  closing (QUA-137): `node .githooks/close.mjs --check`, the move from BUILD to
  EVIDENCE and the closing name each `.githooks/` file the branch modifies or
  deletes that no brief lists under « Modified contracts », with the bullet to
  write (on the requester's yes); the closing is refused, before writing
  anything, while one is left — instead of the CI's replay failing later.

- Each check says how long it took (QUA-136): the engine measures every check
  it runs, in whole milliseconds; `run-checks` writes each duration to
  `.drwil/evidence/run-checks.log`, lists the checks from slowest to fastest at
  the end of the file, and names the three slowest in its summary line;
  `drwil verify --evidence` records each check's duration in `verify-*.json`. A
  check that did not run has no duration. On a parallel pass the duration is the
  check's own, not its share of the pass.

### Changed

- With the automatic merge, the return to SCOPING waits for the merge
  (QUA-138): after scheduling it, the agent follows the PR with
  `node .githooks/pr-watch.mjs` until it is merged (30 minutes at most); a red
  CI keeps the workstream in CLOSING, where `node .githooks/state.mjs reopen`
  applies.

- The merged local branches' recognition and deletion move from
  `.githooks/close.mjs` to the new `.githooks/close-branches.mjs` (QUA-048,
  QUA-058, QUA-059), so that the closing command stays under the 400-line cap
  (QUA-001); `.githooks/close.mjs` re-exports the same functions and nothing else changes.

### Fixed

- `docs/ia-first.md` no longer says that a queue always stays in the
  repository folder: it describes the parallel queue (QUA-147), its
  `drwil-parallel` question, the `maxParallel` limit (3 by default) and the
  refusal of briefs whose `scope` blocks overlap.

- A parallel queue no longer refuses two briefs that only share the
  workstreams' index and journal (QUA-147): every closing modifies them, and
  their conflict is resolved when rebasing.

- The checks no longer leave temporary folders behind (QUA-133, QUA-134): each
  pass of the check engine (hooks, `run-checks`, `drwil verify`, CI) gives
  every check its own `TMPDIR`/`TMP`/`TEMP` under a `drwil-checks-*` root,
  removed at the end of the pass; the folders of failed checks are kept at a
  fixed path (replaced each time, named in the `run-checks` summary), and a
  check that leaves files in its folder is named in the report and counted as
  a warning.
- At push time, the main-branch check (QUA-017) judges the pushed remote
  branches (the `pre-push` hook's standard input), not the current branch:
  pushing `recette/vX.Y.Z` from `master` now passes, and pushing to
  `refs/heads/master` (or `main`) from any other branch is refused. The
  acceptance note of a release can reach the repository again.
- When the acceptance note's branch cannot be pushed,
  `.githooks/recette-note.mjs` shows git's output (the reason of the refusal)
  along with the catch-up command.

## 0.8.0 (2026-10-25)

### Added

- Targeted reading, so an agent does not read whole files into its context:
  `node .githooks/glossary.mjs --contract <ID>` gives a contract's full
  text, `--contracts` lists every contract (ID and title, none left out),
  `--journal <brief>` gives a workstream's journal entry; `AGENTS.md` and the
  recipes point to them instead of reading `docs/contracts.md` or the
  journal end to end.
- `.githooks/run-checks.mjs` shows only the failed checks (each with its
  contract and the last 40 lines of its output; all of it in CI) and one
  summary line counting the non-blocking warnings; the full report goes to
  `.drwil/evidence/run-checks.log`. A check that did not run still fails
  visibly outside a commit; the exit code is unchanged.
- `node .githooks/close.mjs --check` groups its possible-duplicate warnings:
  one line per cited path, naming every new intent citing it; blocking
  errors are all still shown.
- With Claude Code, a `drwil-checks` subagent (`.claude/agents/drwil-checks.md`)
  runs `run-checks` and `drwil verify --agent` and returns only the verdict and
  the failures, copied word for word; it has no write tool and never attests.
  `AGENTS.md` tells any tool to do the same if it allows it.
- With Claude Code, reading `docs/contracts.md` or the journal whole is
  refused before it happens: a new `PreToolUse` hook on Read
  (`.claude/hooks/read-guard.mjs`) blocks a read without a range, and
  `.claude/hooks/bash-guard.mjs` blocks their `cat`, `less` or `more`; the
  message points to `node .githooks/glossary.mjs --contract <ID>`,
  `--contracts` and `--journal <brief>`. A read by range and a search stay
  allowed.
- Back in SCOPING after a closing, the state reminder invites starting the
  next workstream in a new session (Claude Code: `/clear`; another tool: a new
  conversation); a queue keeps its subagent per workstream.
- `node .githooks/consumption.mjs --recorded` compares the recorded
  workstreams by their average cache read per request (read from
  `.drwil/usage.jsonl` only, no session log needed).
- `.drwil/ia-first.json` accepts `build` (the compile command, run once per
  pass by the first check that needs it, `needsBuild: true`; a failed build
  fails every dependent check) and `parallel: true` (command checks run
  together, at most half the cores; the report and the verdict stay those of a
  serial run, a check opts out with `parallel: false`).
- On a pull request, `.githooks/base-checks.mjs` skips the replay with the main
  branch's hooks (QUA-113) when `.githooks/` and `.drwil/ia-first.json` are
  byte for byte the main branch's, saying so in its output; any difference,
  doubt or failing Git read still replays in full.
- A workstream whose pull request reveals a defect after the closing
  commit (red CI, forge analysis) is reopened by the agent with one
  command, `node .githooks/state.mjs reopen`: in CLOSING, PR open and not
  merged, the scheduled automatic merge is cancelled first, the brief is
  restored as it was before the closing (a commit of its own) and the
  state goes back to BUILD on the same branch, keeping the merge
  authorisation and the queue; refused without changing anything on a
  merged, closed or unknown PR (QUA-116). A reopening fix that changes the
  rules waits for the human's yes, like a detour (QUA-117). The new closing
  replaces the consumption line instead of keeping the old one, rewrites
  the proof, and refuses a second journal entry for the same workstream
  (QUA-118).
- `init` attaches the existing code: on a first install of a project that
  already has code files indexed by git, it writes a reference brief
  « existing code » (file existing-code.md of `docs/projects/`) whose `scope` block lists each of them
  (the kit's files excluded) and cites their folders in the map
  `docs/architecture.md` (role « to describe at adoption »). The first
  commit, even of a brief alone, now passes with the blocking defaults; a
  new project and an update are unchanged, an existing brief or map is
  never rewritten and `uninstall` leaves the brief in place (QUA-110).
- The CI replays the checks with the main branch's hooks: off the main
  branch, the `checks` job (GitHub and GitLab) runs the main branch's copy
  of the new `.githooks/base-checks.mjs`, which lays the main branch's
  `.githooks/` over the working tree for one run of `.githooks/run-checks.mjs`, with
  the branch's list of checks. A pull request that weakens or deletes a
  hook, or removes a check from `.drwil/ia-first.json`, fails, unless the
  brief declares it in « Modified contracts »; a main branch that cannot be
  found is « not run », never a success (QUA-113). The GitLab `checks` job
  now clones the full history (`GIT_DEPTH: "0"`).
- The Claude Code shell guard refuses, without asking, any command that
  skips the git hooks or writes, removes or overrides `core.hooksPath`
  (`--no-verify`, `commit -n`, `-c core.hooksPath=`, `git config
  core.hooksPath …`, `--unset`, `GIT_CONFIG_*`), also in a compound
  command or a `sh -c "…"`; reading the setting still passes, the other
  risks still ask (QUA-114).
- `drwil guarantees` and `drwil doctor` read the bypass list
  (`bypass_actors`) of the rulesets protecting the main branch with the
  human's token: a non-empty list is a gap of the protection; without an
  administrator token it is said « not verified », never counted as held
  (QUA-115).

### Fixed

- The scope gate judges a merge commit on its resolution only: while a
  merge is in progress, a staged file identical to its version in one of
  the two parents is brought as it is and passes, whatever the activity and
  the scope; a file that differs from both (a resolved conflict) is still
  judged. Committing the merge of the main branch into a workstream branch
  after a conflict was refused for the files the main branch brought
  (QUA-111).
- Every shipped script of `.githooks/` and `.claude/hooks/` now runs when
  called through a symbolic link (`/var` → `/private/var` on macOS): the
  shell guard, the scope gate's commit trailer, the main-branch hook replay,
  the PR watch and the release script compared URLs and silently did
  nothing (QUA-044). The shell guard also reads an unquoted Windows path
  (`C:\Users\…`) instead of losing its separators.

## 0.7.0 (2026-10-22)

### Added

- `drwil guarantees`: the mandatory guarantees of a governed project, run by
  `/drwil-adopt` once the stack is known. Every layer whose stack is in the
  table (Node/TypeScript, Python, Go, JVM) gets its coverage check at 100 %
  (lines, branches, functions, statements, as far as the tool measures
  them); an existing project in test debt gets a ratchet at its measured
  level, 100 % on new or modified code and a non-blocking climb brief. A
  stack outside the table, a tool that cannot run, no `e2e` check of the
  critical paths, an incomplete forge (Git, GitHub or GitLab remote, CI
  replaying the hook, protected main branch with no administrator bypass)
  or a README still in skeleton: each gets a blocking `[P0]` brief, the
  only one offered at start, and `drwil verify` is FAIL until it is held.
  `--protect` sets the branch protection, with the human's agreement only.
- `.githooks/pr-watch.mjs` follows the CI of a pull request: green, merged
  or red with the failing check; « not run » without `gh`.
- Release module: no tag, preview included, before the README, features and
  map are reviewed — updated, or recorded « unchanged » with a reason.

### Changed

- The shipped README presents the user's product first; drwil keeps a few
  lines pointing to `AGENTS.md` and `docs/`.
- A documentation-only pull request is put in automatic merge without the
  `drwil-merge` question.
- The adoption recipe and the catalog: a new project starts at 100 %
  coverage with its e2e test; no longer « a low threshold first ».

### Fixed

- The release note of a version (`docs/recettes/`) passes the scope
  barrier: committed by the release module with no trailer, it was refused
  by the CI.

## 0.6.10 (2026-10-22)

### Added

- An attestation falls when what it covers changes: a contract can declare
  the files it judges (`**Covers**` field, path patterns), the attestation
  (version 3) records a fingerprint of their content, and a covered file
  modified, added, removed or renamed makes it stale — `verify` names the
  file. A file outside the patterns changes nothing; version 1 and 2
  attestations stay valid as they are.
- `verify` and `doctor` flag a contract with a human part and no `**Covers**`,
  without dropping its attestation.
- `drwil attest <ID> --renew` renews on purpose an attestation that is still
  valid, from an interactive terminal, retyping the identifier.
- Criteria that survive the closing: the closing writes a versioned proof
  file per work item (`docs/preuves/<work item>.md`) — every acceptance
  criterion with its contract, that contract's checks, the verified commit
  and the fingerprint of the covered files, copied from the latest
  `verify --evidence` evidence. Without that evidence, or if the file
  cannot be written, the closing is refused and nothing is deleted; the
  journal entry cites the proof.
- `verify` replays the criteria of those proofs: one whose proof has
  disappeared (check removed, contract abandoned or failing) makes the
  verdict `FAIL` and is named, with the same exit code locally and in CI.
- The work item whose criteria are judged is found without the local state
  too, from the `Drwil-Brief` trailer of the branch's commits: CI judges
  the same criteria as the machine that wrote them.

## 0.6.9 (2026-10-21)

### Added

- Guided closing: closing from an activity other than CLOSING now names the
  remaining path and the command that renews stale evidence, without moving
  the state. The intention warning compares the whole branch.
- `verify` tells the human whether to add or remove the `[humain]` marker on
  a criterion, and names the contract concerned.
- A terminal note command (`node .githooks/note.mjs '<text>'`) records an
  idea as one dated line, without changing the activity, from any tool.
- Claude Code hooks and skills are unchanged, proven by simulated inputs.

## 0.6.8 (2026-10-20)

### Added

- Copilot CLI chains workstreams: its start poll carries two fields (the
  brief and `drwil-merge`), and `.githooks/state.mjs start` / `next` now
  work from CLOSING once the closing PR is merged (checked with git, then
  `gh`), so the state returns to SCOPING by itself.
- Each workstream of a queue runs in a subagent from the first one, under
  Claude Code and Copilot CLI alike.

## 0.6.7 (2026-10-19)

### Added

- `AGENTS.md` now says that, in SCOPING, a need the human expresses is
  framed (an intention or a brief), never coded, and that the agent asks
  "intention or implementation request?" when in doubt.
- The checks now refuse a skill whose YAML header does not read in strict
  YAML (a plain value holding `: `), with the file and the line. Copilot
  CLI silently dropped such a skill.
- `docs/ia-first.md` carries a tool compatibility matrix: for each
  assistant, whether its hooks run, whether a code write is refused in
  SCOPING and whether it receives the state reminder, with the date and
  version of the trial.

- Choosing `copilot` now also installs `.claude/` (hooks, settings, skills)
  and `.github/hooks/drwil.json`: Copilot CLI reads them, so a code write in
  SCOPING is refused, the state reaches the session and each message, and the
  `/drwil-*` commands are the same as with Claude Code.
- Choosing `gemini` now also installs `.gemini/settings.json` and the shared
  `.claude/hooks` scripts: a code write (`write_file`, `replace`) is refused in
  SCOPING and the state reaches the session start and each message. Gemini CLI
  only runs a repository's hooks in a trusted folder; a workstream is started
  with `node .githooks/state.mjs start` in a terminal.

### Fixed

- Updating a project equipped by an older version now adds the kit's new
  mechanics files to the scope block of `docs/projects/kit-mechanics.md`; before,
  they were covered by no brief and the docs check failed after the update.
- The write hook read the file under `file_path` only; Copilot CLI sends
  `path`, so nothing was refused there.
- The `/drwil-start` skill header was invalid in strict YAML, so Copilot
  CLI did not list it.
- The write hook answered in Claude Code's format only; it now also answers
  Gemini CLI's (`decision: deny`), and the state hooks speak its JSON.

## 0.6.6 (2026-10-19)

### Changed

- During a detour, a commit that only adds new contracts to the registry
  no longer waits for the human's yes (`node .githooks/detour.mjs allow`),
  so a queue of workstreams no longer stops for it; modifying or removing
  an existing contract still does, and so does any doubt.

### Fixed

- The acceptance sheet of a candidate release (release module) is right
  again on three points met with the first real one: its `drwil verify`
  verdict no longer falls to FAIL only because the release is created on
  the main branch (the rule against direct work there is not counted, and
  the sheet says so); each workstream's brief is read in its last version
  before its deletion, no longer in the scoping version kept on the main
  branch; and only a known limit that says so becomes a « not tried for
  real yet » point, never a sentence of need or decision.
- A `git push` from a secondary worktree no longer touches the main
  repository: the checks launched by the hooks (and by `drwil verify`) now
  run without the hook's `GIT_*` variables, so a test that runs `git init`
  elsewhere can no longer write `core.bare=true` in the shared
  configuration or soil the index. Only gitleaks keeps them, to read the
  index of the commit in progress.
- Branches merged by squash are now recognised as merged: a branch whose
  GitHub pull request is merged (asked to `gh`) is deleted at the next
  workstream start, and `node .githooks/detour.mjs resume` accepts a
  detour merged that way. Without `gh` reachable, only a classic merge is
  recognised and the start or the resume says so; a branch is never
  deleted without proof that it is merged.

## 0.6.5 (2026-10-19)

### Changed

- Installing or updating (`drwil init`, with or without `--force`) no
  longer rewrites a document that would differ only by its date, such as
  `docs/ia-first.md`: the file and its original date are kept; a new date
  is written only when the rest of the document changes. No more false
  change to undo after each update.
- The release recipe and skill let the human give the publication green
  light at launch, naming the version, so that a queue of workstreams run
  by subagents publishes without stopping; without it, creating the
  release stays a gesture after the human's agreement.

### Added

- Acceptance before publication, with the release module: `node
  .githooks/create-release.mjs --candidate` publishes a candidate
  pre-release (`vX.Y.Z-rc.N`) with its tarball and a generated acceptance
  sheet — on top, what an acceptance team that does not read the
  repository has to validate (human criteria, trials for real, known
  limits, attestations to redo), each point with a stable ID and its
  workstream's PR; below, the non-regression already proven (`drwil
  verify` verdict, contracts proven by a test, OS tested by the CI, tarball
  fingerprint). `.githooks/release-verdict.mjs` records the verdict — approved, with
  reserves or refused, a human gesture an agent never runs — on the
  pre-release, and opens an issue per reserve or refusal;
  `.githooks/promote-release.mjs` publishes the final release with the same tarball
  once approved. `--dry-run` shows the sheet and the promotion without
  publishing anything.
- The README install commands point to the latest validated release
  (`releases/latest`, never a pre-release) instead of a version number to
  update at each release.
- Closing a workstream in one gesture: once the journal entry is written,
  `node .githooks/close.mjs` deletes the brief, removes its index item and
  records the consumption, then reports before the commit what would make
  the closing fail — a criterion still « contract to create » with the ID
  to write, places citing the brief that would go dead, file names without
  a path. `--check` gives the report alone, at any time; leaving Build for
  Evidence gives it too. It never stages, commits, pushes nor merges.
- Merged local branches are deleted when the next workstream starts
  (`git branch -d`: never an unmerged branch, the current one nor the main
  branch).
- check-docs refuses a code comment citing a workstream brief in a changed
  file (a warning unless `newRequirements` is `blocking`): code cites the
  contract it serves, since the brief is deleted at closing. Citations in
  unchanged files are summed up in one non-blocking warning.
- A detour for a prior defect met mid-workstream, outside the scope:
  `node .githooks/detour.mjs open <name> --title <defect>` sets the work
  in progress aside (named stash, recorded in the state), starts the
  branch `detour/<name>` from the main branch with a short brief and
  points the state at it; once its PR is merged, `resume` rebases the
  workstream's branch on the fixed main branch, restores the work and
  goes back to Build on the original brief — refused without losing
  anything if a step fails. A detour that changes the rules (contracts
  registry, hooks, thresholds, the scope gate, CI) waits for the human's
  yes (`allow`, interactive terminal). The « fix a defect » recipe
  (`docs/recipes/corriger-un-defaut.md`) is now shipped and describes it.

### Changed

- During a detour, a commit that only adds new contracts to the registry
  no longer waits for the human's yes (`node .githooks/detour.mjs allow`),
  so a queue of workstreams no longer stops for it; modifying or removing
  an existing contract still does, and so does any doubt.

### Fixed

- A rebase no longer rewrites the `Drwil-Brief` trailer of the replayed
  commits with the active brief: each keeps the brief it was made under.

## 0.6.4 (2026-10-18)

### Changed

- A queue of workstreams no longer piles up in one session. With Claude
  Code, the start skill and the governance reminder run each workstream
  in a subagent with a fresh context; the main session keeps only the
  reports, follows each PR with `gh` until it is merged (30 minutes at
  most) and never starts the next one on a merge not done. Most of a
  queue's cost was the context read again, and it grew with each
  workstream. A queue resumed in a new session (after `/clear` or a
  restart) now waits for the human's explicit yes before starting the
  next brief. Outside a queue, the closing reminder suggests `/clear`
  before the next request.
- `node .githooks/consumption.mjs` shows the average cache read per
  request for each workstream (table and `--record`), so the cost of a
  long context shows.

### Changed

- During a detour, a commit that only adds new contracts to the registry
  no longer waits for the human's yes (`node .githooks/detour.mjs allow`),
  so a queue of workstreams no longer stops for it; modifying or removing
  an existing contract still does, and so does any doubt.

### Fixed

- A queue started from a multiple-choice `/drwil-start` poll follows the
  order of the poll's options, whatever the order the boxes were ticked
  in: Claude Code returns the choices in click order, and the queue used
  to follow it. A brief typed under « Other » comes after the ticked
  options, in the order typed.

## 0.6.3 (2026-10-17)

### Changed

- During a detour, a commit that only adds new contracts to the registry
  no longer waits for the human's yes (`node .githooks/detour.mjs allow`),
  so a queue of workstreams no longer stops for it; modifying or removing
  an existing contract still does, and so does any doubt.

### Fixed

- A folder that went through `npm init -y` before installing drwil stays
  a new project. The placeholder `test` script `npm init` writes made it
  look like an existing Node.js project: no git repository nor branch, no
  invitation to scope it, and a map saying "Node.js, detected". That exact
  script no longer counts; any other script, or a real `test`, still
  makes a detected Node.js stack.
- The agent's hooks find the project root from where they are installed,
  never from the current folder. After an agent's `cd` into a subfolder,
  the governance reminder read a missing state (and created a stray
  `.drwil` there), the start poll could not find the state engine, and
  the scope guard refused nothing. The hooks now take the folder holding
  their `.claude/` (the state engine, the parent of its `.githooks/`),
  like the checks engine already did — the same for every agent.
- The agent's hooks run when the project path goes through a symbolic
  link. They compared the path they were called by with their real path
  and, on a mismatch (macOS `/var` → `/private/var`, a symlinked home or
  project folder), did nothing, silently: no reminder, no start poll, no
  scope guard. They now compare real paths.

### Added

- With Claude Code, a hook at the end of each agent reply shows the human,
  under the reply, « ID — label » for each identifier the reply cites bare
  (no parenthesis, dash, colon or table cell right after its first
  mention). The reply is already displayed: the note completes it, never
  rewrites nor blocks it, and nothing is sent to the model. Until now, the
  rule « an ID cited to a human comes with what it designates » held for
  drwil's outputs, not for the agent's replies.
- The glossary of identifiers also knows the value discovery's
  opportunities (`OPT-N`) and the markers an intention or a brief declares
  in a « Markers » section (one `` - `ID` — label `` line each).
- Existing projects get the new hook from `npx drwil init` when their
  `.claude/settings.json` is unmodified, otherwise from
  `npx drwil resolve-drift`.

- The README's installation starts with « Before you start »:
  prerequisites (Node.js 22+, git), recommendations (restart the agent's
  session after `init` — Claude Code loads its hooks at session start — and
  how to check the hooks are active; protect the main branch and require
  the CI checks) and options (automatic merge, which needs « Allow
  auto-merge » in the GitHub repository settings).
- When the repository does not allow auto-merge, the start skill says
  « auto-merge not allowed by the repository » and the way out, stays in
  CLOSING and never reports the merge as scheduled.

### Changed

- The scoping recipes' outputs (`docs/value-discovery.md`,
  `docs/audit-risks.md`, and their French names) can be committed while
  scoping, like briefs and intents. The scope gate refused them outside
  BUILD although they are scoping work. Exact names only: the rest of
  `docs/` stays under the scope.

- The glossary reminder slipped into the agent's context after each tool
  recalls an identifier once per session, not after every tool: repeated
  lists of a dozen contracts had become noise.

- An upgrade (`npx drwil init`) also refreshes the kit's prose and
  settings the project never modified: skills, recipes, `docs/ia-first.md`,
  the agents' instructions, the contract catalog and `.claude/settings.json`
  (a new hook arrives on its own). Only files the kit installed and that
  still match their recorded fingerprint are refreshed; the project's own
  documents (README, map, registry, briefs) never are. A modified one is
  reported as drift, and `npx drwil resolve-drift` now offers its diff, with
  a `.bak` backup. Until 0.6.2, a fixed skill (like the « Not now » option
  of `/drwil-start`) never reached an installed project.
- `doctor` says « origin unknown, before 0.6.0 » for a project installed
  before versions were recorded, instead of a wrong first version.

## 0.6.2 (2026-10-17)

### Changed

- During a detour, a commit that only adds new contracts to the registry
  no longer waits for the human's yes (`node .githooks/detour.mjs allow`),
  so a queue of workstreams no longer stops for it; modifying or removing
  an existing contract still does, and so does any doubt.

### Fixed

- Installing no longer leaves a tarball in the project. The README
  downloaded `drwil-<version>.tgz` and installed it from the file:
  `package.json` then required that file (`npm ci` failed without it) and
  git did not ignore it, so it went into the first commit. Both READMEs now
  install from the GitHub release URL (`npm install -D
  https://github.com/wdubilly/drwil/releases/download/v<version>/drwil-<version>.tgz`):
  nothing is downloaded and `gh` is no longer needed to install. To
  upgrade, run it with the new URL; an old local tarball can be deleted.
- The first `verify` of a project without a CI says how to get out of its
  `VERIFY ERROR`. It is expected (the CI-coverage check did not run, so it
  never counts as passed), but neither the message nor the README said so:
  `verify` and `doctor` now name `npx drwil init --ci github` (or
  `--ci gitlab`), and the README explains it next to the first `verify`.
- `/drwil-start` works with a single scoped brief. A poll question needs
  two options, so the poll could not open on a new project's first brief;
  the skill now adds a « Not now » option, which the hook reads as « start
  nothing » and says so.
- The start poll's hook is never silent. With no answer read, or on an
  error, it used to exit without a word, leaving the agent to guess why
  nothing started; it now tells the agent what happened and the fallback
  (`node .githooks/state.mjs start` in a terminal), without blocking and
  without touching the state. No `[drwil]` message at all means the hooks
  are not active in the session (opened before `init`): restart it.
  Existing projects get the hook from `npx drwil init`; the skill, being
  prose, is not refreshed yet (planned for 0.6.3).

## 0.6.1 (2026-10-17)

### Changed

- During a detour, a commit that only adds new contracts to the registry
  no longer waits for the human's yes (`node .githooks/detour.mjs allow`),
  so a queue of workstreams no longer stops for it; modifying or removing
  an existing contract still does, and so does any doubt.

### Fixed

- A new project installed by following the README is a new project
  again. The `npm install -D ./drwil-*.tgz` step creates a `package.json`
  holding drwil alone, which `init` took for a Node.js stack: the empty
  folder was then handled as existing code (no `git init` nor install
  branch, no « scope it first » hint, a map saying « Node.js, detected »
  instead of « Not decided »). A `package.json` with no other dependency
  and no script is no longer a stack; a real Node project is still
  detected.

## 0.6.0 (2026-10-17)

### Upgrading from 0.5.1

- `drwil init` refreshes the hooks (`.githooks/`, `.claude/hooks/`) and
  never loses a project file, but it does not refresh the prose yet: the
  skills, recipes, `AGENTS.md` and `docs/ia-first.md` installed by 0.5.1
  stay as they were, listed as « derived », even when untouched. A
  project upgraded from 0.5.1 thus has the queue and consumption
  mechanics without the matching `/drwil-start` skill and recipes; a new
  project installed with 0.6.0 is not affected. `doctor` reports 0.6.0 as
  the first installed version (0.5.1 did not record its own).

### Starting a project

- A new project (no code yet) no longer gets invented `backend/` and
  `frontend/` layers: `init` says to scope it first. `/drwil-adopt` now
  starts a new project by scoping it (need, first version, stack, first
  business rules, risk) and writes `AGENTS.md`, the map and a first README;
  the layers are then declared with `drwil init --layers <layers>`, which
  creates each layer's `AGENTS.md`, `CLAUDE.md` and `GEMINI.md`.
- `/drwil-adopt` on an existing project builds the map
  (`docs/architecture.md`) from the real code.

### Every workstream leaves its non-regression

- Acceptance criteria are mandatory for every workstream brief: starting
  and closing a brief without any are refused (a warning only on a project
  installed before, see `newRequirements`).
- Each criterion is proven by a contract of the registry, never by a check
  alone; a contract created by the workstream carries an **Origin** field.
- While a brief is active, an unproven criterion makes `drwil verify` fail
  (or `MANUAL` for a human criterion awaiting its attestation): the agent
  can no longer claim « verified » too early. The unproven criteria are
  listed in every output (`criteria` in the JSON).
- `drwil verify` ends with a summary of the business rules (proven by a
  test, without a cited test, to complete, broken with their workstream).
- New check `contract-tests`: a test file cited by a contract (**Tests**
  field) must exist and carry the contract's ID.
- A failing check cited by several contracts is reported as « not
  attributable »; the adoption recipe teaches one check per business rule,
  filtering its tests by the ID.
- A brief's **Maturity** (`ready`, `to refine`, `in progress`) orders the
  start poll; a « ready » brief with an open decision or no increment is
  refused.

### Scoping and closing

- `scopeMirrors` setting: a scoped file also covers its declared generated
  copy.
- check-docs warns about what a scope usually forgets: code without any
  test file, a contract to create without `.drwil/ia-first.json`.
- A commit that stages documentation only (a brief widened mid-workstream)
  no longer replays the tests on the working tree; push and CI still do.
- Closing loops the intents: each untreated limit becomes an intent brief,
  the brief's **Intent** is updated or closed (a warning when a brief is
  deleted without touching it), and intents with no dated review for 30
  days are reported.
- Closing keeps what the user reads current: README and this changelog
  when the user-visible behaviour changes, the map when the structure
  changes. New check `architecture-map`: a code folder the map does not
  cite is reported, with the line to complete.
- Token consumption per workstream, read from Claude Code's session logs
  with nothing to type: `node .githooks/consumption.mjs` (tokens in four
  categories, weighted total, active time, models); at closing,
  `--record <brief>` appends the line to `.drwil/usage.jsonl`. Only the
  consumption fields are read, never a message content.
- New setting `docLang` (absent: the project language): the language of
  the map, README and changelog, given to the agent by `AGENTS.md` and the
  closing reminder.

### Running several workstreams

- One start poll with several briefs ticked queues them: the agent runs them
  one after the other (`node .githooks/state.mjs next`), after each merge,
  and stops at the first one that needs a human; `queue stop` drops the
  queue. Only ready briefs can be queued.

### Attestations and readability

- An attestation (version 2) stays valid when a check is added to its
  contract; it becomes stale when the rule, the Manual field, the severity
  or an attested check changes. Version 1 attestations keep their old
  fingerprint.
- `drwil attest` announces each check it re-runs, and its result.
- An identifier cited to a human (contract ID, catalog line, lot or point of
  the active brief) comes with its label: `node .githooks/glossary.mjs
  "<text>"` for any agent, annotated outputs of `drwil verify` and of the
  checks, a Claude Code hook; `AGENTS.md`, Copilot and Cursor instructions
  carry the rule.

### Reliability

- `init` records the engine's version (`.drwil/install.json`) and `doctor`
  compares it with the CLI; an update from an older version keeps the
  project's work and refreshes the unchanged mechanics.
- A dangerous path in the manifest (absolute, `..`, outgoing symbolic link)
  stops `init` and `uninstall` before any write; outside a commit, a check
  that should have run and could not makes the checks fail.
- An ID defined both in the registry and in the catalog, or twice in the
  catalog, is reported.
- The redaction of private keys in the evidence runs in linear time (a
  quadratic pattern on a crafted output).

## 0.5.1

### `init` on an existing project: nothing left aside silently

- A file the project already has is still never overwritten, but `init`
  now adds what drwil needs in it, and says so (`--dry-run` shows it
  first):
  - `.gitignore`, `CLAUDE.md`, `GEMINI.md`, Copilot and Cursor
    instructions: the missing lines, in a block delimited by `>>> drwil` /
    `<<< drwil`. The template's `.gitignore` carries the same block, the
    single source of these lines.
  - `AGENTS.md`: the project's text stays; the drwil instructions are
    written to `.drwil/AGENTS.md`, pointed to by one added line (and
    imported by `CLAUDE.md` / `GEMINI.md`).
  - `.claude/settings.json`: the kit's hooks and permissions are merged,
    the project's keys and rules kept.
  - `.gitleaks.toml`: the kit manifest is added to the allowlist (both
    `[allowlist]` and `[[allowlists]]` forms).
- The CI already in use (`.github/workflows/`, or GitLab CI) is
  detected when `--ci` is not given (it was `none`). An existing CI file is
  not rewritten: `init` prints the `checks` job to add.
- A `core.hooksPath` already set (husky, lefthook…) is no longer replaced
  by `.githooks`: `init` says how to call the drwil hooks from it.
- `.claude/hooks/` is a kit mechanic like `.githooks/`: refreshed when
  unchanged since its installation, reported as drift otherwise.
- `doctor` checks what drwil needs inside the project's files, and accepts
  drwil hooks called from a hook manager; each gap comes with its fix.
- `uninstall` removes what `init` added to the project's files (the `drwil`
  blocks, the kit's hooks in `.claude/settings.json`); merged permissions
  stay.

- Documentation: the READMEs (package and repository) now describe the
  gain, the workstream cycle (`SCOPING` → `BUILD` → `EVIDENCE` → `VERIFY` →
  `CLOSING`), the `state` command and the update / uninstall commands; the
  contract examples of the repository README are in English.

## 0.5.0

**Breaking change: the CLI is in English, with a single install command.**

### A single `drwil init`

- `drwil apply` is removed, without an alias: `drwil init` installs a new
  project, equips an existing one, and updates an equipped one.
  - New project (no config, no detected stack): default layers
    `backend,frontend`, Git repository created on a working branch.
  - Existing project: layers from the detected stack, never a `git init`.
  - Update: what is missing is created; the kit mechanics (`.githooks/`)
    are refreshed only if unchanged since their installation — a file
    modified by hand is reported as drift, never overwritten (`init` used to
    overwrite it). `--force` still rewrites everything.
- `drwil init --dry-run` previews what would be written (the former
  `apply --dry-run`), through the same code path as the install.

### Renamed

| Before | After |
|---|---|
| `drwil apply` | `drwil init` |
| `drwil etat` | `drwil state` |
| `drwil resoudre-derive --forcer` | `drwil resolve-drift --force` |
| Check identifiers `secrets-fichiers`, `perimetre-attente`, `controles-autotest`, `couverture-ci`, `branche-principale`, `projet:<name>` | `secrets`, `scope-gate`, `checks-self-test`, `ci-coverage`, `main-branch`, `project:<name>` |
| Engine statuses `echec`, `non-execute`, `non-applicable` (in `drwil verify --json` and evidence) | `fail`, `not-run`, `not-applicable` |
| Redaction marker `[CAVIARDÉ]` | `[REDACTED]` |
| `node .githooks/state.mjs` options `--fiche`, `--demande` | `--brief`, `--request` |
| Typed confirmations `LANCER`, `FUSION` | `START`, `MERGE` |
| Skill `/drwil-lancer`, poll headers `drwil-lancer` / `drwil-fusion` | `/drwil-start`, `drwil-start` / `drwil-merge` |

`drwil init` migrates the check identifiers cited by the project's contract
registry (`dirs.contracts`, `docs/contracts.md`, `docs/contracts-catalog.md`)
and touches nothing else for this step. A contract whose text cites a check
identifier gets a new fingerprint: its attestations become obsolete and
must be renewed (`drwil attest`, a human action). Severities keep being read
in either language (`bloquant` or `blocking`…); internally and in the JSON
outputs they are `blocking`, `warning`, `advisory`.

### Messages

The CLI's messages follow the project's language (`lang` of
`.drwil/ia-first.json`, or `--lang` for a preview), English outside a
project. Two shipped messages no longer show an identifier internal to
drwil's own repository.

## 0.4.0

**Breaking change: the governance core is now in English.** The hooks only
read the English names; a project equipped by an earlier version is
migrated once by `drwil init` or `drwil apply` (no aliases).

### Migration

- `drwil apply --dry-run` lists what the migration would do, writing
  nothing; `drwil init` and `drwil apply` run it first, then install.
- The migration is idempotent: on a migrated project it does nothing.
- Project content (briefs, index, contracts, journal) is moved, never
  deleted; a target that was already modified is not overwritten (reported
  as a conflict).
- An old kit file that was not modified since installation is removed and
  reinstalled under its English name; one that was modified by hand is
  kept and reported, to be taken over by hand.
- References are rewritten in text files (docs, settings, `.gitignore`,
  hook scripts), never in the project's code.

### Renamed

| Before | After |
|---|---|
| `docs/projets/` (historical index: en-attente.md) | `docs/projects/`, `docs/projects/pending.md` |
| `docs/contrats.md`, `docs/catalogue-contrats.md` | `docs/contracts.md`, `docs/contracts-catalog.md` |
| `docs/recettes/` | `docs/recipes/` |
| Activities `CADRAGE`, `ATTENTE`, `DEMANDE`, `REALISATION`, `PREUVES`, `CLOTURE` | `SCOPING`, `EXPECTATION`, `REQUEST`, `BUILD`, `EVIDENCE`, `CLOSING` (`VERIFY` unchanged) |
| State fields `activite`, `attente_active`, `demande_active`, `fusion_autorisee`, `depuis` | `activity`, `active_brief`, `active_request`, `auto_merge`, `since` |
| Settings `barriere`, `cadrage`, `nouvellesExigences`, `horsPerimetre`, `risque.cheminsSensibles`, `checks[].chemins`, `dirs.recettes` | `scopeGate`, `scopeReminder`, `newRequirements`, `outOfScope`, `risk.sensitivePaths`, `checks[].paths`, `dirs.recipes` |
| Setting values `bloquant`, `avertissement`, `humain` | `blocking`, `warning`, `human` |
| Brief block `<!-- cadrage` / `fichiers:` | `<!-- scope` / `files:` |
| Commit trailer `Drwil-Attente` | `Drwil-Brief` |
| Hooks `etat`, `perimetre`, `cadrage`, `fiches`, `contrats`, `moteur`, `risque` | `state`, `scope-gate`, `scope`, `briefs`, `contracts`, `engine`, `risk` |
| Claude Code hooks `garde-fou-bash`, `rappel-cadrage`, `saisie-drwil` | `bash-guard`, `scope-reminder`, `prompt-hook` |
| Optional modules `tableau-de-bord`, `creer-une-release` | `dashboard` (output `docs/dashboard.html`), `create-release` |
| `node .githooks/state.mjs` subcommands `passer`, `lancer`, `fiches`, `rappel` | `move`, `start`, `briefs`, `reminder` |
| `.drwil/fichiers-installes.json`, `.drwil/rappel.json` | `.drwil/installed-files.json`, `.drwil/reminder.json` |
| `.drwil/usage.jsonl` fields `chantier`, `lot`, `modele`, `duree_min` | `workstream`, `increment`, `model`, `duration_min` |
| Branch prefix `chantier/` (convention) | `workstream/`; `init` creates `workstream/kit-installation` |
| CI alert job `alerter-si-ci-cassee` | `alert-if-ci-broken` |

The code shipped with the kit (hooks, modules, CI, configuration) is in
English; messages stay in the project's language (French or English).
Intent sections are accepted in either language.

### Unchanged for now

Values visible outside the hooks keep their names until the CLI is
translated: check identifiers cited by contract registries
(`perimetre-attente`…), engine statuses in `drwil verify` evidence
(`echec`, `non-execute`…), contract severities (`bloquant`…), the CLI
commands and messages (`drwil etat`…), the `--fiche` / `--demande`
options, the typed confirmations `LANCER` / `FUSION`, the `/drwil-lancer`
skill and the `contraste-fond:` directive of the front-quality module.
