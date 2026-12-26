// The forge side of the release gesture (release-gesture.mjs): open the version PR, wait for its CI, merge the very
// commit tested, wait for the main branch's CI and for the required OS, read what got published. Every doubt is a
// cause to stop, never a go (QUA-013). One client per forge, same methods: GitHub (`gh`) here, GitLab (`glab`) in
// release-gesture-gitlab.mjs (QUA-347).
import { config } from "./briefs.mjs";
import { countedJobs, testedOs } from "./acceptance-sheet-ci.mjs";
import { ghRun } from "./merge-auto-forge.mjs";
import { ALERT_TITLE } from "./pr-watch-main.mjs";
import { texts as watchTexts, watch } from "./pr-watch.mjs";
import { forgeTexts, gitlabForge } from "./release-gesture-gitlab.mjs";
import { fill, gestureTexts } from "./release-gesture-texts.mjs";
import { gitRun } from "./release-gesture-files.mjs";

export { forgeTexts };

const OK = new Set(["success", "skipped", "neutral"]);
const failedRun = (runs) => runs.find((r) => r.status === "completed" && !OK.has(r.conclusion));
const short = (sha) => sha.slice(0, 7);

/** What every client waits with, and the one reading of the main branch's CI. */
export function forgeKit({ root, sleep, now = Date.now, interval = 15_000, minutes = 60 }) {
  const wait = sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  const mainTip = (main) => gitRun(root, ["ls-remote", "origin", `refs/heads/${main}`]).stdout.split(/\s/)[0];

  /** Calls `look` until it returns something else than undefined, or `onTimeout()` at the time limit. */
  async function until(look, onTimeout) {
    const end = now() + minutes * 60_000;
    for (;;) {
      const seen = look();
      if (seen !== undefined) return seen;
      if (now() >= end) return onTimeout();
      await wait(interval);
    }
  }

  /**
   * Every push run of `sha` (`runsOf`) over and green, seen twice in a row (another one may register late), no alert
   * issue (`openIssues`): null, or the cause. Both readings give null when unreadable.
   */
  function greenMain(T, sha, runsOf, openIssues) {
    let green = 0;
    return until(
      () => {
        const runs = runsOf();
        const issues = openIssues(ALERT_TITLE);
        if (!Array.isArray(runs) || !Array.isArray(issues)) return fill(T.unreadable, short(sha));
        const pushed = runs.filter((r) => r.event === "push");
        const red = failedRun(pushed);
        if (red) return fill(T.mainRed, short(sha), red.workflowName ?? red.databaseId);
        const issue = issues.find((i) => String(i.title).startsWith(ALERT_TITLE));
        if (issue) return fill(T.mainIssue, issue.number);
        const done = pushed.every((r) => r.status === "completed") && pushed.some((r) => r.conclusion === "success");
        green = done && green === pushed.length ? -1 : done ? pushed.length : 0;
        return green < 0 ? null : undefined;
      },
      () => fill(T.mainTimeout, short(sha)),
    );
  }

  return { wait, until, mainTip, greenMain, now, interval, minutes };
}

