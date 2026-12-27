// The widening of a workstream, counted at its closing (QUA-360): the paths added to the brief's `scope` block between
// its start (its version at the branch's merge base with the main branch) and the closing, and each limit put to the
// human (QUA-253) with its category and answer. It only informs: no threshold, never a refusal. A count that cannot be
// measured says why, never zero by default (QUA-013).
import { texts } from "./close-texts.mjs";
import { git, reference } from "./scope-gate-merge.mjs";
import { readBlock } from "./scope.mjs";
import { readState } from "./state-validate.mjs";

/** The widening's line of a journal entry, its wrapped continuation lines included. */
const LINE = /^- \*\*(?:Élargissement du périmètre|Scope widening)\*\*.*(?:\n[ \t]+\S.*)*/m;

/** Every path a scope block names, too broad patterns included; null when the block is missing or malformed. */
function scopePaths(text) {
  const { patterns, problems } = readBlock(text);
  if (problems.some((p) => p.kind !== "broad")) return null;
  const all = new Set([...patterns, ...problems.map((p) => p.pattern)]);
  return all.size ? all : null;
}

/** `{ added }`, the paths added to the scope block of `brief` (`text`: as it closes), or `{ reason }`, why it is not measured. */
export function scopeWidening(root, brief, text, env = process.env) {
  const T = texts(root).notMeasured;
  if (!text) return { reason: T.noBrief };
  const base = reference(root, env);
  if (!base) return { reason: T.noBase };
  // On the main branch itself, or with everything already merged, HEAD's brief is no longer the one of the start.
  if (git(root, ["rev-parse", "HEAD"]).trim() === base) return { reason: T.noCommit };
  const before = git(root, ["show", `${base}:./${brief}`]);
  if (before === null) return { reason: T.absent(base.slice(0, 10)) };
  const [old, now] = [scopePaths(before), scopePaths(text)];
  if (!old || !now) return { reason: old ? T.blockNow : T.blockStart };
  return { added: [...now].filter((p) => !old.has(p)) };
}

/** The limits recorded in the state for `brief`; null when the state is invalid or follows another brief. */
function recordedLimits(root, brief) {
  const { state, problems } = readState(root);
  return problems.length || state.active_brief !== brief ? null : (state.limits ?? []);
}

/**
 * `{ line, notice, written, measured }`: the journal's line, what `--check` announces, what the closing says it wrote.
 * Nothing is announced once the brief is gone: an earlier closing already counted.
 */
export function wideningReport(root, brief, text, { env } = {}) {
  const T = texts(root);
  const count = scopeWidening(root, brief, text, env);
  const limits = recordedLimits(root, brief);
  const said = T.widening(count, limits);
  const line = T.journalWidening(said);
  return text ? { line, notice: T.wideningNotice(said), written: T.wideningWritten(count, limits), measured: true } : { line };
}

/**
 * The journal `entry` with its widening line: rewritten where it stands (workstream reopened), else added under the
 * heading, since the entry ends on its proof and its admissions (QUA-228, QUA-313). Without the brief, already deleted by
 * an earlier closing, a line already written keeps its measure.
 */
export function withWidening(entry, { line, measured }) {
  if (LINE.test(entry)) return measured ? entry.replace(LINE, () => line) : entry;
  const [heading, ...rest] = entry.split("\n");
  const body = rest.join("\n").replace(/^\n+/, "");
  return `${heading}\n\n${line}\n${body && !body.startsWith("- ") ? "\n" : ""}${body}`;
}
