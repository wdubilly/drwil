// Checks, thresholds and settings of the weakening check (QUA-364): `.drwil/ia-first.json`, package.json scripts, caps, coverage
// thresholds of the tools' files. A change is clean only when it is known to demand as much or more; otherwise it is named.

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const list = (v) => (Array.isArray(v) ? v : []);
const show = (v) => (v === undefined ? "" : typeof v === "string" ? v : JSON.stringify(v));

/** The JSON object of `text`; throws on anything else. */
export function readObject(text) {
  const value = JSON.parse(text);
  if (value === null || typeof value !== "object" || Array.isArray(value)) throw new Error("JSON object expected");
  return value;
}

// Only these options are known minimums; the direction of any other number is unknown.
const MIN_OPTION = /(--(?:lines|branches|functions|statements|cov-fail-under|fail-under)[= ])(\d+(?:\.\d+)?)/g;
const CONTRACT_TESTS = /^node \.githooks\/contract-tests\.mjs [A-Z][A-Z0-9]*-\d+ [\w./ -]+$/;

/** What a command loses: null (nothing), "threshold" (a minimum lowered) or "command" (changed, in doubt). */
export function commandChange(before, after) {
  if (before === after) return null;
  if (typeof before !== "string" || typeof after !== "string") return "command";
  const shape = (s) => s.replace(MIN_OPTION, "$1#");
  const values = (s) => [...s.matchAll(MIN_OPTION)].map((m) => Number(m[2]));
  if (shape(before) === shape(after)) {
    const now = values(after);
    return values(before).every((n, i) => now[i] >= n) ? null : "threshold";
  }
  // The same contract played on more test files demands more.
  if (!CONTRACT_TESTS.test(before) || !CONTRACT_TESTS.test(after)) return "command";
  const [old, next] = [before.split(" "), after.split(" ")];
  const added = next.filter((t) => !old.includes(t));
  return old.every((t) => next.includes(t)) && added.every((t) => /^[\w./-]+\.test\.\w+$/.test(t)) ? null : "command";
}

/** True unless every file `before` covers is surely covered by `after` (`matchPaths`: the last pattern that matches decides). */
export function pathsReduced(before, after) {
  if (after === undefined) return false;
  if (!Array.isArray(before) || !Array.isArray(after)) return true;
  const excludes = (p) => String(p).startsWith("!");
  if (!after.some(excludes)) return !before.filter((p) => !excludes(p)).every((p) => after.includes(p));
  // An added pattern or a dropped exclusion only widens, wherever it is; all the rest must keep its order.
  return !same(
    before.filter((p) => !excludes(p) || after.includes(p)),
    after.filter((p) => excludes(p) || before.includes(p)),
  );
}

const key = (c) => String(c?.id ?? c?.name ?? c?.run);
const NEUTRAL = new Set(["id", "name", "needsBuild", "shards", "parallel", "paths", "run"]);

/** True if the field `name` of a check demands less in `a` than in `b`, or may. */
function fieldWeaker(name, b, a) {
  if (same(a, b)) return false;
  if (name === "degradable") return a === true;
  if (name === "ciJob") return b !== undefined;
  if (name === "runAt") return a !== undefined && !(Array.isArray(b) && b.every((v) => list(a).includes(v)));
  return true;
}

function checkFindings(before, after, weak) {
  const out = [];
  const next = list(after.checks);
  for (const b of list(before.checks)) {
    const id = key(b);
    const [a, ...more] = next.filter((c) => key(c) === id);
    if (!a) {
      out.push(weak("checkGone", id));
      continue;
    }
    if (more.length) out.push(weak("checkDouble", id));
    if (pathsReduced(b.paths, a.paths)) out.push(weak("checkPaths", id));
    const command = commandChange(b.run, a.run);
    if (command) out.push(weak(command === "threshold" ? "threshold" : "checkCommand", id));
    for (const name of new Set([...Object.keys(b), ...Object.keys(a)]))
      if (!NEUTRAL.has(name) && fieldWeaker(name, b[name], a[name])) out.push(weak("checkField", `${id} (${name})`));
  }
  return out;
}

