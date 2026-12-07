import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { checks, texts } from "./engine.mjs";
import { baseFingerprint } from "./base-overlay.mjs";
import { aggregateShards, gitCommit, keepSharded, parseShardArgs, shardMatrix, shardPlan, shardProblem } from "./engine-shards.mjs";

for (const nom of Object.keys(process.env)) if (nom.startsWith("GIT_")) delete process.env[nom];

const T = texts("fr");
let dossiers = [];
afterEach(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  dossiers = [];
});
const tmp = () => {
  const dir = mkdtempSync(join(tmpdir(), "drwil-tranches-"));
  dossiers.push(dir);
  return dir;
};
const ecrire = (racine, chemin, contenu) => {
  mkdirSync(dirname(join(racine, chemin)), { recursive: true });
  writeFileSync(join(racine, chemin), contenu);
};
const E2E = { name: "e2e", run: 'echo "tranche $DRWIL_SHARD_INDEX/$DRWIL_SHARD_TOTAL"', shards: 3, paths: ["e2e/**"] };

test("QUA-288 : un réglage « shards » invalide est refusé, jamais joué", () => {
  const cas = [
    [{ shards: 1 }, /entier de 2 à 16/],
    [{ shards: 17 }, /entier de 2 à 16/],
    [{ shards: "3" }, /entier de 2 à 16/],
    [{ shards: 2, reuse: "tree" }, /reuse: "tree"/],
    [{ shards: 2, run: "npx playwright test" }, /DRWIL_SHARD_INDEX/],
    [{ shards: 2, run: undefined }, /DRWIL_SHARD_INDEX/],
  ];
  for (const [declaration, attendu] of cas) {
    const c = { name: "e2e", run: "echo $DRWIL_SHARD_INDEX", ...declaration };
    assert.match(shardProblem(c, "e2e", T), attendu);
  }
  assert.equal(shardProblem({ name: "x", run: "echo" }, "x", T), null);
  assert.equal(shardProblem(E2E, "e2e", T), null);
  const racine = tmp();
  const liste = checks(racine, { cfg: { checks: [{ ...E2E, shards: 1 }] }, env: { ...process.env, CI: "" } });
  const r = liste.find((c) => c.id === "project:e2e").run({ stdio: "pipe" });
  assert.equal(r.status, "fail");
  assert.match(r.message, /entier de 2 à 16/);
});

test("QUA-288 : les options de tranche : forme, combinaisons refusées", () => {
  assert.equal(parseShardArgs(["--tout-rejouer"]), null);
  assert.deepEqual(parseShardArgs(["--shard", "2/3"]), { index: 2, total: 3 });
  assert.deepEqual(parseShardArgs(["--shard=1/16"]), { index: 1, total: 16 });
  assert.deepEqual(parseShardArgs(["--without-shards"]), { without: true, aggregate: null });
  assert.deepEqual(parseShardArgs(["--aggregate-shards", "d"]), { without: true, aggregate: "d" });
  assert.deepEqual(parseShardArgs(["--without-shards", "--aggregate-shards=d"]), { without: true, aggregate: "d" });
  for (const mauvais of [
    ["--shard"],
    ["--shard", "0/2"],
    ["--shard", "3/2"],
    ["--shard", "1/17"],
    ["--shard", "a/b"],
    ["--shard", "1/2", "--without-shards"],
    ["--shard", "1/2", "--aggregate-shards", "d"],
    ["--aggregate-shards"],
  ])
    assert.deepEqual(parseShardArgs(mauvais), { error: true }, mauvais.join(" "));
});

test("QUA-289 : le moteur pose les variables au seul contrôle découpé ; sans option, une seule passe (1/1)", () => {
  const racine = tmp();
  const cfg = { checks: [E2E, { name: "lint", run: 'echo "lint:$DRWIL_SHARD_INDEX"' }] };
  const env = { ...process.env, CI: "" };
  const sortie = (liste, id) => liste.find((c) => c.id === id).run({ stdio: "pipe" });

  const seule = checks(racine, { cfg, env });
  assert.match(sortie(seule, "project:e2e").output, /tranche 1\/1/);
  assert.equal(sortie(seule, "project:lint").output.trim(), "lint:");

  const tranche = checks(racine, { cfg, env, shard: { index: 2, total: 3 } });
  assert.deepEqual(
    tranche.map((c) => c.id),
    ["project:e2e"],
  );
  assert.match(sortie(tranche, "project:e2e").output, /tranche 2\/3/);

  const mauvaisTotal = checks(racine, { cfg, env, shard: { index: 1, total: 2 } });
  const r = sortie(mauvaisTotal, "project:e2e");
  assert.equal(r.status, "fail");
  assert.match(r.message, /tranche demandée sur 2, « shards » en déclare 3/);

  const reste = checks(racine, { cfg, env, shard: { without: true, aggregate: null } });
  assert.equal(sortie(reste, "project:e2e").status, "not-applicable");
  assert.match(sortie(reste, "project:e2e").detail, /confié aux tranches/);
  assert.equal(sortie(reste, "project:lint").status, "ok");
});

