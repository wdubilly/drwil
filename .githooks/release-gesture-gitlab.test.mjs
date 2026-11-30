import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { releaseCommand } from "./create-release-version.mjs";
import { agreementFromPoll, readAgreement, releasePoll, runAgreed } from "./release-gesture-agreement.mjs";
import { forgeFor, releaseCommands } from "./release-gesture-forge.mjs";
import { asksOs, forgeTexts } from "./release-gesture-gitlab.mjs";
import { prepare } from "./release-gesture-plan.mjs";
import { TEXTS } from "./release-gesture-texts.mjs";
import { runGesture } from "./release-gesture.mjs";

// Voir scope-gate.test.mjs : des GIT_* hérités feraient agir les tests sur le dépôt qui les lance.
for (const nom of Object.keys(process.env)) if (nom.startsWith("GIT_")) delete process.env[nom];

const posix = { skip: process.platform === "win32" ? "forge simulée en script sh" : false };
const ICI = dirname(fileURLToPath(import.meta.url));
const [PATH, CWD] = [process.env.PATH, process.cwd()];
let dossiers = [];
afterEach(() => {
  process.env.PATH = PATH;
  delete process.env.FORGE_SIMULEE;
  process.chdir(CWD);
  for (const d of dossiers) rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  dossiers = [];
});
// Aucun nom de forge dans le préfixe : l'URL de l'origin le porterait, et la forge se lirait dans ce nom.
const tmp = () => {
  const dir = mkdtempSync(join(tmpdir(), "drwil-lab-"));
  dossiers.push(dir);
  return dir;
};
function ecrire(racine, chemin, contenu) {
  mkdirSync(dirname(join(racine, chemin)), { recursive: true });
  writeFileSync(join(racine, chemin), contenu);
}
function git(racine, ...args) {
  const r = spawnSync("git", args, { cwd: racine, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${args.join(" ")} : ${r.stderr}`);
  return r.stdout.trim();
}

// La forge simulée : un `glab` qui tient son état dans un fichier et fusionne pour de bon dans l'origin nu.
// Réglages (champ `regles`) : ci, mainCi, alerte, methode, mrRefusee, mergeRefuse, autreContenu, release.
const FAUX_GLAB = `
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
const fichier = process.env.FORGE_SIMULEE;
const etat = JSON.parse(readFileSync(fichier, "utf8"));
const { origine, regles } = etat;
const a = process.argv.slice(2);
const git = (...x) => spawnSync("git", ["-C", origine, ...x], { encoding: "utf8", env: { ...process.env, GIT_AUTHOR_NAME: "f", GIT_AUTHOR_EMAIL: "f@x.invalid", GIT_COMMITTER_NAME: "f", GIT_COMMITTER_EMAIL: "f@x.invalid" } }).stdout.trim();
const fin = (sortie, code = 0) => {
  writeFileSync(fichier, JSON.stringify(etat));
  if (sortie !== undefined) process.stdout.write(typeof sortie === "string" ? sortie : JSON.stringify(sortie));
  process.exit(code);
};
const echec = (texte) => { process.stderr.write(texte); fin(undefined, 1); };
etat.appels.push(a.join(" "));
const option = (nom) => a[a.indexOf(nom) + 1];
const [x, y] = a;
if (x === "mr" && y === "create") {
  etat.mr = { branche: option("--source-branch"), cible: option("--target-branch"), etat: "opened" };
  if (regles.mrRefusee) echec("403 Forbidden");
  fin("!7 Release\\nhttps://forge.example/g/p/-/merge_requests/7\\n");
}
if (x === "mr" && y === "view") {
  const { mr } = etat;
  fin({ iid: 7, state: mr.etat, source_branch: mr.branche, sha: git("rev-parse", mr.branche), merge_commit_sha: mr.fusion ?? null,
    detailed_merge_status: "mergeable", head_pipeline: { id: 11, status: regles.ci ?? "success" } });
}
if (x === "mr" && y === "close") { etat.mr.etat = "closed"; fin(""); }
if (x === "release" && y === "create") {
  if (regles.release === "refusee") echec("HTTP 403");
  const fichiers = a.filter((f) => f.endsWith(".tgz"));
  etat.release = { tag_name: a[2], upcoming_release: regles.release === "future", corps: readFileSync(option("--notes-file"), "utf8"),
    assets: { links: regles.release === "sans-fichier" ? [] : fichiers.map((f) => ({ name: f })) },
    _links: { self: "https://forge.example/g/p/-/releases/" + a[2] } };
  fin("");
}
if (x === "api" && y === "--method") {
  if (regles.mergeRefuse) echec("405 Method Not Allowed");
  const tete = option("-f").slice("sha=".length);
  const arbre = git("rev-parse", (regles.autreContenu ? "master" : tete) + "^{tree}");
  etat.mr.fusion = git("commit-tree", arbre, "-p", "master", "-p", tete, "-m", "Merge branch");
  git("update-ref", "refs/heads/master", etat.mr.fusion);
  etat.mr.etat = "merged";
  fin({ state: "merged" });
}
if (x === "api") {
  if (y === "projects/:id") fin({ merge_method: regles.methode ?? "merge" });
  if (y.startsWith("projects/:id/pipelines/11/jobs")) fin([{ name: "checks", status: regles.ci ?? "success" }]);
  if (y.startsWith("projects/:id/pipelines?sha=")) fin([{ id: 21, status: regles.mainCi ?? "success", source: "push", ref: "master" }]);
  if (y.startsWith("projects/:id/issues?")) fin(regles.alerte ? [{ iid: 4, title: "CI broken on the main branch (pipeline 21)" }] : []);
  if (y.startsWith("projects/:id/releases/")) { if (!etat.release) echec("404 Not Found"); fin(etat.release); }
}
echec("appel non simulé : " + a.join(" "));
`;

const CHANGELOG = "# Journal\n\n## Unreleased\n\n### Added\n\n- une nouveauté\n";

/** Un projet GitLab publié en v1.0.0 puis un commit à publier, et la forge simulée : aucun `gh` dans le PATH. */
function projet({ regles = {}, release = undefined, fichiers = {}, barriere = false, lang = "fr" } = {}) {
  process.env.PATH = PATH;
  const racine = tmp();
  const origine = tmp();
  git(origine, "init", "-q", "--bare", "-b", "master");
  git(racine, "init", "-q", "-b", "master");
  git(racine, "config", "user.email", "test@example.invalid");
  git(racine, "config", "user.name", "Test");
  git(racine, "remote", "add", "origin", origine);
  const tout = {
    ".drwil/ia-first.json": JSON.stringify({ lang, scopeGate: "blocking", ciFiles: [".gitlab-ci.yml"], release }),
    ".gitlab-ci.yml": "checks:\n  script: [true]\n",
    ".gitignore": ".drwil/state.json\n",
    "CHANGELOG.md": "# Journal\n",
    "a/package.json": `${JSON.stringify({ name: "a", version: "1.0.0" }, null, 2)}\n`,
    ...fichiers,
  };
  for (const [f, c] of Object.entries(tout)) ecrire(racine, f, c);
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "-m", "chore: base");
  git(racine, "tag", "v1.0.0");
  ecrire(racine, "CHANGELOG.md", CHANGELOG);
  ecrire(racine, "code.txt", "x");
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "-m", "feat: une nouveauté");
  git(racine, "push", "-q", "origin", "master", "v1.0.0");

  const outils = tmp();
  for (const nom of ["git", "node", "sh"]) symlinkSync(spawnSync("which", [nom], { encoding: "utf8" }).stdout.trim(), join(outils, nom));
  ecrire(outils, "faux-glab.mjs", FAUX_GLAB);
  ecrire(outils, "glab", `#!/bin/sh\nexec node "${join(outils, "faux-glab.mjs")}" "$@"\n`);
  ecrire(outils, "npm", '#!/bin/sh\necho tarball > "$4/a.tgz"; echo a.tgz\n');
  const fichier = join(outils, "etat.json");
  writeFileSync(fichier, JSON.stringify({ origine, regles, appels: [] }));
  for (const f of ["glab", "npm"]) chmodSync(join(outils, f), 0o755);
  if (barriere) {
    // La vraie barrière de périmètre au pre-commit, comme dans un projet équipé en SCOPING.
    const lanceur = `import { execFileSync } from "node:child_process";
import { checkScope } from ${JSON.stringify(pathToFileURL(join(ICI, "scope-gate.mjs")).href)};
const staged = execFileSync("git", ["diff", "--cached", "--name-only"], { encoding: "utf8" }).split("\\n").filter(Boolean);
const r = checkScope(process.cwd(), { cfg: { scopeGate: "blocking" }, staged });
if (r.status === "fail") { console.error(r.problems.join("\\n")); process.exit(1); }
`;
    ecrire(outils, "barriere.mjs", lanceur);
    ecrire(racine, ".git/hooks/pre-commit", `#!/bin/sh\nexec node "${join(outils, "barriere.mjs")}"\n`);
    chmodSync(join(racine, ".git/hooks/pre-commit"), 0o755);
  }
  process.env.PATH = [outils].join(delimiter);
  process.env.FORGE_SIMULEE = fichier;
  process.chdir(racine);
  const etat = () => JSON.parse(readFileSync(fichier, "utf8"));
  const tags = () => git(origine, "tag", "-l").split("\n");
  return { racine, origine, etat, tags };
}

const accord = (racine) => {
  const r = prepare(racine);
  assert.ok(r.ok, r.cause);
  return { version: r.plan.version, digest: r.plan.digest };
};
const geste = (racine, deps = {}) => runGesture(racine, { agreement: accord(racine), sleep: async () => {}, ...deps });
/** Rien de publié : code 1, aucun tag, aucune release, la cause dite. */
function arret(r, p, cause) {
  assert.equal(r.code, 1, r.message);
  assert.equal(r.status, "stopped");
  assert.match(r.message, /✗ rien n'est publié\. Cause : /);
  assert.match(r.message, cause);
  assert.deepEqual(p.tags(), ["v1.0.0"]);
  assert.equal(p.etat().release, undefined);
}

test(
  "QUA-347 une seule réponse sur GitLab : le sondage, puis version, changelog, MR, pipeline, fusion, pipeline, tag et release",
  posix,
  async () => {
    const p = projet({ barriere: true, fichiers: { "README.md": "# a\n" } });
    ecrire(p.racine, "docs/release-review.md", "- v1.1.0 — `README.md` — inchangé : rien à y changer\n");
    const sondage = releasePoll(p.racine);
    assert.equal(sondage.code, 0, sondage.message);
    assert.match(sondage.poll.questions[0].options[0].description, /^Version, MR, fusion/);
    assert.equal(agreementFromPoll(p.racine, sondage.data).code, 0);
    const r = await runAgreed(p.racine, { sleep: async () => {} });
    assert.equal(r.code, 0, r.message);
    assert.match(r.message, /✓ v1\.1\.0 publiée : tag et release \(https:\/\/forge\.example\/g\/p\/-\/releases\/v1\.1\.0\)/);
    assert.equal(readAgreement(p.racine), null);
    assert.deepEqual(p.tags(), ["v1.0.0", "v1.1.0"]);
    // Le tag est posé sur le commit de fusion, qui porte la version et le changelog.
    const { mr, release, appels } = p.etat();
    assert.equal(git(p.origine, "rev-parse", "v1.1.0^{commit}"), mr.fusion);
    assert.equal(JSON.parse(git(p.origine, "show", "v1.1.0:a/package.json")).version, "1.1.0");
    assert.match(git(p.origine, "show", "v1.1.0:CHANGELOG.md"), /## Unreleased\n\n## .*1\.1\.0/);
    assert.deepEqual([mr.branche, mr.cible], ["release/v1.1.0", "master"]);
    assert.equal(release.tag_name, "v1.1.0");
    assert.match(release.corps, /Note de recette de v1\.1\.0/);
    assert.equal(release.assets.links.length, 1);
    assert.match(release.assets.links[0].name, /a\.tgz$/);
    // La fusion tient le seul commit testé ; la release n'en réécrit jamais une autre.
    const fusion = appels.find((l) => l.startsWith("api --method PUT projects/:id/merge_requests/7/merge -f sha="));
    assert.equal(fusion.split("sha=")[1], git(p.origine, "rev-parse", "release/v1.1.0"));
    assert.match(
      appels.find((l) => l.startsWith("release create")),
      /^release create v1\.1\.0 .*a\.tgz --name v1\.1\.0 --notes-file .* --no-update$/,
    );
  },
);

test("QUA-347 arrêts sûrs sur GitLab : au moindre échec, aucun tag ni release, la cause dite, la MR fermée", posix, async () => {
  const cas = [
    [{ mrRefusee: true }, /MR non ouverte : 403 Forbidden/],
    [{ ci: "failed" }, /CI de la MR non verte : .*MR !7 : CI rouge/],
    [{ methode: "ff" }, /fusionne en avance rapide : le geste exige des commits de fusion/],
    [{ mergeRefuse: true }, /fusion refusée : 405 Method Not Allowed/],
  ];
  for (const [regles, cause] of cas) {
    const p = projet({ regles });
    arret(await geste(p.racine), p, cause);
    assert.equal(git(p.racine, "rev-parse", "--abbrev-ref", "HEAD"), "master");
    assert.equal(git(p.origine, "log", "-1", "--format=%s", "master"), "feat: une nouveauté");
    if (!regles.mrRefusee) {
      assert.equal(p.etat().mr.etat, "closed");
      assert.match(p.etat().appels.join("\n"), /mr close 7/);
    }
  }
});

test("QUA-347 arrêts sûrs après la fusion sur GitLab : le message dit la version fusionnée, sans tag", posix, async () => {
  const cas = [
    [{ autreContenu: true }, /ne porte pas le seul contenu annoncé/],
    [{ mainCi: "failed" }, /CI rouge sur le commit \w{7} de la branche principale : pipeline #21/],
    [{ mainCi: "canceled" }, /CI rouge sur le commit/],
    [{ alerte: true }, /issue #4 ouverte/],
  ];
  for (const [regles, cause] of cas) {
    const p = projet({ regles });
    const r = await geste(p.racine);
    arret(r, p, cause);
    assert.match(r.message, /La version est fusionnée sur master, sans tag ni release/);
  }
});

test(
  "QUA-347 publication incomplète sur GitLab : tag sans release, release à venir ou sans fichier — jamais un succès",
  posix,
  async () => {
    const refusee = projet({ regles: { release: "refusee" } });
    const r = await geste(refusee.racine);
    assert.equal(r.code, 3, r.message);
    assert.match(r.message, /PUBLICATION INCOMPLÈTE de v1\.1\.0 : tag posé sans release/);
    assert.match(r.message, /rattrapage : glab release create v1\.1\.0 .*a\.tgz --name v1\.1\.0 --notes-file \S+ --no-update/);
    assert.deepEqual(refusee.tags(), ["v1.0.0", "v1.1.0"]);
    assert.doesNotMatch(r.message, /rien n'est publié/);
    for (const release of ["future", "sans-fichier"]) {
      const p = projet({ regles: { release } });
      const incomplet = await geste(p.racine);
      assert.equal(incomplet.code, 3, incomplet.message);
      assert.match(incomplet.message, /release présente mais incomplète/);
      assert.match(incomplet.message, /rattrapage : glab release view v1\.1\.0 && glab release upload v1\.1\.0 <tarball>/);
    }
  },
);

test(
  "QUA-347 une publication interrompue après le tag, sur GitLab : relue sur origin et la forge, rattrapage par glab",
  posix,
  async () => {
    const p = projet();
    const sondage = releasePoll(p.racine);
    agreementFromPoll(p.racine, sondage.data);
    const fichier = join(p.racine, ".drwil/state.json");
    const garde = JSON.parse(readFileSync(fichier, "utf8"));
    garde.release_agreement.pid = 2 ** 22 + 1;
    writeFileSync(fichier, JSON.stringify(garde));
    git(p.racine, "tag", "v1.1.0");
    git(p.racine, "push", "-q", "origin", "v1.1.0");
    const r = await runAgreed(p.racine);
    assert.equal(r.code, 3, r.message);
    assert.match(
      r.message,
      /tag posé sans release[\s\S]*rattrapage : glab release create v1\.1\.0 --name v1\.1\.0 --notes v1\.1\.0 --no-update/,
    );
  },
);

test("QUA-347 mode team : sur GitLab le geste refuse sans conseiller de candidate et dit qu'il n'y a pas de chemin", posix, async () => {
  const p = projet({ release: { mode: "team" } });
  const r = await runGesture(p.racine, { agreement: { version: "v1.1.0", digest: "d" } });
  arret(r, p, /mode « team » : le geste unique ne vaut que pour release\.mode à « solo », et ce mode n'a pas encore de chemin sur GitLab/);
  assert.doesNotMatch(r.message, /candidate/);
  assert.deepEqual(p.etat().appels, []);
});

test("QUA-347 arrêt avant la MR fusionnée : la commande de fermeture et la reprise nomment glab", posix, async () => {
  const p = projet();
  const muette = forgeFor("gitlab", { root: p.racine, sleep: async () => {} });
  const r = await geste(p.racine, { forge: { ...muette, waitCi: async () => "CI muette", closePr: () => false } });
  arret(r, p, /CI muette/);
  assert.match(r.message, /La MR !7 n'a pas pu être fermée.*`glab mr close 7`/);
});

test("QUA-347 OS exigés : sur GitLab le geste refuse avant toute annonce, et son client aussi", posix, async () => {
  const p = projet({ release: { requiredOs: ["ubuntu-latest"] } });
  const r = await runGesture(p.racine, { agreement: { version: "v1.1.0", digest: "d" } });
  arret(r, p, /release\.requiredOs renseigné : le geste ne sait pas prouver un OS testé sur la CI GitLab/);
  assert.deepEqual(p.etat().appels, []);
  const client = forgeFor("gitlab", { root: p.racine });
  assert.equal(await client.waitRequiredOs({ required: undefined }), null);
  assert.equal(await client.waitRequiredOs({ required: [] }), null);
  assert.match(await client.waitRequiredOs({ required: "ubuntu" }), /CI GitLab/);
  assert.deepEqual([asksOs(undefined), asksOs([]), asksOs([""]), asksOs("u")], [false, false, true, true]);
});

test("QUA-347 create-release sur GitLab : release par glab, aperçu qui la nomme, échec après le tag en code 1", posix, () => {
  const lancer = (...args) => spawnSync("node", [join(ICI, "create-release.mjs"), ...args], { encoding: "utf8" });
  const p = projet();
  ecrire(p.racine, "a/package.json", `${JSON.stringify({ name: "a", version: "1.1.0" }, null, 2)}\n`);
  git(p.racine, "commit", "-q", "-am", "chore: version");
  const apercu = lancer("--dry-run");
  assert.equal(apercu.status, 0, apercu.stderr);
  assert.match(apercu.stdout, /sera le corps de la release GitLab/);
  assert.deepEqual(p.tags(), ["v1.0.0"]);
  const r = lancer();
  assert.equal(r.status, 0, r.stderr);
  assert.equal(p.etat().release.tag_name, "v1.1.0");
  assert.deepEqual(p.tags(), ["v1.0.0", "v1.1.0"]);
  const q = projet({ regles: { release: "refusee" } });
  ecrire(q.racine, "a/package.json", `${JSON.stringify({ name: "a", version: "1.1.0" }, null, 2)}\n`);
  git(q.racine, "commit", "-q", "-am", "chore: version");
  const echec = lancer();
  assert.equal(echec.status, 1);
  assert.match(echec.stderr, /la release GitLab a échoué \(glab indisponible ou permission insuffisante\)/);
  assert.match(echec.stderr, /rattraper à la main : glab release create v1\.1\.0 .*a\.tgz --name v1\.1\.0 --notes-file /);
});

test("QUA-347 les commandes de chaque forge : création de la release et rattrapage", () => {
  assert.deepEqual(releaseCommand("gitlab", "v2", ["a.tgz"], "n.md"), {
    name: "GitLab",
    tool: "glab",
    args: ["release", "create", "v2", "a.tgz", "--name", "v2", "--notes-file", "n.md", "--no-update"],
  });
  assert.deepEqual(releaseCommand("github", "v2", [], "n.md").args, ["release", "create", "v2", "--title", "v2", "--notes-file", "n.md"]);
  assert.equal(releaseCommands("glab", "v2").view, "glab release view v2");
  assert.equal(releaseCommands(undefined, "v2").view, "gh release view v2");
});

test("QUA-347 messages : ceux qui nomment une commande ou la forge ont leur version GitLab, en français et en anglais", () => {
  for (const [lang, texts] of Object.entries(TEXTS)) {
    const racine = tmp();
    ecrire(racine, ".drwil/ia-first.json", JSON.stringify({ lang }));
    const labo = forgeTexts(racine, "gitlab");
    assert.equal(forgeTexts(racine, "github"), texts);
    for (const cle of [
      "prFailed",
      "ciFailed",
      "notMerged",
      "unreadable",
      "prLeft",
      "prOpen",
      "interrupted",
      "announceNoCommit",
      "yesDescription",
      "mergedNote",
    ]) {
      assert.notEqual(labo[cle], texts[cle], cle);
      assert.doesNotMatch(labo[cle], /\bgh\b|\bPR\b/, cle);
    }
  }
});

const ok = (v) => ({ status: 0, stdout: typeof v === "string" ? v : JSON.stringify(v), stderr: "" });
const ko = (stderr = "") => ({ status: 1, stdout: "", stderr });
/** Client GitLab à horloge simulée : chaque attente avance d'une minute, délai de 3 minutes. */
function client(repondre) {
  const racine = tmp();
  const origine = tmp();
  git(origine, "init", "-q", "--bare");
  git(racine, "init", "-q", "-b", "master");
  git(racine, "config", "user.email", "test@example.invalid");
  git(racine, "config", "user.name", "Test");
  git(racine, "remote", "add", "origin", origine);
  git(racine, "commit", "-q", "--allow-empty", "-m", "a");
  git(racine, "push", "-q", "origin", "master");
  const tete = git(racine, "rev-parse", "HEAD");
  let t = 0;
  const appels = [];
  const glab = (a) => {
    appels.push(a.join(" "));
    return repondre(a.join(" "), appels);
  };
  const f = forgeFor("gitlab", { root: racine, glab, now: () => t, sleep: async (ms) => (t += ms), interval: 60_000, minutes: 3 });
  return { f, appels, tete };
}

test("QUA-347 client : MR sans lien ou sans réponse, la cause est dite ; fermeture constatée", () => {
  const ouvrir = (r) => client(() => r).f.openPr({ base: "master", head: "b", title: "t", body: "c" });
  assert.deepEqual(ouvrir(ok("https://x/g/p/-/merge_requests/12\n")), { number: "12" });
  assert.match(ouvrir(ok("sans lien")).cause, /MR non ouverte : sans lien/);
  assert.match(ouvrir({ status: null }).cause, /MR non ouverte : glab/);
  assert.equal(client(() => ok("")).f.closePr("7"), true);
  assert.equal(client(() => ko()).f.closePr("7"), false);
});

test("QUA-347 client : pipeline de la MR vert sur le seul commit envoyé ; muet, absent, sauté ou illisible, arrêt", async () => {
  const vue = (status, sha = "abc") => ok({ iid: 7, state: "opened", sha, head_pipeline: status ? { id: 1, status } : null });
  const attendre = (repondre) => client((a) => (a.startsWith("api") ? ok([]) : repondre())).f.waitCi({ pr: "7", sha: "abc" });
  assert.equal(await attendre(() => vue("success")), null);
  assert.match(await attendre(() => vue("failed")), /CI de la MR non verte.*rouge/);
  assert.match(await attendre(() => vue("success", "autre")), /non exécuté.*tête/);
  for (const status of [null, "skipped", "manual"]) assert.match(await attendre(() => vue(status)), /non exécuté/);
  assert.match(await attendre(() => ko()), /non exécuté/);
  assert.match(await attendre(() => ok("<html>")), /non exécuté/);
});

test("QUA-347 client : la fusion n'a lieu que sur la base annoncée, au commit testé, en commit de fusion, et se constate", async () => {
  const fusion = async ({ projet: reglages = ok({ merge_method: "merge" }), vues, put = ok({}), base }) => {
    let lues = 0;
    const x = client((a) => {
      if (a === "api projects/:id") return reglages;
      if (a.startsWith("api --method PUT")) return put;
      return vues(lues++);
    });
    const r = await x.f.merge({ pr: "7", sha: "abc", base: base ?? x.tete, main: "master" });
    return { r, appels: x.appels };
  };
  const mr = (extra) => ok({ iid: 7, state: "opened", detailed_merge_status: "mergeable", ...extra });
  const prete = () => mr();
  for (const reglages of [ko(), ok({})])
    assert.match((await fusion({ projet: reglages, vues: prete })).r.cause, /réglages du projet GitLab illisibles/);
  const rapide = await fusion({ projet: ok({ merge_method: "ff" }), vues: prete });
  assert.match(rapide.r.cause, /avance rapide/);
  assert.deepEqual(rapide.appels, ["api projects/:id"]);
  for (const vues of [
    () => ko(),
    () => mr({ detailed_merge_status: "checking" }),
    () => mr({ detailed_merge_status: "ci_still_running" }),
  ]) {
    const r = await fusion({ vues });
    assert.match(r.r.cause, /n'a pas fini de dire si la MR !7/);
    assert.ok(!r.appels.some((l) => l.includes("PUT")));
  }
  const avancee = await fusion({ vues: prete, base: "0".repeat(40) });
  assert.match(avancee.r.cause, /a avancé/);
  assert.ok(!avancee.appels.some((l) => l.includes("PUT")));
  assert.match((await fusion({ vues: prete, put: ko("406 conflit") })).r.cause, /fusion refusée : 406 conflit/);
  // Semi-linéaire : encore un commit de fusion. La fusion n'est tenue pour faite qu'avec lui.
  const vue = await fusion({
    projet: ok({ merge_method: "rebase_merge" }),
    vues: (n) => (n < 2 ? mr() : mr({ state: "merged", merge_commit_sha: "def" })),
  });
  assert.deepEqual(vue.r, { sha: "def" });
  const sans = await fusion({ vues: (n) => (n < 1 ? mr() : mr({ state: "merged", merge_commit_sha: null })) });
  assert.match(sans.r.cause, /fusion de la MR !7 non constatée/);
});

test("QUA-347 client : pipeline de la branche principale — vert deux fois de suite, sinon rouge, absent, illisible ou alerte", async () => {
  const pipeline = (status, extra = {}) => ({ id: 1, status, source: "push", ref: "master", ...extra });
  const suivre = (pipelines, issues = ok([])) =>
    client((a) => (a.includes("/issues?") ? issues : pipelines === null ? ko() : ok(pipelines))).f.waitMainCi("0123456789", "master");
  // Ni une planification ni le pipeline d'une autre branche ne comptent.
  assert.equal(await suivre([pipeline("success"), pipeline("failed", { source: "schedule" }), pipeline("failed", { ref: "autre" })]), null);
  assert.match(await suivre([pipeline("failed")]), /CI rouge sur le commit 0123456 de la branche principale : pipeline #1/);
  for (const absent of [[], [pipeline("skipped")], [pipeline("running")], [pipeline("manual")], [pipeline("success", { ref: "autre" })]])
    assert.match(await suivre(absent), /non verte au délai sur 0123456/);
  for (const illisible of [await suivre(null), await suivre({ message: "401" }), await suivre([pipeline("success")], ko())])
    assert.match(illisible, /CI illisible sur 0123456 \(glab en échec\)/);
  assert.match(await suivre([pipeline("success")], ok([{ iid: 9, title: "CI broken on the main branch" }])), /issue #9 ouverte/);
  assert.equal(await suivre([pipeline("success")], ok([{ iid: 9, title: "autre chose" }])), null);
});

test("QUA-347 client : la release lue sur GitLab, null quand glab ne la donne pas", () => {
  const lire = (r) => client(() => r).f.release("v1");
  assert.deepEqual(lire(ok({ tag_name: "v1" })), { tagName: "v1", isDraft: false, assets: [], url: "v1" });
  assert.equal(lire(ko("404 Not Found")), null);
  assert.equal(lire(ok({ message: "404" })), null);
});