// Settings whose values are ordered, the weakest first, and the value read when the key is missing.
const LEVELS = ["off", "warning", "blocking"];
const ORDERED = {
  scopeGate: [LEVELS, "warning"],
  scopeReminder: [LEVELS, "warning"],
  newRequirements: [LEVELS, "warning"],
  transitions: [["agent", "human"], "human"],
  mode: [["minimal", "full"], "full"],
};
// Lists of what is watched: one more entry demands more. Settings that no guard reads.
const WATCHED = new Set([
  "layers",
  "contractPrefixes",
  "businessPrefixes",
  "codePrefixes",
  "layerPrefixes",
  "extraCodeFiles",
  "extraCodeGlobs",
  "ciFiles",
]);
const FREE = new Set(["checks", "projectName", "projectShort", "lang", "docLang", "format", "worktreeInstall", "maxParallel"]);

function settingWeaker(name, b, a) {
  if (same(a, b) || FREE.has(name)) return false;
  if (Object.hasOwn(ORDERED, name)) {
    const [order, missing] = ORDERED[name];
    return order.indexOf(a ?? missing) < order.indexOf(b ?? missing) || !order.includes(a ?? missing);
  }
  return !(WATCHED.has(name) && list(b).every((v) => list(a).includes(v)));
}

/** Caps `{ file: lines }` raised or added: each file may grow more than before. */
export function capFindings(file, before, after) {
  return Object.entries(after)
    .filter(([f, n]) => !(n <= before[f]))
    .map(([f, n]) => ({ weak: true, kind: "cap", file, detail: `${f} (${show(before[f])} → ${show(n)})` }));
}

/** Findings of the kit's configuration, both sides already parsed. */
export function configFindings(before, after, file = ".drwil/ia-first.json") {
  const weak = (kind, detail) => ({ weak: true, kind, file, detail });
  const out = checkFindings(before, after, weak);
  for (const name of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const [b, a] = [before[name], after[name]];
    if (name === "kitSizeLegacy") out.push(...capFindings(file, b ?? {}, a ?? {}));
    else if (settingWeaker(name, b, a)) out.push(weak("setting", `${name} (${show(b)} → ${show(a)})`));
  }
  return out;
}

/** Findings of a package.json, both sides already parsed: its scripts are what the checks and the CI launch. */
export function packageFindings(file, before, after) {
  const out = [];
  for (const [name, run] of Object.entries(before.scripts ?? {})) {
    const now = after.scripts?.[name];
    const change = commandChange(run, now);
    const kind = now === undefined ? "scriptGone" : change === "threshold" ? "threshold" : "scriptChanged";
    if (change) out.push({ weak: true, kind, file, detail: name });
  }
  const rest = ({ version: _v, scripts: _s, ...others }) => others;
  if (!same(rest(before), rest(after))) out.push({ weak: false, kind: "ruleChanged", file, detail: "" });
  return out;
}

const THRESHOLD =
  /\b(lines|branches|functions|statements|fail_under|fail-under|cov-fail-under|threshold|target)\b["']?\s*[:=]\s*["']?(\d+(?:\.\d+)?)/g;

/** Coverage thresholds lowered or removed in the text of a tool's configuration. */
export function thresholdFindings(file, before, after) {
  const read = (text) => {
    const map = new Map();
    for (const [, name, n] of text.matchAll(THRESHOLD))
      map.set(
        name,
        [...(map.get(name) ?? []), Number(n)].sort((x, y) => x - y),
      );
    return map;
  };
  const now = read(after);
  return [...read(before)]
    .filter(([name, values]) => values.some((n, i) => !(now.get(name)?.[i] >= n)))
    .map(([name, values]) => ({ weak: true, kind: "threshold", file, detail: `${name} (${values} → ${now.get(name) ?? ""})` }));
}