test("QUA-288 : shardPlan : un contrôle non découpé n'a pas de plan, keepSharded garde la liste et ses méthodes", () => {
  const liste = Object.assign([{ id: "a" }, { id: "b", sharded: true }], { finish: () => "fini" });
  keepSharded(liste);
  assert.deepEqual(
    liste.map((c) => c.id),
    ["b"],
  );
  assert.equal(liste.finish(), "fini");
  const plan = shardPlan(E2E, null, { env: { X: "1" }, root: ".", id: "i", name: "e2e", T, fingerprint: () => null });
  assert.equal(plan.env.X, "1");
  assert.equal(plan.skip, undefined);
});

const COMMIT = "c".repeat(40);
/** Dépose les verdicts de tranche (`fichiers` : nom → contenu brut) dans le dossier d'agrégation d'une racine neuve. */
function agreger(fichiers, { shards = 3, control = "empreinte", commit = COMMIT } = {}) {
  const racine = tmp();
  for (const [nom, contenu] of Object.entries(fichiers))
    ecrire(racine, `tranches/${nom}`, typeof contenu === "string" ? contenu : JSON.stringify(contenu));
  return aggregateShards({
    root: racine,
    dir: "tranches",
    c: { ...E2E, shards },
    id: "project:e2e",
    name: "e2e",
    fingerprint: () => control,
    T,
    commit,
  });
}
const v = (index, extra = {}) => ({ check: "project:e2e", control: "empreinte", commit: COMMIT, index, total: 3, status: "ok", ...extra });
const complet = () => ({ "a/1.json": v(1), "b/2.json": v(2), "c/3.json": v(3) });

test("QUA-288 : l'agrégation n'écrit « ok » que si les N tranches du même commit sont « ok »", () => {
  assert.deepEqual(agreger(complet()), { status: "ok" });
  // Un fichier étranger au contrôle, ou qui n'est pas un verdict, ne compte pas.
  assert.equal(agreger({ ...complet(), "autre.json": v(1, { check: "project:autre" }), "note.txt": "x", "nul.json": "null" }).status, "ok");
});

test("QUA-288 : tranche absente, dupliquée, en échec, d'un autre commit ou contrôle : l'agrégation échoue", () => {
  const sans3 = { "a/1.json": v(1), "b/2.json": v(2) };
  const cas = [
    [{}, /tranche 1\/3 absente.*tranche 2\/3 absente.*tranche 3\/3 absente/s],
    [sans3, /tranche 3\/3 absente/],
    [{ ...complet(), "d/2bis.json": v(2) }, /tranche 2\/3 jouée plusieurs fois/],
    [{ ...complet(), "b/2.json": v(2, { status: "fail" }) }, /tranche 2\/3 non « ok »/],
    [{ ...complet(), "b/2.json": v(2, { status: "not-run" }) }, /tranche 2\/3 non « ok »/],
    [{ ...complet(), "b/2.json": v(2, { commit: "d".repeat(40) }) }, /tranche 2\/3 jouée sur un autre commit/],
    [{ ...complet(), "b/2.json": v(2, { commit: null }) }, /autre commit/],
    [{ ...complet(), "b/2.json": v(2, { control: "autre" }) }, /autres fichiers ou une autre déclaration/],
    [{ ...complet(), "b/2.json": v(2, { total: 4 }) }, /tranche 2\/4 incohérente avec « shards » : 3/],
    [{ ...complet(), "b/2.json": v(7) }, /tranche 7\/3 incohérente/],
    [{ ...complet(), "b/2.json": v("x") }, /tranche x\/3 incohérente/],
    [{ ...complet(), "b/2.json": "pas du json" }, /verdict de tranche illisible/],
  ];
  for (const [fichiers, attendu] of cas) {
    const r = agreger(fichiers);
    assert.equal(r.status, "fail", String(attendu));
    assert.match(r.message, /e2e : les tranches ne sont pas toutes « ok »/);
    assert.match(r.output, attendu);
  }
});

