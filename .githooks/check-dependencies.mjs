#!/usr/bin/env node
// Audit of the project's dependencies, proof of SEC-006 (no known vulnerable dependency).
// Usage: node .githooks/check-dependencies.mjs npm:<folder> python:<folder> … — what `npx drwil guarantees` declares.
// - npm: `npm audit` exits with the same code for a flaw and for an unreachable registry: its JSON output is read instead.
// - python: `pip-audit` gives no severity: it is read from the public OSV database by the public id of the flaw, nothing else is
//   sent. A severity that cannot be read counts as high: the doubt never lets a flaw through.
// A high or critical flaw fails; moderate and low are shown. An audit that could not run is never a success (QUA-013): it
// fails, except at commit time outside CI, where it is a warning (an offline commit goes through; the push and the CI judge).
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const LEVELS = ["low", "moderate", "high", "critical"];
const BLOCKING = ["critical", "high", "unknown"];
const SELF = fileURLToPath(import.meta.url);

const TEXTS = {
  fr: {
    title: (kind, folder) => `audit des dépendances (${kind}, ${folder}) :`,
    clean: "aucune faille grave (high) ou critique (critical)",
    flaws: (n, list) => `${n} faille(s) grave(s) (high) ou critique(s) (critical) — ${list}`,
    shown: (list) => `à corriger sans urgence — ${list}`,
    fixed: (v) => `corrigé en ${v}`,
    unknown: "gravité non lue sur api.osv.dev, comptée comme grave",
    unaudited: (list) => `inconnu(s) du registre public, non audité(s) : ${list}`,
    notRun: (why) => `non exécuté : ${why}`,
    usage: "aucune cible lisible, attendu npm:<dossier> ou python:<dossier>",
    noFolder: "dossier absent",
    noTool: (tool, why) => `${tool} introuvable ou non lançable (${why})`,
    install: " — l'installer : `pip install pip-audit`, sur ce poste et dans la CI",
    noLock: "verrou absent — le créer : `npm install --package-lock-only`, puis le commiter",
    noAnswer: (tool, why) => `${tool} n'a rendu aucun résultat (registre injoignable ?) : ${why}`,
    unreadable: "sortie illisible",
    noManifest: "ni requirements*.txt, ni pylock*.toml, ni pyproject.toml : exporter les dépendances dans requirements.txt",
  },
  en: {
    title: (kind, folder) => `dependency audit (${kind}, ${folder}):`,
    clean: "no high or critical flaw",
    flaws: (n, list) => `${n} high or critical flaw(s) — ${list}`,
    shown: (list) => `to fix without urgency — ${list}`,
    fixed: (v) => `fixed in ${v}`,
    unknown: "severity not read on api.osv.dev, counted as high",
    unaudited: (list) => `unknown to the public registry, not audited: ${list}`,
    notRun: (why) => `not run: ${why}`,
    usage: "no readable target, expected npm:<folder> or python:<folder>",
    noFolder: "folder missing",
    noTool: (tool, why) => `${tool} missing or not launchable (${why})`,
    install: " — install it: `pip install pip-audit`, on this machine and in the CI",
    noLock: "lock file missing — create it: `npm install --package-lock-only`, then commit it",
    noAnswer: (tool, why) => `${tool} gave no result (registry unreachable?): ${why}`,
    unreadable: "unreadable output",
    noManifest: "no requirements*.txt, pylock*.toml nor pyproject.toml: export the dependencies to requirements.txt",
  },
};

const parse = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};
const notRun = (message) => ({ status: "not-run", message });

/** Flaws `[{ name, level, fix }]` judged: one blocking flaw fails, the others are shown. */
function judge(flaws, T, counts = "") {
  const named = (list) =>
    list
      .toSorted((a, b) => a.name.localeCompare(b.name))
      .map((f) => `${f.name} (${f.level === "unknown" ? T.unknown : f.level}${f.fix ? `, ${T.fixed(f.fix)}` : ""})`)
      .join(", ");
  const blocking = flaws.filter((f) => BLOCKING.includes(f.level));
  const others = flaws.filter((f) => !BLOCKING.includes(f.level));
  const shown = others.length ? ` ; ${T.shown(named(others))}` : "";
  if (blocking.length) return { status: "fail", message: `${T.flaws(blocking.length, named(blocking))}${shown}${counts}` };
  return { status: "ok", warned: others.length > 0, message: `${T.clean}${shown}${counts}` };
}

/** Result of `npm audit --json`. */
export function readNpm(output, T) {
  const j = parse(output);
  if (!j) return notRun(T.noAnswer("npm audit", T.unreadable));
  const counts = j.metadata?.vulnerabilities;
  if (j.error?.code === "ENOLOCK") return notRun(T.noLock);
  if (j.error || !counts) return notRun(T.noAnswer("npm audit", j.message || j.error?.summary || T.unreadable));
  const flaws = Object.entries(j.vulnerabilities ?? {})
    .filter(([, v]) => v.severity !== "info")
    .map(([name, v]) => ({ name, level: LEVELS.includes(v.severity) ? v.severity : "unknown" }));
  // The counts are trusted over the details: an output without the list of packages (older npm) never hides a flaw.
  for (const level of ["critical", "high"]) if (counts[level] && !flaws.some((f) => f.level === level)) flaws.push({ name: "npm", level });
  const total = LEVELS.toReversed().map((level) => `${counts[level] ?? 0} ${level}`);
  return judge(flaws, T, ` (${total.join(", ")})`);
}

