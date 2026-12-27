---
name: review-before-closing
description: Reread the workstream's own diff against the acceptance criteria of its brief, at the end of BUILD, and give at most 10 findings (probable bug, uncovered criterion, risk), each with a severity and a real piece of evidence. Advisory, it changes nothing while reviewing and never blocks the closing. Use at the end of BUILD, before the limits poll and VERIFY, or when the human asks for a review of the workstream.
---

# Review before closing

`drwil verify` says whether the work complies with the contracts, not whether it is right. This
review asks what it does not. It is **advisory**: no finding, not even a `BLOCKER`, stops the
closing or the merge.

**When**: once, at the end of BUILD (the last [IA] lot committed), before the limits poll and before
VERIFY: a fix made after `drwil verify` would make its evidence stale. Do it yourself, in this session:
no subagent.

## 1. Review, without changing anything

1. Read the active brief (`node .githooks/state.mjs` names it): criteria, out of scope, constraints.
2. Read the workstream's diff only, from the merge base:
   `git diff --stat --merge-base origin/<main branch>` (no remote: the local main branch), then the
   files, code and tests first; `git status --short` shows the new files not committed yet. Skip
   generated files and copies of a file already read. A defect that was there before the workstream is
   not a finding.
3. Look for a probable bug, a criterion that nothing in the diff covers, a risk (security, data loss,
   behaviour changed for existing users).
4. Answer these two questions, even when the answer is no:
   - **Proof**: can a test of the workstream pass while the expected behaviour is wrong? Read what it
     asserts, and whether the contract a criterion cites really tests that criterion.
   - **Bias**: was a criterion read too broadly, or the scope reduced without saying so?

## 2. Give the findings

At most **10**, most serious first, one line each: `SEVERITY — file:line or evidence — what is wrong, and when it shows`.

- `BLOCKER`: a criterion is not met, or users would be harmed (data, security, broken use).
- `MAJOR`: probable bug, or a criterion only partly covered.
- `MINOR`: real defect, small effect.
- `OBSERVATION`: a risk or a weakness, no defect.

The evidence is real: a line you read, the output of a command you ran. Without it, write a
**question**, with the severity it would have if confirmed, never an established defect. No
finding: say so, never invent one.

## 3. Follow up each finding

- **Within the scope**: fix it on the spot, then run the check it touches again.
- **Outside the scope**: it is a limit, put to the human by the `drwil-limite` poll with its category
  (blocking, related or peripheral) and the fact behind it. Only their answer « Record as intent »
  makes it an intent brief: never write one alone. In a subagent, stop with the list; the main session asks.
- **A class of errors** that a check could detect repeatedly: propose a contract intent
  (`docs/intentions/`) through that same poll, never a contract written straight away. An isolated defect
  or a preference is not one.
- **Set aside**: give the reason.

Keep the findings and their outcome (fixed, recorded as intent, set aside with its reason) in the
brief's « Hand-off » (« Reprise ») section, then sum them up in the workstream's journal entry before
running `node .githooks/close.mjs`, which deletes the brief. No finding: the entry says so.
