// Which OS the CI really tested on a commit, and the release barrier built on it (QUA-268). A green job proves an OS
// only when it belongs to the test suite: a static analysis or a preparation job runs on that OS and tests nothing.
// Read by the acceptance sheet, create-release.mjs, promote-release.mjs (through acceptance-sheet.mjs) and the gesture.
import { config } from "./briefs.mjs";
import { fill, sheetTexts } from "./acceptance-sheet-texts.mjs";

const TEXTS = {
  fr: {
    named: "jobs comptés : {0} (release.testJobs)",
    whole:
      "jobs comptés : tous ceux d'un passage entièrement vert de {0}, faute de release.testJobs dans .drwil/ia-first.json (y nommer les jobs de la suite de tests, si elle est ailleurs ou si d'autres jobs tournent sur ces OS)",
    none: "aucune suite de tests connue pour prouver {0} : nommer ses jobs dans release.testJobs (.drwil/ia-first.json), ou le workflow GitHub qui la joue dans ciFiles ; puis lancer ce workflow sur ce commit (`{1}`) et relancer",
    bad: "release.testJobs vaut {0} dans .drwil/ia-first.json : une liste de noms de jobs de CI (ex. « tests ») attendue",
  },
  en: {
    named: "jobs counted: {0} (release.testJobs)",
    whole:
      "jobs counted: all those of a fully green run of {0}, for lack of release.testJobs in .drwil/ia-first.json (name there the jobs of the test suite, if it is elsewhere or if other jobs run on these OS)",
    none: "no known test suite to prove {0}: name its jobs in release.testJobs (.drwil/ia-first.json), or the GitHub workflow that runs it in ciFiles; then run that workflow on this commit (`{1}`) and run again",
    bad: 'release.testJobs is {0} in .drwil/ia-first.json: a list of CI job names (e.g. "tests") expected',
  },
};

const parse = (text, fallback) => {
  try {
    return JSON.parse(text ?? "");
  } catch {
    return fallback;
  }
};
const isNames = (v) => Array.isArray(v) && v.every((x) => typeof x === "string" && x);

/** The project's test suite: job names (`release.testJobs`), or, absent or empty, the workflows of `ciFiles`; `bad` when unusable. */
function testSuite(root) {
  const { release, ciFiles } = config(root);
  const names = release?.testJobs ?? [];
  const workflows = (ciFiles ?? []).map((f) => /^\.github\/workflows\/([^/]+\.ya?ml)$/.exec(f)?.[1]).filter(Boolean);
  return { bad: !isNames(names), names, workflows };
}

/** What counts as the test suite, said to the human; `os` and `how` serve only when nothing does. */
export function countedJobs(root, os = "", how = "") {
  const T = TEXTS[config(root).lang === "en" ? "en" : "fr"];
  const { bad, names, workflows } = testSuite(root);
  if (bad) return fill(T.bad, JSON.stringify(names));
  if (names.length) return fill(T.named, names.map((n) => `« ${n} »`).join(", "));
  return workflows.length ? fill(T.whole, workflows.join(", ")) : fill(T.none, os, how);
}

/**
 * A successful job tested its OS only when most of its own steps ran (QUA-268): a matrix job whose test
 * steps were skipped still concludes « success »; GitHub's set up, complete and post steps always run.
 */
export function testedJob(job) {
  const own = (job.steps ?? []).filter((s) => !/^(Set up job|Complete job|Post )/.test(s.name));
  const ran = own.filter((s) => s.conclusion !== "skipped").length;
  return job.conclusion === "success" && ran > own.length - ran;
}

/** Labels one run proves: a suite job tested them, and no other suite job on them failed or is still running. */
function provenLabels(jobs) {
  const labels = (list) => list.flatMap((j) => j.labels ?? []);
  const doubtful = labels(jobs.filter((j) => !["success", "skipped", "neutral"].includes(j.conclusion)));
  return labels(jobs.filter(testedJob)).filter((l) => !doubtful.includes(l));
}

/**
 * Runner labels tested by the suite of the project (`root`) on `sha` (gh), sorted; `unreadable` when gh did not answer.
 * Without named jobs, only a fully green run of the CI workflow counts: a green preparation job says nothing of a red suite.
 */
export function testedOs(run, sha, root = process.cwd()) {
  const { bad, names, workflows } = testSuite(root);
  const suite = (j) => !names.length || names.some((n) => j.name === n || j.name?.startsWith(`${n} (`));
  const filters = names.length ? [[]] : workflows.map((w) => ["--workflow", w, "--status", "success"]);
  const os = new Set();
  let unreadable = false;
  for (const filter of bad ? [] : filters) {
    const runs = parse(run("gh", ["run", "list", "--commit", sha, "--json", "databaseId", "--limit", "50", ...filter]), null);
    if (!Array.isArray(runs)) unreadable = true;
    for (const { databaseId } of Array.isArray(runs) ? runs : []) {
      const jobs = parse(run("gh", ["api", `repos/{owner}/{repo}/actions/runs/${databaseId}/jobs`]), {}).jobs;
      if (!Array.isArray(jobs)) unreadable = true;
      for (const l of provenLabels((jobs ?? []).filter(suite))) os.add(l);
    }
  }
  return { os: [...os].sort(), unreadable };
}

export const ciOs = (run, sha, root) => testedOs(run, sha, root).os;

/** Release barrier (QUA-268): each OS of `release.requiredOs` tested green on `sha`; absent or empty, none. */
export function ciGate(root, run, { sha, ref, dryRun = false, forge }) {
  const T = sheetTexts(root);
  const required = config(root).release?.requiredOs;
  if (required === undefined || (Array.isArray(required) && !required.length)) return { ok: true, message: null };
  const { bad, names, workflows } = testSuite(root);
  const how = `gh workflow run ${workflows[0] ?? "<workflow>"} --ref ${ref}`;
  let message = fill(T.gateBad, JSON.stringify(required));
  if (isNames(required) && forge === "gitlab") message = T.gateGitlab;
  else if (isNames(required) && (bad || !(names.length || workflows.length))) message = countedJobs(root, required.join(", "), how);
  else if (isNames(required)) {
    const { os, unreadable } = testedOs(run, sha, root);
    const missing = required.filter((o) => !os.includes(o));
    const counted = ` ; ${countedJobs(root)}`;
    if (!missing.length) return { ok: true, message: fill(T.gateOk, sha.slice(0, 7), required.join(", ")) + counted };
    message = fill(unreadable ? T.gateUnreadable : T.gateMissing, sha.slice(0, 7), missing.join(", "), how) + counted;
  }
  return dryRun ? { ok: true, message: fill(T.gateDryRun, message) } : { ok: false, message };
}
