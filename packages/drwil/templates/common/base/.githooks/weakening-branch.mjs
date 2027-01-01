#!/usr/bin/env node
// "Nothing is weakened", replayed on the branch with the main branch's own rules (QUA-368): its `.githooks/` modules are read through Git
// into a temporary folder and judge there, so a pull request that changes them, or the gate's setting, does not judge itself. A
// weakening passes only when a brief of the branch says the human accepted it: a text, which does not prove who wrote it.
//   node .githooks/weakening-branch.mjs <base> <head>   the verdict, as JSON
import { spawnSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { COMMON, launch } from "./assembled.mjs";
import { config } from "./briefs.mjs";
import { KIT_TRAILER, nonKitFiles } from "./scope-gate-kit.mjs";
import { git } from "./scope-gate-merge.mjs";
import { TRAILER } from "./scope-gate-texts.mjs";
import { withMirrors } from "./scope.mjs";
import { fill } from "./state-messages.mjs";
import { accordTexts } from "./weakening-accord-texts.mjs";
import { declaredBullets } from "./weakening-bullets.mjs";
import { finding, weakenings } from "./weakening.mjs";

const MODULE = "weakening-branch.mjs";
// What a weakened contract or check is accepted by: its ID, never the whole registry or configuration. A setting or a script: either.
const BY_ID = /^(contract|check)/;
const NAMED = /^(contract|check|setting|script|threshold)/;

const lines = (text) => (text ?? "").split("\n").filter(Boolean);
const trailers = (root, range, key) => lines(git(root, ["log", `--format=%(trailers:key=${key},valueonly)`, range]));

/** Tokens the human accepted according to the briefs the branch touches or names, each at its last version (before its deletion). */
function acceptedTokens(root, base, head, cfg) {
  const range = `${base}..${head}`;
  const dir = cfg.dirs?.projects ?? "docs/projects";
  const touched = lines(git(root, ["log", "--no-renames", "--format=", "--name-only", range, "--", dir]));
  const last = (f) => {
    const now = git(root, ["show", `${head}:${f}`]);
    if (now !== null) return now;
    const gone = git(root, ["log", "-1", "--no-renames", "--diff-filter=D", "--format=%H", range, "--", f]);
    return gone ? git(root, ["show", `${gone.trim()}^:${f}`]) : "";
  };
  const briefs = new Set([...touched, ...trailers(root, range, TRAILER)].filter((f) => f.endsWith(".md")));
  const bullets = [...briefs].flatMap((f) => declaredBullets(last(f)));
  return new Set(bullets.filter((b) => b.by === "human").map((b) => b.token));
}

/** True if one of `tokens` (a Set, bullets' first words) designates the weakening: the only match, for the CI and for the reviewer. */
export const designates = (tokens, { kind, file, detail }, cfg) =>
  (NAMED.test(kind) && tokens.has(detail.split(" ")[0])) || (!BY_ID.test(kind) && withMirrors([file], cfg).some((p) => tokens.has(p)));

/** Configuration of the revision `base`; {} when it cannot be read: `weakenings` names it. */
export function configAt(root, base) {
  try {
    return JSON.parse(git(root, ["show", `${base}:.drwil/ia-first.json`]));
  } catch {
    return {};
  }
}

/** Verdict of the branch `base`..`head`: `{ blocking, refused, accepted, notes }`, already worded; the setting is the one of `base`. */
export function judge(root, base, head) {
  const cfg = configAt(root, base);
  const T = accordTexts(cfg);
  const lang = cfg.lang === "en" ? "en" : "fr";
  const { weakened, toJudge } = weakenings(root, base, head);
  // A kit update is explained by its manifest, as in the scope gate; any other file stays judged.
  const kit = trailers(root, `${base}..${head}`, KIT_TRAILER).length > 0;
  const judged = kit ? nonKitFiles(root, base, head, [...new Set(weakened.map((f) => f.file))]) : null;
  const human = acceptedTokens(root, base, head, cfg);
  const accepted = (f) => designates(human, f, cfg);
  const left = judged ? weakened.filter((f) => judged.includes(f.file)) : weakened;
  const say = (template, list) => list.map((f) => fill(template, finding(f, lang)));
  return {
    blocking: cfg.scopeGate === "blocking",
    refused: say(
      T.refused,
      left.filter((f) => !accepted(f)),
    ),
    accepted: say(T.accepted, left.filter(accepted)),
    notes: toJudge.length ? [fill(T.toJudge, toJudge.length)] : [],
  };
}

/** The verdict given by the rules of `base` itself, extracted in `dir`, whichever form its hooks take; null when it has none. */
function judgedByBase(root, base, dir, env) {
  const run = (cmd, args, input) => {
    const r = spawnSync(cmd, args, { cwd: root, encoding: "utf8", input, env: { ...env, GIT_INDEX_FILE: join(dir, "index") } });
    if (r.status !== 0) throw new Error(`${args[0]} : ${r.stderr.trim()}`);
    return r.stdout;
  };
  const files = git(root, ["ls-tree", "-r", "-z", "--name-only", base, "--", ".githooks/"]).split("\0");
  run("git", ["read-tree", base]);
  run(
    "git",
    ["checkout-index", "-z", "--stdin", `--prefix=${dir}/`],
    files.filter((f) => f.endsWith(".mjs") && !f.endsWith(".test.mjs")).join("\0"),
  );
  const rules = launch(join(dir, ".githooks"), MODULE);
  if (!rules) return null;
  const { blocking, refused, accepted, notes } = JSON.parse(run(process.execPath, [...rules, base, "HEAD"]));
  return { problems: [...refused], blocking: blocking && refused.length > 0, said: [...accepted, ...notes] };
}

/**
 * `{ problems, blocking }` of the branch since `base` (null: nothing to compare). In CI, what was accepted, left to the reviewer or
 * not run is also written on the error output: never green in silence (QUA-013).
 */
export function branchWeakening(root, { base, env }) {
  if (!base) return { problems: [], blocking: false };
  const T = accordTexts(config(root));
  let verdict = { problems: [], blocking: false, said: [T.notRun] };
  if ([MODULE, COMMON].some((f) => git(root, ["cat-file", "-e", `${base}:.githooks/${f}`]) !== null)) {
    const dir = mkdtempSync(join(tmpdir(), "drwil-rules-"));
    try {
      verdict = judgedByBase(root, base, dir, env) ?? verdict;
    } catch (e) {
      verdict = { problems: [fill(T.broken, e.message)], blocking: true, said: [] };
    } finally {
      rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    }
  }
  // A blocking weakening is shown with the failure; a mere warning would only be counted.
  const unseen = [...verdict.said, ...(verdict.blocking ? [] : verdict.problems)];
  if (env.CI) for (const line of unseen) console.error(`[ia-first] ⚠ ${line}`);
  return verdict;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)))
  console.log(JSON.stringify(judge(process.cwd(), process.argv[2], process.argv[3])));
