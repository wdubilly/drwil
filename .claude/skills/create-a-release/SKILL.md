---
name: drwil-release
description: Publish a release in one gesture - the human answers one poll showing the proposed version and its content, then version, pull request, CI, merge, tag and release follow, on GitHub or GitLab. Elsewhere (team mode, step by step), tag and release note by the recipe. Use only on the user's request to release.
---

Recipe: `docs/recipes/create-a-release.md`. The module is installed by
default; if `.githooks/create-release.mjs` (if present) is missing or is the
project's own version, `drwil init` left it alone: follow « What is
installed » in the recipe before continuing.

## One gesture (`release.mode` `solo`, GitHub or GitLab)

The agreement is the human's: the agent never gives it, never replaces it,
never writes the state, and never runs the `agree` sub-command, which is
the human's own terminal gesture.

1. Prepare the release documents the review asks for, without committing
   them (recipe, « From the version bump to the release, in one run »).
2. `node .githooks/release-gesture.mjs poll` prints the poll and writes
   nothing. Refused: say the cause as is and stop.
3. Ask the printed `drwil-release` poll unchanged (Claude Code:
   `AskUserQuestion`; Copilot CLI: pipe the print of step 2 through
   `node .claude/hooks/copilot-polls.mjs` and give its output to `ask_user`
   as is), alone: no answer, default or recommendation, no
   added field.
4. Read the `[drwil]` message. « release agreement recorded »: run
   `node .githooks/release-gesture.mjs run` as a background command, ask
   nothing more, and report its output as is when it ends (exit 0
   published, 1 nothing published with its cause, 3 publication incomplete
   with the catch-up command). A refusal: say it and stop.
5. **No `[drwil]` message** (the tool's hook does not read this poll), or
   no poll in the tool: nothing is recorded. Do not try another way: give
   the human `node .githooks/release-gesture.mjs agree`, to run in an
   interactive terminal, where they type the announced version; it then
   publishes.

A resumed session that reads a recorded agreement in the state reminder
runs `node .githooks/release-gesture.mjs run` again; it checks everything
again. `node .githooks/release-gesture.mjs cancel` gives the agreement up.

## Otherwise (`team` mode, a step by step release)

Always start with
`node .githooks/create-release.mjs --dry-run` and show the result (last
tag, detected bump, next version) before actually creating anything.
Create the release only after the human's yes, or with the publication
green light given at launch for that version (recipe, « Publication
green light ») — never on a guess, never for an npm publication.
With an acceptance team (GitHub only), publish a candidate instead
(`--candidate`, recipe « Acceptance before publication »); the verdict
(`.githooks/release-verdict.mjs` (if present)) is a human gesture an agent never runs — propose it
first as the `drwil-verdict` chat poll (`.githooks/release-verdict-poll.mjs` (if present), asked
unchanged; only the human answers it), the terminal as fallback — and the
promotion (`.githooks/promote-release.mjs` (if present), `--dry-run` first) needs the same yes as
a release.
The promotion also opens a PR carrying the version's acceptance note
(`recettes` folder; a direct release carries it as its body); if it fails, the tag and the
release stay published — report the catch-up command the script prints
(`.githooks/recette-note.mjs` (if present)).
