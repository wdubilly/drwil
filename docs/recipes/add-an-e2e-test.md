# Recipe: end-to-end tests: add one without duplicating, revise those of a changed path

Goal: every critical path is covered (`catalog:QUA-020`) by as few slow
tests as possible. An end-to-end test is slow, and one that half repeats
another slows down every CI run: look before you write. A path that changes:
last section.

## Add a test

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

## When a workstream changes a path

At scoping, before any code:

1. **List the end-to-end tests the changed path goes through** (steps 1 and 2
   above). No end-to-end test in the project: say it in one line and go on.
2. **Decide for each one** and write it, with its reason, in the brief
   (« Changed paths and their end-to-end tests »; no brief: the pull request):

   | Decision | When |
   |---|---|
   | Keep | The steps and the result it checks do not change |
   | Adapt | The path stays, its steps or its result change |
   | Complete | The path gains a result this test can check |
   | Remove | Only if the path no longer exists, or if another test, **named**, checks the same thing |

3. **A removal is the human's decision**, never yours: a « Modified contracts »
   bullet names the test file and the reason. They accept it by starting the
   workstream on that brief or, later, by answering the `drwil-accept` poll.

Before closing, the review checks that the diff follows these decisions
(`docs/recipes/review-before-closing.md`); the journal entry sums them up.
