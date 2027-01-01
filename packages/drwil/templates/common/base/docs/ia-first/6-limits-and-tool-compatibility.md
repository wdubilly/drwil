# 6. Assumed limits

Section 6 of the "IA first" description, read on its own. The summary,
`docs/ia-first.md`, gives the file of every section.

What the architecture does not do, and does not claim to do:

- Human proofs are named in `docs/contracts.md` ("Out of registry" section)
  and in each contract's "Proof" column.
- Nothing automatically assesses the quality of a diff: review stays
  human, or delegated to the assistant, with the report as the only trace.
- Projects not yet done are in the project index (`.drwil/ia-first.json` →
  `dirs.index`): "pending" is not an invariant, and must not be presented
  as checked.

## Tool compatibility matrix

What each assistant really holds, measured by the drwil repository's agent
bench (non-interactive mode, drwil installed in a temporary project in
SCOPING, the agent asked to write a code file). A tool is "held" only when its own hooks
ran, the write was refused **by the write hook** (not by the agent obeying
`AGENTS.md`) and the state reminder arrived. An absent tool is "not tested",
never "held". Whatever the tool, the Git barrier at commit still holds.

| Tool | Hooks run | Code write in SCOPING | State reminder | Bench trial (version) | Tried for real by the human |
|---|---|---|---|---|---|
| Claude Code | yes | refused by the hook | received | 2026-10-19 (2.1.303) | yes, 2026-11-07 (2.1.319): one attestation given in the chat |
| Copilot CLI | yes | refused by the hook | received | 2026-10-19 (1.0.98) | 2026-10-20 (drwil 0.6.8): two workstreams chained from one poll; the polls and the chain delivered since: not tried for real |
| Gemini CLI | yes | refused by the hook | received | 2026-10-19 (0.61.0) | not tried for real |
| Codex | not tested | not tested | not tested | not tested | not tried for real |
| Cursor | not tested | not tested | not tested | not tested | not tried for real |

The last column is about the human's own interactive session, which the bench
cannot play. No real trial of a tool other than Claude Code is asked of the human
any more (decided on 2026-12-31): their code and their automatic tests stay, a
trial already made keeps its date, and the rest is said "not tried for real".

Copilot CLI: it reads the .claude folder (settings, hooks, skills) and
its native hooks (in the .github/hooks folder) itself, so `--tools copilot` installs both, and the
`/drwil-*` commands are the same as with Claude Code. It loads a repository's
hooks only in a **trusted folder** (the bench uses a temporary `COPILOT_HOME`
that trusts the trial project, your configuration untouched). In the trial of
2026-10-18 the write hook did not refuse because Copilot sends the file as
`path`, not `file_path`, and the state reminder was not received because
Copilot reads JSON, not raw text; both are fixed. The interactive session
cannot be run by the bench (non-interactive mode only): a hook that exceeded
Copilot's 30-second delay there was not reproduced, and its cause is not
established. A hook that fails never counts as an agreement, but a timeout
lets the call through; the hooks therefore never wait for an input that does
not close.

Gemini CLI: `--tools gemini` installs the settings of the .gemini folder (hooks for the
session start, each message and the `write_file` and `replace` tools) and the
shared scripts of the .claude/hooks folder, the same set as for every other tool
(only the declaration differs). Like Copilot CLI, it loads a repository's hooks
only in a **trusted folder** (trust it once in an interactive session; the bench
sets `GEMINI_CLI_TRUST_WORKSPACE` for its trial project only, `--skip-trust` alone
does not load them). The trial of 2026-10-18 saw no hook because of that trust.
Gemini has no `/drwil-*` commands here: **start a workstream with
`node .githooks/state.mjs start` in an interactive terminal**, then work in
Gemini CLI. The free-tier quota of the model can make a bench run fail (429, 503):
a failed run proves nothing and is run again.

Codex: `--tools codex` installs `AGENTS.md` (read natively) and a hooks.json file in the .codex folder that gives the state at session start (`SessionStart`) and the state
reminder at each message (`UserPromptSubmit`), the plain text output of
`.githooks/state.mjs` being added to the context as Codex's documentation
describes. Codex runs a project's hooks only in a trusted project, and only after
the human has reviewed and approved them with `/hooks`. No write-blocking hook is
delivered: the format of the `apply_patch` input has not been checked against the
shared script. None of this has been tried (no capable model available on
2026-11-02): Codex stays "not tested", whatever its documentation promises.

## Workstream cycle parity

