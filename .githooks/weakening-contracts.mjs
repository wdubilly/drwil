// Contracts of the weakening check (QUA-364): a contract removed, retired, or proven by less. The text of a rule is not judged
// mechanically: said "to be judged", never counted as clean.
import { readContracts } from "./contracts.mjs";
import { contractsAddedOnly } from "./detour-rules.mjs";

const RANK = { advisory: 0, warning: 1, blocking: 2 };
/** Rank of a severity; an unknown one is below them all. */
const rank = (severity) => RANK[severity] ?? -1;
const missing = (before, after) => (before ?? []).filter((v) => !(after ?? []).includes(v));

/** Kinds and details of what `now` proves less than `old`, the same contract before. */
function lost(old, now) {
  const { id } = old;
  if (old.retired === null && now.retired !== null) return [["contractRetired", id]];
  const out = [];
  const checks = missing(old.checks, now.checks);
  if (checks.length) out.push([!now.checks?.length && now.manual ? "contractManual" : "contractCheck", `${id} (${checks.join(", ")})`]);
  const tests = missing(old.tests, now.tests);
  if (tests.length) out.push(["contractTests", `${id} (${tests.join(", ")})`]);
  const covers = missing(old.covers, now.covers);
  if (covers.length) out.push(["contractCovers", `${id} (${covers.join(", ")})`]);
  if (rank(now.severity) < rank(old.severity)) out.push(["contractSeverity", id]);
  return out;
}

/** Findings `{ weak, kind, file, detail }` of the registry `file`; `before` or `after` null when it does not exist. */
export function contractFindings(file, before, after) {
  const weak = (kind, detail = "") => ({ weak: true, kind, file, detail });
  const judge = (kind, detail = "") => ({ weak: false, kind, file, detail });
  if (after === null) return [weak("registryGone")];
  if (before === null || contractsAddedOnly(before, after)) return [];
  const next = readContracts(after);
  const out = [];
  for (const old of readContracts(before)) {
    const [now, ...more] = next.filter((k) => k.id === old.id);
    if (!now) {
      out.push(weak("contractGone", old.id));
      continue;
    }
    if (more.length) out.push(weak("contractDouble", old.id));
    out.push(...lost(old, now).map(([kind, detail]) => weak(kind, detail)));
    if (now.text !== old.text) out.push(judge("contractText", old.id));
  }
  // Something else moved: the preamble, a heading that is no contract.
  return out.length ? out : [judge("ruleChanged")];
}
