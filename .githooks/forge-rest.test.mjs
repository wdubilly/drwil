import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { graphqlRefused, withRest } from "./forge-rest.mjs";
import { forgeRun, ghJson, look } from "./merge-auto-forge.mjs";
import { lookMain, PROOF } from "./pr-watch-main.mjs";
import { texts, watch } from "./pr-watch.mjs";

const ICI = dirname(fileURLToPath(import.meta.url));
const tmp = () => mkdtempSync(join(tmpdir(), "drwil-forge-rest-"));
const TETE = "a".repeat(40);
const FUSION = "f".repeat(40);
/** Le refus tel que `gh` l'écrit en session cloud (début du message, suite abrégée). */
const REFUS =
  "HTTP 403: GitHub GraphQL is not available from Claude Code sessions; use the REST API (gh api repos/{owner}/{repo}/...). (https://api.github.com/graphql)";
/** L'autre forme du même refus, celle de `gh issue list --search` (constatée en session cloud le 2026-12-26). */
const REFUS_RECHERCHE =
  'non-200 OK status code: 403 Forbidden body: "{\\"message\\":\\"GitHub GraphQL is not available from Claude Code sessions; use the REST API.\\"}"';

const pr = (extra = {}) => ({
  id: 1,
  number: 7,
  state: "open",
  merged: false,
  // Sur une PR ouverte, REST donne ici le commit de fusion d'essai, jamais une fusion.
  merge_commit_sha: "e".repeat(40),
  mergeable_state: "clean",
  auto_merge: null,
  head: { ref: "workstream/x", sha: TETE },
  ...extra,
});
const fusionnee = pr({ state: "closed", merged: true, merged_at: "2026-12-26T13:32:22Z", merge_commit_sha: FUSION });
let id = 100;
const controle = (name, conclusion = "success", run = 1, status = "completed") => ({
  id: id++,
  name,
  status,
  conclusion,
  details_url: `https://github.com/o/r/actions/runs/${run}/job/${id}`,
});
const RUNS = [
  { id: 1, name: "ia-first", event: "pull_request", status: "completed" },
  { id: 2, name: "ia-first", event: "push", status: "completed" },
];

/**
 * `gh` simulé d'une session cloud : GraphQL refusé, `gh run list` et `gh api` servis page par page. `tronque(chemin, page)` :
 * page rendue vide, comme une lecture qui s'arrête sans le dire. Se passe comme `spawnSync`.
 */
function cloud({
  vue = pr(),
  liste = [vue],
  controles = [],
  statuts = [],
  runs = RUNS,
  issues = [],
  main = [],
  tronque,
  branche = "workstream/x",
}) {
  const appels = [];
  const ok = (corps) => ({ status: 0, stdout: JSON.stringify(corps), stderr: "" });
  const lancer = (outil, args, options) => {
    appels.push({ outil, args, options });
    if (outil === "git") return branche ? { status: 0, stdout: `${branche}\n`, stderr: "" } : { status: 1, stdout: "", stderr: "" };
    if (args[0] === "run") return ok(args.includes("--event") ? main : runs.map((r) => ({ ...r, databaseId: r.id })));
    if (args[0] !== "api") return { status: 1, stdout: "", stderr: args[0] === "issue" ? REFUS_RECHERCHE : REFUS };
    const url = new URL(args[1].replace("{owner}/{repo}", "o/r"), "https://x/");
    const chemin = url.pathname.replace("/repos/o/r", "");
    const page = Number(url.searchParams.get("page"));
    const taille = Number(url.searchParams.get("per_page"));
    const tranche = (tous) => (tronque?.(chemin, page) ? [] : tous.slice((page - 1) * taille, page * taille));
    if (/^\/pulls\/\d+$/.test(chemin)) return ok(vue);
    if (chemin === "/pulls") return ok(tranche(liste));
    if (chemin === "/issues") return ok(tranche(issues));
    if (chemin === `/commits/${TETE}/check-runs`) return ok({ total_count: controles.length, check_runs: tranche(controles) });
    if (chemin === `/commits/${TETE}/status`) return ok({ total_count: statuts.length, statuses: tranche(statuts) });
    if (chemin === "/actions/runs") return ok({ total_count: runs.length, workflow_runs: tranche(runs) });
    return { status: 1, stdout: "", stderr: `HTTP 404 (${chemin})` };
  };
  const chemins = () => appels.filter((a) => a.args[0] === "api").map((a) => a.args[1]);
  return { lancer, appels, chemins, gh: (args) => ghJson(args, withRest(lancer)) };
}

