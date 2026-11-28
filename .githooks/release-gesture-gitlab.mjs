// The GitLab side of the release gesture (QUA-347): the client behind release-gesture-forge.mjs, through `glab`, with
// GitHub's methods and causes to stop, GitLab's answers read in GitHub's shape. Also its messages that name a command.
import { glabRun, mergeStatus } from "./merge-auto-forge.mjs";
import { texts as watchTexts, watch } from "./pr-watch.mjs";
import { fill, gestureLang, TEXTS } from "./release-gesture-texts.mjs";

const MESSAGES = {
  fr: {
    prFailed: "MR non ouverte : {0}",
    ciFailed: "CI de la MR non verte : {0}",
    notMerged: "fusion de la MR !{0} non constatée",
    unreadable: "CI illisible sur {0} (glab en échec)",
    prLeft: "La MR !{0} a été fermée sans fusion.",
    prOpen: "La MR !{0} n'a pas pu être fermée : la fermer avant tout (`glab mr close {0}`).",
    interrupted:
      "Une publication interrompue a laissé : {0} (branche courante : {1}). Fermer la MR de cette branche si elle est ouverte (`glab mr close <branche>`) et revenir sur la branche principale (`git switch`) avant de relancer.",
    noProject: "réglages du projet GitLab illisibles : MR non fusionnée",
    fastForward:
      "le projet GitLab fusionne en avance rapide : le geste exige des commits de fusion (réglages GitLab, Merge requests, « Merge method »)",
    notReady: "GitLab n'a pas fini de dire si la MR !{0} peut être fusionnée",
    announceNoCommit: "[release] aucun fichier à modifier : pas de MR, la release part de la branche principale",
    yesDescription: "Version, MR, fusion, CI, tag et release, sans autre geste ; au moindre échec, rien n'est publié",
    mergedNote:
      "La version est fusionnée sur {0}, sans tag ni release : corriger la cause (par une MR si c'est le code), puis relancer le geste.",
  },
  en: {
    prFailed: "MR not opened: {0}",
    ciFailed: "MR CI not green: {0}",
    notMerged: "merge of MR !{0} not seen",
    unreadable: "CI unreadable on {0} (glab failed)",
    prLeft: "MR !{0} was closed without merge.",
    prOpen: "MR !{0} could not be closed: close it first (`glab mr close {0}`).",
    interrupted:
      "An interrupted publication left: {0} (current branch: {1}). Close that branch's MR if it is open (`glab mr close <branch>`) and switch back to the main branch (`git switch`) before running again.",
    noProject: "GitLab project settings unreadable: MR not merged",
    fastForward:
      'the GitLab project merges by fast-forward: the gesture needs merge commits (GitLab settings, Merge requests, "Merge method")',
    notReady: "GitLab has not finished telling whether MR !{0} can be merged",
    announceNoCommit: "[release] no file to modify: no MR, the release starts from the main branch",
    yesDescription: "Version, MR, merge, CI, tag and release, with no other gesture; at the first failure nothing is published",
    mergedNote:
      "The version is merged into {0}, with no tag nor release: fix the cause (through an MR if it is the code), then run the gesture again.",
  },
};

/** The gesture's messages for `forge`, in the project's language. */
export function forgeTexts(root, forge) {
  const lang = gestureLang(root);
  return forge === "gitlab" ? { ...TEXTS[lang], ...MESSAGES[lang] } : TEXTS[lang];
}

/** Required OS asked for (QUA-268): only absent or empty asks for none; GitLab's CI cannot prove any of them. */
export const asksOs = (required) => required !== undefined && !(Array.isArray(required) && !required.length);

const MERGE_COMMITS = new Set(["merge", "rebase_merge"]);
// Right after its pipeline, GitLab may still be computing whether the MR can be merged.
const COMPUTING = new Set(["UNKNOWN", "CI_STILL_RUNNING"]);
const OVER = { success: "success", skipped: "skipped", failed: "failure", canceled: "cancelled" };

/** A pipeline in the shape of a GitHub run; only the main branch's push pipelines count as « push ». */
const asRun = (p, main) => ({
  databaseId: p.id,
  workflowName: `pipeline #${p.id}`,
  event: p.source === "push" && p.ref === main ? "push" : "other",
  status: Object.hasOwn(OVER, p.status) ? "completed" : "in_progress",
  conclusion: OVER[p.status] ?? null,
});

