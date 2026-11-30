// La lecture de la PR par le suivi (QUA-100) : une lecture manquée réessayée et sa cause affichée (`patient`,
// `traced`) ; et lève, ou non, le doute d'un vert à contrôles sautés (QUA-100), pour la lecture d'une PR par `gh`
// (.githooks/merge-auto-forge.mjs). Une CI peut sauter des jobs jusque dans le run de la PR : leur seule présence
// ne dit donc pas que ce run manque. Le statut des contrôles ne porte pas l'événement de leur run : il se lit dans la
// liste des runs du commit de tête.
import { spawnSync } from "node:child_process";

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

/**
 * Wraps `read` (one look at the PR): once the PR has been read, a missed read is tried again, and only `tries` misses
 * in a row, or the time limit, give "not-run". A first read that fails stops at once: nothing says `gh` works.
 */
export function patient(read, { wait, now, end, interval, tries = 3 }) {
  let seen = false;
  return async () => {
    let s = read();
    for (let missed = 1; s.state === "not-run" && seen && missed < tries && now() < end; missed++) {
      await wait(interval);
      s = read();
    }
    seen ||= s.state !== "not-run";
    return s;
  };
}

/** `run` of `ghJson` that shows why a forge call failed (last line of its error): the answer itself is unchanged. */
export function traced(log, run = spawnSync) {
  return (tool, args, options) => {
    const r = run(tool, args, options);
    if (r.status !== 0) {
      const cause = (r.error?.message ?? r.stderr ?? "").trim().split("\n").at(-1);
      log(`[pr-watch] ${tool} en échec : ${cause || `code ${r.status}`}`);
    }
    return r;
  };
}