test("QUA-100 GraphQL refusé : verte, rouge avec le contrôle en échec, en cours, fusionnée, fermée — les verdicts de `gh pr view`", () => {
  const verte = [controle("checks"), controle("checks", "skipped", 2)];
  let s = look("7", cloud({ controles: verte, statuts: [{ id: 1, context: "ci/ext", state: "success" }] }).gh);
  assert.deepEqual(s, { state: "green", total: 2, early: false, number: 7, head: TETE, branch: "workstream/x" });
  s = look(
    "7",
    cloud({ controles: [controle("checks", "failure"), controle("e2e")], statuts: [{ id: 1, context: "ext", state: "error" }] }).gh,
  );
  assert.deepEqual([s.state, s.failed], ["red", ["checks", "ext"]]);
  const attente = [controle("a", null, 1, "in_progress"), controle("b", null, 1, "queued"), controle("c")];
  s = look("7", cloud({ controles: attente, statuts: [{ id: 1, context: "ext", state: "pending" }] }).gh);
  assert.deepEqual([s.state, s.running, s.queued], ["pending", ["a", "ext"], ["b"]]);
  s = look("7", cloud({}).gh);
  assert.equal(s.state, "none", "aucun contrôle inscrit : jamais verte");
  s = look("7", cloud({ vue: fusionnee, controles: verte }).gh);
  assert.deepEqual([s.state, s.mergeCommit, s.ci], ["merged", FUSION, "green"]);
  assert.equal(look("7", cloud({ vue: pr({ state: "closed" }) }).gh).state, "closed");
});

test("QUA-100 GraphQL refusé : tous les contrôles lus au-delà d'une page ; une lecture partielle n'est jamais « verte »", () => {
  const beaucoup = [...Array.from({ length: 150 }, (_, i) => controle(`c${i}`)), controle("dernier", "failure")];
  const complet = cloud({ controles: beaucoup });
  assert.deepEqual(look("7", complet.gh).failed, ["dernier"]);
  assert.ok(complet.chemins().includes(`repos/{owner}/{repo}/commits/${TETE}/check-runs?per_page=100&page=2`));
  assert.ok(!complet.appels.some((a) => a.args.includes("--paginate")));
  // Une page de 100 PR dépasse le tampon par défaut de spawnSync (1 Mo).
  assert.ok(complet.appels.filter((a) => a.args[0] === "api").every((a) => a.options.maxBuffer > 1 << 24 && a.options.timeout > 0));
  const statuts = Array.from({ length: 101 }, (_, i) => ({ id: i + 1, context: `s${i}`, state: i === 100 ? "failure" : "success" }));
  assert.deepEqual(look("7", cloud({ statuts }).gh).failed, ["s100"]);
  // Page manquante, page répétée, compte absent, réponse illisible : non exécuté.
  for (const chemin of ["check-runs", "status"]) {
    const tronque = (c, page) => c.endsWith(chemin) && page === 2;
    assert.equal(
      look("7", cloud({ controles: beaucoup.slice(0, 120), statuts: statuts.slice(0, 101), tronque }).gh).state,
      "not-run",
      chemin,
    );
  }
  const altere = (motif, corps) => {
    const { lancer } = cloud({ controles: [controle("checks")] });
    return (args) =>
      ghJson(
        args,
        withRest((o, a, p) => (motif.test(a[1]) ? { status: 0, stdout: corps, stderr: "" } : lancer(o, a, p))),
      );
  };
  const repetee = JSON.stringify({ total_count: 2, check_runs: [controle("checks")] });
  for (const corps of [repetee, '{"check_runs":[]}', "{}", "null", "pas du json"])
    assert.equal(look("7", altere(/check-runs/, corps)).state, "not-run", corps);
  for (const corps of ["{}", "null", '{"number":7,"state":"open"}'])
    assert.equal(look("7", altere(/pulls\/7$/, corps)).state, "not-run", corps);
});

test("QUA-100 GraphQL refusé : contrôles sautés, le doute se lève sur le run de la PR du même workflow, et reste sinon", () => {
  const controles = [controle("checks"), controle("alerte", "skipped", 1)];
  assert.equal(look("7", cloud({ controles }).gh).early, false);
  // Le même nom, sauté, dans un run push d'un autre workflow : pas la preuve cherchée.
  const autre = [...controles, controle("alerte", "skipped", 3)];
  const runs = [...RUNS, { id: 3, name: "autre", event: "push", status: "completed" }];
  assert.equal(look("7", cloud({ controles: autre, runs }).gh).early, true);
  assert.equal(look("7", cloud({ controles: autre }).gh).early, true, "run inconnu : le doute reste");
  // Un contrôle posé hors d'Actions n'a pas de run.
  const externe = { ...controle("CodeQL"), details_url: null };
  assert.equal(look("7", cloud({ controles: [externe] }).gh).state, "green");
});

