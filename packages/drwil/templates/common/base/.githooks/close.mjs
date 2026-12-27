#!/usr/bin/env node
// Closing of a workstream in one gesture (QUA-048): `node .githooks/close.mjs` (in CLOSING) deletes the brief, removes its
// index line and records the consumption; `--check` (any activity) only reports, before the commit, what would make the
// closing fail. It never stages, commits, pushes nor merges anything, and it never writes the state: journal decisions and
// limits stay the agent's. The merged local branches (QUA-048, QUA-058, QUA-059) are handled in close-branches.mjs, re-exported here.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { undeclaredHooks } from "./base-checks.mjs";
import { config } from "./briefs.mjs";
import { bareNames, closingCi, criteriaToCreate, deadReferences, git, lookMr, referenceScope } from "./close-checks.mjs";
import { mainBranch } from "./close-branches.mjs";
import { acceptanceProblems, closingDone } from "./close-done.mjs";
import { closingMechanics } from "./close-mechanics.mjs";
import { limitProblems } from "./close-limits.mjs";
import { journalPlan } from "./close-journal.mjs";
import { texts } from "./close-texts.mjs";
import { wideningReport } from "./close-widening.mjs";
import {
  applyProposals,
  checkboxProblems,
  codeCitations,
  deadReferences as deadCitations,
  intentLeft,
  proposals,
  twinIntents,
} from "./doc-coherence.mjs";
import { ghJson, look } from "./pr-watch.mjs";
import { lateLines } from "./worktree.mjs";
import { readState, stateRoot, verifyEvidence } from "./state.mjs";

export {
  branchMerged,
  closingMerged,
  ghRun,
  mainBranch,
  mergedPullRequests,
  noGhText,
  prunedMessage,
  pruneMergedBranches,
} from "./close-branches.mjs";

// QUA-040: the « Unreleased » line is written in the BUILD (the CLOSING scope gate refuses the changelog); the closing
// only reminds it. Shipped code of a changelog: its folder's files outside tests, Markdown, docs/ and dot folders.
const NOT_SHIPPED = /(^|\/)(tests?|__tests__|docs)\/|\.(test|spec)\.[^/]+$|\.md$|^\./i;
const unreleased = (text) => /^##\s+\[?unreleased\]?\s*$(.*?)(?=^##\s|(?![\s\S]))/ims.exec(text)?.[1].trim() ?? null;

/** Changelogs whose folder has shipped code changed on the branch while their « Unreleased » section is untouched. */
export function unreleasedMissing(root) {
  const main = mainBranch(root);
  const base = main && git(root, "merge-base", "HEAD", main);
  if (!base) return [];
  // Raw output: empty when git refuses (a changelog absent from the base reads as "").
  const raw = (...args) => spawnSync("git", args, { cwd: root, encoding: "utf8" }).stdout;
  const list = (...args) =>
    raw(...args)
      .split("\n")
      .filter(Boolean);
  const changed = [...new Set([...list("diff", "--name-only", base), ...list("ls-files", "--others", "--exclude-standard")])];
  const logs = list("ls-files", "--cached", "--others", "--exclude-standard").filter(
    (f) => /(^|\/)changelog\.md$/i.test(f) && existsSync(join(root, f)),
  );
  return logs.flatMap((log) => {
    const dir = log.slice(0, log.lastIndexOf("/") + 1);
    const code = changed.filter((f) => f.startsWith(dir) && f !== log && !NOT_SHIPPED.test(f.slice(dir.length)));
    const now = readFileSync(join(root, log), "utf8");
    if (!code.length || unreleased(now) !== unreleased(raw("show", `${base}:${log}`))) return [];
    return [texts(root).unreleased(log, code.slice(0, 3).join(", ") + (code.length > 3 ? `, … (${code.length})` : ""))];
  });
}

/**
 * What would make the closing of `brief` fail and what it only warns about; `text`: the brief, read before it
 * is deleted. `problems`: `{ message }`, with the line rewrite (`file`, `line`, and `edit` or `fixTo`) when
 * the correction needs no judgement; the rules shared with check-docs live in doc-coherence.mjs.
 */
export function closingReport(root, brief, text = existsSync(join(root, brief)) ? readFileSync(join(root, brief), "utf8") : "") {
  const cfg = config(root);
  const lang = cfg.lang === "en" ? "en" : "fr";
  const T = texts(root);
  const journal = journalPlan(root, brief, text);
  const plain = [
    ...(journal.problem ? [journal.problem] : []),
    ...criteriaToCreate(root, brief, text),
    ...acceptanceProblems(root, brief, text),
    ...undeclaredHooks(root, text).lines,
    ...limitProblems(root, text),
    ...deadReferences(root, brief),
    ...referenceScope(root, brief),
    ...bareNames(root),
  ].map((message) => ({ message }));
  const reported = new Set(plain.map((p) => /^(\S+:\d+) /.exec(p.message)?.[1]));
  const code = codeCitations(root, cfg, lang).filter((c) => !reported.has(c.place));
  const boxes = checkboxProblems(root, cfg, lang, { except: brief }).map((p) => ({
    ...p,
    message: `${p.place} : ${p.message}${p.fixTo ? "" : ` — ${T.byHand}`}`,
  }));
  const problems = [
    ...plain,
    ...deadCitations(root, cfg, lang, brief),
    ...boxes,
    ...code,
    ...intentLeft(root, lang, brief, text).map((message) => ({ message })),
  ];
  const admitted = journal.problem || !journal.admitted ? [] : [...journal.admitted];
  return { problems, warnings: [...twinIntents(root, cfg, lang), ...unreleasedMissing(root)], admitted };
}