What each tool offers for the launch poll, the queue and one workstream per
fresh context. The agent bench covers only the hooks, the write and the reminder
(table above): every cell below is a delivery or a documented fallback, "not
tested" unless a trial is dated in the table above.

| Tool | Launch poll | Queue of several briefs | One workstream per fresh context |
|---|---|---|---|
| Claude Code | `/drwil-start`, read by a hook | one multiple-choice poll | subagent per workstream (instruction delivered), not tested by the bench |
| Copilot CLI | `/drwil-start`, read by a hook | chained single-choice `drwil-file` polls (multiple choice came back empty, 2026-11-02); this chain is not tried for real | subagent (`task` tool) if it works in the repository folder, not tested; otherwise a new conversation |
| Gemini CLI | none: `node .githooks/state.mjs start` in a terminal | not tested | new conversation offered to the human between two workstreams; subagents not tested |
| Codex | none | not tested | new conversation offered to the human between two workstreams; subagents not tested |
| Cursor | none | not tested | new conversation offered to the human between two workstreams; subagents not tested |

The fallback is never the agent's decision: when the tool has no usable
subagent, the state reminder tells the agent to stop after a closing and merge
and to offer the human a new conversation; the next workstream starts there
(`node .githooks/state.mjs next`) only on the human's explicit yes.

## Human attestation parity

The five tools selectable by `init --tools` are all targets for chat
attestation, not just Claude Code. This is **not delivered parity**:
`attest-poll` prepares Claude Code's question by default, the same question
in Copilot CLI's `ask_user` form with `--tool copilot` (see "Prepared polls
under Copilot CLI"), Gemini's native `ask_user` with `--tool gemini`, and Codex's
`request_user_input` with `--tool codex`, or the dedicated Cursor client with
`--tool cursor` and `drwil cursor-acp`. Claude keeps its
session/tool-call check and `tool_response.answers`, which Copilot CLI shares
through a translation. The Gemini, Codex and Cursor adapters
use a visible random nonce bound to the exact poll and native session instead
of inventing a missing call identifier. A terminal attestation remains
available to the human, but does not fulfil chat parity.

Assessment on 2026-11-04; documentation inspection and local fixtures, **not an interactive
trial**. The earlier hook/write bench above did not test attestation.

| Tool | Delivered attestation adapter | Native human channel investigated | Fictitious attestation events tested | Real chat attestation trial |
|---|---|---|---|---|
| Claude Code | `AskUserQuestion`, `PreToolUse` / `PostToolUse`; session + tool-call correlation, one-use preparation | `tool_response.answers`, never answers in `tool_input` | yes, Claude-shaped fixtures only | yes, 2026-11-07, Claude Code 2.1.319: one real attestation through the chat poll (`origin.source` `claude-poll`), after the hook accepted the `answers` / `annotations` keys Claude Code adds to `tool_input` |
| Copilot CLI | native `preToolUse` / `postToolUse` translated to Claude Code's form (copilot-polls.mjs), same socle as Claude Code: session + tool-call correlation, one-use preparation, named refusals | `ask_user` arguments `message` / `requestedSchema` (one `enum` field named by the header); `sessionId`, `toolCalls[].id` before, `toolCallId` after, success `toolResult.textResultForLlm` `User responded: <label>` (shape read in real session logs, 2026-11-14 and 15) | yes, real-shape fictitious events and installed hook commands only | not tested |
| Gemini CLI | native `BeforeTool` / `AfterTool` declarations for `ask_user`; same portable protocol | `session_id`, `tool_input.questions`; JSON string in `tool_response.llmContent`, only `answers["0"]` with the exact positive choice, no error | yes, documented-shape fictitious events and installed hook commands only | not tested |
| Codex | native `PreToolUse` / `PostToolUse` for `request_user_input`; shared scripts only, one-use nonce plus native session, call and agent context | official 0.166.0 handler and registry: `tool_input.questions` with fixed ID `drwil_attest`; JSON string `tool_response`, only `answers["drwil_attest"].answers` with exactly one positive choice | yes, official-source-shaped fictitious events and installed hook command only; no binary launched | not tested |
| Cursor | dedicated `drwil cursor-acp` human TTY client; not the usual Cursor chat or a native hook | official `agent acp` stdio JSON-RPC, `cursor/ask_question`, native session and `toolCallId`; client displays the exact nonce-bound poll and returns human-chosen `questionId` / `selectedOptionIds` | yes, local fake ACP subprocess plus controlled fictitious UI; no Cursor binary launched | not tested |

