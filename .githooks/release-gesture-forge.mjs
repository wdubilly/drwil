// The forge side of the release gesture (release-gesture.mjs): open the version PR, wait for its CI, merge the very
// commit tested, wait for the main branch's CI and for the required OS, read what got published. Every doubt is a
// cause to stop, never a go (QUA-013). One client per forge, same methods: GitHub (`gh`) today.
import { config } from "./briefs.mjs";
import { testedOs } from "./acceptance-sheet.mjs";
import { ghRun } from "./merge-auto-forge.mjs";
import { ALERT_TITLE } from "./pr-watch-main.mjs";
import { texts as watchTexts, watch } from "./pr-watch.mjs";
import { fill, gestureTexts } from "./release-gesture-texts.mjs";
import { gitRun } from "./release-gesture-files.mjs";

const OK = new Set(["success", "skipped", "neutral"]);

export function githubForge({ root, gh = ghRun, sleep, now = Date.now, interval = 15_000, minutes = 60, log = () => {} }) {
  const T = gestureTexts(root);
  const wait = sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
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
  const failedRun = (runs) => runs.find((r) => r.status === "completed" && !OK.has(r.conclusion));
  const mainTip = (main) => gitRun(root, ["ls-remote", "origin", `refs/heads/${main}`]).stdout.split(/\s/)[0];
  const short = (sha) => sha.slice(0, 7);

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
    /** Every push run of `sha` over and green, seen twice in a row (another workflow may register late), no alert issue. */
    async waitMainCi(sha) {
      let green = 0;
      return until(
        () => {
          const runs = runsOf(sha);
          const issues = json(["issue", "list", "--state", "open", "--search", `${ALERT_TITLE} in:title`, "--json", "number,title"]);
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
    },
    /** Each OS of `required` tested green on `sha` (QUA-268), the workflow run by the gesture if needed. */
    async waitRequiredOs({ sha, main, required, run }) {
      // A malformed or empty setting is create-release's to judge: it refuses before any tag.
      if (!Array.isArray(required) || !required.length || !required.every((o) => typeof o === "string" && o)) return null;
      const missing = () => {
        const { os } = testedOs(run, sha);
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
      return until(
        () => {
          const mine = (runsOf(sha) ?? []).filter((x) => x.event === "workflow_dispatch" && !before.has(x.databaseId));
          const red = failedRun(mine);
          if (red) return fill(T.osFailed, short(sha), red.workflowName ?? red.databaseId);
          left = missing();
          if (!left.length) return null;
          return mine.length && mine.every((x) => x.status === "completed") ? fill(T.osMissing, short(sha), left.join(", ")) : undefined;
        },
        () => fill(T.osMissing, short(sha), left.join(", ")),
      );
    },
    /** The release of `version` on the forge: { isDraft, tagName, assets, url } or null. */
    release: (version) => json(["release", "view", version, "--json", "tagName,isDraft,assets,url"]),
  };
}

/** The client of `forge`; null when the gesture does not know it (release-gesture-plan.mjs refuses it first). */
export const forgeFor = (forge, options) => (forge === "github" ? githubForge(options) : null);
