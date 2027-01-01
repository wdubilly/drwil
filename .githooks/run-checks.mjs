#!/usr/bin/env node
// Git adapter of the check engine (.githooks/engine.mjs), run at commit time (pre-commit), at push time (pre-push) and in CI. It implements
// no check: it runs them through the engine shared with `drwil verify` and lays out the output for a human who commits.
// QUA-013: a check that did not run is not a passed check. Each check therefore ends "failed", "OK" or "not run", never hidden.
// QUA-126, QUA-127: the output shows the failed checks only, then one summary line counting the warnings; the full report (each check, its
// output, every warning) goes to a file — an agent reads the outputs again at each request, a passed check's output is only context to pay for.
// QUA-140: a pass outside any hook leaves each check's verdict (ok / fail) with the fingerprint of the tree, for `drwil verify` to reuse.
// QUA-141: outside any hook and CI (in CI, only when a pull request asks for it, QUA-250), a check "ok" whose own fingerprint (its declaration and the files of its `paths`) is the one of the
// last pass is not replayed (`--tout-rejouer` / `--replay-all` replays everything); its verdict keeps its own fingerprint only.
// QUA-152: the pre-push does the same, from the verdicts of `run-checks` and its own (a separate file `verify` ignores), only when the
// working tree is the pushed commit; never in CI.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { rm } from "node:fs/promises";
import { intentsLeftBehind, staleIntents } from "./briefs.mjs";
import { checks, projectRoot, treeFingerprint } from "./engine.mjs";
import { startPass } from "./engine-order.mjs";
import { ciTexts, WITH_CI_CHECKS } from "./engine-runat.mjs";
import { annotate, glossary } from "./glossary.mjs";
import { kitDeferral, stagedFiles } from "./run-checks-kit.mjs";
import { loadReuse, saveVerdicts } from "./run-checks-verdicts.mjs";
import { shardOptions, writeShardVerdicts } from "./run-checks-shards.mjs";
import { testsNothing, TEXTS } from "./run-checks-texts.mjs";
const root = projectRoot(import.meta.url);
process.chdir(root);
let cfg = {};
try {
  cfg = JSON.parse(readFileSync(".drwil/ia-first.json", "utf8"));
} catch {}
const lang = cfg.lang === "en" ? "en" : "fr";
const T = TEXTS[lang];
const shard = shardOptions(process.argv, T, cfg);
// At pre-commit only (DRWIL_HOOK=pre-commit, set by .githooks/pre-commit), the engine defers a project check outside its `paths`.

// Only the commit may leave a check unrun (a check deferred outside its `paths` is replayed on push
// and in CI): everywhere else a check that did not run fails, never a green light (QUA-013).
const atCommit = process.env.DRWIL_HOOK === "pre-commit";
const failures = [];
const notRun = [];
// An unconfigured project (no CI, no declared check) stays a visible warning: only a check that
// should have run and could not (missing tool, deferred) blocks.
// In CI nothing is "unconfigured": the pipeline must be complete.
const unrun = (what, configured = false) =>
  (atCommit || (configured && !process.env.CI) ? notRun : failures).push(
    atCommit || (configured && !process.env.CI) ? what : `${T.notRun} ${what}`,
  );
// The full report, written to DETAIL at the end; the output keeps the failures and the summary.
const DETAIL = ".drwil/evidence/run-checks.log";
const report = [];
const outputs = new Map();
const announce = (name) => report.push(`[ia-first] ${name}…`);
// "not-applicable" (excluded by design: minimal mode, QUA-017 in CI…) is not shown, as before.
const staged = stagedFiles();
// A hook pass judges the index or the pushed reference, not the whole tree `drwil verify` judges: it leaves nothing to reuse.
const hooked =
  Boolean(shard?.index) || ["DRWIL_HOOK", "DRWIL_PUSH_REFS", "DRWIL_PUSH_TAGS_ONLY", "DRWIL_PUSH_NO_BRANCH"].some((k) => process.env[k]);