test("QUA-100 GraphQL refusé, sans numéro : la PR de la branche courante, l'ouverte d'abord ; aucune, ou HEAD détaché : non exécuté", () => {
  const liste = [pr({ id: 3, number: 9, state: "closed" }), pr({ id: 2, number: 8, head: { ref: "autre", sha: TETE } }), pr()];
  const c = cloud({ liste, controles: [controle("checks")] });
  assert.equal(look(undefined, c.gh).state, "green");
  assert.equal(c.chemins()[0], "repos/{owner}/{repo}/pulls?state=all&head={owner}:workstream%2Fx&per_page=100&page=1");
  assert.ok(c.chemins().includes("repos/{owner}/{repo}/pulls/7"));
  const close = cloud({ liste: liste.slice(0, 2) });
  close.gh(["pr", "view", "workstream/x", "--json", "number"]);
  assert.ok(close.chemins().includes("repos/{owner}/{repo}/pulls/9"), "aucune ouverte : la plus récente");
  assert.equal(look(undefined, cloud({ liste: [] }).gh).state, "not-run");
  assert.equal(look(undefined, cloud({ branche: null }).gh).state, "not-run");
});

test("QUA-100 le repli ne sert qu'au refus reconnu de GraphQL : réseau, authentification, délai, autre 403 et glab restent en échec (QUA-013)", () => {
  const essayer = (r, outil = "gh") => {
    const appels = [];
    const rendu = withRest((_outil, args) => appels.push(args) && r)(outil, ["pr", "view", "7", "--json", "number"], {});
    return [rendu, appels.length];
  };
  const autres = [
    { status: 1, stdout: "", stderr: "error connecting to api.github.com" },
    { status: 4, stdout: "", stderr: "To get started with GitHub CLI, please run:  gh auth login" },
    { status: 1, stdout: "", stderr: "HTTP 401: Bad credentials (https://api.github.com/graphql)" },
    { status: 1, stdout: "", stderr: "HTTP 403: You have exceeded a secondary rate limit (https://api.github.com/graphql)" },
    { status: null, stdout: "", stderr: REFUS, signal: "SIGTERM", error: { code: "ETIMEDOUT" } },
    { status: null, stdout: null, stderr: null, error: { code: "ENOENT" } },
    { status: 0, stdout: '{"number":7}', stderr: "" },
  ];
  for (const r of autres) assert.deepEqual(essayer(r), [r, 1], r.stderr);
  const refus = { status: 1, stdout: "", stderr: REFUS };
  assert.equal(graphqlRefused(refus), true);
  assert.deepEqual(essayer(refus, "glab"), [refus, 1]);
  // Une commande sans traduction garde son refus ; une option ou un champ inconnus ne sont jamais ignorés.
  const { lancer } = cloud({});
  assert.equal(withRest(lancer)("gh", ["pr", "merge", "7", "--auto"], {}).stderr, REFUS);
  assert.match(withRest(lancer)("gh", ["pr", "view", "7", "--json", "number,title"], {}).stderr, /title/);
  assert.match(withRest(lancer)("gh", ["issue", "list", "--label", "x", "--json", "number"], {}).stderr, /--label/);
  assert.match(withRest(lancer)("gh", ["pr", "list", "--state", "open", "--json", "headRefName"], {}).stderr, /--state open/);
  // REST coupé ou refusé à son tour : sa cause, jamais un succès.
  const coupe = (o, a, p) =>
    a[0] === "api" ? { status: 0, stdout: '{"number":7}', stderr: "", error: new Error("ETIMEDOUT") } : lancer(o, a, p);
  const r = withRest(coupe)("gh", ["pr", "view", "7", "--json", "number"], {});
  assert.deepEqual([r.status, r.stdout, r.stderr], [1, "", "ETIMEDOUT"]);
  const tue = (o, a, p) => (a[0] === "api" ? { status: null, stdout: "", stderr: null } : lancer(o, a, p));
  assert.match(withRest(tue)("gh", ["pr", "view", "7", "--json", "number"], {}).stderr, /gh api .*pulls\/7/);
});

test("QUA-100 GraphQL refusé : la PR traduite dans la forme de `gh pr view` (état de fusion, programmation, commit de fusion)", () => {
  const champs = "number,state,mergeStateStatus,autoMergeRequest,headRefName,headRefOid,mergeCommit";
  const vue = (p) => {
    const c = cloud({ vue: p });
    const r = forgeRun("gh", ["pr", "view", "7", "--json", champs], { run: withRest(c.lancer) });
    assert.deepEqual(c.chemins(), ["repos/{owner}/{repo}/pulls/7"], "les contrôles ne sont lus que demandés");
    return JSON.parse(r.stdout);
  };
  const commun = { number: 7, headRefName: "workstream/x", headRefOid: TETE };
  assert.deepEqual(vue(pr({ mergeable_state: "behind", auto_merge: { merge_method: "merge" } })), {
    ...commun,
    state: "OPEN",
    mergeStateStatus: "BEHIND",
    autoMergeRequest: { mergeMethod: "MERGE" },
    mergeCommit: null,
  });
  assert.deepEqual(vue({ ...fusionnee, mergeable_state: undefined }), {
    ...commun,
    state: "MERGED",
    mergeStateStatus: "UNKNOWN",
    autoMergeRequest: null,
    mergeCommit: { oid: FUSION },
  });
});

