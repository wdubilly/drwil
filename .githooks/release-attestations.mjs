#!/usr/bin/env node
// Human attestations and the release (QUA-371, QUA-372, QUA-373): nothing is released while one is due, or while the correction of a
// refused one is awaited. Read by create-release.mjs and release-gesture-plan.mjs, and by the CI on a version pull request or tag, which
// a release published by hand cannot avoid. It attests nothing: the human answers the polls it proposes.
//   refused <ID> --fact "<reason>"   the human refused: opens the intent that holds the release until it is removed, once corrected
//                                    (the poll's hook opens it itself, `refusedAtPoll`)
//   list                             shows in CI the attestations a version brings (QUA-382, release-attestations-list.mjs)
//   ci                               refuses a version pull request (its branch on GitLab) or tag; needs `release.attestationsInCi`
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { releaseVerdict, runner, verifyJson } from "./acceptance-sheet.mjs";
import { config } from "./briefs.mjs";
import { readContracts } from "./contracts.mjs";
import { fill } from "./create-release-texts.mjs";
import { packageVersions, publicPackages } from "./create-release-version.mjs";
import { gitRun } from "./release-gesture-files.mjs";
import { attestationList, publish } from "./release-attestations-list.mjs";
import { TEXTS } from "./release-attestations-texts.mjs";
import { intentsDir } from "./state-limits.mjs";

