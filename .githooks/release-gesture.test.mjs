import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { main, outcome, runGesture } from "./release-gesture.mjs";
import { prepare } from "./release-gesture-plan.mjs";
import { gestureTexts, TEXTS } from "./release-gesture-texts.mjs";

// Voir scope-gate.test.mjs : des GIT_* hérités feraient agir les tests sur le dépôt qui les lance.
for (const nom of Object.keys(process.env)) if (nom.startsWith("GIT_")) delete process.env[nom];
// Une session cloud pose cette variable, la CI non : chaque cas qui en dépend la pose lui-même (QUA-341).
delete process.env.CLAUDE_CODE_REMOTE;

const posix = { skip: process.platform === "win32" ? "forge simulée en script sh" : false };
const ICI = dirname(fileURLToPath(import.meta.url));
const [PATH, CWD] = [process.env.PATH, process.cwd()];
let dossiers = [];
afterEach(() => {
  delete process.env.CLAUDE_CODE_REMOTE;
  process.env.PATH = PATH;
  delete process.env.FORGE_SIMULEE;
  process.chdir(CWD);
  for (const d of dossiers) rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  dossiers = [];
});
const tmp = () => {
  const dir = mkdtempSync(join(tmpdir(), "drwil-geste-"));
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

// La forge simulée : un `gh` qui tient son état dans un fichier et fusionne pour de bon dans l'origin nu.
// Réglages (champ `regles`) : ci, mainCi, os, tag, release, mergeRefuse, avance, autreContenu, graphqlRefuse.
const FAUX_GH = `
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
if (x === "api" && y === "repos/{owner}/{repo}") fin({ html_url: "https://github.com/o/r" });
if (regles.graphqlRefuse && x !== "api") echec("HTTP 403: GitHub GraphQL is not available from Claude Code sessions");
if (x === "pr" && y === "list") fin([]);
if (x === "pr" && y === "create") {
  etat.pr = { branche: option("--head"), corps: option("--body"), etat: "OPEN" };
  if (regles.prRefusee) echec("pas de droit");
  fin("https://github.example/o/r/pull/7\\n");
}
if (x === "pr" && y === "view") {
  const json = option("--json");
  if (json === "autoMergeRequest") fin({ autoMergeRequest: null });
  if (json === "state,mergeCommit") fin({ state: etat.pr.etat, mergeCommit: etat.pr.fusion ? { oid: etat.pr.fusion } : null });
  fin({ number: 7, state: etat.pr.etat, headRefName: etat.pr.branche, headRefOid: git("rev-parse", etat.pr.branche),
    statusCheckRollup: [{ name: "checks", status: "COMPLETED", conclusion: regles.ci ?? "SUCCESS" }] });
}
if (x === "pr" && y === "merge") {
  if (regles.mergeRefuse) echec("revue exigée");
  const tete = option("--match-head-commit");
  const arbre = regles.autreContenu ? git("rev-parse", "master^{tree}") : git("rev-parse", tete + "^{tree}");
  etat.pr.fusion = git("commit-tree", arbre, "-p", "master", "-p", tete, "-m", "Merge pull request #7");
  git("update-ref", "refs/heads/master", etat.pr.fusion);
  etat.pr.etat = "MERGED";
  fin("");
}
if (x === "pr" && y === "close") { if (regles.fermetureRefusee) echec("non"); etat.pr.etat = "CLOSED"; fin(""); }
if (x === "run" && y === "list") {
  const pousse = { databaseId: 1, status: "completed", conclusion: regles.mainCi ?? "success", event: "push", workflowName: "ci" };
  fin(etat.lance ? [pousse, { databaseId: 2, status: "completed", conclusion: "success", event: "workflow_dispatch", workflowName: "ci" }] : [pousse]);
}
if (x === "issue") fin([]);
if (x === "workflow") { etat.lance = true; fin(""); }
if (x === "api") {
  const etiquette = a[1].includes("/2/") ? regles.os ?? "windows-latest" : "ubuntu-latest";
  fin({ jobs: [{ conclusion: "success", labels: [etiquette], steps: [{ name: "tests", conclusion: "success" }] }] });
}
if (x === "release" && y === "create") {
  if (regles.release === "refusee") echec("HTTP 403");
  etat.release = { tagName: a[2], isDraft: regles.release === "brouillon", url: "https://github.example/o/r/releases/" + a[2], assets: a.filter((f) => f.endsWith(".tgz")).map((f) => ({ name: f })), corps: readFileSync(option("--notes-file"), "utf8") };
  fin("");
}
if (x === "release" && y === "view") { if (!etat.release) echec("release not found"); fin(etat.release); }
echec("appel non simulé : " + a.join(" "));
`;

const CHANGELOG = "# Journal\n\n## Unreleased\n\n### Added\n\n- une nouveauté\n";
const manifeste = (version, extra = {}) => `${JSON.stringify({ name: "a", version, ...extra }, null, 2)}\n`;

/** Un projet publié en v1.0.0 puis un commit à publier, ses hooks de barrière actifs, et la forge simulée. */
function projet({ regles = {}, release = undefined, fichiers = {}, hooks = false, paquet = true, changelog = true } = {}) {
  process.env.PATH = PATH;
  const racine = tmp();
  const origine = tmp();
  git(origine, "init", "-q", "--bare", "-b", "master");
  git(racine, "init", "-q", "-b", "master");
  git(racine, "config", "user.email", "test@example.invalid");
  git(racine, "config", "user.name", "Test");
  git(racine, "remote", "add", "origin", origine);
  const config = { lang: "fr", scopeGate: "blocking", ciFiles: [".github/workflows/ci.yml"], release };
  const tout = {
    ".drwil/ia-first.json": JSON.stringify(config),
    "CHANGELOG.md": "# Journal\n",
    ...(paquet ? { "a/package.json": manifeste("1.0.0") } : {}),
    ...fichiers,
  };
  for (const [f, c] of Object.entries(tout)) ecrire(racine, f, c);
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "-m", "chore: base");
  git(racine, "tag", "v1.0.0");
  if (changelog) ecrire(racine, "CHANGELOG.md", CHANGELOG);
  ecrire(racine, "code.txt", "x");
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "-m", "feat: une nouveauté");
  git(racine, "push", "-q", "origin", "master", "v1.0.0");

  const outils = tmp();
  for (const nom of ["git", "node", "sh"]) symlinkSync(spawnSync("which", [nom], { encoding: "utf8" }).stdout.trim(), join(outils, nom));
  ecrire(outils, "faux-gh.mjs", FAUX_GH);
  ecrire(outils, "gh", `#!/bin/sh\nexec node "${join(outils, "faux-gh.mjs")}" "$@"\n`);
  ecrire(outils, "npm", '#!/bin/sh\necho tarball > "$4/a.tgz"; echo a.tgz\n');
  const forge = join(outils, "etat.json");
  writeFileSync(forge, JSON.stringify({ origine, regles, appels: [] }));
  for (const f of ["gh", "npm"]) chmodSync(join(outils, f), 0o755);
  if (hooks) {
    // La vraie barrière de périmètre au pre-commit, comme dans un projet équipé en SCOPING.
    const barriere = pathToFileURL(join(ICI, "scope-gate.mjs")).href;
    const lanceur = `import { execFileSync } from "node:child_process";
import { checkScope } from ${JSON.stringify(barriere)};
const staged = execFileSync("git", ["diff", "--cached", "--name-only"], { encoding: "utf8" }).split("\\n").filter(Boolean);
const r = checkScope(process.cwd(), { cfg: { scopeGate: "blocking" }, staged });
if (r.status === "fail") { console.error(r.problems.join("\\n")); process.exit(1); }
`;
    ecrire(outils, "barriere.mjs", lanceur);
    ecrire(racine, ".git/hooks/pre-commit", `#!/bin/sh\nexec node "${join(outils, "barriere.mjs")}"\n`);
    chmodSync(join(racine, ".git/hooks/pre-commit"), 0o755);
  }
  process.env.PATH = [outils].join(delimiter);
  process.env.FORGE_SIMULEE = forge;
  process.chdir(racine);
  const etat = () => JSON.parse(readFileSync(forge, "utf8"));
  const regler = (r) => writeFileSync(forge, JSON.stringify({ ...etat(), regles: r }));
  return { racine, origine, etat, regler, outils };
}