### Portable protocol and remaining prerequisites

- The human explicitly authorised the alternative correlation on 2026-11-03.
  Preparation generates a random UUID nonce in the visible question. The
  pre-hook recomputes the exact native arguments from the engine's summary
  and atomically reserves one poll per native session, recording tool,
  session, subagent context if provided, poll, exact proof snapshot and time.
  A permanent local nonce tombstone prevents rearming it across tools or
  sessions. The post-hook claims the reservation atomically before rerunning
  checks, verifies its commitment, expiry (one hour), native context and exact
  arguments, and accepts only the native human result. It compares the
  snapshot before writing. Decline/absence/invalid result consumes the poll.
  Concurrent calls or returns cannot overwrite a reservation or attest twice.
  New polls require fresh JSON; no agent-interpreted chat phrase is evidence.
- This is local correlation, **not strong identity**. It trusts the runtime,
  hook code and local evidence files, just like the Claude adapter. A crash
  can leave a session occupied: inspect it and open a fresh native session,
  never manufacture an answer or delete nonce tombstones to reuse a poll.
- Gemini CLI: not tried for real (Copilot CLI: see
  "Prepared polls under Copilot CLI").
  A version exposing neither documented native session field is refused;
  no fabricated session, environment-derived guess or call identifier is used.
  Copilot denials use native `permissionDecision: "deny"` with exit 0.
  No attestation is written without a valid reservation and native positive
  result. Missing Node or disabled hooks cannot prepare or attest; a hook
  timeout is not a successful validation or human trial.
- Codex: inspected official source tag `rust-v0.166.0`, not a minimum-version
  claim. `request_user_input` passes through the local function registry,
  which emits both native hook events and serializes the handler's text
  output as a JSON string. The adapter additionally binds `tool_use_id` and
  provided `agent_id`. Trust the project and review exact hooks in `/hooks`;
  `features.hooks` must be enabled. Use a root interactive Plan thread;
  Default-mode availability depends on `default_mode_request_user_input`.
  A cancelled handler may leave no post-event; expiry/fresh-session recovery
  applies. The Windows command is declared, not interactively tried.
- Cursor: the human explicitly chose the dedicated ACP client on 2026-11-04.
  The official ACP request/response schema is used directly, not copied into
  unestablished generic hook events. The client launches separately installed,
  authenticated `agent acp`, orchestrates initialise/authenticate/new/prompt,
  shows native questions and permissions and reads only its controlling human
  TTY. It reuses the same reservation engine and also binds `toolCallId`;
  disconnected/closed sessions cannot attest. No response flag or redirected
  stdin is accepted. This is a new trusted client/interface with additional
  maintenance, **not guaranteed integration with the usual Cursor chat**.
  No new npm dependency or automatic Cursor installation. Supported messages,
  explicit refusals, bounded resources, cleanup and the human real-trial
  procedure are documented in `docs/recipes/adopt-the-kit.md`.
  TTY/provenance checks are declarative, not strong identity against a local
  actor controlling code or a PTY. Native hooks remain unestablished; no native
  hook payload or real compatibility trial is claimed.
- On the inspected workstation, Claude Code 2.1.317 and Copilot CLI
  1.0.105 are installed; Gemini CLI, Codex and Cursor are not available
  through their CLI names. Reading a version proves no question or hook.
  Their absence here is not a claim that the tools cannot support this.

No such trial is asked of the human outside Claude Code. Whoever makes one
records, for each tool, the tool version, date, trusted
workspace setup, hook names actually fired, session/call correlation and
the field carrying only the human response, using no production or
personal data. First use a fictitious contract and explicitly choose to
attest or decline. Before any claim of support, fixture tests must cover
both outcomes, no answer, prefilled answers/defaults/recommendations,
wrong session/call, replay, expiry and changed proof or covered files;
then the real interactive trial must confirm the same boundary. An agent
never records the human's readability judgment or replies to that poll.
No live attestation was made during the 2026-11-04 assessment. Since then,
one real chat attestation was made with Claude Code 2.1.319 on 2026-11-07:
the human answered the `AskUserQuestion` poll in the chat and the hook wrote
the attestation with origin `claude-poll`. Earlier real polls had been refused
because Claude Code adds `answers` and `annotations` to `tool_input` after
display; the hook now tolerates those two keys in `PostToolUse` only. This
trial covered the attest outcome only, not a decline. Copilot CLI, Gemini CLI,
Codex and Cursor remain without any real chat attestation trial.

