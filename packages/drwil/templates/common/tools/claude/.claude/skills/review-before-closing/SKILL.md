---
name: review-before-closing
description: Reread the workstream's own diff against the acceptance criteria of its brief, at the end of BUILD, and give at most 10 findings per pass (probable bug, uncovered criterion, risk, optimisation, performance, security, documentation), each with a severity and a real piece of evidence; then fix those within the scope and review the corrected diff again, three passes at most. Binding for the agent, never blocking the closing. Use at the end of BUILD, before the limits poll and VERIFY, or when the human asks for a review of the workstream.
---

Recipe: `docs/recipes/review-before-closing.md`, the single source of this review (what to look for,
severities, evidence, fixes, passes). Read `docs/recipes/review-before-closing.md` in full, then follow it
step by step, from the first pass to the summary for the journal entry; never review from the description
above alone.
