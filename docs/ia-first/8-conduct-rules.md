# 8. Conduct rules, in detail

Section 8 of the "IA first" description, read on its own. The summary,
`docs/ia-first.md`, gives the file of every section.

`AGENTS.md` keeps one line per rule that no machine checks, because it is
read at every request. The full text of each rule is here, read by section
(never end to end). Each rule below carries the name used in `AGENTS.md`.

- **Scope**: do what is asked, nothing more. No out-of-scope change without
  justification and an explicit request. A documentation, architecture or
  preparatory task changes no functional behavior; no task adds an
  integration or a real network flow it wasn't asked for.
- **Commits**: in the project language; commit or push only when asked. A
  bug found during a refactor = separate commit, reported.
- **Personal data**: an AI never shows identifying production data (e.g. an
  employee's ID, name, email — to be specified by the project) in its
  outputs or answers; its analyses return only totals. Report any gap to
  the user right away.
- **Secrets**: never in code, logs, commits or tool output. Use a real
  secret or real data only if the task requires it and it's allowed;
  otherwise, fictitious values.
- **Attack testing**: no attack tool or test against a real target
  (production, third-party systems) without the explicit agreement of the
  security owner.
- **Stack**: the user decides it. If `docs/architecture.md` says it is
  "not decided", propose one and wait for approval before writing any
  application code; if it says "detected", verify it before relying on it.
  Once approved, declare the lint and test commands in
  `.drwil/ia-first.json` (`checks` key) so they run on commit and in CI.
- **Docs**: wrong docs are worse than no docs — update them in the same
  commit as the code they describe. One piece of information, one source:
  point to it rather than copying it.
- **Proof before claim**: before writing "fixed", "passes" or "done",
  rerun the relevant check and read its output; without a read output, say
  "not verified".
- **Governance state (any agent)**: first action of every task, run
  `node .githooks/state.mjs` and follow its activity, expectation and scope;
  run it again when in doubt and before modifying any file if the activity
  may have changed, never infer it from the conversation (a tool that
  allows it injects a short reminder when the state changes). Never
  write `.drwil/state.json` (if present) by hand: change activity with
  `node .githooks/state.mjs move <ACTIVITE>`; starting a workstream
  remains a human decision (`/drwil-start`: a poll whose answer the human
  chooses; or `node .githooks/state.mjs start` in a terminal; `transitions`
  setting in `.drwil/ia-first.json`); closing is free once the `drwil
  verify` evidence is valid. A commit outside the active brief's
  scoping is refused: widen the scoping in a separate commit touching only
  the brief.
- **Intention or request**: in SCOPING, a need the human expresses is
  framed (an intention or a brief), never coded; when it is unclear whether
  a message is an intention or a request to build, ask "intention or
  implementation request?" before acting.
- **Cause before fix**: facing a bug or a red test, reproduce then
  establish the root cause before changing code; no trial fix, no bypassing
  a check (test, hook, CI) to make it pass (QUA-019, no bypassing a check):
  if it seems miscalibrated, say so and fix the check itself, never disable
  it silently.
- **Leave it cleaner in passing**: a doc or brief read during a
  task and found wrong (stale status, "in progress" already done, a path
  that no longer exists) is corrected in a separate commit and reported in
  the summary; a task that advances a project updates its brief's dated
  "Status" line in the same commit. An old dated status is verified before
  being trusted.
- **Review remark**: verify it in the code before applying it; if it's
  wrong or out of scope, say so with the reason rather than applying it to
  please.
- **Limits during the workstream**: a limit within the brief's scope
  (scope block, declared contracts) is handled on the spot, never recorded;
  a limit outside it goes to the human, once, at the end of BUILD and
  before VERIFY, by a `drwil-limite` poll read by the hook (one question
  per limit, naming the files it would touch, the possible « Changed
  contracts » bullet and the `docs/intentions/<name>.md` path it would
  become, and carrying, alone on its line, its category and the fact behind
  it, `Category: <blocking | related | peripheral> — <fact>`, else the hook
  refuses the poll; under Copilot CLI, in the field's description: blocking,
  the workstream cannot succeed without it (commit or check refused,
  criterion out of reach); related, same cause or same defect as the
  workstream's problem; peripheral, everything else; two answers,
  « Handle now » and « Record as intent », none recommended whatever the
  category: the decision stays the human's; its form under each tool: section 6, « Limits poll
  parity »). « Handle now » is the yes to widen the scope block, in a
  separate commit. A subagent does not ask the poll: it stops with the
  list of the out-of-scope limits, each with its category and fact.
  With the reviewer installed (next rule), only what it cannot settle goes
  to the poll: a peripheral limit is recorded without a question
  (`node .githooks/weakening-accord.mjs limit <intent path> --category
  peripheral --fact <fact>`) and its intent brief committed alone; a
  blocking or related one is handled in the workstream, then recorded the
  same way, accepted only under the proof and the agreement below. A one-line note (`.githooks/note.mjs`) is not
  where a limit goes.
- **Agreement without the human**: a detour or a reopening that changes the
  rules, a contract modified on purpose, a blocking or related limit do not
  wait for the human when `node .githooks/weakening.mjs` names no weakening
  since the main branch and the reviewer agrees on this exact diff. Stage
  the work; run the `drwil-reviewer` subagent (Claude Code:
  `.claude/agents/drwil-reviewer.md` (if present)) with the brief's path
  alone, never your reasoning; record what it answers, word for word:
  `node .githooks/weakening-accord.mjs record <agree|disagree|doubt>
  --digest <digest it read> --fact <its fact>`. One byte changed afterwards
  takes a new review. A weakening, a disagreement, a doubt, or no reviewer
  (a tool without subagents): the human decides, by the polls. A weakening
  the human accepted does not stop the review of the rest: it is set aside
  when a « Modified contracts » bullet of the active brief, « approved by
  the requester on <date> », designates it (its ID for a contract or a
  check, its name or its file for the rest) and the human accepted the
  exact text of that bullet, by starting the workstream on the committed
  brief or by the `drwil-accept` poll (`node .githooks/state.mjs poll
  accept`), which shows and accepts only the bullets that designate a
  weakening of the branch, or a contract whose text it changes, and are not
  accepted yet, never one it hides. A contract that demands less is not named
  by the check: the reviewer also gets the other accepted bullets, and a
  change one of them describes exactly is no cause to disagree.
  A bullet added or changed by one byte afterwards counts for nothing until
  the human answers again; a failed reading, a registry or a configuration
  removed is never set aside. The reviewer gets each weakening set aside
  with its accepted text and disagrees if the diff goes further; the
  agreement and the journal's line name what they do not cover, and a
  bullet « approved by the proof and the reviewer » on something set aside
  is refused. The commit gate of a detour or of a reopening does not
  change: any weakening on the branch still asks for the human's yes.
  A modified contract keeps its « Modified contracts » bullet, with the former
  criterion and the reason, and says who validated it: « approved by the
  requester on <date> » or « approved by the proof and the reviewer on
  <date> ». The agreement is a local file the main agent could write: a
  help, not a proof of identity. The real barrier is the mechanical check,
  replayed on the branch and in CI by the main branch's own rules: a
  weakening passes there only when the brief says the requester approved it,
  and that text does not prove who wrote it. Starting a workstream,
  attesting, releasing and deploying stay human.
- **Closing loops intents**: at the closing of a workstream, each limit
  answered « Record as intent » becomes an intent brief in
  `docs/intentions/`, never a workstream brief (re-scoping it is the
  requester's decision) — listed in the index as `[decision]` and cited by
  the journal; the closing refuses an intent brief added by the branch
  without that answer. The original intent (the brief's `**Intent**` field)
  is updated, or summarised in the journal and removed when fully covered.
- **Closing in one gesture**: once the journal entry is written,
  `node .githooks/close.mjs` deletes the brief, removes its index line,
  records the consumption and reports, before the commit, what would make
  the closing fail (`--check`: the report alone, at any time). Code cites
  the contract it serves, never a workstream brief: the brief is deleted at
  closing.
- **Detour for a prior defect**: mid-workstream, a defect outside the
  active brief's scope is fixed by a detour the agent opens alone —
  `node .githooks/detour.mjs open <name> --title <defect>` sets the work
  aside, branches from the main branch and writes a short brief; its PR is
  titled « Detour of <brief> » and put in automatic merge like any PR
  (`node .githooks/merge-auto.mjs <number>`); once merged, `node .githooks/detour.mjs
  resume` restores the work on the workstream branch brought up to the main
  branch: merged when already pushed, never rewritten nor force-pushed; a
  journal conflict of two appended entries keeps both, the main branch's
  first, any other conflict is refused. Never widen
  an unrelated scope, never stash by hand. A detour is not a way to widen
  the active brief: widening its `scope` block takes a separate commit,
  which the gate flags with a warning listing the added paths, whatever
  the setting. A detour that changes the rules
  (an existing contract modified or removed, hooks, thresholds, the gate)
  waits for the human's yes, or for the agreement without the human above;
  adding a new contract does not, nor does adding
  or fixing a hook test unless it removes or weakens a contract's test
  (`docs/recipes/corriger-un-defaut.md`).
- **Defect revealed after the closing**: in CLOSING, when the workstream's
  PR, open and not merged yet, reveals a defect (red CI, forge analysis),
  the agent reopens the workstream alone with `node .githooks/state.mjs
  reopen`: the automatic merge is cancelled first, the brief comes back as
  it was before the closing commit (a commit of its own), BUILD again on the
  same branch — no history rewritten, no force push. The fix follows the
  detour's rule: one that changes the rules waits for the human's yes, or for the
  agreement without the human above. The
  new closing updates the workstream's journal entry (never a second one)
  and rewrites the proof; a defect found after the merge is a new
  workstream.
- **Queue of workstreams**: when the human ticked several briefs at start,
  the agent runs them one after the other without a new poll — with Claude
  Code, each one in a subagent (fresh context), the main session keeping
  only the reports; start the next one only after the previous PR is
  merged (followed with `gh`, 30 minutes at most), and stop at the first
  one that needs a human (unfixed FAIL or ERROR, check not run, red CI,
  decision). Three failures on the same problem stop the agent too: no
  fourth try, but an explanation of what fails, what was tried and what is
  expected; a stop, never a bypass. The engine counts the failures in a row
  of the same check on the active brief, queue or not
  (`.githooks/repeated-failures.mjs`), and says STOP in the check's output
  and in the state reminder; any other repeated problem, and the stop
  itself, rest on the agent. A missing attestation stops neither the workstream nor the
  queue: the report names it, due before the release. A queue resumed in a
  new session waits for the human's explicit yes.
- **One session per workstream**: once a closing is done and the state is
  back in SCOPING, the next workstream starts in a new session (Claude
  Code: `/clear`; another tool: a new conversation): a fresh context does
  not read the closed workstream again. A queue keeps its subagent per
  workstream.
- **Every PR in automatic merge**: any PR, code or documentation, is put
  in automatic merge by the agent with `node .githooks/merge-auto.mjs
  <number>`, without asking any question: there is no merge poll. The
  repository must allow auto-merge, otherwise say « auto-merge not allowed
  by the repository » and leave the merge to the human.
- **Follow the CI of a PR**: after a push or creating a PR, run
  `node .githooks/pr-watch.mjs [<number>]`: it waits for the end of the CI
  and says « green », « merged » or « red » with the failing check. A red
  CI is fixed at its cause, never bypassed (QUA-019), the contract against
  bypassing a check; without `gh` reachable, the follow-up is « not run », never « green »
  (QUA-013, a check that did not run is not a passed check). A green PR
  whose scheduled merge the forge holds: it stops waiting and says why
  (unresolved thread with its file, missing approval, branch behind or in
  conflict, required check missing, merge no longer scheduled), otherwise
  « held, cause not read », never a guess, with the next step; it
  schedules, resolves and merges nothing itself.
- **Mandatory guarantees**: once the stack is known (`/drwil-adopt`),
  `npx drwil guarantees` wires 100 % test coverage per layer and requires
  an e2e test of the critical paths, a protected forge with a CI and a
  written presentation of the product; each one not held gets a blocking
  `[P0]` brief, offered alone at start, and `drwil verify` stays FAIL until
  it is held. No waiver: only a declared and justified exclusion.
- **Readable references**: an identifier cited to a human — contract ID
  (`QUA-015`), catalog line (`catalog:QUA-004`), lot or point of a brief —
  is always followed by what it designates: « QUA-015 (projects resumable
  cold) ». Its label: `node .githooks/glossary.mjs "<text>"` (read from
  the registry, the catalog and the active brief).
- **End-of-task report**: files created or changed, checks run and their
  exact results, remaining limits and ambiguities, and the paths added to
  the brief's `scope` block with the reason. Present as proven only
  what a check actually verifies; the rest is labeled "human" or "not
  verified".
- **Hand-off**: before handing back, update the "Hand-off" section of
  the touched project's brief (dated last state, uncommitted work, next
  step with its marker): that's what another agent, tool or person reads
  to pick it back up cold. Project lifecycle: section 7.
- **Contracts**: `docs/contracts.md` is the single source of invariants:
  never read it whole (a file read stays in the context and is read again
  at every request). With Claude Code, reading the
  registry or the journal whole (without a range) is refused: go through `node
  .githooks/glossary.mjs` (a read by range stays allowed, to edit). A
  failing check flags a contract: read that contract before bypassing
  anything. A past workstream: `node .githooks/glossary.mjs --journal
  <brief>` gives its journal entry, not the whole journal. Always installed
  baseline: QUA-011 (docs), QUA-013 (a check that did not run is not a
  passed check), QUA-015 (cold-readable projects), QUA-016 (scoping
  reminder, configurable severity), QUA-017 (no direct work on the main
  branch), QUA-019 (no bypassing a check); the project completes the list
  of contracts to know regardless of the task.
- Long checks in a subagent, if the tool allows it: with Claude Code, the
  `drwil-checks` subagent (`.claude/agents/drwil-checks.md` (if present))
  runs `run-checks` and `drwil verify --agent` and returns only
  the verdict and the failures, the `GOVERNANCE: …` line and the failing or
  to-attest contracts copied word for word; the main session says
  « verified » only on that copied line. Another tool: the same if it
  allows a subagent without write access, otherwise run them directly.
- **During a lot, a targeted pass**: while a lot is being built, neither
  `run-checks` in full nor `drwil verify --agent` is run, and the
  `drwil-checks` subagent is not called. The commit is the check: its hook
  picks the checks whose `paths` match the staged files, those of the
  brief's contracts included as soon as the lot touches their files or
  tests; the tool judges, never a list chosen by the agent. After a failure:
  the failing check alone (its `run` command in `.drwil/ia-first.json`) or
  `npx drwil verify --failed`, which replays only the contracts not PASS.
  The full pass stays required before VERIFY and at the closing, and the CI
  stays complete: a targeted pass never replaces them (QUA-019). A single
  full pass serves both, in the order of section 7, « Order of the end ».
- **Sending a branch**: with Claude Code, the shipped settings let the plain
  push of a `workstream/` or `cadrage/` branch to `origin` through without a
  prompt (`git push -u origin workstream/<brief>`, with or without `-u`).
  Every other push is asked, in every permission mode: another branch or
  remote, forced, to the main branch, `a:b`, a tag, a deletion, any other
  option or second branch. Run any push alone, with
  `run_in_background` when its checks are long: surrounded by anything else
  (`cd … &&`, `2>&1 | tail`, `; echo $?`, `.githooks/wait-command.mjs`), it is
  refused at once, to be run again alone, and nobody is asked. So is a compound
  command whose text only quotes a push: put a commit message in a file
  (`git commit -F`). No prompt is not a request: push only when asked, or when
  the workstream says so.
- **Long commands**: a command that can outlast the 120 s of a tool call
  (`run-checks`, `drwil verify`, a commit with hooks) is run through `node
  .githooks/wait-command.mjs <command>` in a Bash call launched with
  `run_in_background`: it starts the command detached, waits at most 100 s
  and says its verdict or « still running » (run it again to keep waiting).
  Never wait with a `while pgrep …; do sleep …; done` loop: it sees itself
  and never ends. Every tool reads this rule at start, in `AGENTS.md` and, for
  Copilot and Cursor, in their native entry file, which repeats it in one line.
- **Human gestures**: `drwil attest` is a **human** action: an agent never
  runs it and never writes an attestation. When an attestation is awaited,
  the agent proposes first the attestation poll in the chat (it prepares
  `drwil attest-poll <ID> --tried "<trial>"` and asks it unchanged, with no
  answer, default or recommendation; only the human answers it), then the
  terminal `drwil attest <ID>` as fallback, never the terminal alone
  (`docs/recipes/attest-a-contract.md`). A missing attestation does not hold
  the closing when every check passes: it is due before the release, refused
  while one is missing, and never reported as proven (`drwil due` lists them).
  A failed, errored or not-run check always holds the closing. Likewise, the acceptance verdict
  on a candidate release (`.githooks/release-verdict.mjs` (if present),
  release module) is a **human** gesture: an agent never runs it. Every
  human gesture is also given from the chat, by a poll the tool prepares
  without writing anything and that only the hook reads: the attestation
  (`drwil-attest`), the acceptance of the criteria (`drwil-accept`,
  `node .githooks/state.mjs poll accept`), the release verdict
  (`drwil-verdict`, `node .githooks/release-verdict-poll.mjs` (if
  present)), a transition reserved to the human (`drwil-move`,
  `node .githooks/state.mjs poll move <ACTIVITY>`) and the yes to a detour
  or a reopening's fix (`drwil-detour`, `node .githooks/state.mjs poll
  detour`). The agent asks the prepared poll unchanged, with no answer,
  default or recommendation, all its questions in one call; only the human's
  answer writes the gesture; the terminal stays available. A preparation too
  long for the tool to show fails and names the terminal's command: give it
  to the human, never shorten or split the poll yourself.
- **Project language** (`lang` in `.drwil/ia-first.json`): reply, and write
  briefs, intents, journal entries and commit messages, in that language,
  even though the kit's own files are in English. What a visitor reads
  first — the map `docs/architecture.md`, the `README.md` and the
  changelog — is written in the `docLang` setting's language (absent: the
  project language). Code, comments and UI follow the project's
  conventions.
- **Comments**: only the non-obvious **why** (constraint, domain quirk,
  known pitfall) — not the what, no history, no person's name. The request
  and its date belong in the **commit message** (`git log`/`git blame` find
  them).
- **Tests**: test what the user sees (roles, text, buttons), not
  implementation detail — that's what lets you refactor without breaking.
- **Updating the kit**: `drwil init` on an equipped project refreshes
  `AGENTS.md` only when the kit installed it and the project never changed
  it; a modified one is never rewritten (it stays the project's).
  A project whose own `AGENTS.md` is long keeps its rules: the kit writes
  its instructions aside (`.drwil/AGENTS.md` (if present)) and adds one pointer line.
  Moving a long project `AGENTS.md` to the short pointer is done by the
  project, rule by rule, from the diff.
