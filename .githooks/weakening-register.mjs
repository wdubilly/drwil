// Local register of what passed without the human (QUA-365, QUA-367): the reviewer's verdicts and the limits settled alone. A file
// outside git, that an agent with a shell could write itself: a help, never a proof of identity. The barrier is the mechanical check,
// replayed in CI (weakening-branch.mjs).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const REGISTER = ".drwil/evidence/accords.json";
/** The reviewer subagent: without it, nothing passes without the human and the polls stay. */
export const REVIEWER = ".claude/agents/drwil-reviewer.md";

export const hasReviewer = (root) => existsSync(join(root, REVIEWER));

/** The entries; none without a file, an unreadable one throws (never read as empty, never overwritten). */
export function readRegister(root) {
  const file = join(root, REGISTER);
  if (!existsSync(file)) return [];
  const entries = JSON.parse(readFileSync(file, "utf8"));
  if (!Array.isArray(entries)) throw new Error(`${REGISTER} : JSON array expected`);
  return entries;
}

/** Adds `entry`; a limit replaces the earlier one of the same intent path. */
export function addEntry(root, entry) {
  const kept = readRegister(root).filter((e) => !(entry.kind === "limit" && e.kind === "limit" && e.intent === entry.intent));
  mkdirSync(dirname(join(root, REGISTER)), { recursive: true });
  writeFileSync(join(root, REGISTER), `${JSON.stringify([...kept, entry], null, 2)}\n`);
}

/** What passed without the human for `brief`: `{ accords, limits }`, in the order given. */
export function settledAlone(root, brief) {
  const own = readRegister(root).filter((e) => e.brief === brief);
  return { accords: own.filter((e) => e.verdict === "agree"), limits: own.filter((e) => e.kind === "limit") };
}
