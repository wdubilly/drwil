// Module de release installé par défaut (QUA-340) : à l'installation comme à la mise à jour, sans rien publier ni
// écraser un fichier que le projet a modifié.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { formatPreview, init, previewInit } from "../dist/index.js";
import { ownReleaseFiles, RELEASE_MODULE } from "../dist/release-module.js";
import { PUBLISHED_RELEASE_FILES } from "../dist/release-module-published.js";
import { ASSEMBLE, enFichiers, texteDe } from "./hooks-a-jour.mjs";
import { GABARIT, git, quiet, read, tmp } from "./kit-commun.mjs";

const PROPRE = "// script de release du projet\nprocess.exit(0);\n";
const MANIFESTE = ".drwil/installed-files.json";
const manifeste = (dir) => JSON.parse(read(dir, MANIFESTE));
const duGabarit = (rel) => readFileSync(join(GABARIT, "base", rel), "utf8");
const presents = (dir) => RELEASE_MODULE.filter((rel) => existsSync(join(dir, rel)));
/** Ce que le module pose : un lanceur par commande ; le reste est en sections du fichier commun. */
const LANCEURS = RELEASE_MODULE.filter((rel) => ASSEMBLE.delivered.has(rel.slice(".githooks/".length)));
const lisibles = (dir) => RELEASE_MODULE.filter((rel) => texteDe(dir, rel.slice(".githooks/".length)));

/** Ce que dit `init` sur la console. */
async function dit(fn) {
  const lignes = [];
  const { log, warn } = console;
  console.log = console.warn = (...a) => lignes.push(a.join(" "));
  try {
    await fn();
  } finally {
    Object.assign(console, { log, warn });
  }
  return lignes.join("\n");
}

/** Rend le projet tel qu'une version d'avant le module par défaut l'a laissé : ni fichiers, ni entrées au manifeste. */
function sansModule(dir) {
  enFichiers(dir);
  const m = manifeste(dir);
  for (const rel of RELEASE_MODULE) {
    rmSync(join(dir, rel), { force: true });
    delete m[rel];
  }
  writeFileSync(join(dir, MANIFESTE), `${JSON.stringify(m, null, 2)}\n`);
}

/** Projet équipé, commité sur master, avec un « origin » nu local : tout ce qui serait publié s'y verrait. */
async function equipe(preparer = () => {}) {
  const dir = tmp();
  const origine = tmp();
  git(origine, "init", "-q", "--bare");
  await quiet(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false }));
  sansModule(dir);
  preparer(dir);
  git(dir, "init", "-q", "-b", "master");
  git(dir, "config", "user.email", "t@exemple.invalid");
  git(dir, "config", "user.name", "T");
  git(dir, "add", "-A");
  assert.equal(git(dir, "commit", "-qm", "projet équipé avant le module par défaut").status, 0);
  git(dir, "remote", "add", "origin", origine);
  assert.equal(git(dir, "push", "-q", "origin", "master").status, 0);
  return { dir, origine };
}

const publie = (p) => ({
  tags: git(p.dir, "tag", "-l").stdout.trim(),
  distant: git(p.origine, "for-each-ref", "--format=%(refname) %(objectname)").stdout.trim(),
});

test("QUA-340 : la liste du module couvre chacun de ses fichiers livrés dans la base du gabarit", () => {
  const motif = /^(acceptance-sheet|create-release|promote-release|recette-note|release-)/;
  const livres = readdirSync(join(GABARIT, "base", ".githooks"))
    .filter((f) => motif.test(f))
    .map((f) => `.githooks/${f}`);
  assert.deepEqual([...RELEASE_MODULE].sort(), livres.sort());
  for (const nom of Object.keys(PUBLISHED_RELEASE_FILES)) assert.ok(RELEASE_MODULE.includes(`.githooks/${nom}`), nom);
  assert.ok(!existsSync(join(GABARIT, "optional", "create-release")), "plus de copie manuelle : une seule source");
});

test("QUA-340 : une installation neuve pose le module entier, l'inscrit au manifeste et ne publie rien", async () => {
  for (const [lang, ci] of [
    ["fr", "github"],
    ["en", "gitlab"],
    ["fr", "none"],
  ]) {
    const dir = tmp();
    await quiet(() => init({ lang, targetDir: dir, ci, git: true }));
    assert.deepEqual(presents(dir), LANCEURS, `${lang} ${ci}`);
    assert.deepEqual(lisibles(dir), RELEASE_MODULE, `${lang} ${ci} : en fichier ou en section`);
    const m = manifeste(dir);
    for (const rel of [...LANCEURS, ".githooks/drwil.mjs"]) assert.ok(m[rel], `${lang} ${ci} : ${rel} au manifeste`);
    assert.equal(git(dir, "tag", "-l").stdout.trim(), "", "aucun tag");
    assert.equal(git(dir, "remote").stdout.trim(), "", "aucun distant ajouté");
  }
});

test("QUA-340 : la mise à jour installe le module absent sur sa branche, sans tag ni rien pousser", async () => {
  const p = await equipe();
  const avant = publie(p);
  const sortie = await dit(() => init({ targetDir: p.dir }));
  assert.equal(git(p.dir, "branch", "--show-current").stdout.trim(), "workstream/kit-update", sortie);
  assert.deepEqual(presents(p.dir), LANCEURS);
  assert.deepEqual(lisibles(p.dir), RELEASE_MODULE);
  const commites = git(p.dir, "show", "--name-only", "--format=", "HEAD").stdout;
  for (const rel of [...LANCEURS, ".githooks/drwil.mjs"]) assert.ok(commites.includes(rel), `${rel} commité par la mise à jour`);
  assert.equal(git(p.dir, "status", "--porcelain").stdout.trim(), "");
  assert.deepEqual(publie(p), avant);
  assert.doesNotMatch(sortie, /Module de release/);
});