const FIELD = /^\*\*(?:Attestation refusée|Refused attestation)\*\*\s*:\s*`([^`]+)`/m;
const texts = (root) => TEXTS[config(root).lang === "en" ? "en" : "fr"];
const registry = (root) => join(root, config(root).dirs?.contracts ?? "docs/contracts.md");

/** The refused attestations whose correction is awaited: `[{ id, file }]`, one per intent that names one. */
export function refusedAttestations(root) {
  const dir = intentsDir(root);
  const files = existsSync(join(root, dir)) ? readdirSync(join(root, dir)).filter((f) => f.endsWith(".md")) : [];
  return files
    .map((f) => ({ id: FIELD.exec(readFileSync(join(root, dir, f), "utf8"))?.[1], file: posix.join(dir, f) }))
    .filter((r) => r.id);
}

/** `drwil due --json` of the project's own drwil: `{ due }`, or `{ error }`; an answer not understood is never « nothing due ». */
function dueList(root, run, T) {
  const bin = join(root, "node_modules", "drwil", "bin", "drwil.js");
  if (!existsSync(bin)) return { error: T.noDrwil };
  try {
    const { exitCode, due, errors } = JSON.parse(run(process.execPath, [bin, "due", "--json"], { any: true }));
    if (exitCode === (due?.length ? 1 : 0) && Array.isArray(due)) return { due };
    return { error: errors?.join(" ; ") || T.mute };
  } catch {
    return { error: T.mute };
  }
}

/** Held only by the main-branch rule, not applicable in CI: excused like its failure (`releaseVerdict`). */
const onlyMainBranch = (k) =>
  !k.manual && k.checks.some((c) => c.id === "main-branch") && k.checks.every((c) => c.status === "ok" || c.id === "main-branch");

/**
 * Why the verdict of `drwil verify` refuses the release, or null; the list of due attestations judges no check. Nothing being due any
 * more, a MANUAL verdict names a proof that list cannot see: a check not applicable here, a criterion without proof.
 */
function verdictProblem(root, run, T) {
  const json = verifyJson(root, run);
  const { status } = releaseVerdict(json);
  if (status === "pass") return null;
  if (!status) return T.noVerdict;
  const results = json.results ?? [];
  const open = results.filter((k) => k.status === "manual" && (k.severity ?? "blocking") === "blocking" && !onlyMainBranch(k));
  const main = results.some((k) => k.status === "manual" && onlyMainBranch(k));
  if (status === "manual" && main && !open.length && (json.criteria ?? []).every((c) => c.status === "pass")) return null;
  const failed = [...results.filter((k) => ["fail", "error"].includes(k.status)), ...open].map((k) => k.id);
  return fill(T.verdict, status.toUpperCase(), failed.length ? ` (${failed.join(", ")})` : "");
}

/**
 * Why the human attestations refuse the release, or null. `verdict`: also requires a passing verdict, once nothing is due.
 * A project with neither a registry nor drwil (the release scripts alone) has no contract to attest.
 */
export function dueBarrier(root, { run = runner(root), verdict = false } = {}) {
  if (!existsSync(registry(root)) && !existsSync(join(root, "node_modules", "drwil"))) return null;
  const T = texts(root);
  const { due = [], error } = dueList(root, run, T);
  const refused = refusedAttestations(root);
  const lines = error ? [fill(T.unknown, error)] : [];
  if (refused.length) lines.push(fill(T.refused, refused.length), ...refused.map((r) => `  - ${r.id} : ${r.file}`));
  if (due.length) {
    lines.push(fill(T.due, due.length), ...due.map((k) => `  - ${fill(T.title, k.id, k.title)}${k.manual ? ` : ${k.manual}` : ""}`));
    const ids = due.map((k) => k.id).filter((id) => !refused.some((r) => r.id === id));
    if (ids.length) lines.push(T.how);
    for (let i = 0; i < ids.length; i += 4) lines.push(fill(T.poll, ids.slice(i, i + 4).join(" ")));
    lines.push(T.after);
  }
  if (lines.length) return lines.join("\n");
  return verdict ? verdictProblem(root, run, T) : null;
}

/** Opens the intent of a refused attestation: `{ code, message }`; an intent already open is kept as it is. */
export function openRefusal(root, id, fact, { now = new Date() } = {}) {
  const T = texts(root);
  const known = existsSync(registry(root)) ? readContracts(readFileSync(registry(root), "utf8")) : [];
  const contract = known.find((k) => k.id === id && !k.retired && (k.manual || k.checks === null));
  if (!contract) return { code: 1, message: fill(T.notHuman, id) };
  const file = refusedAttestations(root).find((r) => r.id === id)?.file;
  if (file) return { code: 0, message: fill(T.open, file) };
  const path = posix.join(intentsDir(root), `${T.file}-${id.toLowerCase()}.md`);
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), T.intent(contract, fact.replace(/\s+/g, " ").trim(), now.toISOString().slice(0, 10)));
  return { code: 0, message: fill(T.opened, path) };
}

/** The human's refusal, read by the poll's hook: one intent per contract; the messages. */
export const refusedAtPoll = (root, ids) => ids.map((id) => openRefusal(root, id, texts(root).atPoll).message);

/** What this CI run judges: `{ tag }`, `{ branch, target }` for a pull request (its branch on GitLab), or `{}`. */
function subject(env) {
  const tag = /^refs\/tags\/(.+)/.exec(env.GITHUB_REF ?? "")?.[1] ?? env.CI_COMMIT_TAG;
  if (tag) return { tag };
  const branch = env.GITHUB_HEAD_REF || env.CI_COMMIT_BRANCH;
  const target = env.GITHUB_BASE_REF || env.CI_DEFAULT_BRANCH;
  return branch && target && (env.GITHUB_BASE_REF || branch !== target) ? { branch, target } : {};
}

/** The pull request releases a version: the release gesture's branch, or a published package whose version it changes. */
function changesVersion(root, { branch, target }, T) {
  if (/^release\/v\d/.test(branch)) return true;
  // From the merge base: a branch merely behind a version already merged changes none.
  const base = gitRun(root, ["merge-base", "HEAD", `origin/${target}`]).stdout;
  if (!base) throw new Error(fill(T.noBase, target));
  return packageVersions(publicPackages()).some(({ dir, version }) => {
    const old = gitRun(root, ["show", `${base}:${posix.join(dir, "package.json")}`]);
    return old.status === 0 && JSON.parse(old.stdout).version !== version;
  });
}

/** Whether this run publishes a version: its tag, or a pull request that changes one. */
const publishes = (root, seen, T) => (seen.tag ? /^v\d+\.\d+\.\d+$/.test(seen.tag) : seen.branch && changesVersion(root, seen, T));

/** The CI step: `{ code, message }`. The setting counts on either side of the pull request, the team mode only on both: the one that changes them is still judged. */
export function ciStep(root, env = process.env) {
  const T = texts(root);
  const seen = subject(env);
  try {
    const { release } = config(root);
    const old = seen.target ? gitRun(root, ["show", `origin/${seen.target}:.drwil/ia-first.json`]).stdout : "";
    const base = old ? JSON.parse(old).release : release;
    if (!release?.attestationsInCi && !base?.attestationsInCi) return { code: 0, message: T.off };
    if (release?.mode === "team" && base?.mode === "team") {
      if (seen.target && !old) throw new Error(fill(T.noBase, seen.target));
      return { code: 0, message: T.team };
    }
    if (!publishes(root, seen, T)) return { code: 0, message: T.ordinary };
    const name = seen.tag ?? seen.branch;
    const cause = dueBarrier(root);
    if (!cause) return { code: 0, message: fill(T.ok, name) };
    return { code: 1, message: `${fill(T.barred, name, cause)}${seen.tag ? `\n${T.tagged}` : ""}` };
  } catch (e) {
    return { code: 1, message: fill(T.barred, "CI", e.message) };
  }
}

/** The CI's list of the attestations of a version: always 0, a display refuses nothing; what could not be listed is said. */
function list(root, env = process.env) {
  const T = texts(root);
  const seen = subject(env);
  const version = seen.tag ?? seen.branch;
  try {
    if (!publishes(root, seen, T)) console.log(T.list.ordinary);
    else
      publish(
        attestationList(root, { version, tag: seen.tag, registry: config(root).dirs?.contracts ?? "docs/contracts.md", T: T.list }),
        env,
      );
  } catch (e) {
    publish(fill(T.list.failed, version, e.message), env);
  }
  return 0;
}

/** The command line; returns the exit code. */
function main(root, [command, id, flag, fact, ...rest]) {
  if (command === "list" && !id) return list(root);
  let r = { code: 2, message: texts(root).usage };
  if (command === "ci" && !id) r = ciStep(root);
  else if (command === "refused" && flag === "--fact" && fact?.trim() && !rest.length) r = openRefusal(root, id, fact);
  (r.code ? console.error : console.log)(r.message);
  return r.code;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)))
  process.exitCode = main(process.cwd(), process.argv.slice(2));