test("QUA-288 : sans commit lisible, ou sans fingerprint des deux côtés, l'agrégation reste prudente", () => {
  assert.equal(agreger(complet(), { commit: null }).status, "fail");
  // Contrôle sans `paths` : pas d'empreinte (null) des deux côtés, les tranches du même commit suffisent.
  const sansPaths = Object.fromEntries(Object.entries(complet()).map(([k, x]) => [k, { ...x, control: null }]));
  assert.equal(agreger(sansPaths, { control: null }).status, "ok");
  assert.equal(agreger(complet(), { control: null }).status, "fail");
});

test("QUA-288 : gitCommit : le commit courant, ou null hors dépôt ; l'agrégation le lit seule", () => {
  const racine = tmp();
  assert.equal(gitCommit(racine), null);
  spawnSync("git", ["init", "-q", "-b", "travail"], { cwd: racine });
  spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "x"], { cwd: racine });
  const commit = gitCommit(racine);
  assert.match(commit, /^[0-9a-f]{40}$/);
  ecrire(racine, "t/1.json", JSON.stringify({ check: "project:e2e", control: "e", commit, index: 1, total: 2, status: "ok" }));
  ecrire(racine, "t/2.json", JSON.stringify({ check: "project:e2e", control: "e", commit, index: 2, total: 2, status: "ok" }));
  const r = aggregateShards({ root: racine, dir: "t", c: { shards: 2 }, id: "project:e2e", name: "e2e", fingerprint: () => "e", T });
  assert.equal(r.status, "ok");
});

test("QUA-288 : l'agrégation par le moteur : tout est joué sauf le contrôle découpé, jugé sur les tranches", () => {
  const racine = tmp();
  const cfg = { checks: [{ ...E2E, shards: 2 }] };
  const env = { ...process.env, CI: "" };
  const liste = checks(racine, { cfg, env, shard: { without: true, aggregate: "tranches" } });
  const r = liste.find((c) => c.id === "project:e2e").run({ stdio: "pipe" });
  assert.equal(r.status, "fail");
  assert.match(r.output, /tranche 1\/2 absente/);
});

test("QUA-289 : en passe parallèle, le contrôle découpé reçoit aussi ses variables", async () => {
  const racine = tmp();
  const cfg = { parallel: true, checks: [E2E, { name: "lint", run: 'echo "lint:$DRWIL_SHARD_INDEX"' }] };
  const liste = checks(racine, { cfg, env: { ...process.env, CI: "" }, shard: { index: 3, total: 3 } });
  assert.match((await liste[0].runAsync()).output, /tranche 3\/3/);
  const seule = checks(racine, { cfg, env: { ...process.env, CI: "" } });
  assert.equal((await seule.find((c) => c.id === "project:lint").runAsync()).output.trim(), "lint:");
});

test("QUA-288 : les messages de tranche existent en anglais comme en français", () => {
  const fr = texts("fr");
  const en = texts("en");
  const cles = Object.keys(fr).filter((k) => k.startsWith("shards"));
  assert.ok(cles.length >= 10);
  for (const k of cles) {
    assert.equal(typeof en[k], typeof fr[k], k);
    if (typeof en[k] === "function") assert.notEqual(en[k]("a", 1, 2), fr[k]("a", 1, 2), k);
  }
});

