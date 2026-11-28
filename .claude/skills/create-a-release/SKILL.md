---
name: drwil-release
description: Post a Git tag and a GitHub release note on the latest merged workstream (never modifies a tracked file). Use to preview (--dry-run) then create a release, only on the user's request.
---

Recipe: `docs/recipes/create-a-release.md`. The module is installed by
default; if `.githooks/create-release.mjs` (if present) is missing or is the
project's own version, `drwil init` left it alone: follow « What is
installed » in the recipe before continuing. Always start with
`node .githooks/create-release.mjs --dry-run` and show the result (last
tag, detected bump, next version) before actually creating anything.
Create the release only after the human's yes, or with the publication
green light given at launch for that version (recipe, « Publication
green light ») — never on a guess, never for an npm publication.
With an acceptance team, publish a candidate instead
(`--candidate`, recipe « Acceptance before publication »); the verdict
(`.githooks/release-verdict.mjs` (if present)) is a human gesture an agent never runs — propose it
first as the `drwil-verdict` chat poll (`.githooks/release-verdict-poll.mjs` (if present), asked
unchanged; only the human answers it), the terminal as fallback — and the
promotion (`.githooks/promote-release.mjs` (if present), `--dry-run` first) needs the same yes as
a release.
Both the promotion and a direct release also open a PR carrying the
version's acceptance note (`recettes` folder); if it fails, the tag and the
release stay published — report the catch-up command the script prints
(`.githooks/recette-note.mjs` (if present)).
