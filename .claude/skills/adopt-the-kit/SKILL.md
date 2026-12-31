---
name: drwil-adopt
description: Make the kit live on a project after `init` — a new project is scoped first (need, scope, stack and layers, first business rules, risk); an existing one gets its layer AGENTS.md files filled in, its stack's checks declared and the catalog's contracts proposed one by one (each choice stays a decision of the requester). Use when adopting the kit, starting a new project, or resuming an ongoing adoption.
---

**New project, no application code yet**: `docs/recipes/scope-a-new-project.md`,
also to resume an interrupted session, even if its layers already exist.
One session settles every question before any code (users, first version,
business rules, accounts and roles, personal data, hosting, load, budget), in
grouped `AskUserQuestion` polls with a recommendation; a point without an answer
gets a written default choice, shown to the requester. It ends with an ordered
series of ready briefs, committed and listed in the index, the first one giving an
application that starts with its end-to-end test; the requester reads it again,
then answers the start poll (`/drwil-start`, « All ready briefs (N) »).

**Existing project** (application code present): `docs/recipes/adopt-the-kit.md` (re-read the stack, fill in
the layer `AGENTS.md` files, declare the checks, propose the contracts
from `docs/contracts-catalog.md` one by one). Once the stack is known, run
`npx drwil guarantees` (step 3 bis): 100 % coverage per layer and an e2e test
of the critical paths on a new project, a ratchet and 100 % diff coverage on
an existing one in debt (the e2e check proposed with `"runAt": ["ci"]`,
played once by the CI of the PR or MR; what it is stays defined in the
catalog's « What "end to end" means » section), a protected forge with a
CI and a written presentation of the product — each guarantee not held gets a blocking `[P0]`
brief, handled first; the branch protection (`--protect`) only with the
requester's agreement. An adopted contract migrates
from the catalog to the registry (`docs/contracts.md`), with its check
actually wired up.
When the project has a formatter (Prettier, Biome…), propose the `"format"` key of
`.drwil/ia-first.json`, the requester's choice, never added by an update: `stdin`
(prints `{file}` formatted from stdin, e.g. `npx --no-install prettier
--stdin-filepath {file}`), `write` (formats the files, e.g. `npx prettier
--write`), `paths` (globs) and, optionally, `check` (checks the files it is
given in one call, e.g. `npx --no-install prettier --check`); the pre-commit then
refuses an unformatted staged file, rewriting nothing.
When the project declares several checks, propose `"parallel": true` at the top
of `.drwil/ia-first.json`, the requester's choice, never set by an update: the
command checks then start together. A check that cannot share the machine keeps
`"parallel": false` on its declaration: a fixed port, a shared output folder
(`coverage/`…), an end-to-end suite.
Verify: `node .githooks/run-checks.mjs` at every step, one commit per
subject.