test("QUA-288 : shardMatrix : une tranche par indice, vide sans contrôle découpé, refusée si une déclaration ou les totaux sont incohérents", () => {
  assert.deepEqual(shardMatrix({}, T), { include: [], problems: [] });
  assert.deepEqual(shardMatrix({ checks: [{ name: "lint", run: "x" }] }, T), { include: [], problems: [] });
  assert.deepEqual(shardMatrix({ checks: [E2E, { ...E2E, name: "autre" }] }, T).include, [
    { index: 1, total: 3 },
    { index: 2, total: 3 },
    { index: 3, total: 3 },
  ]);
  // Aucune tranche quand la passe précédente de la PR a réglé tous les contrôles découpés (par id ou, sans id, par nom) ; un seul non réglé les garde.
  const deux = { checks: [E2E, { ...E2E, id: "autre-id", name: "autre" }] };
  assert.deepEqual(shardMatrix(deux, T, new Set(["project:e2e", "autre-id"])).include, []);
  assert.equal(shardMatrix(deux, T, new Set(["project:e2e"])).include.length, 3);
  assert.equal(shardMatrix(deux, T, new Set(["project:lint"])).include.length, 3);
  const sansNom = { checks: [{ run: 'echo "$DRWIL_SHARD_INDEX"', shards: 2 }] };
  assert.deepEqual(shardMatrix(sansNom, T, new Set(['project:echo "$DRWIL_SHARD_INDEX"'])).include, []);
  // Une déclaration refusée ne laisse aucune tranche : jamais « aucune tranche » par défaut (QUA-013).
  const refusee = shardMatrix(
    {
      checks: [
        { ...E2E, shards: 1 },
        { run: "sans nom", shards: 2 },
      ],
    },
    T,
  );
  assert.deepEqual(refusee.include, []);
  assert.equal(refusee.problems.length, 3);
  assert.match(
    refusee.problems.join("\n"),
    /e2e : « shards » doit être un entier de 2 à 16.*sans nom : sa commande doit citer DRWIL_SHARD_INDEX.*plusieurs nombres de tranches \(1, 2\)/s,
  );
});

test("QUA-288 : D6 iv : l'agrégation compare N à celui de la branche principale, sauf changement déclaré dans « Contrats modifiés »", () => {
  const racine = tmp();
  const git = (...a) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: racine, encoding: "utf8" });
  const cfg = (shards) => JSON.stringify({ checks: [{ ...E2E, shards }] });
  git("init", "-q", "-b", "main");
  ecrire(racine, ".drwil/ia-first.json", cfg(3));
  git("add", "-A");
  git("commit", "-qm", "base");
  git("update-ref", "refs/remotes/origin/main", "HEAD");
  const commit = gitCommit(racine);
  const tranches = (n) => {
    for (let i = 1; i <= n; i++)
      ecrire(racine, `t/${i}.json`, JSON.stringify({ check: "project:e2e", control: "e", commit, index: i, total: n, status: "ok" }));
  };
  const agrege = (n, env, cfgProjet = {}) =>
    aggregateShards({
      root: racine,
      dir: "t",
      c: { ...E2E, shards: n },
      id: "project:e2e",
      name: "e2e",
      fingerprint: () => "e",
      T,
      env,
      cfg: cfgProjet,
      commit,
    });
  tranches(3);
  // Hors PR : rien à comparer. Sur une PR (GitHub ou GitLab) au même N : « ok » sans remarque.
  assert.deepEqual(agrege(3, {}), { status: "ok" });
  assert.deepEqual(agrege(3, { GITHUB_BASE_REF: "main" }), { status: "ok" });
  assert.deepEqual(agrege(3, { CI_MERGE_REQUEST_TARGET_BRANCH_NAME: "main" }), { status: "ok" });
  // Base sans cette déclaration (ou illisible) : le N de la branche est pris, et l'agrégation le dit.
  const inconnue = agrege(3, { GITHUB_BASE_REF: "inconnue" });
  assert.equal(inconnue.status, "ok");
  assert.match(inconnue.output, /^\[ia-first-warning\] e2e : la branche principale ne déclare pas de tranches/);
  ecrire(racine, ".drwil/ia-first.json", JSON.stringify({ checks: [{ name: "e2e", run: "x" }] }));
  git("add", "-A");
  git("commit", "-qm", "base sans tranches");
  git("update-ref", "refs/remotes/origin/sans", "HEAD");
  assert.match(agrege(3, { GITHUB_BASE_REF: "sans" }).output, /ne déclare pas de tranches/);
  // N abaissé par la branche : refusé (même si ses tranches sont complètes) tant qu'aucune fiche de la branche ne le déclare.
  rmSync(join(racine, "t"), { recursive: true });
  tranches(2);
  const abaisse = agrege(2, { GITHUB_BASE_REF: "main" });
  assert.equal(abaisse.status, "fail");
  assert.match(abaisse.output, /la branche déclare 2 tranches, la branche principale 3/);
  const horsDepot = agrege(2, { GITHUB_BASE_REF: "main" }, { dirs: { projects: "../hors" } });
  assert.equal(horsDepot.status, "fail", "une fiche illisible ne vaut jamais déclaration");
  ecrire(
    racine,
    "docs/projects/fiche.md",
    "# Fiche\n\n## Contrats modifiés\n\n- `e2e` — passe de 3 à 2 tranches (validé par le demandeur)\n",
  );
  git("add", "-A");
  git("commit", "-qm", "fiche");
  assert.deepEqual(agrege(2, { GITHUB_BASE_REF: "main" }), { status: "ok" }, "changement cité dans la fiche de la branche : accepté");
});

