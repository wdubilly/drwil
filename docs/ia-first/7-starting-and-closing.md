# 7. Starting and closing

Section 7 of the "IA first" description, read on its own. The summary,
`docs/ia-first.md`, gives the file of every section.

Two human gestures per workstream: **start** and **merge the PR** — only one if the merge is
authorised at start (below), and one for a whole **queue**: ticking several briefs in the start
poll (multiple choice) queues them, or the single option « All ready briefs (N) » queues every ready
brief in the order of the index, whatever their number; a tool that reads only a single
choice (Copilot CLI) builds the same queue by chained single-choice polls (`drwil-file`: one brief
added per answer, then « Finish the queue »), each answer read by the hook, never filled in by the
agent. The agent then runs them one after
the other — the next brief started by `node .githooks/state.mjs next`, allowed to the agent for
the head of the queue only, once the previous PR is merged — and stops at the first workstream
that needs a human (unfixed FAIL or ERROR, check not run, red CI, decision to make); a missing
attestation stops neither the workstream nor the queue, it is due before the release; only ready briefs
(maturity « ready », no open decision, acceptance criteria) can be queued; any return to
`SCOPING` other than after a closing, or `node .githooks/state.mjs queue stop`, drops the
queue.

- **Start**: from `SCOPING`, `EXPECTATION` or `REQUEST`, a single decision moves
  to `BUILD` on a **scoped brief** (`scope` block committed in
  `HEAD`, brief not finished, templates excluded; list: `node
  .githooks/state.mjs briefs`). It applies to that committed scoping.
  - **In the chat** (`/drwil-start`, if present): the agent opens a poll of
    the scoped briefs, in the order of `briefs --json` (ready briefs first,
    no open `[decision]`, then by index priority; the intentions' proposed
    order breaks ties), and recommends the first ready brief (in the
    description, never by preselection); it is the **human's answer**, read by a tool hook
    (`.claude/hooks/prompt-hook.mjs` (if present)), that starts — never the
    model. The hook refuses a start poll that arrives with an answer already
    filled or a default value. The option « All ready briefs (N) » is shown only if the
    question lists those N briefs in order: the hook compares that list with the ready
    briefs it reads itself, before the poll and again at the answer, and starts nothing
    if they differ. Checked on 2026-10-10 in Claude Code (an
    answer pre-filled by the model is ignored by the tool) and in Copilot
    CLI, which fires the same hooks on its own poll.
  - **In a terminal** (any tool): `node .githooks/state.mjs start` lists the
    scoped briefs, asks for a number, then for typing `START`.
- **Close**: free as soon as the `drwil verify` evidence is valid (see
  above); closing removes rights, and accepting the work remains the human
  PR merge.
- **Scoping during a workstream**: in BUILD, a brief (`docs/projects/`) or
  an intention (`docs/intentions/`) is created or edited in the
  workstream's folder, on its branch, without a worktree: the scope gate
  commits it like any brief, without changing the state or the active
  brief; its scope never covers the workstream (a code file outside the
  active brief stays refused), and the contracts registry stays refused
  outside the active brief's scope. The scoping merges with the
  workstream's PR. An intent brief added by such a scoping commit (briefs
  and intents only, the active brief untouched) is no limit: the closing
  does not ask the « Record as intent » answer for it (limits below).
- **Order of the end**: one full pass, then the proof that takes it up,
  before any change of activity. This is the only place that gives this
  order; every other instruction points here.
  1. Still in BUILD: the last lot, the review (`review-before-closing`) and
     the limits (both below) are done and everything is committed, so that
     no fix comes after the proof.
  2. One full pass, `node .githooks/run-checks.mjs --tout-rejouer` (Claude
     Code: the `drwil-checks` subagent plays steps 2 and 3). The option
     matters: the proof takes up only what this pass played itself.
  3. At once, the proof, `npx drwil verify --evidence`: on the identical
     tree it takes up the verdicts of the pass, in seconds. A commit, an
     edited file or a change of activity in between, and it replays everything.
  4. Then what the closing still waits for: the acceptance poll if there
     is one to ask (`node .githooks/state.mjs poll accept`), the reviewer if
     the rules change (`drwil-reviewer`, section 8, « Agreement without the
     human »). Neither changes the tree: when the proof refused only for
     lack of one of them, take it again, it takes up the same pass.
  5. Close: `node .githooks/state.mjs move EVIDENCE`, then `move VERIFY` and
     `move CLOSING`, which reads that proof; the journal entry,
     `node .githooks/close.mjs` and the closing commit.
  6. Push: `git push -u origin workstream/<brief>` (section 8, « Sending a
     branch »).
  A failure at step 2 or 3: fix it, replay the failing check alone or
  `npx drwil verify --failed`, commit, then start again at step 2.
