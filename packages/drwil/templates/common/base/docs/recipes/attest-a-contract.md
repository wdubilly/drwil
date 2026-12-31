# Recipe: attest a contract

Goal: get the human's judgment on a `MANUAL` contract (verdict
`GOVERNANCE: MANUAL REVIEW REQUIRED`) without the agent ever attesting its
own work. First the attestation poll in the chat; the terminal as fallback.

When: before the release at the latest. A verdict marked `(to attest before
the release)` does not hold the closing of a workstream; it never means the
contract is proven. `npx drwil due` lists every attestation due, computed from
the registry without running a check (exit 0: none, 1: some, 2: list not
established). An attestation is a versioned file: commit it, otherwise no
other clone, session or CI sees it.

## 1. The attestation poll in the chat (first)

1. Read the contract (`node .githooks/glossary.mjs --contract <ID>`) and do
   what its **Manual** field asks you to try.
2. Prepare the poll, which records nothing:
   `npx drwil attest-poll <ID> --tried "What I tried"` (add `--renew` only
   for an intentional renewal of a still valid attestation). It prints the
   poll as JSON: rule, automated results, human criterion, your trial and
   the covered paths. Several contracts to attest (Claude Code, 4 at most):
   `npx drwil attest-poll <ID1> <ID2> … --tried "What I tried"` prepares a
   single multiple-choice poll, one option per contract.
3. Ask it through your tool's poll, passing the JSON **unchanged**: no
   answer filled in, no default, no recommended choice, no extra field or
   question. The hook refuses an altered poll before it is shown.
4. Only the human answers **Attest** or **Decline** (several contracts: the
   human ticks each contract they attest; an unticked one is declined; to
   decide later, they close the poll without answering).
   Declining opens an intent that holds the release (section 3).
   The hook reads the answer in the tool's own result, reruns the contract's
   checks and writes one attestation per attested contract, each bound to its
   own proof; a contract whose proof changed during the question is refused
   alone, the others are kept. You never answer, never call the hook, never
   write in `.drwil/evidence/attestations/` (if present): the hooks refuse it
   where the tool has one (`docs/ia-first/6-limits-and-tool-compatibility.md`).
5. Run `npx drwil verify --agent` again. Declined, unanswered, expired
   (one hour) or refused: prepare a new poll, never reuse the old JSON.

Per tool (the hooks must be installed by `drwil init --tools …` and enabled
in a trusted workspace):

| Tool | Preparation | Poll asked with |
|---|---|---|
| Claude Code | `npx drwil attest-poll <ID> --tried "…"` | `AskUserQuestion`, the JSON as its input |
| Copilot CLI | `… --tool copilot` (one contract per poll) | `ask_user`, the JSON as its input |
| Gemini CLI | `… --tool gemini` | `ask_user`, the JSON as its input |
| Codex | `… --tool codex` | `request_user_input`, the JSON as its input (hooks reviewed in `/hooks`; never add the option Codex recommends by default) |
| Cursor | `… --tool cursor` | its native question, inside the dedicated client the human opens with `npx drwil cursor-acp` |

Which channels had a real trial, and which only fictitious tests: the
compatibility matrix, "Human attestation parity" in
`docs/ia-first/6-limits-and-tool-compatibility.md`. Their details and
prerequisites: `docs/recipes/adopt-the-kit.md`, "Human attestation in the
conversation".

A subagent does not ask the poll: it stops with the contract ID and the
`attest-poll` command to prepare; the main session asks it.

## 2. The terminal (fallback)

No poll in the tool, hooks unavailable, or the human prefers it: give the
human `npx drwil attest <ID>`, to run in **their own** interactive terminal
(several contracts: `npx drwil attest <ID1> <ID2> …`). It reruns the checks,
shows each contract in turn and asks them to type its ID; a declined contract
does not stop the next ones. Never run it yourself, never accept an answer
typed in the chat instead.

## 3. Before the release: every attestation due

`.githooks/create-release.mjs` (if present) and the release gesture refuse, and
publish nothing, while an attestation is due, while the list cannot be
established, or when `drwil verify` does not pass once nothing is due (a check
failed, or has no result here). The refusal names the contracts and prints the
polls to prepare: four contracts at most each with Claude Code, one per poll
elsewhere (`--tool`). drwil must be installed in the
project (`node_modules/drwil`).

1. Try what each contract asks, ask the polls (section 1), then commit the
   attestations; those given just before the release gesture travel in its
   version commit.
2. The human refuses one at the poll: the hook opens an intent (field
   **Refused attestation**) that holds the release. Ask why, write the reason in
   it, then commit it alone. Refused in a terminal: run
   `node .githooks/release-attestations.mjs refused <ID> --fact "<their reason>"`.
   Once corrected, remove the intent and propose the attestation again. Never ask again without a correction.

**In CI** (GitHub and GitLab), set `release.attestationsInCi` to `true` in
`.drwil/ia-first.json`: the `checks` job then also refuses a version pull request
(a published package changes version, or a `release/vX.Y.Z` branch) and a version
tag `vX.Y.Z`; never an ordinary pull request, a candidate or `team` mode (on
both sides of the pull request). A
release published by hand from the forge's page meets it on its pull request.
Absent by default, an update never adds it. The CI needs drwil in
`node_modules`: install the dependencies in the `setup` zone of the CI file,
otherwise a version is refused with that cause. It only sees committed
attestations.

Whatever that setting, the same job first **lists the attestations** of a version pull
request or tag: given, renewed or removed since the last version tag, with the
contract in clear, the date, what was to judge and what was tried. Read it in the
summary of the `checks` job on GitHub, in its output on GitLab. It is a display:
it refuses nothing, and says so when the list could not be established.
