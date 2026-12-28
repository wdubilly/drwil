# Recipe: add an end-to-end test without duplicating one

Goal: every critical path is covered (`catalog:QUA-020`) by as few slow
tests as possible. An end-to-end test is slow, and one that half repeats
another slows down every CI run: look before you write.

1. **Say the path in one line**: where it starts, what the user does, the
   result that must be seen, the rule it proves (contract ID, if any).
2. **List the existing paths**, before writing anything: the runner's own
   list (`npx playwright test --list`, `npx vitest list`…), then read the
   steps and the assertions of the closest tests, not only their names.
3. **Choose**, and say which and why in the brief (or in the pull request):

   | What exists | What to do |
   |---|---|
   | The same path, one check missing | Complete the existing test |
   | The same start, another goal | A new test, the shared setup reused (helper, fixture, saved session) |
   | Nothing close | A new test |
   | A limit case of a business rule | A unit or integration test: faster, and closer to the rule |

4. **Write it** against the result the user sees, then see it fail once for
   the right reason: a test that never failed proves nothing.
5. **Run the checks**: `node .githooks/run-checks.mjs`.

What is not a duplicate:

- going through the same pages: almost every path signs in first;
- running the same lines: code coverage says a line ran, not that a rule
  was checked. Two tests may run the same code and protect two rules.

What is not done:

- one giant test that checks everything: its first failure hides the
  others. Complete a test only while it keeps a single goal;
- losing a check when two tests are merged: every assertion, and every
  contract ID a test carries, is found again in the one that stays;
- removing or weakening an existing test to make room for the new one
  (QUA-019, no bypassing a check).