test("QUA-340 : une version du projet, jamais enregistrée, reste intacte et aucun fichier du module n'est écrit", async () => {
  const modifie = `${duGabarit(".githooks/recette-note.mjs")}\n// ajout du projet\n`;
  const p = await equipe((dir) => {
    writeFileSync(join(dir, ".githooks/create-release.mjs"), PROPRE);
    writeFileSync(join(dir, ".githooks/recette-note.mjs"), modifie);
    writeFileSync(join(dir, ".githooks/release-review.mjs"), duGabarit(".githooks/release-review.mjs"));
  });
  const apercu = await previewInit({ targetDir: p.dir });
  assert.deepEqual(apercu.ownRelease, [".githooks/create-release.mjs", ".githooks/recette-note.mjs"]);
  for (const rel of RELEASE_MODULE) assert.ok(!apercu.created.includes(rel) && !apercu.replaced.includes(rel), rel);
  assert.ok(apercu.kept.includes(".githooks/create-release.mjs"));
  assert.match(formatPreview(apercu), /Module de release/);

  const avant = publie(p);
  const proposes = [];
  const lancer = () => init({ targetDir: p.dir, confirmDrift: (rel) => proposes.push(rel) > 0 });
  const sortie = await dit(lancer);
  assert.match(
    sortie,
    /Module de release : ce projet a sa propre version de \.githooks\/create-release\.mjs, \.githooks\/recette-note\.mjs /,
  );
  assert.match(sortie, /relancer `npx drwil init`/);
  assert.equal(read(p.dir, ".githooks/create-release.mjs"), PROPRE);
  assert.equal(read(p.dir, ".githooks/recette-note.mjs"), modifie);
  assert.deepEqual(presents(p.dir), [".githooks/create-release.mjs", ".githooks/recette-note.mjs", ".githooks/release-review.mjs"]);
  for (const rel of RELEASE_MODULE) {
    assert.ok(!(rel in manifeste(p.dir)), `${rel} hors du manifeste : la mise à jour suivante ne l'écrase pas`);
    assert.ok(!proposes.includes(rel), `${rel} jamais proposé au remplacement`);
  }
  assert.deepEqual(publie(p), avant);

  // La mise à jour suivante le laisse encore ; les fichiers du projet retirés, le module du kit arrive.
  git(p.dir, "checkout", "-q", "master");
  git(p.dir, "merge", "-q", "--no-ff", "-m", "mise à jour", "workstream/kit-update");
  git(p.dir, "branch", "-qD", "workstream/kit-update");
  await quiet(lancer);
  assert.equal(read(p.dir, ".githooks/create-release.mjs"), PROPRE);
  git(p.dir, "checkout", "-q", "master");
  for (const rel of presents(p.dir)) rmSync(join(p.dir, rel));
  assert.equal(git(p.dir, "commit", "-qam", "retire la version du projet", "--no-verify").status, 0);
  git(p.dir, "branch", "-qD", "workstream/kit-update");
  await quiet(lancer);
  assert.deepEqual(presents(p.dir), LANCEURS);
  assert.deepEqual(lisibles(p.dir), RELEASE_MODULE);
});

test("QUA-340 : un fichier installé par le kit puis modifié par le projet est gardé à la mise à jour suivante", async () => {
  const dir = tmp();
  await quiet(() => init({ lang: "fr", targetDir: dir, git: false }));
  const modifie = `${read(dir, ".githooks/promote-release.mjs")}\n// ajout du projet\n`;
  writeFileSync(join(dir, ".githooks/promote-release.mjs"), modifie);
  const sortie = await dit(() => init({ targetDir: dir, git: false }));
  assert.equal(read(dir, ".githooks/promote-release.mjs"), modifie);
  assert.match(sortie, /\.githooks\/promote-release\.mjs/, "signalé modifié à la main");
});

test("QUA-340 : --force réécrit tout, la version du projet comprise", async () => {
  const dir = tmp();
  mkdirSync(join(dir, ".githooks"), { recursive: true });
  writeFileSync(join(dir, ".githooks/create-release.mjs"), PROPRE);
  await quiet(() => init({ lang: "fr", targetDir: dir, git: false, force: true }));
  assert.equal(read(dir, ".githooks/create-release.mjs"), ASSEMBLE.delivered.get("create-release.mjs"));
});

test("QUA-340 : une copie manuelle intacte d'une version publiée est au kit : ni une retouche, ni la liste vide", () => {
  const dir = tmp();
  mkdirSync(join(dir, ".githooks"), { recursive: true });
  const ancienne = "// version publiée par une release du kit\n";
  const table = { "create-release.mjs": [createHash("sha256").update(ancienne).digest("hex")] };
  const poser = (texte) => writeFileSync(join(dir, ".githooks/create-release.mjs"), texte);
  poser(ancienne);
  assert.deepEqual(ownReleaseFiles(dir, {}, table), []);
  // Un dépôt cloné sous Windows rend les fins de ligne en CRLF : ce n'est pas une modification.
  poser(ancienne.replaceAll("\n", "\r\n"));
  assert.deepEqual(ownReleaseFiles(dir, {}, table), []);
  poser(`${ancienne}// retouche\n`);
  assert.deepEqual(ownReleaseFiles(dir, {}, table), [".githooks/create-release.mjs"]);
  assert.deepEqual(ownReleaseFiles(dir, { ".githooks/create-release.mjs": "x" }, table), [], "au manifeste : la règle commune s'applique");
  for (const hashes of Object.values(PUBLISHED_RELEASE_FILES)) for (const h of hashes) assert.match(h, /^[0-9a-f]{64}$/);
});