const AUTO = {
  name: "e2e",
  run: 'echo "tranche $DRWIL_SHARD_INDEX/$DRWIL_SHARD_TOTAL"',
  shards: "auto",
  shardsCount: "echo 12",
  paths: ["e2e/**"],
};

test('QUA-321 : « shards: "auto" » demande la commande qui compte les tests, et garde les autres règles', () => {
  assert.equal(shardProblem(AUTO, "e2e", T), null);
  for (const shardsCount of [undefined, 3, "  "]) assert.match(shardProblem({ ...AUTO, shardsCount }, "e2e", T), /demande « shardsCount »/);
  assert.match(shardProblem({ ...AUTO, reuse: "tree" }, "e2e", T), /reuse: "tree"/);
  assert.match(shardProblem({ ...AUTO, run: "npx playwright test" }, "e2e", T), /DRWIL_SHARD_INDEX/);
  assert.match(shardProblem({ ...AUTO, shards: "Auto" }, "e2e", T), /entier de 2 à 16, ou "auto"/);
});

test("QUA-321 : shardMatrix : N d'un contrôle « auto » vient du comptage, demandé seulement pour un plan à jouer", () => {
  const demandes = [];
  const compte = (total) => (_c, name) => {
    demandes.push(name);
    return total === undefined ? { problem: `${name} : comptage impossible` } : { total };
  };
  assert.deepEqual(shardMatrix({ checks: [AUTO] }, T, new Set(), compte(2)), {
    include: [
      { index: 1, total: 2 },
      { index: 2, total: 2 },
    ],
    problems: [],
  });
  // Sous 2 : une seule tranche, donc une seule passe.
  assert.deepEqual(shardMatrix({ checks: [AUTO] }, T, new Set(), compte(1)).include, [{ index: 1, total: 1 }]);
  // Un comptage impossible fait échouer le plan, jamais « aucune tranche » (QUA-013).
  assert.deepEqual(shardMatrix({ checks: [AUTO] }, T, new Set(), compte(undefined)), {
    include: [],
    problems: ["e2e : comptage impossible"],
  });
  // Avec un N figé d'un autre contrôle : un seul total par projet.
  const mixte = shardMatrix({ checks: [AUTO, { ...E2E, name: "autre" }] }, T, new Set(), compte(4));
  assert.match(mixte.problems.join(), /plusieurs nombres de tranches \(3, 4\)/);
  assert.equal(shardMatrix({ checks: [AUTO, { ...E2E, name: "autre" }] }, T, new Set(), compte(3)).include.length, 3);
  demandes.length = 0;
  // Ni déclaration refusée ni passe précédente qui a tout réglé ne comptent les tests.
  assert.equal(shardMatrix({ checks: [AUTO, { ...AUTO, name: "x", shardsCount: "" }] }, T, new Set(), compte(2)).problems.length, 1);
  assert.deepEqual(shardMatrix({ checks: [AUTO] }, T, new Set(["project:e2e"]), compte(2)), { include: [], problems: [] });
  assert.deepEqual(demandes, []);
  // Sans nom, le contrôle est nommé par sa commande.
  shardMatrix({ checks: [{ ...AUTO, name: undefined }] }, T, new Set(), compte(2));
  assert.deepEqual(demandes, [AUTO.run]);
});

test("QUA-321 : un contrôle « auto » joue la tranche que le plan lui donne, et 1/1 en local", () => {
  const racine = tmp();
  const cfg = { checks: [AUTO] };
  const env = { ...process.env, CI: "" };
  const sortie = (shard) =>
    checks(racine, { cfg, env, shard })
      .find((c) => c.id === "project:e2e")
      .run({ stdio: "pipe" });
  assert.match(sortie(undefined).output, /tranche 1\/1/);
  assert.match(sortie({ index: 4, total: 7 }).output, /tranche 4\/7/);
  assert.match(sortie({ index: 1, total: 1 }).output, /tranche 1\/1/);
});

