# Recipe: scope a new project in one session

Goal: from an idea to an **ordered series of ready briefs**. The requester
answers once, launches once, and the AI builds the application without
interrupting them. For a project with **no application code yet**; an existing
one follows `docs/recipes/adopt-the-kit.md` from its step 1. No application
code during the session.

**Interrupted session**: stay on this recipe as long as no application code
exists, even if the layers do (step 2.1 creates them). The briefs and intents
already written hold the answers: ask only what they do not say.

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
| First version | what it must do, what waits (an intent each, step 2.6) |
| Business rules | each rule with an example and a case to refuse |
| Accounts and roles | who signs in and how, who sees or changes what |
| Personal data | which, why, kept how long, how deleted; none, if possible |
| Hosting | where it runs, who operates it; GitHub or GitLab, its main branch protected or not |
| Load | users at once, volume, acceptable downtime |
| Budget | per month, paid services allowed or not |

**GitHub, private repository, free plan**: no branch protection there, and
automatic merge is to be checked against the plan. The kit requires the first
(`npx drwil guarantees` blocks without it) and merges the series with the
second. Say it in the hosting question, with the ways out: a public
repository, a paid plan, or GitLab (its plan to be checked too). A public
repository or a paid plan is never a default choice.

**Each answer may open new cases**: before the next poll, look for them and
ask. A request nobody answers, a deadline that passes, a cancellation, two
people at once, someone who leaves, an access to take back.

**Second round, once these answers are known**, because it depends on them:
the stack and its layers, the optional contracts of
`docs/contracts-catalog.md`, the critical paths of the end-to-end test. The
requester decides them here too, never during BUILD. « Agreed in advance » or
« you choose » is an answer: take your recommendation, write it
`requester: left to the recommendation, chosen: …` and show it with the
default choices (step 3). It never covers a cost, a public repository or the
branch protection: ask those.

**No answer** (skipped, « I don't know », forgotten): never a `[decision]`
left open. Choose what is simplest to change later, and what protects most
for access and data, then write it in the « Decisions » of the brief it
concerns: `- YYYY-MM-DD, default choice: … — reason: …` (« choix par
défaut » in French). An answer is written `- YYYY-MM-DD, requester: …`.

## 2. Write the series

1. With the tree clean, `npx drwil init --layers <layers> --ci <forge>`: it
   creates the layers' `AGENTS.md` and the CI, and commits them.
2. **First brief: an application that starts, with its end-to-end test.** Its
   first lot is the shortest real path from the screen to the data. Its
   criteria: that path, what it must refuse, the protections it needs, and the
   mandatory guarantees (100 % coverage, end-to-end test, protected forge,
   presentation), which never leave this brief. The rest goes to the next
   briefs: an optional catalog rule, the finer cases, and accounts when
   made-up data is enough for the path. More than eight criteria: move some.
   Its other lots carry the choices that hold for the whole application, and
   steps 1 to 5 of `docs/recipes/adopt-the-kit.md`: `AGENTS.md` (« The
   project in 5 lines »), each layer's one, the README,
   `docs/architecture.md`, `docs/features.md`, the checks, the contracts,
   then `npx drwil guarantees` (`--protect` if the requester agreed, noted in
   « Decisions »). That command waits for this brief: run earlier, it writes
   blocking briefs and the start poll offers nothing else. The brief's
   `scope` lists all these files; `APP-001`, the example it replaces, goes
   under « Modified contracts », without a date until step 3.3.
   It also carries the **dependency audit**, a criterion of its own:
   `npx drwil guarantees` declares it for npm and Python and has SEC-006 cite
   it. It needs the network, and `pip-audit` installed in the CI for Python
   (a step of the workflow) and on each machine; another stack: `npx drwil doctor` names its tool
   once its manifest exists. Advise the requester to turn on the Dependabot
   alerts of the GitHub repository (Settings, security section), their
   gesture: the audit only runs when something is committed or pushed, the
   alerts tell of a flaw discovered after the last push.
3. **Next briefs**: one result the requester can try each, one to three lots,
   needing only what the briefs before it deliver. Every business rule is a
   criterion of one of them. What only a human can do (key, account, domain)
   is asked now or replaced by a fake; production stays their gesture.
4. **Each one ready**, after `docs/projects/model-brief.md`: « Maturity:
   ready », « Points to decide: none », criteria a user would check, lots
   marked `[AI]`, and a `scope` whose paths exist or are created by it or a
   brief before it: code, tests, `docs/contracts.md`, `docs/architecture.md`,
   `docs/features.md`, `.drwil/ia-first.json`. That last path makes it a HIGH
   risk: « Decisions » section, a contract of the registry cited (`QUA-013`,
   for instance). A criterion ends with « — contract to create » (« — contrat
   à créer ») and holds no backtick, which would be read as its proof; a rule
   still in the catalog is named in plain text: « … (catalog:SEC-001) —
   contract to create ».
5. **The index**, `docs/projects/pending.md`: a section `## Scoped briefs`
   (`## Fiches cadrées` in French), one line per brief in building order,
   `- [ ] [AI] title — ` then its path in backticks. The launch follows it.
6. **What waits**: one intent per subject, `docs/intentions/<name>.md`, after
   the template of `docs/intentions/README.md`, and its line in the table of
   that file, never under « Scoped briefs ».
7. **In French, these titles word for word**, the only ones read. Intent:
   `## Besoin`, `## Existant`, `## Questions à trancher`. Brief:
   `## Critères d'acceptation`, `## Contrats modifiés`, `## Décisions`,
   `## Points à trancher`, `## Incréments`, `## Reprise`.
8. Commit, then check: `node .githooks/check-docs.mjs` without error, and
   `node .githooks/state.mjs briefs --json` gives the whole series in order,
   each `ready` true, `maturity` `ready` and `decisions` 0.

## 3. Have it read again, then launch

1. Show the series in the chat, in order: for each brief, what the requester
   will be able to do and its criteria; then **every default choice**, those
   left to your recommendation included, and what is expected of them. Correct
   and commit until it suits them.
2. Say it plainly: **their yes to the launch is their agreement to these
   criteria and default choices**; the AI then comes back only if it is stuck.
3. Ask in the chat their yes to the « Modified contracts » and to the first
   push. On that yes, never before, end each of those bullets with
   `(approved on YYYY-MM-DD)` (« validé par le demandeur le … »), the day of
   the yes, and commit. Then `git branch main` and the first push to the empty
   remote repository: `git push -u origin main`, once. The branch protection
   (QUA-017) accepts it only because the remote has no branch yet; after it,
   everything goes through a pull or merge request
   (`docs/recipes/working-with-branches.md`). Without a forge, the series
   stops after its first brief: each one is merged before the next starts.
4. Open the start poll (`/drwil-start`) with « All ready briefs (N) »
   (« Toutes les fiches prêtes (N) »). The requester alone answers it.