- **Review before closing**: at the end of BUILD, before the limits poll and
  VERIFY, the agent rereads the workstream's diff against the brief's
  criteria (`docs/recipes/review-before-closing.md`, with any tool):
  bugs, uncovered criteria, optimisation, performance, security and
  documentation, 10 findings at most per pass. It binds the agent, who fixes
  each established finding within the scope without asking, then reviews the
  corrected diff again, three passes at most; a finding outside the scope
  goes to the limits poll. The journal entry sums up what became of each. It
  never blocks the closing or the merge.
- **Limits outside the scope**: at the end of BUILD and
  before VERIFY, the human answers, per limit, a poll headed
  `drwil-limite` (« Handle now » or « Record as intent », read by the hook
  and recorded in the state); each question carries the limit's
  category (blocking, related or peripheral) and the fact behind it,
  recorded with the answer, never deciding in the human's place; a limit
  within the scope is handled on the spot. With the reviewer installed, the
  poll only gets what the agent cannot settle alone (section 8, « Agreement
  without the human »); the closing then checks the agreement again on the
  committed diff, and writes in the journal entry each agreement and each
  limit settled without the human, with its fact. `node .githooks/close.mjs` refuses, before writing anything, an
  intent brief added by the branch (a scoping commit's excepted) without the « Record as intent » answer
  for its path, or answered « Handle now », and names the poll to ask. It writes in the journal entry
  (`--check` only announces it) the paths added to the scope block since the start, and each limit
  with its category and answer: a count, never a refusal.
- **Automatic merge by default**: no merge poll, at start or at the end
  of a scoping. In CLOSING, after a verify verdict that allows closing (section
  7, governance state) and pushing the closing commit, the agent runs `node .githooks/merge-auto.mjs <number>`, which
  schedules the automatic merge of the PR of the current git branch only
  (never another branch's), after the forge has computed it, updated it if
  it is behind, and reads the scheduling back on the forge: the host only
  merges once the required checks pass ("Allow auto-merge" repository
  setting required). The same tool puts a scoping PR or a detour PR in
  automatic merge. The guard is the proof — green CI, PR of the current
  branch, scheduling read back — never an answer to give. A merge
  cancelled by a failed reopening is rescheduled by the human only. The
  legacy marks `auto_merge` and `scoping_merge` of an existing state stay
  readable, without effect, and are no longer written. Once the closing PR
  is merged, the next `start` (or `next`) goes back to Scoping by itself:
  the brief is deleted and the PR merged (main branch current, or the
  branch merged, `gh` for a squash).
- **Worktree at start**: a
  question of the poll (Claude Code) or field (Copilot CLI) named
  `drwil-worktree`, "New worktree" or "This folder", lets the human run the
  workstream in a sibling folder `../<repository>-<brief>`, branch
  `workstream/<brief>` cut from the up-to-date main branch. The hook reads the
  answer (never the model), creates the folder, runs the command declared by
  the `worktreeInstall` setting of `.drwil/ia-first.json` (optional, e.g.
  `npm ci`; without it nothing is run and the output says what to do; a failure
  is reported, the folder and the state stay) and starts the workstream there
  through `.githooks/state.mjs`: the origin folder's state does not change. A
  brief already active in another worktree of the repository is refused, with
  that folder's path. The state reminder names the main repository, the branch
  and the workstream of a worktree, says the other listed folders are worktrees
  of the same repository, and lists the open worktrees in the main folder.
  A single brief per worktree; a sequential queue stays in the repository
  folder.
- **Parallel queue at start**: when several briefs are ticked, a
  `drwil-parallel` question of the poll (Claude Code, exact header) or field
  (Copilot CLI), "Parallel queue" or "Sequential queue", with no
  recommendation nor default, lets the human run the queue in parallel;
  "Sequential queue" keeps the queue in the repository folder (above). The
  hook reads the answer (never the model) and launches each ticked brief, in
  the poll's order, in its own worktree as above, with the merge decided at
  the poll; no queue is written in a worktree. At most `maxParallel`
  workstreams are active at once, all worktrees counted (setting of
  `.drwil/ia-first.json`, 3 by default). Refused, nothing being created: fewer
  than two briefs, a brief chosen twice, a brief that cannot enter a queue, a
  brief already active elsewhere, going over `maxParallel`, two briefs (both
  chosen, or one chosen and one active in a worktree) whose `scope` blocks
  overlap — the workstreams' index and journal excepted: every closing
  modifies them, and their conflict is resolved when rebasing. A failed launch stops the next ones without undoing those already
  launched; the origin folder's state records the launched briefs
  (`parallel`). With Claude Code, each workstream then runs in a subagent
  whose working folder is its worktree; the main session keeps only the
  reports and follows each PR until it is merged; on a closing conflict on the
  workstreams' index or journal, the subagent rebases and resolves it alone; a
  workstream that needs a human stops its own subagent, the others go on, and
  a queue summary gives the state of each.
- **Limit**: an agent with a shell could call these functions itself or
  rewrite the local state; Claude Code's `deny` rules block calling the hook
  directly, and cheating stays visible and refused off the machine (commit
  barrier, CI), as for the rest.
