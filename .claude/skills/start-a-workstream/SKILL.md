---
name: drwil-start
description: Start a workstream, or a queue of workstreams, with one human gesture — open a poll of the scoped briefs; the human's answer, read by the tool, moves governance to BUILD (when several briefs are chosen, the next ones are queued and started by the agent after each closing). Use when the human wants to start implementing one or several briefs.
---

# Start a workstream (`/drwil-start`)

Starting is the human's decision: it is **their answer to the poll**, read by a tool hook
(`.claude/hooks/prompt-hook.mjs`), that makes the transition — never the agent.

1. List the scoped briefs: `node .githooks/state.mjs briefs --json` (`scope` block committed,
   brief neither finished nor a reference). None: say so and stop. The list is **already
   ordered**, in the realisation order of the index (`docs/projects/pending.md`, "Fiches
   cadrées" section, open items top to bottom): a brief that is not ready keeps its place there
   (`ready` false, `decisions` counts those still to decide), whatever its priority or maturity;
   the briefs the index does not cite come after, ready ones first, then by `maturity`, then by
   index `priority`.
2. Read the "Proposed order" sections of the intentions (`docs/intentions/`): they may put one
   brief before another of the same rank. Also note the index's P1 intentions that have no framed
   brief yet. A brief carried only by an open scoping PR (scoping edits grouped on one branch,
   `/drwil-scope`) is not in the list: when the human wants to start it, first schedule that PR's
   merge with `node .githooks/merge-auto.mjs <number>` from its branch, follow it with
   `node .githooks/pr-watch.mjs <number>` until merged, update the main branch, then list again.
3. Open **one** poll (Claude Code: `AskUserQuestion`; Copilot CLI: `ask_user`), in that order,
   preceded by a short message citing the P1 intentions "to frame" (never offered for start):
   - Claude Code: `header` exactly `drwil-start`; one option per brief, **label = exact path**
     (e.g. `docs/projects/<brief>.md`), description = title. At most 4 options, the first of the
     list; a brief that is not ready keeps its place in the list, its description says "not
     ready: N decision(s) to make first"; a brief with `maturity` `refine` is never hidden, its
     description starts with "to refine: review before starting it"; the human can type another
     path under "Other". `multiSelect: true` when the human wants to chain several briefs (a
     queue): the briefs ticked are run in the order of the poll's options, whatever the order
     of the clicks (the hook sorts them), the first now, the next ones
     started by the agent after each closing; only ready briefs (maturity « ready », no open
     decision, acceptance criteria) can be queued, otherwise the whole start is refused.
   - **The whole series** (at least two ready briefs; the only way beyond four under Claude Code): add
     the option "All ready briefs (N)" ("Toutes les fiches prêtes (N)" in a French project) and write, in
     the text of the question itself (Copilot CLI: in `message`, the option in the `enum` of `fiche`),
     the numbered list of the N exact paths that would start, in the list's order: those with `ready` true,
     `maturity` `ready` and acceptance criteria, and no other path. The hook reads the ready briefs itself:
     a wrong N or list is refused before the poll is shown, with the exact option and list to copy; a list that
     changed before the answer starts nothing and says so (ask the poll again). The answer starts the
     first and queues the others; ticked with a brief outside the series, it is refused; with "New
     worktree" it is refused like any queue, with "Parallel queue" `maxParallel` applies.
   - **A single scoped brief**: a question needs at least two options, so add a second one,
     label `Not now` (description: start nothing), never recommended; the hook reads it,
     starts nothing and says so.
   - **No merge question**: every PR, code or documentation, is put in automatic merge by the
     agent in CLOSING (« Every PR in automatic merge » rule of `AGENTS.md`), if the repository
     allows it; the poll never asks about the merge.
   - **Worktree question** (required, always asked: a poll without it is refused by the hook; when the repository cannot host sibling folders, the question is still asked and "This folder" is the answer): Claude
     Code, a question of the same poll, `header` exactly `drwil-worktree`, options "New worktree"
     (the workstream runs in a new sibling folder `../<repository>-<brief>`, branch
     `workstream/<brief>` cut from the up-to-date main branch) and "This folder", no recommendation;
     Copilot CLI, a field named exactly `drwil-worktree` with the same two values in its `enum`.
     It is the human's choice, read by the hook: with "New worktree" the hook creates the folder,
     runs the install command declared in `.drwil/ia-first.json` (`worktreeInstall`, optional) and
     starts the workstream **there**; this folder's state does not change. Only one brief at a time
     (a queue stays in the repository folder). Then tell the human to open a terminal in the new
     folder and start the agent there, and stop: never work the brief from this folder. A brief
     already active in another worktree is refused with that worktree's path.
   - **Parallel question** (optional, only with `multiSelect: true` and at least two ready briefs):
     Claude Code, a question of the same poll, `header` exactly `drwil-parallel`, options
     "Parallel queue" and "Sequential queue", no recommendation (Copilot CLI: never, one brief per
     poll). It is the human's choice, read by the
     hook: with "Parallel queue" the hook launches every brief ticked, in the order of the options,
     each in its own worktree (as for "New worktree"), at most `maxParallel` workstreams active at
     once (`.drwil/ia-first.json`, 3 by default), and refuses without creating anything briefs whose
     `scope` blocks overlap; "Sequential queue" keeps the queue in this folder. Never recommended:
     the agent does not start those worktrees itself.
   - Copilot CLI: `message` starting with `drwil-start :`; a first field `fiche` with **single
     choice**: `type: "string"` and `enum` = the exact paths, **never** `type: "array"` (a multiple
     choice field came back empty under Copilot CLI: only the single choice is read reliably): the
     hook reads `fiche=…`. One brief per poll: to chain several briefs from Copilot CLI, use the
     **queue polls** below; always ask `drwil-worktree` with it, and never `drwil-parallel` (it
     needs several briefs). The hook still reads a multiple choice field if another tool sends one.
   - **Queue by chained polls** (any tool, the way to a queue under Copilot CLI): when the
     human wants to chain several briefs and the tool reads a single choice only, open one poll
     per brief, **single choice**: Claude Code, `header` exactly `drwil-file`, `multiSelect` false;
     Copilot CLI, `message` starting with `drwil-file :` and one field named exactly `drwil-file`,
     `type: "string"` and `enum` only. Options: the ready briefs not yet in the queue (exact paths, the
     state reminder lists the ones already added), plus a last one, `Finish the queue`. The hook
     reads each answer: a brief is **added** to the queue under construction (nothing starts; the
     `[drwil]` message says the queue so far), then open the next `drwil-file` poll; « Finish the
     queue » starts the first brief in this folder and queues the others. A
     brief that is not ready is refused when added. Never fill in `answers` or a `default`, never
     answer yourself and never start the queue: the hook refuses the poll, and the state has no
     command for the agent to add or finish a queue; `node .githooks/state.mjs queue stop` drops one.
   - **Recommend**: the first ready brief, first, with "(Recommended)" and the reason in
     its **description** — never in the label.
   - **Forbidden**: filling `answers` or a default value (`default`): the hook refuses the poll.
     The human chooses alone.
4. After the answer, read the state again: `node .githooks/state.mjs`. In BUILD on the
   chosen brief: implement. Otherwise: report the refusal as is, without retrying another way;
   the hook always says why (`[drwil]` message: refusal, « Not now », no answer read, error).
   No `[drwil]` message at all: the hooks are not active in this session (e.g. opened before
   `init`) — say so and suggest restarting the session. The automatic merge is the
   default behaviour, with no authorisation to ask for: in CLOSING, after a verify verdict that allows closing (PASS, ATTESTED, or MANUAL
   `(to attest before the release)`) and pushing the closing commit, in this order — run `node .githooks/merge-auto.mjs <number>` (never chain the forge's commands by hand, `gh` or `glab`): on
   GitHub or GitLab alike, it waits until the forge has computed the pull or merge request (PR or MR), updates
   it if it is behind the main branch, schedules the automatic merge and reads it back on the forge to check
   that the merge is scheduled (GitLab: `merge_when_pipeline_succeeds`; GitHub:
   `gh pr view --json autoMergeRequest`); follow the PR with
   `node .githooks/pr-watch.mjs <number>`, run again while it says green without merged, 30 minutes
   at most in all; the PR merged, only then go back to Scoping —
   never before: once in Scoping, a red CI can no longer reopen the workstream. Red CI before the
   merge: stay in CLOSING and `node .githooks/state.mjs reopen` (it cancels the scheduled merge).
   Time limit exceeded, or any other failure: stay in CLOSING and report it. If `.githooks/merge-auto.mjs` refuses
   because the repository does not allow it, say « auto-merge not allowed by the repository » and the
   way out its message gives — on GitHub a repository admin ticks « Allow auto-merge » (General → Pull
   Requests), on GitLab the project runs a pipeline on the MR and allows auto-merge; or the human
   merges by hand — stay in CLOSING, and never say the merge is scheduled: a mergeable PR,
   auto-merge allowed by the repository, auto-merge scheduled and merge done are four different
   states. Never schedule the automatic merge by hand (`gh pr merge --auto`, `glab mr merge --auto-merge`), in
   any tool: only through `.githooks/merge-auto.mjs`. Once the PR is merged and the main branch updated,
   the next `node .githooks/state.mjs start` or `next` goes back to SCOPING by itself (brief deleted,
   closing PR merged): no `move SCOPING` to run.
   After each push or PR creation, follow its CI with `node .githooks/pr-watch.mjs <number>`
   (green, merged or red with the failing check); a red CI is fixed, never bypassed. Red after
   the closing commit, PR not merged yet: `node .githooks/state.mjs reopen` (in CLOSING) cancels
   the scheduled merge, restores the brief and moves back to BUILD on the same branch; fix,
   close again (journal entry updated, never doubled), then schedule the merge again with
   `node .githooks/merge-auto.mjs <number>`.
   At the end of BUILD (after the last [IA] lot), before the limits poll and VERIFY, whoever carries the
   workstream runs the skill `review-before-closing`: a review of the workstream's diff against the brief's
   criteria, binding for the agent, who fixes what it finds within the scope without asking, then reviews
   again, three passes at most; it never blocks the closing.
   A change of the rules, a modified contract or an out-of-scope limit first goes to the `drwil-reviewer`
   subagent, given the brief's path alone, then `node .githooks/weakening-accord.mjs record` (section 8 of the
   rules, « Agreement without the human »); the human is asked only on a weakening, a disagreement or a doubt.
   A subagent that cannot start another one stops with the diff staged and says so: the main session runs the
   reviewer, records its verdict and resumes the workstream.
5. **Subagent from the first workstream** (Claude Code and Copilot CLI, queue or not): run each
   workstream in a subagent (fresh context), the first one right after the poll — Claude Code:
   the Agent tool; Copilot CLI: the `task` tool, `general-purpose` agent, `mode: "sync"`. The
   context read again is most of a queue's cost, and grows with each workstream kept in the same
   session. The main session keeps only the reports and the human decisions. A subagent that needs
   the human stops with a report saying why; the main session asks the human, then resumes the
   workstream (a new subagent, whose instructions start by reading the state).
   - **A brief with several lots** (« Increments » section: bullets « **Lot N — title** [IA|human] »; the
     state names the current lot): one fresh subagent per lot, one at a time, on the same brief,
     branch and PR, with a single closing. Its instructions start by reading the state (it names the
     current lot: work on that one only) and the brief's « Reprise » (« Hand-off ») section, which, with
     the commits, carries the hand-over from one lot to the next. Once the lot is committed, the subagent
     runs `node .githooks/state.mjs lot next` and ends with its report; the main session starts a new
     subagent for the next lot (`node .githooks/state.mjs lot` says which). A [human] lot is skipped, named
     as still to do and recalled at the closing; the chaining goes on with the next [IA] lots. The
     subagent of the last lot runs `lot next` too (it marks it done), verifies and closes the brief: the
     closing is refused while an [IA] lot is not done. During a lot, no full pass and no `drwil-checks`
     subagent: the commit is the check (its hook runs the checks its staged files touch); after a
     failure, the failing check alone or `verify --failed`. Between two lots, `verify --failed` only after a
     failure: the full pass is the closing's (before VERIFY and at the closing; the CI stays complete).
     A single one, then the proof that takes it up, before any change of activity: whoever closes the brief
     follows `docs/ia-first/7-starting-and-closing.md`, « Order of the end ».
     A brief with a single lot, or none, runs as before.
   - **A brief that changes what users install or update** (package, installer, migration): a real
     acceptance run from the first increment — what users receive, installed as an update on a copy
     of a real project, never the original — replayed at each increment that touches it; recommended,
     never a refusal.
   - Sequential queue or single workstream: the subagent works in the repository folder — never `isolation: "worktree"`:
     `.drwil/state.json` (if present) is ignored by Git, absent from an isolated copy, and the subagent would
     believe it is in SCOPING. It receives no state reminder at start: its instructions start by
     reading the state: `node .githooks/state.mjs`, then carry the workstream until the closing is
     pushed (merge scheduled by `merge-auto`; the state then stays CLOSING until the merge), without
     running `next`, and end with the report. It cannot ask the human: on anything that needs one, it stops and says why.
   - One subagent at a time (sequential mode); the main session does not change the state while it works and reads
     it again when it returns. The main session keeps only the reports.
   - **Queue** (the state says « Queue decided at start »): after the closing, the main session follows the PR with `gh` until it is merged, 30 minutes
     at most (on GitLab the MR with `glab`, both through `node .githooks/pr-watch.mjs <pr>`), updates the main branch, then starts the next brief
     with `node .githooks/state.mjs next` and hands it to a new subagent — no new poll. No next
     brief: the summary. Once the PR is merged, `pr-watch` also follows the main branch's CI on the
     merge commit, and the alert issue « CI broken on the main branch »: green with no issue open,
     it writes the proof (`.drwil/evidence/main-ci.json` (if present)) for that commit; `next` refuses without
     a proof for the tip of the up-to-date main branch, and says why. A human `start` is
     not blocked. That proof is written on GitHub only: with `origin` on GitLab or another forge, `next` is not blocked and says in
     one line that the main branch's CI is to be checked by hand.
   - Stop at the first workstream that gets stuck (FAIL or ERROR not fixed, check not run, red
     CI, main branch CI red or alert issue open, merge not done within 30 minutes, decision to make): say why and what is expected; never
     start the next one on a merge not done. Three failures on the same problem stop it too, a check or
     not (same error, same fix without effect, same refusal): no fourth try, say what fails, what was
     tried and what is expected, never a bypass. The tool counts one case by itself, the same check
     failing three passes in a row: its output and the state then say STOP. A missing attestation stops neither the workstream nor
     the queue: due before the release, the report gives its contract ID and the `npx drwil attest-poll <ID>
     --tried "<trial>"` to prepare; the main session asks that poll in the chat first, the terminal `npx drwil attest <ID>` as fallback
     (`docs/recipes/attest-a-contract.md`). The queue goes on once it is unblocked, or
     `node .githooks/state.mjs queue stop` drops it. A short report at each closing (criteria,
     checks, limits, intents created), a summary at the end of the queue.
   - **Resuming a queue in a new session** (after `/clear` or a restart, the state in SCOPING with
     a queue): first ask « the queue resumes with <brief>: shall I start it? » and run `next` only
     on an explicit yes; anything else (« continue », silence, another request) starts nothing.
   - **Parallel queue** (the state says « Parallel queue decided at start », the human having
     answered "Parallel queue" to the poll): the worktrees already exist, created by the hook;
     the main session creates none. Each workstream runs in its own subagent, started together,
     whose working folder is its worktree (the path listed in the state reminder; never
     `isolation: "worktree"`, which would be a copy without the state): its instructions start by
     reading the state in that folder (`node <worktree>/.githooks/state.mjs`), it modifies no other
     folder, carries the workstream until the closing is pushed (merge scheduled by `merge-auto`) and
     ends with the report. The main session keeps only the reports, follows each PR with `pr-watch` until
     it is merged, 30 minutes at most each, without waiting for another workstream's merge. On a
     closing conflict on the workstreams' index or journal, the subagent rebases and resolves it
     alone. A workstream that needs a human (FAIL or ERROR not fixed, check not run, red CI, merge not done
     within 30 minutes, decision to make) stops its own subagent with a report saying why and
     what is expected; the others go on and the main session starts nothing more by itself. A missing
     attestation stops no subagent, it is due before the release. A short report at each closing, then a queue summary giving the state of each workstream (worktree,
     branch, brief, activity, PR). Only Claude Code and Copilot CLI: another tool has no parallel
     queue.
   - Another tool (Gemini CLI…): no subagent yet, the queue runs in the same session, the rest
     unchanged.

Without a poll in the tool: give the human the command `node .githooks/state.mjs start`, to run
in an interactive terminal.