test("QUA-321 : agrégation « auto » : N est le total unique de ses tranches ; aucune tranche, ou plusieurs totaux, échoue", () => {
  const racine = tmp();
  const deposer = (verdicts) => {
    rmSync(join(racine, "t"), { recursive: true, force: true });
    for (const [i, x] of verdicts.entries())
      ecrire(racine, `t/${i}.json`, JSON.stringify({ check: "project:e2e", control: "e", commit: COMMIT, status: "ok", ...x }));
    return aggregateShards({ root: racine, dir: "t", c: AUTO, id: "project:e2e", name: "e2e", fingerprint: () => "e", T, commit: COMMIT });
  };
  const n = (total) => Array.from({ length: total }, (_, i) => ({ index: i + 1, total }));
  assert.deepEqual(deposer(n(2)), { status: "ok" });
  assert.deepEqual(deposer(n(1)), { status: "ok" });
  const absente = deposer(n(3).slice(1));
  assert.equal(absente.status, "fail");
  assert.match(absente.output, /tranche 1\/3 absente/);
  assert.match(deposer([]).message, /e2e : aucune tranche du plan de la CI/);
  assert.match(deposer([...n(2), { index: 3, total: 3 }]).message, /un seul nombre de tranches de 1 à 16 \(2, 3\)/);
  assert.match(deposer([{ index: 1, total: "x" }]).message, /de 1 à 16 \(x\)/);
  assert.match(deposer([{ index: 1, total: 17 }]).message, /de 1 à 16 \(17\)/);
  const zero = deposer([{ index: 1, total: 0 }]);
  assert.equal(zero.status, "fail");
  assert.match(zero.output, /tranche 1\/0 incohérente/);
});

/**
 * Dépôt d'essai d'une PR qui change le moteur : la branche principale porte les hooks du dépôt et un contrôle découpé, la branche en
 * change un module du moteur. Rend `{ racine, base }` : `base` est l'empreinte du contrôle avec les hooks de la branche principale, celle
 * que laissent les tranches jouées par `base-checks.mjs` (QUA-113), calculée par un processus à part.
 */
function prQuiChangeLeMoteur({ fichierPr = false } = {}) {
  const racine = tmp();
  const git = (...a) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: racine, encoding: "utf8" });
  const hooks = dirname(fileURLToPath(import.meta.url));
  cpSync(hooks, join(racine, ".githooks"), { recursive: true, filter: (f) => !f.includes("__pycache__") });
  const cfg = { checks: [{ ...E2E, shards: 2 }] };
  ecrire(racine, ".drwil/ia-first.json", JSON.stringify(cfg));
  ecrire(racine, "e2e/a.spec.js", "test 1\n");
  git("init", "-q", "-b", "main");
  git("add", "-A");
  git("commit", "-qm", "base");
  git("update-ref", "refs/remotes/origin/main", "HEAD");
  const script = `import { checks } from ${JSON.stringify(pathToFileURL(join(racine, ".githooks/engine.mjs")).href)};
    console.log(checks(process.cwd(), { cfg: ${JSON.stringify(cfg)}, env: {} }).fingerprints().get("project:e2e"));`;
  const base = spawnSync(process.execPath, ["--input-type=module", "-e", script], { cwd: racine, encoding: "utf8" }).stdout.trim();
  assert.match(base, /^[0-9a-f]{64}$/);
  git("checkout", "-q", "-b", "pr");
  appendFileSync(join(racine, ".githooks/engine-texts.mjs"), "\n// la PR change le moteur\n");
  if (fichierPr) ecrire(racine, ".githooks/engine-nouveau.mjs", "export const neuf = 1;\n");
  git("add", "-A");
  git("commit", "-qm", "la PR change le moteur");
  return { racine, base, git };
}

/** Agrège deux tranches dont les verdicts portent `control`, sur une PR dont l'empreinte propre (hooks de la PR) est « pr ». */
function agregerSurPr({ racine }, control, { env = { GITHUB_BASE_REF: "main" }, dirs, ...autres } = {}) {
  const commit = gitCommit(racine);
  for (let i = 1; i <= 2; i++)
    ecrire(racine, `t/${i}.json`, JSON.stringify({ check: "project:e2e", control, commit, index: i, total: 2, status: "ok", ...autres }));
  return aggregateShards({
    root: racine,
    dir: "t",
    c: { ...E2E, shards: 2 },
    id: "project:e2e",
    name: "e2e",
    fingerprint: () => "pr",
    T,
    env,
    cfg: { checks: [{ ...E2E, shards: 2 }], ...(dirs ? { dirs } : {}) },
    commit,
  });
}