const VERT = [{ databaseId: 9, status: "completed", conclusion: "success", url: "u/9" }];
const ALERTE = "CI broken on the main branch (run 1)";

test("QUA-251 GraphQL refusé : branche principale suivie et preuve écrite ; issue d'alerte vue, même au-delà d'une page ; lecture partielle : aucune preuve", async () => {
  const suivre = async (extra) => {
    const racine = tmp();
    const { gh } = cloud({ vue: fusionnee, controles: [controle("checks")], main: VERT, ...extra });
    const r = await watch({ pr: "7", gh, root: racine, T: texts(racine), localHead: () => null });
    return { ...r, preuve: () => JSON.parse(readFileSync(join(racine, ...PROOF), "utf8")) };
  };
  // Une PR porte aussi un numéro d'issue : son titre n'est jamais une alerte.
  const autres = Array.from({ length: 120 }, (_, i) => ({ id: i + 1, number: i + 1, title: `Issue ${i}` }));
  const issues = [{ id: 500, number: 500, title: ALERTE, pull_request: {} }, ...autres];
  let r = await suivre({ issues });
  assert.equal(r.code, 0, r.message);
  assert.deepEqual([r.preuve().ci, r.preuve().mergeCommit, r.preuve().run], ["green", FUSION, 9]);
  r = await suivre({ issues: [...issues, { id: 253, number: 253, title: ALERTE }] });
  assert.equal(r.code, 1);
  assert.match(r.message, /issue #253 ouverte/);
  assert.equal(r.preuve().ci, "issue");
  const { lancer } = cloud({ main: VERT });
  const muet = (o, a, p) => (/issues/.test(a[1]) ? { status: 1, stdout: "", stderr: "HTTP 500" } : lancer(o, a, p));
  assert.equal(lookMain(FUSION, (args) => ghJson(args, withRest(muet))).state, "not-run");
  // Une page sans fin, toujours la même : arrêtée, jamais prise pour la liste entière.
  const boucle = (o, a, p) => (/issues/.test(a[1]) ? { status: 0, stdout: '[{"id":1,"title":"x"}]', stderr: "" } : lancer(o, a, p));
  assert.equal(lookMain(FUSION, (args) => ghJson(args, withRest(boucle))).state, "not-run");
  assert.deepEqual(cloud({ issues: autres.slice(0, 2) }).gh(["issue", "list", "--state", "open", "--json", "number"]), [
    { number: 1 },
    { number: 2 },
  ]);
});

const posix = { skip: process.platform === "win32" ? "gh factice en script exécutable" : false };

test(
  "QUA-251 QUA-100 GraphQL refusé, en ligne de commande : pr-watch lit par REST, dit fusionnée et verte, sans afficher le refus",
  posix,
  () => {
    const outils = tmp();
    const reponses = [
      [/pulls\/7$/, fusionnee],
      [/check-runs/, { total_count: 1, check_runs: [controle("checks")] }],
      [/\/status/, { total_count: 0, statuses: [] }],
      [/actions\/runs/, { total_count: 1, workflow_runs: RUNS.slice(0, 1) }],
      [/issues/, []],
    ].map(([motif, corps]) => [motif.source, corps]);
    writeFileSync(
      join(outils, "gh"),
      `#!${process.execPath}
const [commande, chemin] = process.argv.slice(2);
const dire = (x) => console.log(JSON.stringify(x));
const trouve = commande === "api" && ${JSON.stringify(reponses)}.find(([m]) => new RegExp(m).test(chemin));
if (trouve) dire(trouve[1]);
else if (commande === "run") dire(${JSON.stringify(VERT)});
else {
  console.error(commande === "issue" ? ${JSON.stringify(REFUS_RECHERCHE)} : ${JSON.stringify(REFUS)});
  process.exitCode = 1;
}
`,
      { mode: 0o755 },
    );
    const racine = tmp();
    const env = { ...process.env, PATH: `${outils}${delimiter}${process.env.PATH}` };
    const r = spawnSync(process.execPath, [join(ICI, "pr-watch.mjs"), "7"], { cwd: racine, encoding: "utf8", env });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^\[pr-watch\] PR #7 fusionnée\.\n.*verte sur le commit de fusion fffffff/);
    assert.equal(JSON.parse(readFileSync(join(racine, ...PROOF), "utf8")).ci, "green");
  },
);
