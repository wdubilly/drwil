#!/usr/bin/env node
// The release gesture (QUA-341, QUA-342): from the version bump to the published release, in order: version commit on
// a release branch (version, changelog, documents), the project's declared trial (`release.trial`), PR, its CI,
// merge of the very commit tested, main branch CI, required OS, then tag and release by create-release.mjs. At the
// first doubt it stops, publishes nothing and says why; a tag without its release is never a success (exit 3, with
// the catch-up command). It runs only on a human agreement, `{ version, digest }` of the announcement, that nothing
// here creates: its keeper (release-gesture-agreement.mjs) clears it through `onStop` and `onPublished`.
// Usage: node .githooks/release-gesture.mjs — shows the announcement only; poll | agree | run | cancel: the keeper.
// Exit code: 0 published (or announced), 1 stopped with nothing published, 3 publication incomplete or unknown.
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runner } from "./acceptance-sheet.mjs";
import { commitRelease, freeBranch, gitRun, restoreMain } from "./release-gesture-files.mjs";
import { forgeFor } from "./release-gesture-forge.mjs";
import { announcement, prepare } from "./release-gesture-plan.mjs";
import { fill, gestureTexts } from "./release-gesture-texts.mjs";

const CREATE = join(dirname(fileURLToPath(import.meta.url)), "create-release.mjs");
const MINUTES = 60;
const none = () => {};

/** A stop with its cause, thrown by any step. */
class Stop extends Error {}
const must = (cause) => {
  if (cause) throw new Stop(cause);
};

/** The project's declared trial, run on the release commit, its output shown: null or the cause. */
function trial(root, command, T) {
  const r = spawnSync(command, { cwd: root, shell: true, stdio: "inherit", timeout: MINUTES * 60_000 });
  if (r.status !== 0) return fill(T.trialFailed, command);
  return gitRun(root, ["status", "--porcelain"]).stdout ? T.trialDirty : null;
}

/** Version commit, trial, push, PR, CI and merge; `done` records what a stop will have to undo. Returns the commit to tag. */
async function bringToMain({ root, plan, forge, T, done, log }) {
  const { version, main, base } = plan;
  if (!Object.keys(plan.edits).length && !plan.docs.length) {
    if (plan.trial) log(fill(T.trialRunning, plan.trial));
    must(plan.trial && trial(root, plan.trial, T));
    return base;
  }
  done.branch = freeBranch(root, version);
  const commit = commitRelease(root, { ...plan, branch: done.branch, body: T.commitBody });
  must(commit.error && fill(T.commitFailed, commit.error));
  done.sha = commit.sha;
  if (plan.trial) log(fill(T.trialRunning, plan.trial));
  must(plan.trial && trial(root, plan.trial, T));
  const pushed = gitRun(root, ["push", "-q", "origin", done.branch]);
  must(pushed.status !== 0 && fill(T.pushFailed, done.branch, pushed.stderr));
  const body = [T.prBody, ...plan.changelog.map((c) => c.content), plan.commits.map((s) => `- ${s}`).join("\n")].join("\n\n");
  const pr = forge.openPr({ base: main, head: done.branch, title: `Release ${version}`, body });
  must(pr.cause);
  done.pr = pr.number;
  must(await forge.waitCi({ pr: pr.number, sha: commit.sha }));
  const merged = await forge.merge({ pr: pr.number, sha: commit.sha, base, main });
  must(merged.cause);
  done.merged = true;
  // Merged by the base and the tested commit alone: anything else would publish what was not announced.
  const fetched = gitRun(root, ["fetch", "-q", "origin", main]).status === 0;
  const parent = gitRun(root, ["rev-parse", "--verify", "--quiet", `${merged.sha}^1`]).stdout;
  const same = gitRun(root, ["diff", "--quiet", merged.sha, commit.sha]).status === 0;
  must(!(fetched && parent === base && same) && T.otherMerge);
  return merged.sha;
}

/** The main branch moved to the commit to release (fast-forward only). */
function checkout(root, main, sha) {
  for (const args of [
    ["switch", "-q", main],
    ["merge", "-q", "--ff-only", sha],
  ]) {
    const r = gitRun(root, args);
    must(r.status !== 0 && fill(gestureTexts(root).restoreFailed, main, r.stderr));
  }
  must(gitRun(root, ["rev-parse", "HEAD"]).stdout !== sha && gestureTexts(root).moved);
}