/** What would make the closing of `brief` fail, as messages. */
export const closingSignals = (root, brief, text) => closingReport(root, brief, text).problems.map((p) => p.message);

const STEPS = ["BUILD", "EVIDENCE", "VERIFY", "CLOSING"];

/**
 * The commands that remain from `activity` to CLOSING (neighbouring transitions only), the evidence
 * renewal placed before the last one when it is absent or from another commit than HEAD; null outside
 * a started workstream, where closing is not in the agent's hands.
 */
export function pathToClosing(root, activity) {
  const at = STEPS.indexOf(activity);
  if (at < 0 || at === STEPS.length - 1) return null;
  const T = texts(root);
  const steps = STEPS.slice(at + 1).map((a) => `node .githooks/state.mjs move ${a}`);
  const evidence = verifyEvidence(root);
  if (!evidence.ok && (evidence.code === "noEvidence" || evidence.code === "otherCommit")) steps.splice(steps.length - 1, 0, T.rerun);
  return T.path(steps);
}

/** One look at the CI of the branch's PR (GitHub) or MR (GitLab), through pr-watch (QUA-262). */
const lookChange = (forge) =>
  forge === "gitlab" ? lookMr(undefined, (a) => ghJson(a, spawnSync, "glab")) : look(undefined, (a) => ghJson(a));

/**
 * `{ code, message, ciAcquired }`. Without `check` nor `fix`: the mechanics (CLOSING only), or the closing already
 * done said, then the signals. With `check`: the signals only. With `fix` (QUA-076): only the corrections needing
 * no judgement are written; otherwise they are proposed as a diff.
 */
export function close(root, { brief, check = false, fix = false, env = process.env, logs, lookCi = lookChange } = {}) {
  const T = texts(root);
  const { state } = readState(root);
  const path = brief ? posix.normalize(brief.replace(/\\/g, "/")) : state.active_brief;
  if (!path) return { code: 1, message: T.noBrief };
  const route = pathToClosing(root, state.activity);
  const mechanics = !check && !fix;
  if (mechanics && state.activity !== "CLOSING")
    return { code: 1, message: [T.notClosing(state.activity), route].filter(Boolean).join("\n") };
  const text = existsSync(join(root, path)) ? readFileSync(join(root, path), "utf8") : "";
  const done = [];
  const already = mechanics && closingDone(root, path);
  if (already) return { code: 0, message: [T.alreadyDone(already.proof, path, already.index), T.rest].join("\n") };
  if (mechanics) {
    // QUA-137 (undeclared hook) and QUA-264 (intent born without the human's choice): refused before anything is written.
    const hooks = undeclaredHooks(root, text);
    const before = [...(hooks.files.length ? hooks.lines : []), ...limitProblems(root, text)];
    if (before.length) return { code: 1, message: [T.signals, ...before.map((s) => `  ⚠ ${s}`)].join("\n") };
    const refused = closingMechanics(root, path, text, { state, env, logs, done });
    if (refused) return refused;
  }
  let report = closingReport(root, path, text);
  let proposed = proposals(root, report.problems);
  if (fix && proposed.length) {
    done.push(T.applied(applyProposals(root, proposed)));
    report = closingReport(root, path, text);
    proposed = proposals(root, report.problems);
  }
  const problems = report.problems.map((p) => p.message);
  // QUA-262: with checks left to CI, the closing is acquired only once the PR or MR CI is green on them; said either way.
  const ci = closingCi(root, lookCi);
  const diff = proposed.flatMap((p) => [`  ${p.file}:${p.line}`, `    - ${p.from}`, `    + ${p.to}`]);
  const widening = wideningReport(root, path, text);
  const lines = [
    ...(mechanics ? [...done, widening.written] : done),
    ...(problems.length ? [T.signals, ...problems.map((s) => `  ⚠ ${s}`)] : [T.clean]),
    ...(diff.length ? [T.proposed, ...diff] : []),
    ...(report.warnings.length ? [T.warnings, ...report.warnings.map((w) => `  ⚠ ${w}`)] : []),
    ...(report.admitted.length ? [T.admitted(report.admitted)] : []),
    ...(ci ? [ci.line] : []),
    ...(mechanics ? [T.rest] : [...lateLines(root), fix && state.activity === "CLOSING" ? T.thenClose : route, widening.notice]),
  ];
  return { code: problems.length ? 1 : 0, message: lines.filter(Boolean).join("\n"), ciAcquired: ci ? ci.acquired : null };
}

/** Entry point: `node .githooks/close.mjs [--check] [<brief>] [--logs <folder>]`. Returns the exit code. */
export function main(args, root, { env = process.env } = {}) {
  const i = args.indexOf("--logs");
  const logs = i >= 0 ? args[i + 1] : undefined;
  const rest = args.filter((a, j) => a !== "--check" && a !== "--fix" && (i < 0 || (j !== i && j !== i + 1)));
  if (rest.some((a) => a.startsWith("-")) || rest.length > 1) {
    console.error(texts(root).usage);
    return 2;
  }
  const r = close(root, { brief: rest[0], check: args.includes("--check"), fix: args.includes("--fix"), env, logs });
  (r.code === 0 ? console.log : console.error)(r.message);
  return r.code;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  process.exitCode = main(process.argv.slice(2), stateRoot());
}
