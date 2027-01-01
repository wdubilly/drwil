# Recipe: review before closing

`drwil verify` says whether the work complies with the contracts, not whether it is right. This
review asks what it does not. It is **binding for you, never blocking**: you fix what it finds within
the scope, but no finding, not even a `BLOCKER`, stops the closing or the merge.

**When**: at the end of BUILD (the last [IA] lot committed), before the limits poll and before VERIFY:
a fix made after `drwil verify` would make its evidence stale. Do it yourself, in this session: no subagent.

## 1. Review, without changing anything

1. Read the active brief (`node .githooks/state.mjs` names it): criteria, out of scope, constraints.
2. Read the workstream's diff only, from the merge base:
   `git diff --stat --merge-base origin/<main branch>` (no remote: the local main branch), then the
   files, code and tests first; `git status --short` shows the new files not committed yet. Skip
   generated files and copies of a file already read. A defect that was there before the workstream is
   not a finding.
3. Look, in that diff, for:
   - **Bug**: a probable one, or behaviour changed for existing users.
   - **Criterion**: one that nothing in the diff covers.
   - **Optimisation**: useless or duplicated code, or a clearly simpler way to do the same thing.
   - **Performance**: needless work, repeated reads or calls, a cost that grows with the data.
   - **Security**: unchecked input, exposed secret or personal data, rights too wide, data loss.
   - **Documentation**: false, missing or outdated for what the diff changes.
4. Answer these two questions, even when the answer is no:
   - **Proof**: can a test of the workstream pass while the expected behaviour is wrong? Read what it
     asserts, and whether the contract a criterion cites really tests that criterion.
   - **Bias**: was a criterion read too broadly, or the scope reduced without saying so?
5. **Changed path**: when the workstream changed what a user goes through, every end-to-end test it goes
   through has its decision and reason in the brief, and the diff follows them
   (`docs/recipes/add-an-e2e-test.md`). A test left out, or removed without the human's yes, is a finding.

## 2. Give the findings

At most **10** per pass, most serious first, one line each: `SEVERITY — file:line or evidence — what is wrong, and when it shows`.

- `BLOCKER`: a criterion is not met, or users would be harmed (data, security, broken use).
- `MAJOR`: probable bug, or a criterion only partly covered.
- `MINOR`: real defect, small effect.
- `OBSERVATION`: a risk or a weakness, no defect.

The evidence is real: a line you read, the output of a command you ran. Without it, write a
**question**, with the severity it would have if confirmed, never an established defect; then look for
the answer. No finding: say so, never invent one.

## 3. Fix, then review again

- **Within the scope**: fix every established finding yourself, whatever its severity, without asking
  the human, then run the check it touches again.
- **Set aside** only a finding that is false, or whose fix would do harm, with a reason based on a
  fact, never to save time.
- **Outside the scope**: it is a limit, put to the human by the `drwil-limite` poll with its category
  (blocking, related or peripheral) and the fact behind it (its form under each tool: section 6 of
  `docs/ia-first.md`, « Limits poll parity »). Only their answer « Record as intent »
  makes it an intent brief: never write one alone. In a subagent, stop with the list; the main session asks.
  With the reviewer installed (`.claude/agents/drwil-reviewer.md` (if present)), the human is asked only
  about what is weakened, disagreed on or in doubt: a peripheral limit is recorded without a question, a
  blocking or related one is handled here when `node .githooks/weakening.mjs` names no weakening, except one
  whose exact bullet the human accepted, and the reviewer agrees on the exact diff (section 8 of the rules, « Agreement without the human »). That
  agreement falls with the next changed byte, the brief's included: ask for it after the last fix.
- **A class of errors** that a check could detect repeatedly: propose a contract intent
  (`docs/intentions/`) in that same way, never a contract written straight away. An isolated defect
  or a preference is not one.

After fixing, review the corrected diff again (sections 1 and 2), until a pass finds nothing new to
fix, **three passes at most**. What is left after the third pass is said in the journal entry, with the
fixes no pass has reviewed. Commit the fixes once, after the last pass and before VERIFY.

Keep each pass's findings and their outcome (fixed, recorded as intent, set aside with its reason) in
the brief's « Hand-off » (« Reprise ») section, then sum them up in the workstream's journal entry before
running `node .githooks/close.mjs`, which deletes the brief. No finding: the entry says so.
