// CI files of the weakening check (QUA-364), GitHub and GitLab, read by indentation without a YAML parser (the kit has no dependency):
// every line is known by the lines that hold it. A line removed or changed is named, as is an addition that makes a job or a step that
// was there optional; any other change is to be judged, comments excepted. A form not understood shows as a line removed: named.

// Keys that decide whether an existing job or step runs, or whether its failure counts.
const OPTIONAL = new Set(
  (
    "if continue-on-error allow_failure when rules only except needs paths paths-ignore branches branches-ignore tags-ignore types " +
    "changes exists exclude timeout-minutes timeout shell defaults default workflow extends"
  ).split(" "),
);
const SEP = "\u0000";
const DASHES = /^(?:-\s+)+/;
const SCALAR = /(?:^-|:)\s+[|>][-+0-9]*$/;

const keyOf = (line) => /^(?:-\s+)*["']?([\w-]+)["']?\s*:(?:\s|$)/.exec(line)?.[1] ?? null;
const clean = (line) =>
  line
    .replace(DASHES, "")
    .replace(/^name:\s*/, "")
    .replace(/:$/, "");

/** The lines of a CI file: `{ chain (the lines holding it, then itself), path, parent, scalar }`; a pinned action loses its version. */
function entries(text) {
  const out = [];
  const stack = [];
  let block = null; // { indent, chain } of the block scalar being read
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim().replace(/^((?:-\s+)?uses:\s*[^@\s]+)@.*$/, "$1@*");
    if (!line) continue;
    const indent = raw.search(/\S/);
    if (block && indent <= block.indent) block = null;
    if (!block && line.startsWith("#")) continue;
    // A list may sit at the indentation of its key: its items still belong to it.
    const level = !block && line.startsWith("- ") ? indent + 0.5 : indent;
    while (!block && stack.length && stack.at(-1).level >= level) stack.pop();
    const holders = block ? block.chain : stack.map((s) => s.line);
    const chain = [...holders, line];
    out.push({ chain, path: chain.join(SEP), parent: holders.join(SEP), scalar: block !== null });
    if (block) continue;
    stack.push({ level, line });
    const nested = /^-\s+[|>]/.test(line) ? 0 : (DASHES.exec(line)?.[0].length ?? 0);
    if (SCALAR.test(line)) block = { indent: indent + nested, chain };
  }
  return out;
}

/** « job / step : line », as a human looks for it. */
function place(chain) {
  const at = chain.indexOf("steps:");
  const holders = chain[0] === "jobs:" ? [chain[1], at > 0 ? chain[at + 1] : undefined] : [chain[0]];
  const known = holders.filter((l) => l !== undefined);
  const label = known.map(clean).join(" / ");
  const last = chain.at(-1);
  return last === known.at(-1) ? label : `${label} : ${last.replace(DASHES, "")}`;
}

/** The entries of `from` that `other` does not have, counted. */
function minus(from, other) {
  const left = new Map();
  for (const e of other) left.set(e.path, (left.get(e.path) ?? 0) + 1);
  return from.filter((e) => {
    const n = left.get(e.path) ?? 0;
    left.set(e.path, n - 1);
    return n <= 0;
  });
}

/** Kind of an addition inside something that was there already, or null when it only completes it. */
function addition(e, known) {
  const line = e.chain.at(-1);
  const item = line.startsWith("- ");
  const key = keyOf(line);
  // At the root, any name may be a job's (GitLab allows spaces).
  if (e.scalar || (!item && key === null && e.parent !== "")) return "ciCommand";
  if (OPTIONAL.has(keyOf(e.chain.at(-2) ?? "")) || (!item && OPTIONAL.has(key))) return "ciOptional";
  const listed = e.chain.some((l) => l.startsWith("- "));
  return !listed && known.has(`${e.parent}${SEP}${key}`) ? "ciDouble" : null;
}

/** Findings `{ weak, kind, file, detail }` of the CI file `file`; `before` or `after` null when it does not exist. */
export function ciFindings(file, before, after) {
  const weak = (kind, detail = "") => ({ weak: true, kind, file, detail });
  const judge = { weak: false, kind: "ciChanged", file, detail: "" };
  if (after === null) return [weak("ciGone")];
  if (before === null) return [judge];
  const [old, next] = [entries(before), entries(after)];
  const removed = minus(old, next);
  const gone = new Set(removed.map((e) => e.path));
  const there = new Set(["", ...old.map((e) => e.path)]);
  const known = new Set(old.filter((e) => !gone.has(e.path)).map((e) => `${e.parent}${SEP}${keyOf(e.chain.at(-1))}`));
  const out = removed.filter((e) => !gone.has(e.parent)).map((e) => weak("ciRemoved", place(e.chain)));
  for (const e of minus(next, old)) {
    const kind = there.has(e.parent) ? addition(e, known) : null;
    if (kind) out.push(weak(kind, place(e.chain)));
  }
  if (!removed.length) {
    let i = 0;
    for (const e of next) if (e.path === old[i]?.path) i++;
    if (i < old.length) out.push(weak("ciOrder"));
  }
  // The versions of the actions left out above count here; comments alone do not.
  const plain = (text) =>
    text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("#"))
      .join("\n");
  return plain(before) === plain(after) && !out.length ? [] : [...out, judge];
}
