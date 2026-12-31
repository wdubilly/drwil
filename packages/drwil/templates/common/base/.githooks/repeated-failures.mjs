// The same check failing pass after pass (QUA-376): the engine counts each check's verdict here, at commit time as under
// `drwil verify`, for the active brief; at the third failure in a row the check's output and the state tell the agent to stop
// and explain. It detects and says so; no code can stop the agent. A verdict is never changed by the count.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { config } from "./briefs.mjs";
import { TEXTS } from "./state-context-texts.mjs";
import { readState } from "./state-validate.mjs";

const LIMIT = 3;
const FILE = "repeated-failures.json";
const dirOf = (root) => join(root, ".drwil", "evidence");

/** `{ id: { name, count } }` counted for `brief`; empty when nothing was, for another brief, or unreadable. */
function counts(root, brief) {
  try {
    const data = JSON.parse(readFileSync(join(dirOf(root), FILE), "utf8"));
    return data.brief === brief ? data.checks : {};
  } catch {
    return {};
  }
}

/** Counts a verdict: a failure adds one, a success forgets the check. Returns the failures in a row (0 without an active brief). */
export function countResult(root, { id, name }, status) {
  const brief = readState(root).state.active_brief;
  if (!brief) return 0;
  const checks = counts(root, brief);
  const count = status === "ok" ? 0 : (checks[id]?.count ?? 0) + 1;
  if (count === 0 && !checks[id]) return 0;
  if (count) checks[id] = { name, count };
  else delete checks[id];
  try {
    mkdirSync(dirOf(root), { recursive: true });
    writeFileSync(join(dirOf(root), FILE), JSON.stringify({ brief, checks }, null, 2));
  } catch {} // the count is a help: never at the cost of the verdict
  return count;
}

/** The checks that failed at least three times in a row on the active brief: `[{ name, count }]`. */
export function repeatedFailures(root) {
  const brief = readState(root).state.active_brief;
  return brief ? Object.values(counts(root, brief)).filter((c) => c.count >= LIMIT) : [];
}

/** The lines telling the agent to stop, one per such check, in the project's language. */
export function stopLines(root, failures = repeatedFailures(root)) {
  const T = TEXTS[config(root).lang === "en" ? "en" : "fr"];
  return failures.map((f) => T.repeated(f.name, f.count));
}

/** The result of a check that ran, counted; from the third failure in a row, its output ends with the stop line. */
export function counted(root, check, result) {
  const count = countResult(root, check, result.status);
  if (count < LIMIT) return result;
  const [line] = stopLines(root, [{ name: check.name, count }]);
  return { ...result, output: `${(result.output ?? "").replace(/\n$/, "")}\n${line}\n` };
}
