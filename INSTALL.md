# Installing drwil from source

drwil is not published on npm yet: use it from a clone of this repository,
or from the tarball attached to a GitHub release (see `README.md`,
"Installation" section).

## 1. Prerequisites

- Node.js 22 or later (the CI, `.github/workflows/ia-first.yml`, tests
  Linux, macOS and Windows);
- npm (shipped with Node.js).

### Node.js in the PATH of your assistant

The hooks the kit ships for Claude Code, Copilot CLI and Gemini CLI run `node`. It must be in the `PATH` of
the **assistant's process**, not only in the `PATH` of some shell you use.

A version manager such as fnm puts `node` in a folder that belongs to the shell that initialised it
(`/run/user/<uid>/fnm_multishells/<id>/bin`). An assistant started from another shell, or still open after
the shell that started it was closed, has no `node` in its `PATH`: without a fallback the hook fails with
exit code 127 ("hook errored") and no cause.

The shipped hooks now say it:

```
drwil: node not found in the PATH of this assistant. Restart it from a shell where which node answers.
```

Do what it says: open a shell where `which node` (`Get-Command node` in PowerShell) answers, and start the
assistant again from it. With `node` present nothing changes. Without it, the `PreToolUse` guards of Claude Code
still refuse (exit 2) and its informative hooks only warn (exit 1); Copilot's hooks never block (exit 0).
The kit never writes an absolute path to `node` and never looks for it elsewhere: the message is the fix.

Limits:

- Gemini CLI: outside Windows, `drwil init` writes commands that go through the launcher
  `.gemini/hooks/drwil-node.sh` (same message; `BeforeTool` refuses, the other hooks warn). On Windows the
  command stays a plain `node …` call: without `node` in the `PATH` there is no message, only Gemini's
  own "command not found". The setting is committed, so a team mixing systems keeps the form of the system that
  ran `init`.