const accord = (racine) => {
  const r = prepare(racine);
  assert.ok(r.ok, r.cause);
  return { version: r.plan.version, digest: r.plan.digest };
};
/** Lance le geste avec l'accord de ce qui vient d'être annoncé ; les crochets du lot 3 sont consignés. */
async function geste(racine, deps = {}) {
  const crochets = [];
  const r = await runGesture(racine, {
    agreement: "agreement" in deps ? deps.agreement : accord(racine),
    sleep: async () => {},
    onStop: (x) => crochets.push(["stop", x.status]),
    onPublished: (x) => crochets.push(["published", x.status]),
    ...Object.fromEntries(Object.entries(deps).filter(([k]) => k !== "agreement")),
  });
  return { ...r, crochets };
}
const tags = (origine) => git(origine, "tag", "-l").split("\n");
/** Rien de publié : code 1, aucun tag, aucune release, la cause dite, l'accord rendu à son gardien. */
function arret(r, { origine, etat }, cause) {
  assert.equal(r.code, 1, r.message);
  assert.equal(r.status, "stopped");
  assert.match(r.message, /✗ rien n'est publié\. Cause : /);
  assert.match(r.message, cause);
  assert.deepEqual(tags(origine), ["v1.0.0"]);
  assert.equal(etat().release, undefined);
  assert.deepEqual(r.crochets, [["stop", "stopped"]]);
}

test(
  "QUA-341 le geste enchaîne version, changelog, PR, CI, fusion, CI, tag et release, la barrière de périmètre active",
  posix,
  async () => {
    const p = projet({ hooks: true, fichiers: { "README.md": "# a\n" } });
    ecrire(p.racine, "docs/release-review.md", "- v1.1.0 — `README.md` — inchangé : rien à y changer\n");
    const journal = [];
    const r = await geste(p.racine, { log: (l) => journal.push(l) });
    assert.equal(r.code, 0, r.message);
    assert.match(r.message, /✓ v1\.1\.0 publiée : tag et release \(https:/);
    assert.deepEqual(r.crochets, [["published", "published"]]);
    assert.deepEqual(tags(p.origine), ["v1.0.0", "v1.1.0"]);
    assert.equal(git(p.origine, "rev-parse", "v1.1.0^{commit}"), git(p.origine, "rev-parse", "master"));
    assert.match(git(p.origine, "show", "master:a/package.json"), /"version": "1\.1\.0"/);
    assert.match(git(p.origine, "show", "master:CHANGELOG.md"), /## 1\.1\.0 \(\d{4}-\d\d-\d\d\)\n\n### Added/);
    assert.match(git(p.origine, "show", "master:docs/release-review.md"), /inchangé : rien/);
    const { appels, release, pr } = p.etat();
    assert.equal(pr.branche, "release/v1.1.0");
    assert.match(pr.corps, /- une nouveauté[\s\S]*- feat: une nouveauté/);
    assert.deepEqual(
      release.assets.map((a) => a.name.split("/").pop()),
      ["a.tgz"],
    );
    assert.ok(
      appels.some((a) => /^pr merge 7 --merge --match-head-commit [0-9a-f]{40}$/.test(a)),
      appels.join("\n"),
    );
    assert.equal(git(p.racine, "rev-parse", "--abbrev-ref", "HEAD"), "master");
    assert.equal(git(p.racine, "status", "--porcelain"), "");
  },
);

test("QUA-341 sans accord, ou avec une version ou un contenu autres que ceux annoncés, rien n'est touché ni publié", posix, async () => {
  const p = projet();
  const tete = git(p.racine, "rev-parse", "HEAD");
  const bon = accord(p.racine);
  for (const [agreement, cause] of [
    [undefined, /aucun accord humain enregistré/],
    [{ version: "v1.1.0" }, /aucun accord/],
    [{ ...bon, version: "v2.0.0" }, /la version à publier \(v1\.1\.0\) n'est pas celle annoncée \(v2\.0\.0\)/],
    [{ ...bon, digest: "autre" }, /le contenu à publier n'est plus celui annoncé/],
  ]) {
    const r = await geste(p.racine, { agreement });
    arret(r, p, cause);
  }
  // Sans crochet ni journal fournis, le geste refuse de même.
  assert.equal((await runGesture(p.racine)).code, 1);
  ecrire(p.racine, "brouillon.txt", "x");
  arret(await geste(p.racine, { agreement: bon }), p, /arbre de travail modifié hors des documents de la release : brouillon\.txt/);
  assert.equal(p.etat().appels.length, 0);
  assert.equal(git(p.racine, "rev-parse", "HEAD"), tete);
});

for (const [nom, regles, cause, fusionnee] of [
  ["CI de la PR rouge", { ci: "FAILURE" }, /CI de la PR non verte : .*CI rouge — en échec : checks/, false],
  ["PR refusée", { prRefusee: true }, /PR non ouverte : pas de droit/, false],
  ["fusion refusée", { mergeRefuse: true }, /fusion refusée : revue exigée/, false],
  ["autre contenu fusionné", { autreContenu: true }, /le commit de fusion ne porte pas le seul contenu annoncé/, true],
  ["CI de la branche principale rouge", { mainCi: "failure" }, /CI rouge sur le commit \w{7} de la branche principale : ci/, true],
]) {
  test(`QUA-341 arrêt sûr — ${nom} : rien n'est publié, la cause est dite, l'arbre revient sur la branche principale`, posix, async () => {
    const p = projet({ regles, fichiers: { "README.md": "# a\n" } });
    ecrire(p.racine, "README.md", "# préparé\n");
    const r = await geste(p.racine);
    arret(r, p, cause);
    assert.equal(git(p.racine, "rev-parse", "--abbrev-ref", "HEAD"), "master");
    assert.equal(git(p.racine, "status", "--porcelain"), "M README.md");
    assert.match(r.message, /La branche release\/v1\.1\.0 est gardée/);
    if (fusionnee) assert.match(r.message, /La version est fusionnée sur master, sans tag ni release/);
    else assert.equal(/La version est fusionnée/.test(r.message), false);
    if (!fusionnee && !regles.prRefusee) {
      assert.match(r.message, /La PR #7 a été fermée sans fusion/);
      assert.equal(p.etat().pr.etat, "CLOSED");
    }
  });
}

test("QUA-341 arrêt sûr — commit refusé par un hook, envoi refusé, PR impossible à fermer, branche principale avancée", posix, async () => {
  const refus = projet();
  ecrire(refus.racine, ".git/hooks/pre-commit", "#!/bin/sh\necho contrôle en échec\nexit 1\n");
  chmodSync(join(refus.racine, ".git/hooks/pre-commit"), 0o755);
  arret(await geste(refus.racine), refus, /commit de version refusé : contrôle en échec/);
  assert.equal(git(refus.racine, "status", "--porcelain"), "");

  const envoi = projet();
  git(envoi.racine, "remote", "set-url", "--push", "origin", join(envoi.origine, "absent"));
  arret(await geste(envoi.racine), envoi, /envoi de la branche release\/v1\.1\.0 refusé/);

  const ouverte = projet({ regles: { ci: "FAILURE", fermetureRefusee: true } });
  const r = await geste(ouverte.racine);
  arret(r, ouverte, /CI de la PR/);
  assert.match(r.message, /La PR #7 n'a pas pu être fermée.*gh pr close 7/);

  const avance = projet();
  const poussee = {
    openPr: () => ({ number: "7" }),
    waitCi: async () => "la branche principale a avancé",
    closePr: () => true,
  };
  arret(await geste(avance.racine, { forge: poussee }), avance, /a avancé/);
});

test("QUA-341 arrêt sûr — l'essai déclaré par le projet, en échec ou qui modifie l'arbre, arrête avant tout envoi", posix, async () => {
  for (const [trial, cause] of [
    ["exit 3", /essai déclaré par le projet en échec \(exit 3\)/],
    ["echo trace > trace.txt", /l'essai déclaré par le projet a modifié l'arbre/],
  ]) {
    const p = projet({ release: { trial } });
    const r = await geste(p.racine);
    arret(r, p, cause);
    assert.deepEqual(p.etat().appels, []);
    assert.equal(git(p.origine, "branch", "--list", "release/*"), "");
  }
  const vert = projet({ release: { trial: "test -f a/package.json" } });
  const journal = [];
  assert.equal((await geste(vert.racine, { log: (l) => journal.push(l) })).code, 0);
  assert.ok(journal.includes("[release] essai déclaré par le projet : test -f a/package.json"));
});

test("QUA-341 les OS exigés : le geste lance le workflow lui-même ; un OS qui manque encore arrête avant le tag", posix, async () => {
  const release = { requiredOs: ["ubuntu-latest", "windows-latest"] };
  const manque = projet({ release, regles: { os: "macos-latest" } });
  arret(await geste(manque.racine), manque, /OS exigés non testés sur \w{7} : windows-latest/);
  const p = projet({ release });
  const r = await geste(p.racine);
  assert.equal(r.code, 0, r.message);
  assert.ok(p.etat().appels.includes("workflow run ci.yml --ref master"));
});

test("QUA-341 sans fichier à modifier, la release part de la branche principale, sans PR, après son essai", posix, async () => {
  const p = projet({ paquet: false, changelog: false, release: { trial: "true" } });
  assert.deepEqual(prepare(p.racine).plan.edits, {});
  arret(await geste(p.racine, { forge: { waitMainCi: async () => "rouge" } }), p, /rouge/);
  const journal = [];
  const r = await geste(p.racine, { log: (l) => journal.push(l) });
  assert.equal(r.code, 0, r.message);
  assert.ok(journal.includes("[release] essai déclaré par le projet : true"));
  assert.ok(!p.etat().appels.some((a) => a.startsWith("pr ")));
  assert.deepEqual(tags(p.origine), ["v1.0.0", "v1.1.0"]);
  const rate = projet({ paquet: false, changelog: false, release: { trial: "false" } });
  arret(await geste(rate.racine), rate, /essai déclaré par le projet en échec/);
});

test("QUA-341 une tentative reprise après fusion garde la version, déjà montée, et publie sans seconde PR", posix, async () => {
  const p = projet({ regles: { mainCi: "failure" } });
  arret(await geste(p.racine), p, /CI rouge/);
  git(p.racine, "pull", "-q", "--ff-only", "origin", "master");
  p.regler({});
  const plan = prepare(p.racine).plan;
  assert.equal(plan.version, "v1.1.0");
  assert.deepEqual(plan.edits, {});
  const r = await geste(p.racine);
  assert.equal(r.code, 0, r.message);
  assert.equal(p.etat().appels.filter((a) => a.startsWith("pr create")).length, 1);
});

test("QUA-342 tag posé sans release : code 3, jamais annoncée réussie, la commande de rattrapage est donnée", posix, async () => {
  const p = projet({ regles: { release: "refusee" } });
  const r = await geste(p.racine);
  assert.equal(r.code, 3, r.message);
  assert.equal(r.status, "incomplete");
  assert.match(
    r.message,
    /PUBLICATION INCOMPLÈTE de v1\.1\.0 : tag posé sans release\.\n\[release\] rattrapage : gh release create v1\.1\.0 \S+a\.tgz --title v1\.1\.0 --notes-file \S+/,
  );
  assert.doesNotMatch(r.message, /✓|rien n'est publié/);
  assert.deepEqual(tags(p.origine), ["v1.0.0", "v1.1.0"]);
  assert.deepEqual(r.crochets, [["stop", "incomplete"]]);
});

test("QUA-342 une release en brouillon, ou une erreur après le tag, restent incomplètes", posix, async () => {
  const p = projet({ regles: { release: "brouillon" } });
  const r = await geste(p.racine);
  assert.equal(r.code, 3, r.message);
  assert.match(r.message, /release présente mais incomplète.*\n.*gh release upload v1\.1\.0/);

  const casse = projet();
  const publish = () => {
    git(casse.racine, "tag", "v1.1.0");
    git(casse.racine, "push", "-q", "origin", "v1.1.0");
    throw new Error("coupure");
  };
  const r2 = await geste(casse.racine, { publish });
  assert.equal(r2.code, 3, r2.message);
  assert.match(r2.message, /tag posé sans release[\s\S]*gh release create v1\.1\.0 --verify-tag/);
});

test("QUA-342 le constat se lit sur origin et sur la forge, jamais dans le seul compte rendu du script", posix, async () => {
  const p = projet();
  const T = gestureTexts(p.racine);
  const contexte = { plan: { version: "v1.1.0", packages: ["a"] }, forge: { release: () => null }, result: { status: 0, output: "" }, T };
  // Le script dit avoir réussi sans rien poser : rien n'est publié, le tag local oublié est retiré.
  git(p.racine, "tag", "v1.1.0");
  assert.deepEqual(outcome(p.racine, contexte), { state: "nothing" });
  assert.equal(git(p.racine, "tag", "-l", "v1.1.0"), "");
  git(p.racine, "push", "-q", "origin", "HEAD:refs/tags/v1.1.0");
  assert.equal(outcome(p.racine, contexte).why, "tag posé sans release");
  for (const release of [{ tagName: "v1.1.0", assets: [] }, { tagName: "v1.1.0" }, { tagName: "autre", assets: [1] }])
    assert.equal(outcome(p.racine, { ...contexte, forge: { release: () => release } }).state, "incomplete");
  git(p.racine, "remote", "set-url", "origin", join(p.origine, "absent"));
  const inconnu = outcome(p.racine, contexte);
  assert.equal(inconnu.state, "incomplete");
  assert.match(inconnu.why, /inconnu/);
});

test("QUA-342 un script qui échoue sans tag laisse le geste dire que rien n'est publié", posix, async () => {
  const p = projet();
  const r = await geste(p.racine, { publish: () => ({ status: 1, output: "[create-release] ✗ refusée : examen" }) });
  arret(r, p, /la publication a échoué sans poser de tag : .*examen/);
  assert.doesNotMatch(r.message, /La branche release/);
});

test("QUA-341 la ligne de commande n'est qu'une annonce : version, contenu et fichiers, rien de créé ni d'appelé", posix, async () => {
  const p = projet({ release: { requiredOs: ["ubuntu-latest"], trial: "true" } });
  const sorties = [];
  assert.equal(main(p.racine, { log: (l) => sorties.push(l), error: (l) => sorties.push(l) }), 0);
  assert.match(
    sorties[0],
    /version proposée : v1\.1\.0 \(depuis v1\.0\.0\)[\s\S]*- feat: une nouveauté[\s\S]*- une nouveauté[\s\S]*a\/package\.json, CHANGELOG\.md[\s\S]*essai déclaré par le projet : true[\s\S]*OS exigés : ubuntu-latest[\s\S]*annonce seulement/,
  );
  assert.deepEqual(p.etat().appels, []);
  assert.equal(git(p.racine, "status", "--porcelain"), "");
  assert.deepEqual(tags(p.origine), ["v1.0.0"]);
  const script = join(ICI, "release-gesture.mjs");
  const r = spawnSync(process.execPath, [script, "--publish", "v1.1.0"], { cwd: join(p.racine, "a"), encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /annonce seulement/);
  assert.deepEqual(tags(p.origine), ["v1.0.0"]);
  ecrire(p.racine, "brouillon", "x");
  const refus = spawnSync(process.execPath, [script], { cwd: p.racine, encoding: "utf8" });
  assert.equal(refus.status, 1);
  assert.match(refus.stderr, /✗ release impossible : arbre de travail modifié/);
  assert.equal(existsSync(join(p.racine, "release")), false);
  assert.deepEqual(Object.keys(TEXTS.en).sort(), Object.keys(TEXTS.fr).sort());
});

/** Forge doublée : tout est vert jusqu'à la fusion, sauf ce que `agir` remplace. */
const doublee = (agir) => ({
  openPr: () => ({ number: "7" }),
  waitCi: async () => null,
  closePr: () => true,
  waitRequiredOs: async () => null,
  waitMainCi: async () => null,
  ...agir,
});

test("QUA-341 arrêt sûr — branche principale locale divergée ou en avance au moment du tag : rien n'est publié", posix, async () => {
  for (const [depuis, cause] of [
    ["base", /L'arbre de travail n'a pas pu être remis sur master/],
    ["fusion", /la branche principale a avancé depuis l'annonce/],
  ]) {
    const p = projet();
    const base = git(p.racine, "rev-parse", "HEAD");
    const commit = (modele, ...parents) =>
      git(p.racine, "commit-tree", git(p.racine, "rev-parse", `${modele}^{tree}`), ...parents.flatMap((x) => ["-p", x]), "-m", "c");
    let fusion = null;
    const forge = doublee({
      merge: async ({ sha }) => {
        fusion = commit(sha, base, sha);
        git(p.racine, "push", "-q", "origin", `${fusion}:refs/heads/master`);
        return { sha: fusion };
      },
      waitMainCi: async () => {
        const parent = depuis === "base" ? base : fusion;
        git(p.racine, "update-ref", "refs/heads/master", commit(parent, parent));
        return null;
      },
    });
    arret(await geste(p.racine, { forge }), p, cause);
  }
});

test("QUA-341 arrêt sûr — retour impossible sur la branche principale : dit, jamais tu", posix, async () => {
  const p = projet();
  const forge = doublee({
    waitCi: async () => {
      // Ni branche locale ni référence distante : le retour sur master est impossible.
      git(p.racine, "branch", "-m", "master", "ailleurs");
      git(p.racine, "update-ref", "-d", "refs/remotes/origin/master");
      return "rouge";
    },
  });
  const r = await geste(p.racine, { forge });
  arret(r, p, /rouge/);
  assert.match(r.message, /L'arbre de travail n'a pas pu être remis sur master/);
});

test("QUA-341 session cloud — GraphQL refusé : ni l'annonce ni le geste n'ont d'effet, même avec un accord déjà donné", posix, async () => {
  const p = projet({ regles: { graphqlRefuse: true } });
  const agreement = accord(p.racine);
  process.env.CLAUDE_CODE_REMOTE = "true";
  const [dits, refuses] = [[], []];
  assert.equal(main(p.racine, { log: (l) => dits.push(l), error: (l) => refuses.push(l) }), 1);
  assert.deepEqual(dits, []);
  assert.match(refuses.join("\n"), /GitHub refuse GraphQL à cette session/);
  const distant = git(p.origine, "show-ref");
  arret(await geste(p.racine, { agreement, publish: () => assert.fail("publication lancée") }), p, /GitHub refuse GraphQL à cette session/);
  assert.equal(git(p.origine, "show-ref"), distant, "aucune branche envoyée");
  assert.equal(git(p.racine, "branch", "--format=%(refname:short)"), "master");
  assert.ok(
    p.etat().appels.every((a) => a.startsWith("pr list ") || a === "api repos/{owner}/{repo}"),
    p.etat().appels.join("\n"),
  );
});

test("QUA-341 session cloud — gh complet : le geste va jusqu'à la release, comme ailleurs", posix, async () => {
  const p = projet();
  process.env.CLAUDE_CODE_REMOTE = "true";
  const r = await geste(p.racine);
  assert.equal(r.code, 0, r.message);
  assert.deepEqual(tags(p.origine), ["v1.0.0", "v1.1.0"]);
});
