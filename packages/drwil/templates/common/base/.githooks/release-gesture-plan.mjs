// What the release gesture is about to publish (release-gesture.mjs), computed without writing anything: the
// preconditions, the proposed version, the files of the version commit and what the human is shown. The same
// computation runs for the announcement and again before publishing: a different version or content stops it.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { config } from "./briefs.mjs";
import { mainBranch } from "./close-branches.mjs";
import { changeForge } from "./close-checks.mjs";
import { releaseMode, texts as releaseTexts } from "./create-release-texts.mjs";
import {
  commitsSince,
  decideVersion,
  detectBump,
  git,
  latestTag,
  nextVersion,
  packageVersions,
  publicPackages,
} from "./create-release-version.mjs";
import { graphqlRefused, restClient } from "./forge-rest.mjs";
import { ghRun } from "./merge-auto-forge.mjs";
import { gitRun, versionEdits } from "./release-gesture-files.mjs";
import { dueBarrier } from "./release-attestations.mjs";
import { asksOs } from "./release-gesture-gitlab.mjs";
import { fill, gestureLang, TEXTS } from "./release-gesture-texts.mjs";
import { REVIEW_FILE, REVIEWED, reviewDocuments } from "./release-review.mjs";
import { governanceDisabled, readState } from "./state.mjs";

/** A release document the agent may have prepared, or an attestation just given, uncommitted: it goes into the version commit. */
export const isReleaseDocument = (f) =>
  REVIEWED.includes(f) || f === REVIEW_FILE || /(^|\/)CHANGELOG\.md$|^\.drwil\/evidence\/attestations\/[^/]+\.json$/.test(f);

/** Paths of `git status --porcelain -z` (renames give two). */
function changed(root) {
  const out = gitRun(root, ["status", "--porcelain", "--untracked-files=all", "--no-renames", "-z"]);
  // The leading space of the first entry is trimmed by gitRun: the path follows the status letters and one space.
  return out.stdout
    .split("\0")
    .filter(Boolean)
    .map((l) => l.replace(/^ ?\S{1,2} /, ""));
}

/**
 * The version to publish. Packages already bumped past the latest tag (an earlier attempt, or a PR) give it; still
 * at the latest tag, it is computed from the commits; any other disagreement is create-release's own refusal.
 */
export function proposeVersion({ latest, bump, versions, existingTags }, T) {
  const decided = decideVersion({ latest, bump, versions, existingTags }, T);
  if (!decided.error) return decided;
  const untouched = versions.length && versions.every((v) => `v${v.version}` === latest);
  if (!untouched) return decided;
  const next = nextVersion(latest, bump);
  return existingTags.includes(next) ? { error: fill(T.exists, next, T.fix) } : { next };
}

function preconditions(root, T, state) {
  const { mode, error } = releaseMode();
  const R = releaseTexts();
  if (error !== undefined) return fill(R.badMode, error);
  const forge = changeForge(root);
  if (mode === "team") return forge === "gitlab" ? T.teamGitlab : T.team;
  // Said now rather than after the merge: GitLab's CI cannot prove a required OS.
  if (forge === "gitlab" && asksOs(config(root).release?.requiredOs)) return T.gitlabOs;
  const { activity } = state(root).state;
  if (!governanceDisabled(root) && activity !== "SCOPING") return fill(T.activity, activity);
  const main = mainBranch(root);
  if (!main) return T.noMain;
  if (gitRun(root, ["rev-parse", "--abbrev-ref", "HEAD"]).stdout !== main) return fill(T.notOnMain, main);
  if (gitRun(root, ["fetch", "-q", "--tags", "origin", main]).status !== 0) return T.noFetch;
  const head = gitRun(root, ["rev-parse", "HEAD"]).stdout;
  if (gitRun(root, ["rev-parse", `origin/${main}`]).stdout !== head) return fill(T.notUpToDate, main);
  const dirty = changed(root).filter((f) => !isReleaseDocument(f));
  return dirty.length ? fill(T.dirty, dirty.join(", ")) : { main, forge, base: head };
}

// The refusal, the step added while the version is not on the main branch yet, the page's link not read.
const BARRED = {
  fr: [
    "GitHub refuse GraphQL à cette session (HTTP 403, session cloud) : elle ne peut ni pousser le tag {0} ni créer sa release.\nÀ un humain de publier, dans cet ordre :\n{1}- sur {2} à jour, sa CI verte, lancer « node .githooks/create-release.mjs --dry-run{3} » : il dit ce qui manque encore, la note à coller et les tarballs à joindre (npm pack) ;\n- alors seulement, publier depuis {4}",
    "- mettre la version {0} sur {1} par une PR, puis la fusionner : elle n'y est pas encore ({2}) ;\n",
    "la page « Releases » du dépôt sur GitHub (lien non lu : {0})",
  ],
  en: [
    "GitHub refuses GraphQL to this session (HTTP 403, cloud session): it can neither push the tag {0} nor create its release.\nA human publishes, in this order:\n{1}- on {2} up to date, its CI green, run `node .githooks/create-release.mjs --dry-run{3}`: it says what is still missing, the note to paste and the tarballs to attach (npm pack);\n- only then, publish from {4}",
    "- bring the version {0} to {1} by a pull request, then merge it: it is not there yet ({2});\n",
    'the "Releases" page of the repository on GitHub (link not read: {0})',
  ],
};