test("QUA-288 : sur une PR qui change le moteur, des tranches jouées avec les hooks de la branche principale sont acceptées", () => {
  const depot = prQuiChangeLeMoteur();
  assert.deepEqual(agregerSurPr(depot, depot.base), { status: "ok" });
});

test("QUA-288 : un fichier du moteur ajouté par la PR reste dans l'empreinte des tranches jouées avec les hooks de la branche principale", () => {
  const depot = prQuiChangeLeMoteur({ fichierPr: true });
  assert.equal(agregerSurPr(depot, depot.base).status, "fail", "l'empreinte sans le fichier ajouté n'est pas celle des tranches");
});

test("QUA-288 : sur une PR, une tranche d'une autre empreinte, d'autres fichiers ou d'un autre commit reste refusée", () => {
  const depot = prQuiChangeLeMoteur();
  const refuse = (control, extra) => {
    rmSync(join(depot.racine, "t"), { recursive: true, force: true });
    const r = agregerSurPr(depot, control, extra);
    assert.equal(r.status, "fail");
    return r.output;
  };
  assert.match(refuse("autre"), /jouée sur d'autres fichiers ou une autre déclaration/);
  assert.match(refuse(depot.base, { commit: "d".repeat(40) }), /autre commit/);
  assert.match(refuse(depot.base, { status: "fail" }), /non « ok »/);
  // Hors PR, ou sans branche principale lisible, les hooks de la branche principale ne comptent pas (QUA-013).
  assert.match(refuse(depot.base, { env: {} }), /d'autres fichiers ou une autre déclaration/);
  assert.match(refuse(depot.base, { env: { GITHUB_BASE_REF: "inconnue" } }), /d'autres fichiers ou une autre déclaration/);
  // D'autres fichiers jugés : l'empreinte avec les hooks de la branche principale change aussi.
  ecrire(depot.racine, "e2e/b.spec.js", "test 2\n");
  assert.match(refuse(depot.base), /d'autres fichiers ou une autre déclaration/);
});

test("QUA-288 : empreinte avec les hooks de la base : refus au moindre doute (base sans hooks, moteur de la base en échec, contrôle inconnu, dossier des fiches déclaré)", () => {
  const depot = prQuiChangeLeMoteur();
  const cfg = { checks: [{ ...E2E, shards: 2 }] };
  const id = "project:e2e";
  // Le dossier des fiches du projet est lu pour les hooks de la base gardés par la branche.
  assert.equal(baseFingerprint(depot.racine, { ref: "origin/main", cfg, id, projects: "docs/projets" }), depot.base);
  assert.equal(agregerSurPr(depot, depot.base, { dirs: { projects: "docs/projects" } }).status, "ok");
  rmSync(join(depot.racine, "t"), { recursive: true });
  assert.equal(agregerSurPr(depot, "autre", { dirs: { projects: "docs/projects" } }).status, "fail");
  // Contrôle inconnu de la base : aucune empreinte.
  assert.equal(baseFingerprint(depot.racine, { ref: "origin/main", cfg, id: "project:inconnu" }), null);
  // Référence introuvable : Git échoue avant toute copie.
  assert.equal(baseFingerprint(depot.racine, { ref: "origin/introuvable", cfg, id }), null);
  // Base sans .githooks/ : rien à poser.
  const git = (...a) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: depot.racine, encoding: "utf8" });
  git("checkout", "-q", "--orphan", "vide");
  git("rm", "-rqf", ".githooks");
  git("commit", "-qm", "sans hooks");
  git("update-ref", "refs/remotes/origin/vide", "HEAD");
  assert.equal(baseFingerprint(depot.racine, { ref: "origin/vide", cfg, id }), null);
  // Moteur de la base qui échoue : aucune empreinte, jamais une empreinte présumée.
  git("checkout", "-q", "--orphan", "casse");
  ecrire(depot.racine, ".githooks/engine.mjs", "throw new Error('moteur cassé');\n");
  git("add", "-A");
  git("commit", "-qm", "moteur cassé");
  git("update-ref", "refs/remotes/origin/casse", "HEAD");
  assert.equal(baseFingerprint(depot.racine, { ref: "origin/casse", cfg, id }), null);
});
