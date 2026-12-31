#!/usr/bin/env node
// Follows the CI of a pull request (QUA-100): waits until its checks are over (`gh pr view`, or REST when GraphQL is refused,
// forge-rest.mjs; on GitLab, the merge request's pipeline through `glab`, QUA-262), then says « green », « merged » or « red »
// with the failing checks, to fix, never bypass (QUA-019). Without gh reachable, or past the time limit, the follow-up is « not
// run », never « green » (QUA-013). Once the PR is merged, it follows the main branch's CI on the merge commit and writes the
// proof a queue needs before its next workstream (QUA-251, pr-watch-main.mjs), within the same time limit (GitHub only). QUA-262:
// the checks left to CI (`runAt: ["ci"]`) are proven by that CI alone: green names them, anything else says the workstream stays
// in CLOSING. QUA-100: a skipped or neutral check never counts as passed; a verdict is said only on the PR's head equal to the
// local commit of its branch; no CI yet is waited for during a grace period counted inside the time limit; every forge call has a
// time limit. Its merge scheduled, a green PR is followed until git sees it merged, or until the forge is seen holding it: why, as
// far as it can be read, and what to do next (pr-watch-held.mjs); not scheduled, green says so, with the command that schedules it.
// Usage: node .githooks/pr-watch.mjs [<pr or mr number>] [--timeout <minutes>]
// Exit code: 0 green, or merged and main branch's CI green; 1 red, closed unmerged, merge held, main CI red or alert issue; 2 not run.
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { changeForge, ciChecks, lookMr } from "./close-checks.mjs";
import { withRest } from "./forge-rest.mjs";
import { ghJson, look, lookGitlab, localTip, patient, traced } from "./merge-auto-forge.mjs";
import { holder } from "./pr-watch-held.mjs";
import { followMain, keepView, mergedInMain, scheduledMerge } from "./pr-watch-main.mjs";
import { fill, texts } from "./pr-watch-texts.mjs";

/** Grace period for the PR's CI to appear: a push to a branch with an open PR runs a skipped CI before the PR's own. */
export const GRACE_MS = 3 * 60_000;

// Reading the forge lives in merge-auto-forge.mjs; re-exported for close.mjs and the tests.
export { bucket, ciOf, ghJson, localTip, look } from "./merge-auto-forge.mjs";
export { texts };

/**
 * Waits until the PR's (or MR's, `forge` "gitlab") CI is over, then, once merged, the main branch's CI (GitHub); at most
 * `timeout` minutes; returns { code, message }. `ci`: the checks left to CI, named by every verdict (QUA-262).
 */
