import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { forgeFor, githubForge } from "./release-gesture-forge.mjs";

// Voir scope-gate.test.mjs : des GIT_* hérités feraient agir les tests sur le dépôt qui les lance.
for (const nom of Object.keys(process.env)) if (nom.startsWith("GIT_")) delete process.env[nom];

let dossiers = [];
afterEach(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  dossiers = [];
});
const tmp = () => {
  const dir = mkdtempSync(join(tmpdir(), "drwil-forge-"));
  dossiers.push(dir);
  return dir;
};
function git(racine, ...args) {
  const r = spawnSync("git", args, { cwd: racine, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${args.join(" ")} : ${r.stderr}`);
  return r.stdout.trim();
}
/** Dépôt dont l'origin a une branche master : { racine, tete }. */
function depot(ciFiles = [".gitlab-ci.yml", ".github/workflows/ci.yml"]) {
  const racine = tmp();
  const origine = tmp();
  git(origine, "init", "-q", "--bare");
  git(racine, "init", "-q", "-b", "master");
  git(racine, "config", "user.email", "test@example.invalid");
  git(racine, "config", "user.name", "Test");
  git(racine, "remote", "add", "origin", origine);
  mkdirSync(join(racine, ".drwil"));
  writeFileSync(join(racine, ".drwil/ia-first.json"), JSON.stringify({ ciFiles }));
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "-m", "a");
  git(racine, "push", "-q", "origin", "master");
  return { racine, tete: git(racine, "rev-parse", "HEAD") };
}

const ok = (v) => ({ status: 0, stdout: typeof v === "string" ? v : JSON.stringify(v), stderr: "" });
const ko = (stderr = "") => ({ status: 1, stdout: "", stderr });
const push = (conclusion = "success", status = "completed", id = 1) => ({ databaseId: id, status, conclusion, event: "push" });
/** Forge à horloge simulée : chaque attente avance d'une minute, délai de 3 minutes. */
function forge(racine, repondre) {
  let t = 0;
  const appels = [];
  const gh = (a) => {
    appels.push(a.join(" "));
    return repondre(a.join(" "), appels);
  };
  const f = githubForge({ root: racine, gh, now: () => t, sleep: async (ms) => (t += ms), interval: 60_000, minutes: 3 });
  return { f, appels };
}

test("QUA-341 forge : GitHub et GitLab seules connues ; PR sans numéro ou sans réponse, la cause est dite", () => {
  const { racine } = depot();
  assert.equal(forgeFor("bitbucket", { root: racine }), null);
  assert.equal(forgeFor("gitlab", { root: racine }).tool, "glab");
  assert.equal(forgeFor("github", { root: racine }).tool, "gh");
  const ouvrir = (r) => forge(racine, () => r).f.openPr({ base: "master", head: "b", title: "t", body: "c" });
  assert.deepEqual(ouvrir(ok("https://x/pull/12\n")), { number: "12" });
  assert.match(ouvrir(ok("sans lien")).cause, /PR non ouverte : sans lien/);
  assert.match(ouvrir({ status: null }).cause, /PR non ouverte : gh/);
});

test("QUA-341 forge : CI de la PR verte sur le seul commit envoyé ; gh muet ou illisible, non exécutée donc arrêt", async () => {
  const { racine } = depot();
  const vue = (conclusion, oid = "abc") =>
    ok({
      number: 7,
      state: "OPEN",
      headRefName: "b",
      headRefOid: oid,
      statusCheckRollup: [{ name: "c", status: "COMPLETED", conclusion }],
    });
  const attendre = (repondre) => forge(racine, repondre).f.waitCi({ pr: "7", sha: "abc" });
  assert.equal(await attendre((a) => (a.includes("autoMergeRequest") ? ok({}) : vue("SUCCESS"))), null);
  assert.match(await attendre(() => vue("FAILURE")), /CI de la PR non verte/);
  assert.match(await attendre(() => vue("SUCCESS", "autre")), /non exécuté.*tête/);
  assert.match(await attendre(() => ko()), /non exécuté/);
  assert.match(await attendre(() => ok("<html>")), /non exécuté/);
});

test("QUA-341 forge : la fusion n'a lieu que sur la base annoncée, au commit testé, et se constate", async () => {
  const { racine, tete } = depot();
  const fusion = (repondre, base = tete) => {
    const x = forge(racine, repondre);
    return x.f.merge({ pr: "7", sha: "abc", base, main: "master" }).then((r) => ({ r, appels: x.appels }));
  };
  const avancee = await fusion(() => ok(""), "0".repeat(40));
  assert.match(avancee.r.cause, /a avancé/);
  assert.deepEqual(avancee.appels, []);
  assert.match((await fusion(() => ko("revue exigée"))).r.cause, /fusion refusée : revue exigée/);
  const vue = await fusion((a, appels) =>
    a.startsWith("pr merge") ? ok("") : appels.length > 2 ? ok({ state: "MERGED", mergeCommit: { oid: "def" } }) : ok({ state: "OPEN" }),
  );
  assert.deepEqual(vue.r, { sha: "def" });
  assert.equal(vue.appels[0], "pr merge 7 --merge --match-head-commit abc");
  assert.match((await fusion((a) => (a.startsWith("pr merge") ? ok("") : ok({ state: "MERGED" })))).r.cause, /#7 non constatée/);
  assert.equal(forge(racine, () => ok("")).f.closePr("7"), true);
  assert.equal(forge(racine, () => ko()).f.closePr("7"), false);
});

test("QUA-341 forge : CI de la branche principale — verte deux fois de suite, sinon rouge, absente, illisible ou issue d'alerte", async () => {
  const { racine } = depot();
  const suivre = (runs, issues = []) => {
    let i = 0;
    const x = forge(racine, (a) => {
      if (a.startsWith("issue")) return issues === null ? ko() : ok(issues);
      const vu = typeof runs === "function" ? runs(i++) : runs;
      return vu === null ? ko() : ok(vu);
    });
    return x.f.waitMainCi("0123456789");
  };
  let lectures = 0;
  const compter = () => {
    lectures += 1;
    return [push(), { ...push("failure"), event: "schedule" }];
  };
  assert.equal(await suivre(compter), null);
  assert.equal(lectures, 2);
  // Un second workflow inscrit tard est attendu à son tour.
  assert.equal(
    await suivre((i) => [[push()], [push(), push(null, "in_progress", 2)]][i] ?? [push(), push("skipped", "completed", 2)]),
    null,
  );
  assert.match(await suivre([push("failure")]), /CI rouge sur le commit 0123456 de la branche principale : 1/);
  assert.match(await suivre([{ ...push("cancelled"), workflowName: "ci" }]), /CI rouge.* : ci/);
  for (const absent of [[], [push("skipped")], [push(null, "queued")]])
    assert.match(await suivre(absent), /non verte au délai sur 0123456/);
  assert.match(await suivre(null), /CI illisible/);
  assert.match(await suivre([push()], null), /CI illisible/);
  assert.match(await suivre([push()], [{ number: 4, title: "CI broken on the main branch" }]), /issue #4 ouverte/);
  assert.equal(await suivre([push()], [{ number: 4, title: "autre chose" }]), null);
});

test("QUA-341 forge : OS exigés déjà testés, absents ou mal réglés — rien n'est lancé", async () => {
  const { racine, tete } = depot();
  const x = forge(racine, () => ok(""));
  for (const required of [undefined, [], "ubuntu", [""]])
    assert.equal(await x.f.waitRequiredOs({ sha: tete, main: "master", required }), null);
  const lire = (_, args) =>
    args[0] === "run"
      ? '[{"databaseId":1}]'
      : '{"jobs":[{"conclusion":"success","labels":["u"],"steps":[{"name":"t","conclusion":"success"}]}]}';
  assert.equal(await x.f.waitRequiredOs({ sha: tete, main: "master", required: ["u"], run: lire }), null);
  assert.deepEqual(x.appels, []);
  const sans = depot([".gitlab-ci.yml"]);
  const r = await forge(sans.racine, () => ok("")).f.waitRequiredOs({ sha: sans.tete, main: "master", required: ["w"], run: lire });
  assert.match(r, /aucun workflow GitHub.*: w/);
  assert.match(await x.f.waitRequiredOs({ sha: "0".repeat(40), main: "master", required: ["w"], run: lire }), /a avancé/);
});

test("QUA-341 forge : le workflow lancé pour les OS exigés — refusé, en échec, incomplet, hors délai ou vert", async () => {
  const { racine, tete } = depot();
  const ancien = { databaseId: 1, status: "completed", conclusion: "failure", event: "workflow_dispatch" };
  const jouer = (suite, { lancement = ok(""), os = () => [] } = {}) => {
    let tours = 0;
    const x = forge(racine, (a) => {
      if (a.startsWith("workflow")) return lancement;
      tours += 1;
      if (suite === "panne") return tours === 1 ? ok([ancien]) : ko();
      return tours === 1 ? (suite === null ? ko() : ok([ancien])) : ok([ancien, ...(suite ?? [])]);
    });
    const run = (_, args) =>
      args[0] === "run"
        ? '[{"databaseId":1}]'
        : JSON.stringify({
            jobs: os(tours).map((l) => ({ conclusion: "success", labels: [l], steps: [{ name: "t", conclusion: "success" }] })),
          });
    return x.f.waitRequiredOs({ sha: tete, main: "master", required: ["w"], run });
  };
  const neuf = (status, conclusion, extra = {}) => ({ databaseId: 2, status, conclusion, event: "workflow_dispatch", ...extra });
  assert.match(await jouer([], { lancement: ko("403") }), /lancement du workflow.*refusé : 403/);
  assert.match(await jouer([neuf("completed", "failure", { workflowName: "ci" })]), /CI des OS exigés en échec.*: ci/);
  assert.match(await jouer([neuf("completed", "failure")]), /en échec.*: 2/);
  assert.match(await jouer([neuf("completed", "success")]), /OS exigés non testés sur \w{7} : w/);
  assert.match(await jouer([neuf("in_progress", null)]), /OS exigés non testés/);
  assert.match(await jouer(null), /CI illisible/);
  assert.match(await jouer("panne"), /OS exigés non testés/);
  assert.equal(await jouer([neuf("in_progress", null)], { os: (t) => (t > 2 ? ["w"] : []) }), null);
});

test("QUA-342 forge : la release lue sur la forge, null quand gh ne la donne pas ; horloge et attente réelles par défaut", async () => {
  const { racine } = depot();
  assert.deepEqual(forge(racine, () => ok({ tagName: "v1" })).f.release("v1"), { tagName: "v1" });
  assert.equal(forge(racine, () => ko("not found")).f.release("v1"), null);
  let tours = 0;
  const reelle = githubForge({ root: racine, gh: (a) => (a[0] === "issue" ? ok([]) : ok(tours++ ? [push()] : [])), interval: 1 });
  assert.equal(await reelle.waitMainCi("abc"), null);
});