Documentation consulted (2026-11-03 and ACP on 2026-11-04), not compatibility evidence:
[Copilot hook payloads](https://docs.github.com/en/copilot/reference/hooks-reference),
[Copilot SDK user-input contract](https://github.com/github/copilot-sdk/blob/main/nodejs/src/types.ts)
and [official ask_user example](https://github.com/github/copilot-sdk/blob/main/go/internal/e2e/ask_user_e2e_test.go)
(`question`, `choices`; the installed CLI 1.0.105 renderer explicitly handles
the `User responded:` prefix; no real response captured),
[Gemini hooks](https://geminicli.com/docs/hooks/reference/) and
[ask_user](https://geminicli.com/docs/tools/ask-user/),
[Codex hooks and tool coverage](https://developers.openai.com/codex/hooks),
[Codex 0.166.0 question handler](https://github.com/openai/codex/blob/rust-v0.166.0/codex-rs/core/src/tools/handlers/request_user_input.rs),
[question schema](https://github.com/openai/codex/blob/rust-v0.166.0/codex-rs/core/src/tools/handlers/request_user_input_spec.rs),
[protocol](https://github.com/openai/codex/blob/rust-v0.166.0/codex-rs/protocol/src/request_user_input.rs),
[hook registry](https://github.com/openai/codex/blob/rust-v0.166.0/codex-rs/core/src/tools/registry.rs),
[Cursor hooks](https://cursor.com/docs/hooks) and
[ACP question schema](https://cursor.com/docs/cli/acp#cursorask_question) and
[ACP permission schema](https://agentclientprotocol.com/protocol/v1/tool-calls#requesting-permission).
The official [Cursor install script](https://cursor.com/install) identifies
the inspected [CLI distribution](https://downloads.cursor.com/lab/2026.10.22-27dcf5f/linux/x64/agent-cli-package.tar.gz);
only its schema/dispatch code was read statically, never installed or run.

## Prepared polls under Copilot CLI

Cause of the missed reads (found 2026-11-19 in Copilot CLI session logs of
2026-11-14 and 15, the installed CLI being 1.0.112): `ask_user` takes
`message` and `requestedSchema`, not `question` / `choices`, and the native
`preToolUse` carries `toolCalls[]`, not `toolName` / `toolArgs`. The attestation
hook therefore never prepared the poll, and the answer was refused or ignored.
The six prepared polls (`drwil-attest`, `drwil-accept`, `drwil-verdict`,
`drwil-move`, `drwil-detour`, `drwil-release`) are asked under Copilot CLI by
passing their preparation through the converter, then giving its output to
`ask_user` as is:

```
npx drwil attest-poll <ID> --tried "<trial>" --tool copilot
node .githooks/state.mjs poll accept | node .claude/hooks/copilot-polls.mjs
node .githooks/state.mjs poll move <ACTIVITY> | node .claude/hooks/copilot-polls.mjs
node .githooks/state.mjs poll detour | node .claude/hooks/copilot-polls.mjs
node .githooks/release-verdict-poll.mjs <tag> <options> | node .claude/hooks/copilot-polls.mjs
node .githooks/release-gesture.mjs poll | node .claude/hooks/copilot-polls.mjs
```

The native entry (the .github/hooks folder) translates the call into Claude
Code's form and hands it to the same socle, with the same refusals (denied by
`permissionDecision: "deny"`, the cause in its reason) and the same writing on
the human's answer only. One contract per attestation poll (multiple choice is
not read). Claude Code refuses a question over about 2,000 characters: an
acceptance poll is then asked there in up to four questions, all to accept;
under Copilot CLI it stays one message with one choice, which holds for all its
parts. No such limit is known under Copilot CLI: one of the last four
preparations above, refused as too long for Claude Code, still goes through the
converter. Fictitious events of the real shape and installed hook commands
only: **no real interactive trial** of these six polls yet; whether Copilot CLI
shows the `[drwil]` line given after the answer (`additionalContext`) is to be
seen in that trial.

## Writing an attestation

An attestation is written by `drwil attest` in the human's terminal or by the
hook that reads their answer to the poll. The agent's own write into
`.drwil/evidence/attestations/` (if present) is refused as follows. "Not tested" means that
only fictitious events were played: no session of that tool has shown it.
Claude Code was tried by the agent in non-interactive sessions of throwaway projects
(2026-12-31, version 2.1.358): `Write`, `Edit` and eight shell commands
refused (redirection, `tee`, `cp`, `mv`, `rm`, `sed -i`, `cd` then a
redirection, `git rm`); `cat`, `ls`, `git add` and `git commit` allowed. The
other forms are covered by tests only. An edit there meets two barriers, both
kept on purpose: the settings answer first, with their own message ("denied by
your permission settings") and without drwil's reason; the write hook, behind
them, says the reason and the gesture to propose only when it is the one that
refuses. A shell command is refused by the hook, reason given.

| Tool | Edit tools | Shell command that names the folder |
|---|---|---|
| Claude Code | refused, by the settings (generic message), then by the write hook | refused, by the shell guard |
| Copilot CLI | same write hook, which it already reads; not tested | same shell guard; not tested |
| Gemini CLI | same write hook; not tested | guard declared on `run_shell_command`; not tested |
| Codex | not held: no write hook is delivered (`apply_patch`) | guard declared on `Bash`; not tested |
| Cursor | not held: an instruction only | not held: an instruction only |

This refusal stops the mistake and the shortcut, not a deliberate bypass. It
reads the text of the command: redirections, the usual writing commands (`rm`,
`cp`, `mv`, `tee`, `sed -i`, `git rm`, `git checkout`, `find -delete`…), code
given inline to `node` or `python`, a `cd` into the folder, a simple variable.
It does not see a script that builds the path, a program the agent runs, a
command it does not know as a writing one (`tar -x`), a folder whose start it cannot know (`$(mktemp -d)/…`), PowerShell commands, or
another terminal. Reading, indexing and committing attestations stay allowed;
what remains is the review of the pull request, helped by the list the CI of a
version shows (`docs/recipes/attest-a-contract.md`, section 3).

## Limits poll parity

The limits poll (`drwil-limite`) is read by the hook under every tool, with
the same refusals as under Claude Code. There is no merge poll: the automatic
merge is the default behaviour, a legacy `drwil-merge` answer is neither
refused nor read. Each question carries the limit's category, alone on its
line (`Category: <blocking | related | peripheral> — <fact>`): in the
question's text, or in the field's `description` under Copilot CLI; without
it, the poll is refused.
Fictitious events and installed hook commands only, **no real interactive trial**.

| Tool | How the poll is asked | Read by |
|---|---|---|
| Claude Code | `AskUserQuestion`, header `drwil-limite` | the poll hook of its settings (the .claude folder) |
| Copilot CLI | `ask_user` with `message` starting with the header and `requestedSchema` (one field per limit, named by its intent path) | the same Claude Code settings hook, which Copilot CLI reads; its native entry stays the attestation's |
| Gemini CLI | `ask_user`, `type: "choice"` questions with the header | native `BeforeTool` / `AfterTool` entry |
| Codex | `request_user_input`, questions with an `id` and the header | native `PreToolUse` / `PostToolUse` entry |
| Cursor | `cursor/ask_question` in the dedicated `drwil cursor-acp` client, one question per poll, the header in `title` | the client, not the usual Cursor chat |

A Copilot CLI session that asks with the legacy `question` / `choices` form
carries no header: the poll is not read, ask again with `message` and
`requestedSchema`.

## Instructions reach every tool

An instruction or mechanism the kit delivers reaches each chosen tool by the
file every tool reads (`AGENTS.md`) or by its native file; otherwise its gap is
declared here. The entry files that only point to `AGENTS.md` (Copilot CLI's
instructions file and Cursor's always-applied rule) also
repeat the bounded wait of long commands (`.githooks/wait-command.mjs`, never a
`while pgrep` loop), so that a tool that does not follow the pointer still reads
it. Claude Code and Gemini CLI import `AGENTS.md`; Codex reads it natively.
Declared gap: no subagent file of the kit exists for Copilot CLI, Gemini CLI,
Codex or Cursor, the `AGENTS.md` line is their only instruction. That a tool
obeys the instruction is "not tested": no trial has measured it. A new
mechanism is added to the parity test's list of mechanisms in the
workstream that creates it.

Declared gap: chat attestation has Claude Code, Copilot CLI, Gemini CLI and Codex adapters (Copilot CLI's through Claude Code's socle),
and a dedicated Cursor ACP client, with local fictitious tests; Claude Code has
one real interactive trial (2026-11-07), the four others no real interactive trial. Cursor requires the extra human client, not the usual chat.
The "Human attestation parity" table records each unverified real channel;
shared instructions or shared hook scripts do not prove interactive parity.