/** create-release.mjs, held to the announced version: { status, output }. */
export function createRelease(root, version) {
  const r = spawnSync(process.execPath, [CREATE, "--expect", version], { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return { status: r.status, output: `${r.stdout}${r.stderr}`.trim() };
}

/**
 * What really got published, whatever the script said: { state: "published", url } | { state: "nothing" } |
 * { state: "incomplete", why, catchUp }. An unreachable origin is « incomplete », never « nothing » (QUA-013).
 */
export function outcome(root, { plan, forge, result, T }) {
  const { version, packages } = plan;
  const tags = gitRun(root, ["ls-remote", "--tags", "origin", `refs/tags/${version}`]);
  const create =
    /(gh release create [^\n]+)/.exec(result.output)?.[1] ??
    `gh release create ${version} --verify-tag --title ${version} --generate-notes`;
  if (tags.status !== 0)
    return { state: "incomplete", why: T.unknownState, catchUp: `git ls-remote --tags origin ${version} && gh release view ${version}` };
  if (!tags.stdout) {
    // A local tag never pushed would make the next attempt refuse « already exists ».
    gitRun(root, ["tag", "-d", version]);
    return { state: "nothing" };
  }
  const release = forge.release(version);
  if (!release) return { state: "incomplete", why: T.noRelease, catchUp: create };
  if (release.isDraft || release.tagName !== version || (release.assets ?? []).length < packages.length)
    return {
      state: "incomplete",
      why: T.badRelease,
      catchUp: `gh release view ${version} --web && gh release upload ${version} <tarball> && gh release edit ${version} --draft=false`,
    };
  return { state: "published", url: release.url };
}

/** What a stop undoes and says: the PR closed, the working tree back on the main branch. */
function stopped({ root, plan, forge, done, cause, T }) {
  const lines = [fill(T.stopped, cause)];
  if (done.pr && !done.merged) lines.push(fill(forge.closePr(done.pr) ? T.prLeft : T.prOpen, done.pr));
  if (done.merged) lines.push(fill(T.mergedNote, plan.main));
  if (done.branch && !done.returned) {
    const back = restoreMain(root, { ...plan, branch: done.branch, sha: done.sha });
    if (back.error) lines.push(fill(T.restoreFailed, plan.main, back.error));
    else if (back.kept) lines.push(fill(T.branchKept, done.branch));
  }
  return lines.join("\n");
}

/**
 * Publishes the release agreed on. `deps`: { agreement: { version, digest }, forge, publish, run, log, onStop,
 * onPublished, date, and the forge client's options }. Returns { code, status, message, version }.
 */
export async function runGesture(root, deps = {}) {
  const { agreement, log = none, onStop = none, onPublished = none, publish = createRelease } = deps;
  const T = gestureTexts(root);
  const end = (code, status, message, cause) => {
    const result = { code, status, message, version: agreement?.version, cause };
    (status === "published" ? onPublished : onStop)(result);
    return result;
  };
  const refuse = (cause) => end(1, "stopped", fill(T.stopped, cause), cause);
  if (!agreement?.version || !agreement.digest) return refuse(T.noAgreement);
  const found = prepare(root, deps);
  if (!found.ok) return refuse(found.cause);
  const { plan } = found;
  if (plan.version !== agreement.version) return refuse(fill(T.otherVersion, plan.version, agreement.version));
  if (plan.digest !== agreement.digest) return refuse(T.otherContent);
  const forge = deps.forge ?? forgeFor(plan.forge, { ...deps, root, log });
  const done = {};
  let result = null;
  try {
    const sha = await bringToMain({ root, plan, forge, T, done, log });
    must(await forge.waitMainCi(sha));
    must(await forge.waitRequiredOs({ sha, main: plan.main, required: plan.requiredOs, run: deps.run ?? runner(root) }));
    checkout(root, plan.main, sha);
    done.returned = true;
    result = { status: null, output: "" };
    result = publish(root, plan.version);
    log(result.output);
  } catch (e) {
    const cause = e instanceof Stop ? e.message : fill(T.unexpected, e.message);
    // Publishing not started: nothing can have been published.
    if (!result) return end(1, "stopped", stopped({ root, plan, forge, done, cause, T }), cause);
    result.output = `${result.output}\n${cause}`;
  }
  const seen = outcome(root, { plan, forge, result, T });
  if (seen.state === "published") return end(0, "published", fill(T.published, plan.version, seen.url));
  if (seen.state === "incomplete") {
    const message = `${fill(T.incomplete, plan.version, seen.why)}\n${fill(T.catchUp, seen.catchUp)}`;
    return end(3, "incomplete", message, seen.why);
  }
  const cause = fill(T.publishFailed, result.output);
  return end(1, "stopped", stopped({ root, plan, forge, done, cause, T }), cause);
}

/** The command line: the announcement, never a publication. Returns the exit code. */
export function main(root, { log = console.log, error = console.error } = {}) {
  const T = gestureTexts(root);
  const found = prepare(root);
  if (!found.ok) {
    error(fill(T.refused, found.cause));
    return 1;
  }
  log(`${announcement(found.plan, T)}\n${T.announceOnly}`);
  return 0;
}

// Root: the repository holding the current folder; the release scripts read from it.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const top = gitRun(process.cwd(), ["rev-parse", "--show-toplevel"]);
  if (top.status === 0) process.chdir(top.stdout);
  const args = process.argv.slice(2);
  // Loaded on demand and never awaited at top level: it imports this file back.
  const keeper = () => import("./release-gesture-agreement.mjs").then((m) => m.command(process.cwd(), args));
  const kept = ["poll", "agree", "run", "cancel"].includes(args[0]);
  Promise.resolve(kept ? keeper() : main(process.cwd())).then((code) => {
    process.exitCode = code;
  });
}