export function githubForge(options) {
  const { root, gh = ghRun, log = () => {} } = options;
  const { wait, until, mainTip, greenMain, now, interval, minutes } = forgeKit(options);
  const T = gestureTexts(root);
  const said = (r) => `${r.stderr ?? ""}${r.stdout ?? ""}`.trim() || "gh";
  const json = (args) => {
    const r = gh(args);
    try {
      return r.status === 0 ? JSON.parse(r.stdout) : null;
    } catch {
      return null;
    }
  };
  const runsOf = (sha) =>
    json(["run", "list", "--commit", sha, "--json", "databaseId,status,conclusion,event,workflowName", "--limit", "100"]);

  return {
    tool: "gh",
    openPr({ base, head, title, body }) {
      const r = gh(["pr", "create", "--base", base, "--head", head, "--title", title, "--body", body]);
      const number = r.status === 0 ? /\/pull\/(\d+)/.exec(r.stdout)?.[1] : null;
      return number ? { number } : { cause: fill(T.prFailed, said(r)) };
    },
    /** The PR's CI green on `sha`, by pr-watch's own reading (QUA-100): null, or the cause. */
    async waitCi({ pr, sha }) {
      const r = await watch({
        root,
        pr,
        timeout: minutes,
        interval,
        sleep: wait,
        now,
        log,
        gh: json,
        localHead: () => sha,
        T: watchTexts(root),
      });
      return r.code === 0 ? null : fill(T.ciFailed, r.message);
    },
    /** Merges `pr` at `sha` only, the main branch still at `base`: { sha } (merge commit) or { cause }. */
    async merge({ pr, sha, base, main }) {
      if (mainTip(main) !== base) return { cause: T.moved };
      const r = gh(["pr", "merge", pr, "--merge", "--match-head-commit", sha]);
      if (r.status !== 0) return { cause: fill(T.mergeFailed, said(r)) };
      return until(
        () => {
          const v = json(["pr", "view", pr, "--json", "state,mergeCommit"]);
          return v?.state === "MERGED" && v.mergeCommit?.oid ? { sha: v.mergeCommit.oid } : undefined;
        },
        () => ({ cause: fill(T.notMerged, pr) }),
      );
    },
    closePr: (pr) => gh(["pr", "close", pr]).status === 0,
    /** The main branch's CI green on `sha`: null, or the cause. */
    waitMainCi: (sha) =>
      greenMain(
        T,
        sha,
        () => runsOf(sha),
        (title) => json(["issue", "list", "--state", "open", "--search", `${title} in:title`, "--json", "number,title"]),
      ),
    /** Each OS of `required` tested green on `sha` (QUA-268), the workflow run by the gesture if needed. */
    async waitRequiredOs({ sha, main, required, run }) {
      // A malformed or empty setting is create-release's to judge: it refuses before any tag.
      if (!Array.isArray(required) || !required.length || !required.every((o) => typeof o === "string" && o)) return null;
      const untested = () => fill(T.osMissing, short(sha), `${left.join(", ")} (${countedJobs(root)})`);
      const missing = () => {
        const { os } = testedOs(run, sha, root);
        return required.filter((o) => !os.includes(o));
      };
      let left = missing();
      if (!left.length) return null;
      const workflow = config(root)
        .ciFiles?.map((f) => /^\.github\/workflows\/([^/]+\.ya?ml)$/.exec(f)?.[1])
        .find(Boolean);
      if (!workflow) return fill(T.noWorkflow, short(sha), left.join(", "));
      // The workflow runs on the branch's tip: moved, it would test another commit.
      if (mainTip(main) !== sha) return T.moved;
      // Unreadable, an earlier run could not be told from the one about to start.
      const listed = runsOf(sha);
      if (!listed) return fill(T.unreadable, short(sha));
      const before = new Set(listed.map((r) => r.databaseId));
      const r = gh(["workflow", "run", workflow, "--ref", main]);
      if (r.status !== 0) return fill(T.dispatchFailed, said(r));
      return until(() => {
        const mine = (runsOf(sha) ?? []).filter((x) => x.event === "workflow_dispatch" && !before.has(x.databaseId));
        const red = failedRun(mine);
        if (red) return fill(T.osFailed, short(sha), red.workflowName ?? red.databaseId);
        left = missing();
        if (!left.length) return null;
        return mine.length && mine.every((x) => x.status === "completed") ? untested() : undefined;
      }, untested);
    },
    /** The release of `version` on the forge: { isDraft, tagName, assets, url } or null. */
    release: (version) => json(["release", "view", version, "--json", "tagName,isDraft,assets,url"]),
  };
}

/** The client of `forge`; null when the gesture does not know it. */
export const forgeFor = (forge, options) =>
  forge === "gitlab" ? gitlabForge(options, forgeKit(options)) : forge === "github" ? githubForge(options) : null;

/** The commands a human catches up with, by the client's tool: create the release, read it, repair it. */
export function releaseCommands(tool, version) {
  if (tool === "glab")
    return {
      create: `glab release create ${version} --name ${version} --notes ${version} --no-update`,
      view: `glab release view ${version}`,
      repair: `glab release view ${version} && glab release upload ${version} <tarball>`,
    };
  return {
    create: `gh release create ${version} --verify-tag --title ${version} --generate-notes`,
    view: `gh release view ${version}`,
    repair: `gh release view ${version} --web && gh release upload ${version} <tarball> && gh release edit ${version} --draft=false`,
  };
}
