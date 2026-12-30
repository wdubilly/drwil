#!/usr/bin/env node
// "Nothing is weakened", or the named list of the weakenings between two revisions (QUA-364):
//   node .githooks/weakening.mjs <before>..<after>
// Reads Git only, never the working tree: `git write-tree` gives a revision for the index. In doubt it names a weakening; what it
// cannot judge (a rule's text, a hook's code, an assertion's value) is said "to be judged by the reviewer", never clean.
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { basename, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "./briefs.mjs";
import { isRegistry } from "./detour-rules.mjs";
import { fnmatch, withMirrors } from "./scope.mjs";
import { isRulesFile } from "./scope-derived.mjs";
import { fill } from "./state-messages.mjs";
import { capFindings, configFindings, packageFindings, readObject, thresholdFindings } from "./weakening-checks.mjs";
import { ciFindings } from "./weakening-ci.mjs";
import { contractFindings } from "./weakening-contracts.mjs";
import { isTestFile, testFindings } from "./weakening-tests.mjs";
import { TEXTS } from "./weakening-texts.mjs";

const CONFIG = ".drwil/ia-first.json";
const CI_FILES = [".github/workflows/*", ".gitlab-ci.yml"];
const AGENT_FILES = [".github/*", ".codex/*", ".cursor/*", "CODEOWNERS"];
// Configuration of the tools the checks launch.
const TOOL =
  /^(biome\.jsonc?|tsconfig.*\.json|(vite|vitest|jest|playwright|eslint|cypress|stryker)\.config\..*|\.(c8rc|nycrc|eslintrc|eslintignore|gitleaks|coveragerc|codecov).*|pyproject\.toml|setup\.cfg|(pytest|tox|mypy)\.ini|ruff\.toml|codecov\.ya?ml|sonar-project\.properties)$/;
const ABSENT = "000000"; // mode of a file that does not exist on one side
const SCRIPT = /.\/.*\.(?:[cm]?[jt]s|py|sh|rb|php)$/;

function git(root, ...args) {
  const r = spawnSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")} : ${String(r.stderr).trim()}`);
  return r.stdout;
}

/** The tree of a revision (commit, tag, branch or tree). */
function tree(root, rev) {
  if (rev.startsWith("-")) throw new Error(rev);
  return git(root, "rev-parse", "--verify", `${rev}^{tree}`).trim();
}

/** Changed files between two trees: `{ file, modes: [before, after], blobs: [before, after] }`, a rename read as a removal and an addition. */
function changes(root, from, to) {
  const parts = git(root, "diff-tree", "-r", "-z", "--raw", "--no-renames", from, to).split("\0");
  const out = [];
  for (let i = 0; i + 1 < parts.length; i += 2) {
    const [mode, next, blob, now] = parts[i].slice(1).split(" ");
    out.push({ file: parts[i + 1], modes: [mode, next], blobs: [blob, now] });
  }
  return out;
}

const isCi = (paths, cfg) => {
  const files = [...CI_FILES, ...(Array.isArray(cfg.ciFiles) ? cfg.ciFiles : [])];
  return paths.some((p) => files.some((g) => fnmatch(p, g)));
};

/** Folders of the scripts the checks and the CI launch: a script, or a module next to it, decides what they judge. */
function scriptFolders(root, from, cfg) {
  const runs = (Array.isArray(cfg.checks) ? cfg.checks : []).map((c) => String(c?.run));
  const files = git(root, "ls-tree", "-r", "-z", "--name-only", from).split("\0");
  const ci = files.filter((f) => isCi([f], cfg)).map((f) => git(root, "show", `${from}:${f}`));
  return new Set(
    [...runs, ...ci].flatMap((text) => text.split(/[^\w./-]+/).filter((w) => SCRIPT.test(w))).map((f) => posix.dirname(posix.normalize(f))),
  );
}

const json = (read) => (file, before, after) => read(file, readObject(before), readObject(after));
const kinded = (weak, kind) => (file) => [{ weak, kind, file, detail: "" }];
/** A guard no reading understands: removed, a weakening; written or changed, to be judged. */
const rule = (file, before, after) => (after === null ? kinded(true, "ruleGone")(file) : kinded(false, "ruleChanged")(file, before));

/** The reading of the changed file `file`, or null when it is no guard. */
function reading(file, cfg, folders) {
  const paths = withMirrors([file], cfg);
  const some = (test) => paths.some(test);
  if (some((p) => p === CONFIG))
    return (f, b, a) =>
      b === null ? [] : a === null ? kinded(true, "configGone")(f) : json((_, x, y) => configFindings(x, y, f))(f, b, a);
  if (isRegistry(file, cfg)) return contractFindings;
  if (isCi(paths, cfg)) return ciFindings;
  if (file.endsWith(".legacy.json")) return (f, b, a) => json(capFindings)(f, b ?? "{}", a ?? "{}");
  if (isTestFile(file)) return testFindings;
  if (basename(file) === "package.json")
    return (f, b, a) => (b === null ? [] : a === null ? rule(f, b, a) : json(packageFindings)(f, b, a));
  if (TOOL.test(basename(file))) return (f, b, a) => [...(b === null || a === null ? [] : thresholdFindings(f, b, a)), ...rule(f, b, a)];
  const guard = isRulesFile(file, cfg) || some((p) => AGENT_FILES.some((g) => fnmatch(p, g))) || folders.has(posix.dirname(file));
  return guard ? rule : null;
}

/** True if the template source `c` takes the content of one of its declared copies, as before: the copy is judged, once. */
const mirrored = (c, all, cfg) =>
  c.blobs[0] !== c.blobs[1] &&
  (c.modes[0] === c.modes[1] || c.modes.includes(ABSENT)) &&
  withMirrors([c.file], cfg)
    .slice(1)
    .some((copy) => all.some((o) => o.file === copy && String(o.blobs) === String(c.blobs)));

const unreadable = (file, e) => ({ weak: true, kind: "unreadable", file, detail: e.message });

/** Findings of one changed file; null when it is no guard. */
function judge(root, { file, modes, blobs }, cfg, folders) {
  const read = reading(file, cfg, folders);
  if (!read) return null;
  const out = [];
  if (!modes.includes(ABSENT) && modes[0] !== modes[1] && String(modes) !== "100644,100755")
    out.push({ weak: true, kind: "mode", file, detail: modes.join(" → ") });
  if (blobs[0] === blobs[1]) return out;
  try {
    const [before, after] = blobs.map((blob, i) => (modes[i] === ABSENT ? null : git(root, "cat-file", "blob", blob)));
    return [...out, ...read(file, before, after)];
  } catch (e) {
    return [...out, unreadable(file, e)];
  }
}

/**
 * What `to` weakens of `from` (revisions or trees): `{ weakened, toJudge, others }`, lists of `{ kind, file, detail }`; `others` counts
 * the changed files that are no guard, not judged. Nothing is weakened when `weakened` is empty, clean when `toJudge` is too.
 */
export function weakenings(root, from, to) {
  const findings = [];
  let others = 0;
  try {
    const [before, after] = [tree(root, from), tree(root, to)];
    const all = changes(root, before, after);
    let cfg = {};
    if (git(root, "ls-tree", before, "--", CONFIG)) {
      try {
        cfg = readObject(git(root, "show", `${before}:${CONFIG}`));
      } catch (e) {
        findings.push(unreadable(CONFIG, e));
      }
    }
    const folders = scriptFolders(root, before, cfg);
    for (const c of all.filter((x) => !mirrored(x, all, cfg))) {
      const found = judge(root, c, cfg, folders);
      if (found) findings.push(...found);
      else others++;
    }
  } catch (e) {
    findings.push(unreadable(`${from}..${to}`, e));
  }
  const pick = (weak) => findings.filter((f) => f.weak === weak).map(({ kind, file, detail }) => ({ kind, file, detail }));
  return { weakened: pick(true), toJudge: pick(false), others };
}

/** One finding as said to a human: its file, then what it is, in `lang`. */
export const finding = ({ kind, file, detail }, lang) => `${file} : ${fill(TEXTS[lang].kinds[kind], detail)}`;

/** The two revisions of the command line, or null. `a...b` starts from their common ancestor. */
function range(root, args) {
  if (args.length === 2) return args;
  const [arg = ""] = args;
  const at = arg.indexOf("..");
  const common = arg.startsWith("...", at);
  const [from, to] = [arg.slice(0, Math.max(at, 0)), arg.slice(at + (common ? 3 : 2))];
  if (args.length !== 1 || !from || !to) return null;
  if (!common) return [from, to];
  const base = spawnSync("git", ["merge-base", from, to], { cwd: root, encoding: "utf8" });
  // Without a common ancestor, the range itself is what cannot be read.
  return [base.status === 0 ? base.stdout.trim() : `${from}...${to}`, to];
}

/** Command line; returns the exit code (0 clean, 1 weakened, 2 usage, 3 to be judged). */
export function main(args, root) {
  const lang = config(root).lang === "en" ? "en" : "fr";
  const T = TEXTS[lang];
  const revisions = range(root, args);
  if (!revisions) {
    console.error(T.usage);
    return 2;
  }
  const { weakened, toJudge, others } = weakenings(root, ...revisions);
  const line = (f) => `  - ${finding(f, lang)}`;
  if (weakened.length) console.log([`✗ ${fill(T.weakened, weakened.length)}`, ...weakened.map(line)].join("\n"));
  if (toJudge.length) console.log([`? ${fill(T.toJudge, toJudge.length)}`, ...toJudge.map(line)].join("\n"));
  if (!weakened.length && !toJudge.length) console.log(`✓ ${T.clean}`);
  if (others) console.log(fill(T.others, others));
  return weakened.length ? 1 : toJudge.length ? 3 : 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)))
  process.exitCode = main(process.argv.slice(2), process.cwd());