- The tests exercising the fallback run on the Linux, macOS and Windows matrix of the CI, but the cases that
  run the `sh` commands are skipped on Windows. The PowerShell forms (Copilot's `powershell` field) are only
  checked as text: they are not run in CI.

## 2. Clone and set up

```bash
git clone https://github.com/wdubilly/drwil.git
cd drwil/packages/drwil
npm install
npm run build
```

Enable the repository's Git checks, once per clone:
```bash
git config core.hooksPath .githooks
```

## 3. First run and check

```bash
npm test                 # the drwil package's test suite

# try the CLI in a new empty folder, outside the clone: `init` writes in the
# current directory (no layer is invented: scope the project first with
# /drwil-adopt, then declare its layers with --layers)
cli="$PWD/bin/drwil.js"
cd "$(mktemp -d)"
node "$cli" init --name "MyProject" --tools claude
```

Back in the clone, from the repository root: `node .githooks/run-checks.mjs` replays every
check, `node outils/tester-tarball.mjs` exercises the CLI installed from
the tarball, as a user would.

### Permission prompts in Claude Code

An installed project ships `.claude/settings.json`, which allows without a prompt the everyday read and
local commands (git status, diff, log, add, commit; `gh pr view`, `gh pr checks`; the read-only
`.githooks` tools such as `.githooks/state.mjs` and `.githooks/glossary.mjs`), and the plain push of a `workstream/` or
`cadrage/` branch to `origin` (`git push -u origin workstream/<brief>`). Claude Code still asks before any other push (another
branch or remote, forced, to the main branch, a tag, a deletion), in every permission mode, and before `merge` and `rebase`. A push
surrounded by other commands is refused, and the agent runs it again alone: you are asked only if it is not that plain push. A project that had changed this file before an update keeps its own
`Bash(git push:*)` line in `ask`: every push is then still asked, until the project removes that line. The deny rules
(`--no-verify`, `git -c`, the state file) are untouched: an allow rule opens no gesture that the hooks or the forge refuse.
Personal exemptions go into the gitignored local settings file of the same folder.

### First commit of a new project

On an empty folder, `drwil init` creates the git repository on the `workstream/kit-installation` branch and
commits the kit itself, before enabling the hooks: with `scopeGate` blocking, the files of the kit (outside any
brief) could not be committed in SCOPING, and the first workstream would start on a refused commit.

A git repository without any commit (`git init`, or the clone of an empty remote) is treated the same way: the kit goes on
`workstream/kit-installation`, with what is already there (a README, the `package.json` and lock file of `npm install -D`),
and nothing on the main branch. `init` refuses before writing anything, and gives the command to run first, when git has no
identity, or when that repository already holds code not committed yet: the code is never committed with the kit.

A repository left blocked by 0.11.4 or earlier (kit installed, no commit, hooks enabled, every commit refused) is unblocked
by running `npx drwil init` again with a later version: the files of the kit are committed under the hooks; the others stay
in the working tree and are named, to be committed in a workstream whose scope block lists them.

Run again while the repository has no main branch yet (to add a CI, layers, another tool), `init` commits the change on top,
on that same branch, settings kept, and says how to create the main branch. With anything else modified in the working tree
(your first code, for instance), it still applies the change, leaves it uncommitted and says why.
When the installation may already be merged into a main branch `init` cannot find (neither `origin/HEAD`, `master` nor `main`:
a branch outside `workstream/` holds the kit, or you are not on `workstream/kit-installation`), it warns and leaves the
change in the working tree, uncommitted.

### First installation in an existing repository

On a git repository that already has commits and no kit, `drwil init` cuts `workstream/kit-installation` from the main
branch and commits the kit there, with the `Drwil-Kit-Update` trailer: the scope gate recognises it by the kit manifest
(the configuration it creates is accepted as long as no guard is switched off), so the commit is not refused in SCOPING
and the tree is left clean. `package.json` and `package-lock.json`, which `npm install -D` has just changed, go into that
commit when nothing but drwil changes in them. It refuses before writing anything, saying what to do, in the same cases as
the update below (any other change in the working tree, no git identity, main branch behind the remote, branch already
present). Push the branch and merge it through a pull request.

When the main branch has another name (neither `origin/HEAD`, `master` nor `main` is found), the installation branch is cut
from the current branch, which does not move and which `init` names. On a detached HEAD, or when another branch already holds
the kit, `init` warns and leaves the kit in the working tree, uncommitted.

Run again before that merge (to add a CI, another tool, another language), `init` goes on on the current branch: settings
kept, the change committed on top of the installation.

### Updating an equipped project

`drwil init` on a project that is already equipped commits the update itself, on a `workstream/kit-update` branch cut from the
main branch, with a `Drwil-Kit-Update` trailer: the scope gate accepts it only for the files of the kit manifest, so a project
in SCOPING is not blocked by its own update. It refuses, before writing anything and saying what to do, on a dirty tree,
without a git identity, or when the main branch is behind the remote (`git fetch`, then fast-forward: `init` does not do it
itself). Push the branch and open a pull request.

`package.json` and `package-lock.json`, changed by `npm install -D`, do not make the tree dirty: `init` commits them with the
kit when nothing but drwil, and the packages drwil alone brings, changes in them. The scope gate compares their content itself
(a script, another dependency, another key or another package's lock entry is refused); it does not judge where drwil comes
from, which the review of the pull request does. Two cases remain:

- **from 0.11.3 or earlier**: the project's CI replays the scope gate of its main branch, which does not know these files yet.
  `init` commits the kit, leaves the two files modified in the working tree and says so; the next update commits them. Add a
  GitHub CI in a second pass too, once the update is merged: `init` says so if you ask for both at once;
- **pnpm or yarn**: `init` refuses a modified `pnpm-lock.yaml` or `yarn.lock` and gives the commands to run.

The commit `init` makes (installation or update) has no time limit and shows the hooks' output while it runs. When every
file of that commit is explained by the kit manifest, or is one of these two package files, the project's checks that declare `paths` are not replayed at
commit, nor at push when every pushed commit is such a kit commit: they are reported « not run » and the pull request's
CI replays them. A single project file or project commit, and they run as before.

### The project's CI is kept

On GitHub, the kit has its own workflow file, `.github/workflows/ia-first.yml`: your other workflows are not touched. On that
file, or on GitLab's single CI file, with or without the kit's markers, at installation as at update, `init` rewrites the kit's
part and moves every job (and, on GitLab, every stage) that is not the kit's into a project zone between
`# drwil-project-begin` and `# drwil-project-end` markers, naming what it moved: no project line is lost, and running
`init` again changes nothing. A global key both the project and the kit define with a different content (GitLab
`workflow`, `default`, `variables`, `include`; GitHub `on`, `env`, `permissions`) leaves the file as it is: `init` names the
key and says what to do. A CI file without markers from an older kit (0.1 to 0.11.0) is recognized by the shipped versions
of the kit's jobs: the steps the project added inside the kit's `checks` job are moved, unchanged. Those found before the
kit's checks (installing dependencies, a tool, a browser) go into the preparation zones, `setup` in `checks` and
`shard-setup` in the slices job (`shards`), both before the checks run; those found after (publishing a report or
captures) go into the `steps` zone, at the end of `checks`. A step that cannot be established as the kit's or the
project's leaves the file as it is, named. On GitHub, a step moved into `checks` receives the kit's
`if: needs.plan.outputs.skip != 'true'`, so that a skipped run skips it too; a step that already has its own condition is
kept as it is and named. An artifact written by a sharded check
(e.g. e2e captures) exists only in its slice's job: publish it from the `shard-steps` zone at the end of the slices job,
under a name per slice; the `steps` zone of `checks` does not see it.

In a file with markers (0.11.1 and later), the steps you added outside the zones, in the kit's `checks` or `shards` job, are moved
the same way into the zones of that job. A kit step you edited goes back to the kit's version, and `init` says how many lines it
replaced: put such a setting in a step of your own, in a zone. A step that calls a script of `.githooks/` is not moved (it may be a
kit step you renamed), nor is one added to the kit's other jobs, which have no zone; on GitLab, script lines are moved only
when the rest of the job is the kit's, untouched. What is not moved is named, or counted, in the message.

## 4. Build the tarball of a version

```bash
cd packages/drwil
npm pack                 # builds (prepack), then produces drwil-<version>.tgz
```

The version comes from `packages/drwil/package.json`; creating it (tag,
release note, attached tarball) follows `docs/recipes/create-a-release.md`,
which also renames the changelog's "Unreleased" section.

A project already equipped by an earlier version, even before 0.10.0, updates like any other: install the new package, then
`npx drwil init` (tried from 0.9.0). No need to uninstall first.

## 5. Using an AI tool other than Claude

`AGENTS.md` is the shared entry point; tool-specific files (e.g.
`CLAUDE.md`, `GEMINI.md` — if present) only point to it. A new tool: have
it read `AGENTS.md` first, without duplicating its content.