/** `kit`: the waiting and main-branch readings shared with GitHub's client (release-gesture-forge.mjs). */
export function gitlabForge({ root, glab = glabRun, log = () => {} }, kit) {
  const T = forgeTexts(root, "gitlab");
  const said = (r) => `${r.stderr ?? ""}${r.stdout ?? ""}`.trim() || "glab";
  const json = (args) => {
    const r = glab(args);
    try {
      return r.status === 0 ? JSON.parse(r.stdout) : null;
    } catch {
      return null;
    }
  };
  const project = (path) => json(["api", `projects/:id${path}`]);
  const view = (mr) => json(["mr", "view", String(mr), "--output", "json"]);

  return {
    tool: "glab",
    openPr({ base, head, title, body }) {
      const r = glab(["mr", "create", "--source-branch", head, "--target-branch", base, "--title", title, "--description", body, "--yes"]);
      const number = r.status === 0 ? /\/merge_requests\/(\d+)/.exec(r.stdout)?.[1] : null;
      return number ? { number } : { cause: fill(T.prFailed, said(r)) };
    },
    /** The MR's pipeline green on `sha`, by pr-watch's own reading (QUA-100): null, or the cause. */
    async waitCi({ pr, sha }) {
      const r = await watch({
        root,
        pr,
        forge: "gitlab",
        timeout: kit.minutes,
        interval: kit.interval,
        sleep: kit.wait,
        now: kit.now,
        log,
        glab: json,
        localHead: () => sha,
        T: watchTexts(root),
      });
      return r.code === 0 ? null : fill(T.ciFailed, r.message);
    },
    /** Merges `pr` at `sha` only, the main branch still at `base`: { sha } (merge commit) or { cause }. */
    async merge({ pr, sha, base, main }) {
      // Fast-forward leaves no merge commit to check: refused before merging, never discovered after.
      const method = project("")?.merge_method;
      if (!method) return { cause: T.noProject };
      if (!MERGE_COMMITS.has(method)) return { cause: T.fastForward };
      const ready = await kit.until(
        () => {
          const mr = view(pr);
          return mr && !COMPUTING.has(mergeStatus(mr)) ? true : undefined;
        },
        () => false,
      );
      if (!ready) return { cause: fill(T.notReady, pr) };
      if (kit.mainTip(main) !== base) return { cause: T.moved };
      // The API, not `glab mr merge`: it merges now or refuses, and `sha` holds it to the commit tested.
      const r = glab(["api", "--method", "PUT", `projects/:id/merge_requests/${pr}/merge`, "-f", `sha=${sha}`]);
      if (r.status !== 0) return { cause: fill(T.mergeFailed, said(r)) };
      return kit.until(
        () => {
          const mr = view(pr);
          return mr?.state === "merged" && mr.merge_commit_sha ? { sha: mr.merge_commit_sha } : undefined;
        },
        () => ({ cause: fill(T.notMerged, pr) }),
      );
    },
    closePr: (pr) => glab(["mr", "close", String(pr)]).status === 0,
    /** Every push pipeline of `sha` on `main` over and green, seen twice in a row, no alert issue. */
    waitMainCi(sha, main) {
      const pipelines = () => {
        const list = project(`/pipelines?sha=${sha}&per_page=100`);
        return Array.isArray(list) ? list.map((p) => asRun(p, main)) : null;
      };
      const issues = (title) => project(`/issues?state=opened&in=title&search=${encodeURIComponent(title)}&per_page=100`);
      const numbered = (title) => {
        const list = issues(title);
        return Array.isArray(list) ? list.map((i) => ({ number: i.iid, title: i.title })) : null;
      };
      return kit.greenMain(T, sha, pipelines, numbered);
    },
    /** No required OS can be proven on GitLab yet (QUA-268 reads GitHub's CI): asked for, a cause to stop. */
    waitRequiredOs: async ({ required }) => (asksOs(required) ? T.gitlabOs : null),
    /** The release of `version` on GitLab, in GitHub's shape, or null; a release dated in the future is not out yet. */
    release(version) {
      const r = project(`/releases/${encodeURIComponent(version)}`);
      if (!r?.tag_name) return null;
      return { tagName: r.tag_name, isDraft: r.upcoming_release === true, assets: r.assets?.links ?? [], url: r._links?.self ?? version };
    },
  };
}