const fingerprint = hooked ? null : treeFingerprint(root);
const verdicts = {};
const ranAt = new Date().toISOString();
// Only `secrets` judges something else here than in `drwil verify` (the index, not the whole history, outside CI): never reusable.
const reusableByVerify = (id) => id !== "secrets" || Boolean(process.env.CI);
// QUA-261: the option also plays the checks left to CI (`runAt: ["ci"]`, QUA-208), to reproduce a CI failure locally.
const withCiChecks = process.argv.includes(WITH_CI_CHECKS);
// QUA-325: a commit or a push of the kit by `init`, explained by its manifest, defers the project checks declaring `paths`.
const kit = kitDeferral(root, cfg, staged);
const list = checks(root, { cfg: kit.cfg, staged, withCiChecks, shard });
for (const d of kit.deferred) unrun(d, true);
// QUA-141: the verdicts of the last pass, to keep an "ok" whose check files did not change (never in a hook, in CI only when asked, QUA-250,
// never with the option).
const replayAll = process.argv.some((a) => a === "--tout-rejouer" || a === "--replay-all");
const { prePush, controls, reuseActive, keptFrom } = loadReuse(list, { hooked, atCommit, replayAll });
// A check left to CI is never reused here: an "ok" left by the option would count it as passed (QUA-013, QUA-208).
const reused = new Set([...keptFrom.keys()].filter((id) => !list.find((c) => c.id === id)?.ciPending));
// The results are read here in the list order, whatever the order they started in (engine-order.mjs): the report is that of a sequential
// run. QUA-392: a check held back because a `first` one failed did not run, and is said so.
const toPlay = list.filter((c) => !reused.has(c.id));
const pass = await startPass(toPlay, { ci: Boolean(process.env.CI) });
const leaks = [];
const timings = [];
// A check (a test of the package…) reports a non-blocking warning by printing a line "[ia-first-warning] <text>": counted in the summary.
const flagged = [];
for (const c of list) {
  if (reused.has(c.id)) {
    const { v, name } = keptFrom.get(c.id);
    verdicts[c.id] = v;
    report.push(`[ia-first] ${c.name} : ${T.reused(v.ranAt, name)}`);
    continue;
  }
  const r = await pass.result(c, announce);
  if (!r) continue;
  if (r.status === "ok" || r.status === "fail")
    verdicts[c.id] = {
      status: r.status,
      reusable: reusableByVerify(c.id),
      durationMs: r.durationMs,
      output: (r.output ?? "").split("\n").slice(-20).join("\n"),
      ranAt,
      control: controls.get(c.id) ?? null,
    };
  if (reuseActive && reused.size > 0 && r.durationMs !== undefined) report.push(`[ia-first] ${c.name} : ${T.replayed}`);
  if (r.leaked) leaks.push({ name: c.name, count: r.leaked });
  if (r.output) report.push(r.output.replace(/\n$/, ""));
  for (const m of (r.output ?? "").matchAll(/^\[ia-first-warning\] (.+)$/gm)) flagged.push(m[1].trim());
  if (r.durationMs !== undefined) {
    report.push(`[ia-first] ${c.name} : ${T.duration(r.durationMs)}`);
    timings.push({ name: c.name, ms: r.durationMs });
  }
  if (r.status === "fail") {
    failures.push(r.message ?? c.name);
    outputs.set(failures.at(-1), r.output);
  } else if (r.status === "not-run") unrun(`${c.name} (${r.detail})`, r.configured);
}
const heldBack = pass.heldBack.length;
report.push(...pass.heldBack.map((name) => `[ia-first] ${T.notRun} ${T.heldBack(name, pass.failed)}`));
if (shard?.index) writeShardVerdicts({ root, list, verdicts, shard });
const end = list.finish();
// The results shared inside the pass (see DRWIL_PASS_ID in the engine) are of no use after it.
await rm(".drwil/evidence/passe", { recursive: true, force: true }).catch(Boolean);
saveVerdicts({ root, list, verdicts, reused, fingerprint, ranAt, hooked, prePush });
if (!Array.isArray(cfg.checks) || !cfg.checks.length) unrun(`${T.project} (${T.noCheck})`, true);
// QUA-388: no check tests the code: counted and detailed, never a failure; the enforced guarantees speak for themselves.
else if (cfg.guarantees?.enforced !== true && cfg.checks.every((c) => testsNothing(c?.id))) flagged.push(T.noOwnCheck);

// Non-blocking reminder (comfort, not a contract): an audit (opportunity, risks/debt) whose
// "Dernier scan"/"Last scan" is more than 30 days old would benefit from a re-run.
const STALE_AFTER_DAYS = 30;
for (const file of [
  { fr: "docs/audit-risques.md", en: "docs/audit-risks.md" }[lang],
  { fr: "docs/decouverte-valeur.md", en: "docs/value-discovery.md" }[lang],
]) {
  if (!existsSync(file)) continue;
  const line = readFileSync(file, "utf8")
    .split(/\r?\n/)
    .find((l) => /^>\s*(dernier scan|last scan)/i.test(l));
  const m = line?.match(/\d{4}-\d{2}-\d{2}/);
  if (!m) continue;
  const days = Math.floor((Date.now() - new Date(m[0]).getTime()) / 86400000);
  if (days >= STALE_AFTER_DAYS) notRun.push(T.staleAudit(file, days));
}

