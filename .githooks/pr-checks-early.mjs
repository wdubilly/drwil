// Lève, ou non, le doute d'un vert à contrôles sautés (QUA-100), pour la lecture d'une PR par `gh`
// (.githooks/merge-auto-forge.mjs). Une CI peut sauter des jobs jusque dans le run de la PR : leur seule présence
// ne dit donc pas que ce run manque. Le statut des contrôles ne porte pas l'événement de leur run : il se lit dans la
// liste des runs du commit de tête.
const PR_EVENTS = new Set(["pull_request", "pull_request_target"]);
const runOf = (c) => /\/actions\/runs\/(\d+)\//.exec(c.detailsUrl ?? "")?.[1];
const keyOf = (c) => `${c.workflowName ?? ""}\n${c.name ?? c.context}`;

/**
 * True only if every skipped check without a run of the same name also stands, skipped, in a finished pull request
 * run of the same workflow: a skipped push run seen before the PR's own run never does. `checks` is `statusCheckRollup`
 * as read, `isSkipped(check)` its bucket. Unreadable or unexpected runs: false, the grace period is waited (QUA-013).
 */
export function settledByPrRun(checks, head, gh, isSkipped) {
  const ran = new Set(checks.filter((c) => !isSkipped(c)).map((c) => c.name ?? c.context));
  const orphans = checks.filter((c) => isSkipped(c) && !ran.has(c.name ?? c.context));
  const runs = gh(["run", "list", "--commit", head, "--json", "databaseId,event,status", "--limit", "100"]);
  if (!Array.isArray(runs)) return false;
  const done = new Set(runs.filter((r) => PR_EVENTS.has(r.event) && r.status === "completed").map((r) => String(r.databaseId)));
  const settled = new Set(orphans.filter((c) => done.has(runOf(c))).map(keyOf));
  return orphans.every((c) => settled.has(keyOf(c)));
}