/** Result of `pip-audit --format json`; `severitiesOf` gives the severity of each GHSA id. */
export function readPython(output, severitiesOf, T, why = T.unreadable) {
  const list = parse(output)?.dependencies;
  if (!Array.isArray(list)) return notRun(T.noAnswer("pip-audit", why));
  // pip-audit repeats a flaw published under two records: once per package and id.
  const found = new Map();
  for (const d of list) for (const v of d.vulns ?? []) found.set(`${d.name} ${d.version} ${v.id}`, v);
  const advisories = (v) => [v.id, ...(v.aliases ?? [])].filter((id) => /^GHSA-[\w-]+$/.test(id));
  const ids = [...new Set([...found.values()].flatMap(advisories))];
  const severities = ids.length ? severitiesOf(ids) : {};
  const flaws = [...found].map(([name, v]) => {
    const read = advisories(v).map((id) => LEVELS.indexOf(severities[id]));
    return { name, level: LEVELS[Math.max(-1, ...read)] ?? "unknown", fix: (v.fix_versions ?? []).join(", ") };
  });
  const verdict = judge(flaws, T);
  const skipped = list.filter((d) => d.skip_reason).map((d) => d.name);
  return skipped.length ? { ...verdict, warned: true, message: `${verdict.message} ; ${T.unaudited(skipped.join(", "))}` } : verdict;
}

/** What `pip-audit` reads in a folder: one list of arguments per run, none when nothing there can be read. */
export function pythonInputs(folder) {
  const files = readdirSync(folder).sort();
  const requirements = files.filter((f) => /^requirements.*\.txt$/.test(f));
  const runs = requirements.length ? [requirements.flatMap((f) => ["-r", f])] : [];
  if (files.some((f) => /^pylock.*\.toml$/.test(f))) return [...runs, ["--locked", "."]];
  if (!files.includes("pyproject.toml")) return runs;
  // A pyproject.toml holding only tool settings declares nothing: read all the same when no requirements.txt says what runs.
  const declares = /^\[project\]/m.test(readFileSync(join(folder, "pyproject.toml"), "utf8"));
  return declares || !requirements.includes("requirements.txt") ? [...runs, ["."]] : runs;
}

/** Severity of each GHSA id, from OSV; an id whose severity cannot be read is absent. */
export async function severities(ids, get = fetch) {
  const read = async (id) => {
    const r = await get(`https://api.osv.dev/v1/vulns/${id}`, { signal: AbortSignal.timeout(20_000) });
    return [id, String((await r.json()).database_specific.severity).toLowerCase()];
  };
  return Object.fromEntries((await Promise.allSettled(ids.map(read))).filter((r) => r.value).map((r) => r.value));
}

// On Windows, npm is a .cmd script: it only starts through the shell.
const SHELL = { win32: ["npm"] }[process.platform] ?? [];
// npm leaves its compile cache in the check's temporary folder, which the pass would report as a leak.
const env = { ...process.env, NODE_DISABLE_COMPILE_CACHE: "1" };
const launch = (command, args, options) =>
  spawnSync(command, args, { encoding: "utf8", maxBuffer: 1 << 28, shell: SHELL.includes(command), env, ...options });

// A process of its own: Node only reads the proxy variables at start.
const severitiesApart = (exec) => (ids) =>
  parse(exec(process.execPath, [SELF, "--severities", ...ids], { env: { ...process.env, NODE_USE_ENV_PROXY: "1" } }).stdout) ?? {};

function auditPython(folder, T, exec) {
  const runs = pythonInputs(folder);
  if (!runs.length) return [notRun(T.noManifest)];
  return runs.map((args) => {
    const r = exec("pip-audit", ["--format", "json", "--progress-spinner", "off", ...args], { cwd: folder });
    if (r.error) return notRun(`${T.noTool("pip-audit", r.error.message)}${T.install}`);
    const why = (r.stderr ?? "").trim().split("\n").at(-1).slice(0, 300) || T.unreadable;
    return readPython(r.stdout, severitiesApart(exec), T, why);
  });
}

function auditNpm(folder, T, exec) {
  const r = exec("npm", ["audit", "--json"], { cwd: folder });
  return [r.error ? notRun(T.noTool("npm", r.error.message)) : readNpm(r.stdout, T)];
}

/** Exit code and lines for the targets (`npm:<folder>`, `python:<folder>`), relative to the current folder. */
export function run(targets, { env = process.env, lang = "fr", exec = launch } = {}) {
  const T = TEXTS[lang];
  const tolerated = env.DRWIL_HOOK === "pre-commit" && !env.CI;
  let code = 0;
  const lines = (targets.length ? targets : [""]).flatMap((target) => {
    const [, kind, folder] = /^(npm|python):(.+)$/.exec(target) ?? [];
    const audit = { npm: auditNpm, python: auditPython }[kind];
    const verdicts = !audit ? [notRun(T.usage)] : !existsSync(folder) ? [notRun(T.noFolder)] : audit(folder, T, exec);
    return verdicts.map(({ status, message, warned }) => {
      const missed = status === "not-run";
      const passes = status === "ok" || (missed && tolerated);
      if (!passes) code = 1;
      const mark = !passes ? "✗ " : missed || warned ? "[ia-first-warning] " : "";
      return `${mark}${T.title(kind ?? "?", folder ?? (target || "?"))} ${missed ? T.notRun(message) : message}`;
    });
  });
  return { code, lines };
}

// Run from the command line (not imported by a test): real paths compared, a symlinked folder must not pass without auditing.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(SELF)) {
  const args = process.argv.slice(2);
  if (args[0] === "--severities") severities(args.slice(1)).then((found) => console.log(JSON.stringify(found)));
  else {
    const cfg = existsSync(".drwil/ia-first.json") ? parse(readFileSync(".drwil/ia-first.json", "utf8")) : null;
    const { code, lines } = run(args, { lang: cfg?.lang === "en" ? "en" : "fr" });
    for (const line of lines) (code ? console.error : console.log)(line);
    process.exitCode = code;
  }
}
