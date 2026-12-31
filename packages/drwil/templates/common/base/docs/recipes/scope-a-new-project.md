# Recipe: scope a new project in one session

Goal: from an idea to an **ordered series of ready briefs**. The requester
answers once, launches once, and the AI builds the application without
interrupting them. For a project with no code and no layer yet; an existing
one follows `docs/recipes/adopt-the-kit.md` from its step 1. No application
code during the session.

The session goes on the branch `init` left (`workstream/kit-installation`).
While scoping, a commit takes only briefs, intents and `docs/contracts.md`
(`scopeGate`): everything else, `AGENTS.md` and the README included, belongs
to the first brief.

## 1. Ask everything, before any code

Let the requester tell the idea, then settle **every** point below: short
grouped polls (Claude Code: `AskUserQuestion`, four questions at most each;
no poll in the tool: numbered in the chat), plain words, real options, your
recommendation first with its reason. Do not ask what the idea already says.

| Point | To settle |
|---|---|
| Users | who, how many, on which devices, in which language |
| First version | what it must do, what waits (an intent each, `docs/intentions/`) |
| Business rules | each rule with an example and a case to refuse |
| Accounts and roles | who signs in and how, who sees or changes what |
| Personal data | which, why, kept how long, how deleted; none, if possible |
| Hosting | where it runs, who operates it, GitHub or GitLab |
| Load | users at once, volume, acceptable downtime |
| Budget | per month, paid services allowed or not |

Then propose, from these answers, the stack and its layers, the optional
contracts of `docs/contracts-catalog.md` and the critical paths of the
end-to-end test: the requester decides them here too, never during BUILD.

**No answer** (skipped, « I don't know », forgotten): never a `[decision]`
left open. Choose what is simplest to change later, and what protects most
for access and data, then write it in the « Decisions » of the brief it
concerns: `- YYYY-MM-DD, default choice: … — reason: …` (« choix par
défaut » in French). An answer is written `- YYYY-MM-DD, requester: …`.

## 2. Write the series

1. With the tree clean, `npx drwil init --layers <layers> --ci <forge>`: it
   creates the layers' `AGENTS.md` and the CI, and commits them.
2. **First brief: an application that starts, with its end-to-end test.** One
   real path, however thin, from the screen to the data. It also carries the
   choices that hold for the whole application, and steps 1 to 5 of
   `docs/recipes/adopt-the-kit.md`: `AGENTS.md` (« The project in 5 lines »),
   each layer's one, the README, `docs/architecture.md`, `docs/features.md`,
   the checks, the contracts, then `npx drwil guarantees`. That command waits
   for this brief: run earlier, it writes blocking briefs and the start poll
   offers nothing else. Its `scope` lists all these files; `APP-001`, the
   example it replaces, goes under « Modified contracts ».
3. **Next briefs**: one result the requester can try each, one to three lots,
   needing only what the briefs before it deliver. Every business rule is a
   criterion of one of them. What only a human can do (key, account, domain)
   is asked now or replaced by a fake; production stays their gesture.
4. **Each one ready**, after `docs/projects/model-brief.md`: « Maturity:
   ready », « Points to decide: none », criteria a user would check (contract
   to create), lots marked `[AI]`, and a `scope` whose paths exist or are
   created by it or a brief before it: code, tests, `docs/contracts.md`,
   `docs/architecture.md`, `docs/features.md`, `.drwil/ia-first.json`. That
   last path makes it a HIGH risk: « Decisions » section, a contract of the
   registry cited (`QUA-013`, for instance).
5. **The index**, `docs/projects/pending.md`: a section `## Scoped briefs`
   (`## Fiches cadrées` in French), one line per brief in building order,
   `- [ ] [AI] title — ` then its path in backticks. The launch follows it.
6. Commit, then check: `node .githooks/check-docs.mjs` without error, and
   `node .githooks/state.mjs briefs --json` gives the whole series in order,
   each `ready` true, `maturity` `ready` and `decisions` 0.

## 3. Have it read again, then launch

1. Show the series in the chat, in order: for each brief, what the requester
   will be able to do and its criteria; then **every default choice**, and
   what is expected of them. Correct and commit until it suits them.
2. Say it plainly: **their yes to the launch is their agreement to these
   criteria and default choices**; the AI then comes back only if it is stuck.
3. `git branch main`, then, on their agreement, the first push to the empty
   remote repository: `git push -u origin main`, once. The branch protection
   (QUA-017) accepts it only because the remote has no branch yet; after it,
   everything goes through a pull or merge request
   (`docs/recipes/working-with-branches.md`). Without a forge, the series
   stops after its first brief: each one is merged before the next starts.
   Ask here for the agreement to `npx drwil guarantees --protect`, run by the
   first brief, and note it in its « Decisions ».
4. Open the start poll (`/drwil-start`) with « All ready briefs (N) »
   (« Toutes les fiches prêtes (N) »). The requester alone answers it.