/**
 * Why this session cannot publish `tag`, and what a human does instead (QUA-341): a cloud session refused GraphQL may
 * push no tag nor create a release. Null elsewhere, `gh` not called, and on any other failure of `gh`. `files`: those
 * the version still has to bring to the main branch; by default, those of the commits not there yet.
 */
export function releaseBarred(tag, { files, gh = ghRun } = {}) {
  const root = process.cwd();
  if (process.env.CLAUDE_CODE_REMOTE !== "true" || changeForge(root) !== "github") return null;
  if (!graphqlRefused(gh(["pr", "list", "--limit", "1", "--json", "number"]))) return null;
  const [steps, first, noLink] = BARRED[gestureLang(root)];
  const main = mainBranch(root) ?? git(["rev-parse", "--abbrev-ref", "HEAD"]);
  const missing = files ?? notOnMain(root, main);
  const candidate = tag.includes("-");
  let page;
  try {
    const { html_url } = restClient((_, args) => gh(args)).api("repos/{owner}/{repo}");
    const query = new URLSearchParams({ tag, target: main, title: tag, ...(candidate && { prerelease: "1" }) });
    page = `${html_url}/releases/new?${query}`;
  } catch (e) {
    page = fill(noLink, e.message);
  }
  const before = missing.length ? fill(first, tag, main, missing.join(", ")) : "";
  return fill(steps, tag, before, main, candidate ? " --candidate" : "", page);
}

/** The files of the commits not on the main branch of `origin` yet; that branch unknown is said, never « nothing ». */
function notOnMain(root, main) {
  const r = gitRun(root, ["diff", "--name-only", `origin/${main}...HEAD`]);
  return r.status === 0 ? r.stdout.split("\n").filter(Boolean) : [`origin/${main} ?`];
}

/** The files of the version commit. */
const versionFiles = ({ edits, docs }) => [...new Set([...Object.keys(edits), ...docs])];

/** { ok: true, plan } or { ok: false, cause }. `root` is the repository's root and the current folder. */
export function prepare(root, { date = new Date().toISOString().slice(0, 10), state = readState, gh } = {}) {
  const lang = gestureLang(root);
  const T = TEXTS[lang];
  const no = (cause) => ({ ok: false, cause });
  const found = preconditions(root, T, state);
  if (typeof found === "string") return no(found);
  const previous = latestTag();
  const commits = commitsSince(previous);
  // Without a commit to publish there is necessarily a tag: a repository without commits fails at `git log`.
  if (!commits.length) return no(fill(T.nothing, previous));
  const packages = publicPackages();
  const existingTags = git(["tag", "-l", "v*"]).split("\n").filter(Boolean);
  const bump = detectBump(commits);
  const decided = proposeVersion({ latest: previous, bump, versions: packageVersions(packages), existingTags }, releaseTexts());
  if (decided.error) return no(decided.error);
  const version = decided.next;
  const docs = changed(root);
  const tracked = git(["ls-files"]).split("\n");
  const { edits, changelog } = versionEdits(root, { number: version.slice(1), packages, tracked, date });
  const review = reviewDocuments(root, { tag: previous, version, lang, worktree: true });
  if (!review.ok) return no([review.refused, ...review.lines].join("\n"));
  // Said before the human is asked anything: these attestations come first (QUA-371); the verdict is read before the tag.
  const due = dueBarrier(root);
  if (due) return no(due);
  const release = config(root).release ?? {};
  const trial = release.trial;
  if (trial !== undefined && (typeof trial !== "string" || !trial.trim())) return no(fill(T.badTrial, JSON.stringify(trial)));
  // Last: `gh` is asked only when everything else allows the release, and only in a cloud session (QUA-341).
  const barred = releaseBarred(version, { files: versionFiles({ edits, docs }), gh });
  if (barred) return no(barred);
  const subjects = commits.map((c) => c.subject);
  // The date is left out: the announcement and the publication may straddle midnight.
  const shown = [version, found.base, subjects, changelog, docs.map((f) => [f, readFileSync(join(root, f), "utf8")]), trial ?? null];
  const digest = createHash("sha256").update(JSON.stringify(shown)).digest("hex");
  const requiredOs = release.requiredOs;
  return {
    ok: true,
    plan: { ...found, version, previous, commits: subjects, packages, edits, docs, changelog, trial, requiredOs, digest },
  };
}

/** What the human is shown before agreeing. */
export function announcement(plan, T) {
  const files = versionFiles(plan);
  const lines = [fill(T.announce, plan.version, plan.previous ?? T.none), fill(T.announceBase, plan.base.slice(0, 7), plan.main)];
  lines.push(fill(T.announceCommits, plan.commits.length), ...plan.commits.map((s) => `  - ${s}`));
  for (const c of plan.changelog) lines.push(fill(T.announceChangelog, c.file), c.content);
  lines.push(files.length ? fill(T.announceFiles, files.join(", ")) : T.announceNoCommit);
  if (plan.trial) lines.push(fill(T.announceTrial, plan.trial));
  if (Array.isArray(plan.requiredOs) && plan.requiredOs.length) lines.push(fill(T.announceOs, plan.requiredOs.join(", ")));
  return lines.join("\n");
}