export async function watch({ root = process.cwd(), pr, timeout = 30, interval = 15_000, forge = "github", ci = [], sleep, ...rest }) {
  const run = traced((line) => rest.log?.(line), withRest());
  const { gh = (a) => ghJson(a, run), glab = (a) => ghJson(a, run, "glab"), now = Date.now, log = () => {}, T = texts() } = rest;
  const { localHead = (branch) => localTip(root, branch), inMain = (head) => mergedInMain(root, head) } = rest;
  const wait = sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  const start = now();
  const end = start + timeout * 60_000;
  // The grace period counts inside the time limit, never on top of it.
  const graceEnd = Math.min(start + GRACE_MS, end);
  const graceMin = Math.round((graceEnd - start) / 60_000);
  const gitlab = forge === "gitlab";
  const name = (n) => fill(gitlab ? T.mr : T.pr, n);
  const proven = (ok, message) => `${message}${ci.length ? fill(ok ? T.ciProven : T.ciUnproven, ci.join(", ")) : ""}`;
  const done = (code, message) => ({ code, message: proven(code === 0, message) });
  const short = (sha) => String(sha ?? "?").slice(0, 7);
  const seen = keepView(glab);
  const readPr = patient(() => (gitlab ? lookGitlab(pr, seen.glab, lookMr) : look(pr, gh)), { wait, now, end, interval });
  const hold = holder({ gitlab, gh, glab, now, name, T });
  let scheduled = false;
  for (;;) {
    let s = await readPr();
    if (s.state === "not-run") return done(2, fill(T.notRun, gitlab ? T.noGlab : T.noGh));
    if (s.state === "closed") return done(1, fill(T.closed, name(s.number)));
    // A verdict on another commit than the local one is not this push's: wait for the PR's head to catch up.
    const local = localHead(s.branch);
    if (local && s.head !== local) {
      const stale = fill(T.stale, short(s.head), short(local));
      if (now() >= end) return done(2, fill(T.notRun, fill(T.timeout, timeout, name(s.number)) + stale));
      log(fill(T.staleWaiting, name(s.number), short(s.head), short(local)));
      await wait(interval);
      continue;
    }
    const inGrace = now() < graceEnd;
    const green = s.state === "green" && !(s.early && inGrace);
    let git = null;
    let off = false;
    if (green) ({ s, git, off } = scheduledMerge(s, { gitlab, view: seen.view, gh, inMain, scheduled }));
    else hold.reset();
    if (git) scheduled = true;
    if (s.state === "merged" && gitlab) {
      const code = s.ci === "green" ? 0 : s.ci === "red" ? 1 : 2;
      return done(code, `${fill(T.merged, name(s.number))}\n${fill(T.mrMerged, T.states[s.ci])}`);
    }
    if (s.state === "merged") {
      const main = await followMain({ root, pr: s.number, sha: s.mergeCommit, gh, wait, now, end, interval, log, T });
      return { code: main.code, message: `${fill(T.merged, name(s.number))}\n${main.message}` };
    }
    if (s.state === "red") return done(1, fill(T.red, name(s.number), s.failed.join(", ")));
    if (green && !git) return done(0, fill(T.green, name(s.number), s.total) + (off ? fill(T.notScheduled, s.number) : ""));
    const held = git && hold.why({ n: s.number, view: seen.view, off, last: now() >= end });
    // The checks left to CI were played by this green CI: only the merge is held.
    if (held) return { code: 1, message: proven(true, held) };
    if (s.state === "none" && !inGrace) return done(2, fill(T.notRun, fill(T.noChecks, name(s.number), graceMin)));
    if ((s.state === "pending" || git) && now() >= end) {
      const parts = [
        s.running?.length ? fill(T.running, s.running.join(", ")) : "",
        s.queued?.length ? fill(T.queued, s.queued.join(", ")) : "",
        git ? fill(T.autoPending, git.state === "not-run" ? T.noFetch : "") : "",
      ];
      return done(2, fill(T.notRun, fill(T.timeout, timeout, name(s.number)) + parts.join("")));
    }
    const waiting = git ? T.autoWaiting : s.state === "pending" ? T.waiting : T.graceWaiting;
    log(fill(waiting, name(s.number), s.state === "pending" ? s.pending : graceMin));
    await wait(interval);
  }
}

/** Command line: `[<pr>] [--timeout <minutes>]`. */
export function parseArgs(argv) {
  const i = argv.indexOf("--timeout");
  const timeout = i >= 0 ? Number(argv[i + 1]) || 30 : 30;
  const pr = argv.find((a, j) => /^\d+$/.test(a) && argv[j - 1] !== "--timeout");
  return { pr, timeout };
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const interval = Number(process.env.DRWIL_PR_WATCH_INTERVAL) || 15_000;
  // The proof goes to the repository's root, wherever the script is run from.
  const top = spawnSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" });
  const root = top.status === 0 ? top.stdout.trim() : process.cwd();
  const options = { forge: changeForge(root), ci: ciChecks(root), T: texts(root) };
  // QUA-249: no top-level await, this hook is imported by close.mjs.
  watch({ ...parseArgs(process.argv.slice(2)), root, interval, log: console.log, ...options }).then((r) => {
    (r.code === 0 ? console.log : console.error)(r.message);
    process.exitCode = r.code;
  });
}