// Reminders on the intents (QUA-036): never blocking, they say what the closing left behind.
const reminders = [
  ...(staged ? intentsLeftBehind(root, staged).map((l) => T.intentLeft(l.brief, l.intent)) : []),
  ...staleIntents(root, cfg).map((s) => T.staleIntent(s.file, s.days)),
];

// An ID cited to the human comes with its label (QUA-039).
const labels = glossary(root);
const label = (line) => annotate(line, labels);
const warnings = [
  ...notRun.map((c) => `[ia-first] ⚠ ${T.notRun} ${c}`),
  ...reminders.map((r) => `[ia-first] ⚠ ${r}`),
  ...flagged.map((w) => `[ia-first] ⚠ ${w}`),
  ...leaks.map((l) => `[ia-first] ⚠ ${T.leak(l.name, l.count)}`),
  ...(end.cleanupFailed ? [`[ia-first] ⚠ ${T.cleanupFailed}`] : []),
].map(label);
// A failed check comes with the end of its output (in CI, the whole of it: the file does not outlive the job).
const TAIL = 40;
const shown = [];
for (const c of failures) {
  shown.push(label(`[ia-first] ✗ ${T.failed} ${c}`));
  const lines = (outputs.get(c) ?? "").replace(/\n$/, "").split("\n").filter(Boolean);
  const cut = process.env.CI ? 0 : Math.max(0, lines.length - TAIL);
  if (cut) shown.push(T.tail(cut, DETAIL));
  shown.push(...lines.slice(cut).map((l) => `    ${l}`));
}
// Without the labels: each of these names is on its own line just above, with them.
if (heldBack) shown.push(`[ia-first] ✗ ${T.notRun} ${T.heldBackAll(heldBack, pass.failed, DETAIL)}`);
// QUA-126: the three slowest checks of the pass, to see where the time goes without opening the detail.
// Never empty: the checks of the base (docs, contracts, architecture) always run, or the one that held them back did.
const slowest = timings.toSorted((a, b) => b.ms - a.ms);
const slowestSummary = ` — ${T.slowestSummary} ${slowest
  .slice(0, 3)
  .map((t) => `${t.name} ${t.ms} ms`)
  .join(", ")}`;
const reuseSummary = reused.size ? ` — ${T.reuseSummary(reused.size, timings.length)}` : "";
// QUA-208, QUA-261: the summary (the only line a hook shows when all is green) names the checks left to CI, and the option when active.
const CT = ciTexts(lang);
const pendingCi = list.filter((c) => c.ciPending).map((c) => c.name);
const ciSummary = `${pendingCi.length ? ` — ${CT.pending(pendingCi)}` : ""}${withCiChecks ? ` — ${CT.option(list.filter((c) => c.ciPlayed).map((c) => c.name))}` : ""}`;
const summary = `[ia-first] ${failures.length ? T.ko(failures.length, warnings.length, DETAIL) : T.ok(warnings.length, DETAIL)}${heldBack ? ` — ${T.heldBackSummary(heldBack)}` : ""}${ciSummary}${reuseSummary}${slowestSummary}${end.kept ? ` — ${T.keptTmp(end.kept)}` : ""}`;
// Never at the cost of the verdict: a report that cannot be written changes nothing to the exit code.
try {
  mkdirSync(".drwil/evidence", { recursive: true });
  writeFileSync(
    DETAIL,
    `${[
      ...report,
      ...warnings,
      ...failures.map((c) => label(`[ia-first] ✗ ${T.failed} ${c}`)),
      summary,
      `[ia-first] ${T.slowest}`,
      ...slowest.map((t) => `  ${t.ms} ms  ${t.name}`),
    ].join("\n")}\n`,
  );
} catch {}
// In CI the detail file does not outlive the job: the whole ranking goes to the log, before the summary line.
const ranking = process.env.CI ? [`[ia-first] ${T.slowest}`, ...slowest.map((t) => `  ${t.ms} ms  ${t.name}`)] : [];
for (const line of [...shown, ...ranking, summary]) console.log(line);
if (failures.length) process.exitCode = 1;
