#!/usr/bin/env node
// Audit of the project's dependencies, proof of SEC-006 (no known vulnerable dependency).
// Usage: node .githooks/check-dependencies.mjs npm:<folder> python:<folder> … — what `npx drwil guarantees` declares.
// - npm: `npm audit` exits with the same code for a flaw and for an unreachable registry: its JSON output is read instead.
// - python: `pip-audit` gives no severity: it is read from the public OSV database by the public id of the flaw, nothing else is
//   sent. A severity that cannot be read counts as high: the doubt never lets a flaw through.
// A high or critical flaw fails; moderate and low are shown. An audit that could not run is never a success (QUA-013): it fails,
// with one exception, a commit outside CI while the registry cannot be reached (offline): a warning, the push and the CI judge.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { TEXTS } from "./check-dependencies-texts.mjs";

const LEVELS = ["low", "moderate", "high", "critical"];
const BLOCKING = ["critical", "high", "unknown"];
/** What starts this audit again: its file, or the file the hooks are assembled in (`drwil.mjs`) and its name there. */
export const itself = (file = fileURLToPath(import.meta.url)) => (basename(file) === "drwil.mjs" ? [file, "check-dependencies"] : [file]);
// Offline: no connection was ever made. An answer, even a refusal (403 of a proxy, unknown certificate, cut connection), is not it.
const NPM_OFFLINE =
  /^network timeout at: |^request to \S+ failed, reason: .*\b(ECONNREFUSED|ENOTFOUND|EAI_AGAIN|ENETUNREACH|EHOSTUNREACH|ETIMEDOUT)\b/;
const NO_CONNECTION = "(NameResolutionError|NewConnectionError|ConnectTimeoutError)\\(";
const PIP_OFFLINE = [
  // In the log of pip: the last retry, then the page given up. In the error of pip-audit: its own call to pypi.org.
  new RegExp(`connection broken by '${NO_CONNECTION}.*\\r?\\n.*Could not fetch URL`),
  new RegExp(`^requests\\.exceptions\\..*Caused by (ProxyError\\(.*)?${NO_CONNECTION}`, "m"),
];

const parse = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};
const notRun = (message, offline = false) => ({ status: "not-run", offline, message });
const noAnswer = (tool, why, offline, T) => notRun(offline ? T.offline(why) : T.noAnswer(tool, why), offline);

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
  const j = parse(output) ?? {};
  const counts = j.metadata?.vulnerabilities;
  if (j.error?.code === "ENOLOCK") return notRun(T.noLock);
  const why = j.message || j.error?.summary || T.unreadable;
  if (j.error || !counts) return noAnswer("npm audit", why, NPM_OFFLINE.test(why), T);
  const flaws = Object.entries(j.vulnerabilities ?? {})
    .filter(([, v]) => v.severity !== "info")
    .map(([name, v]) => ({ name, level: LEVELS.includes(v.severity) ? v.severity : "unknown" }));
  // The counts are trusted over the details: an output without the list of packages (older npm) never hides a flaw.
  for (const level of ["critical", "high"]) if (counts[level] && !flaws.some((f) => f.level === level)) flaws.push({ name: "npm", level });
  const total = LEVELS.toReversed().map((level) => `${counts[level] ?? 0} ${level}`);
  return judge(flaws, T, ` (${total.join(", ")})`);
}

/** Result of `command` (`pip-audit …`), `log` being the log of pip; `severitiesOf` gives the severity of each GHSA id. */
export function readPython(command, { stdout, stderr }, log, severitiesOf, T) {
  const list = parse(stdout)?.dependencies;
  if (!Array.isArray(list)) {
    const errors = stderr.trim().split("\n");
    const why = (errors.find((line) => line.startsWith("ERROR")) ?? errors.at(-1)).slice(0, 300) || T.unreadable;
    const offline = PIP_OFFLINE.some((sign) => sign.test(`${log}\n${stderr}`));
    return noAnswer(command, why, offline, T);
  }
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
  parse(exec(process.execPath, [...itself(), "--severities", ...ids], { env: { ...process.env, NODE_USE_ENV_PROXY: "1" } }).stdout) ?? {};

function auditPython(folder, T, exec) {
  const runs = pythonInputs(folder);
  if (!runs.length) return [notRun(T.noManifest)];
  return runs.map((args) => {
    // pip-audit hides why pip failed ("Failed to upgrade `pip`", offline or refused alike): only the log of pip tells.
    const dir = mkdtempSync(join(tmpdir(), "drwil-pip-"));
    const PIP_LOG = join(dir, "pip.log");
    try {
      const options = { cwd: folder, env: { ...env, PIP_LOG } };
      const r = exec("pip-audit", ["--format", "json", "--progress-spinner", "off", ...args], options);
      if (r.error) return notRun(T.noPipAudit(r.error.message));
      const log = existsSync(PIP_LOG) ? readFileSync(PIP_LOG, "utf8") : "";
      return readPython(`pip-audit ${args.join(" ")}`, r, log, severitiesApart(exec), T);
    } finally {
      rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    }
  });
}

function auditNpm(folder, T, exec) {
  // Set offline (`.npmrc`, environment), npm asks nothing and answers « no flaw »: asked to go online all the same.
  const r = exec("npm", ["audit", "--json", "--offline=false"], { cwd: folder });
  return [r.error ? notRun(T.noNpm(r.error.message)) : readNpm(r.stdout, T)];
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
    return verdicts.map(({ status, message, warned, offline }) => {
      const missed = status === "not-run";
      const passes = status === "ok" || (offline && tolerated);
      if (!passes) code = 1;
      const mark = !passes ? "✗ " : missed || warned ? "[ia-first-warning] " : "";
      return `${mark}${T.title(kind ?? "?", folder ?? (target || "?"))} ${missed ? T.notRun(message) : message}`;
    });
  });
  return { code, lines };
}

// Run from the command line (not imported by a test): real paths compared, a symlinked folder must not pass without auditing.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  if (args[0] === "--severities") severities(args.slice(1)).then((found) => console.log(JSON.stringify(found)));
  else {
    const cfg = existsSync(".drwil/ia-first.json") ? parse(readFileSync(".drwil/ia-first.json", "utf8")) : null;
    const { code, lines } = run(args, { lang: cfg?.lang === "en" ? "en" : "fr" });
    for (const line of lines) (code ? console.error : console.log)(line);
    process.exitCode = code;
  }
}
