// Mise à jour d'un projet dont les hooks sont en fichiers séparés vers les hooks assemblés : ce qui part, ce qui reste et ce qui est dit
// (QUA-401), ce qu'un projet appelle par son nom (QUA-402), la CI de la mise à jour et le retour en arrière (QUA-403).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { confirmDriftWith, unifiedDiff } from "../dist/drift.js";
import { doctor, init, previewInit } from "../dist/index.js";
import { ASSEMBLE, enFichiers } from "./hooks-a-jour.mjs";
import { capture, config, envTest, git, quiet, read, tmp } from "./kit-commun.mjs";

const MANIFESTE = ".drwil/installed-files.json";
const exec = () => ({ status: 1, stdout: "" });
const ecrire = (dir, fichiers) => {
  for (const [f, texte] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(dir, f)), { recursive: true });
    writeFileSync(join(dir, f), texte);
  }
};
const manifeste = (dir) => JSON.parse(read(dir, MANIFESTE));
const livres = (dir) => readdirSync(join(dir, ".githooks")).sort();
const enPlus = (dir) => livres(dir).filter((f) => !ASSEMBLE.delivered.has(f));
const montee = async (dir) => (await doctor({ targetDir: dir, exec })).points.find((p) => p.id === "upgrade");
const node = (dir, ...args) => spawnSync(process.execPath, args, { cwd: dir, encoding: "utf8", env: envTest });

/** Projet équipé d'une version d'avant l'assemblage, rempli des fichiers du projet. */
async function ancien(fichiers = {}, { lang = "fr", ci = "none", change = {} } = {}) {
  const dir = tmp();
  await quiet(() => init({ lang, targetDir: dir, git: false, ci, tools: "claude" }));
  enFichiers(dir, change);
  ecrire(dir, fichiers);
  return dir;
}
const mettreAJour = async (dir, options = {}) => (await capture(() => init({ targetDir: dir, git: false, ...options }))).join("\n");

test("QUA-401 : la mise à jour retire chaque ancien fichier du kit resté intact et aucun fichier du projet ; un ancien fichier modifié est gardé, et init puis doctor disent qu'il ne sert plus", async () => {
  for (const [lang, sert, dit] of [
    ["fr", /ces fichiers du kit ne servent plus/, /1 ancien\(s\) fichier\(s\) du kit modifié\(s\) par le projet, qui ne servent plus/],
    ["en", /these kit files are no longer used/, /1 former kit file\(s\) modified by the project and no longer used/],
  ]) {
    const projet = {
      ".githooks/mon-controle.mjs": "// contrôle du projet\n",
      ".githooks/check-file-size.legacy.json": '{ "src/gros.ts": 900 }\n',
      ".githooks/mon-controle.test.mjs": "// son test\n",
      "src/app.js": "export const a = 1;\n",
    };
    const dir = await ancien(projet, { lang });
    const modifie = `${read(dir, ".githooks/state-texts.mjs")}// textes du projet\n`;
    ecrire(dir, { ".githooks/state-texts.mjs": modifie });
    const installes = Object.keys(manifeste(dir)).filter((f) => f.startsWith(".githooks/"));
    assert.ok(installes.length > 150, `${installes.length} fichiers avant`);

    const sortie = await mettreAJour(dir);
    for (const [f, texte] of Object.entries(projet)) assert.equal(read(dir, f), texte, `${f} : à l'octet`);
    assert.equal(read(dir, ".githooks/state-texts.mjs"), modifie, "gardé à l'octet");
    assert.deepEqual(enPlus(dir), ["check-file-size.legacy.json", "mon-controle.mjs", "mon-controle.test.mjs", "state-texts.mjs"]);
    assert.match(sortie, sert);
    assert.match(sortie, /^ {2}- \.githooks\/state-texts\.mjs$/m);
    assert.doesNotMatch(sortie, /^ {2}- \.githooks\/(mon-controle|check-file-size\.legacy)/m, "ni un fichier du projet ni ses plafonds");
    const trace = await montee(dir);
    assert.equal(trace.state, "warning");
    assert.match(trace.detail, dit);
    assert.match(trace.detail, /\(\.githooks\/state-texts\.mjs\)/);
    assert.match(await mettreAJour(dir), sert, "dit à chaque passage");

    // Supprimé par le projet : il n'est pas « absent », et le manifeste l'oublie.
    rmSync(join(dir, ".githooks/state-texts.mjs"));
    assert.equal((await montee(dir)).state, "ok", (await montee(dir)).detail);
    assert.doesNotMatch(await mettreAJour(dir), sert);
    assert.equal(".githooks/state-texts.mjs" in manifeste(dir), false);
    // Une commande ou le fichier commun qui manque, lui, est dit.
    rmSync(join(dir, ".githooks/close.mjs"));
    assert.match((await montee(dir)).detail, /\(\.githooks\/close\.mjs\)/);
  }
});

test("QUA-401 : hooks encore en fichiers, doctor signale toujours un module absent et n'en dit aucun inutile", async () => {
  const dir = await ancien();
  ecrire(dir, { ".githooks/scope.mjs": `${read(dir, ".githooks/scope.mjs")}// du projet\n` });
  assert.equal((await montee(dir)).state, "ok");
  rmSync(join(dir, ".githooks/glob.mjs"));
  assert.match((await montee(dir)).detail, /1 fichier\(s\).*\(\.githooks\/glob\.mjs\)/);
});

test("QUA-401 : un module modifié que le kit ne connaît plus du tout est gardé et dit inutile, tant que rien ne l'appelle", async () => {
  const dir = await ancien();
  const f = ".githooks/ancien-module.mjs";
  ecrire(dir, {
    [f]: "// retouché\n",
    [MANIFESTE]: JSON.stringify({ ...manifeste(dir), [f]: createHash("sha256").update("// livré\n").digest("hex") }),
  });
  assert.match(await mettreAJour(dir), /ne servent plus[\s\S]*- \.githooks\/ancien-module\.mjs/);
  assert.equal(read(dir, f), "// retouché\n");
  assert.match((await montee(dir)).detail, /ancien-module\.mjs/);
});

test("QUA-401 : une commande que le projet a modifiée reste la sienne et marche : les modules qu'elle appelle retrouvent un fichier", async () => {
  const dir = await ancien();
  const mienne = `${read(dir, ".githooks/note.mjs")}// commande du projet\n`;
  ecrire(dir, { ".githooks/note.mjs": mienne });
  const sortie = await mettreAJour(dir);
  assert.equal(read(dir, ".githooks/note.mjs"), mienne);
  assert.match(sortie, /modifiés à la main, laissés tels quels[\s\S]*- \.githooks\/note\.mjs/);
  assert.doesNotMatch(sortie, /ne servent plus/);
  for (const f of enPlus(dir)) assert.ok(read(dir, `.githooks/${f}`) === ASSEMBLE.named.get(f), `${f} : lanceur`);
  assert.ok(enPlus(dir).length, "au moins un module appelé");
  const r = node(dir, ".githooks/note.mjs", "une idée du projet");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(read(dir, "docs/intentions/notes.md"), /une idée du projet/);
});

test("QUA-401 : un fichier du projet qui porte le nom d'un fichier du kit n'est jamais remplacé en silence, à l'installation comme à la mise à jour", async () => {
  const mien = { ".githooks/weakening.mjs": "// outil du projet\n", ".githooks/risk.mjs": "export const risque = 1;\n" };
  // Un module que rien n'appelle : ce fichier n'a jamais été au kit, il n'est donc pas un ancien fichier à supprimer.
  const seul = { ".githooks/glob.mjs": "// motifs du projet\n" };
  const appel = { "scripts/risque.mjs": 'import { risque } from "../.githooks/risk.mjs";\nconsole.log(risque);\n' };
  const equipe = await ancien();
  for (const f of Object.keys({ ...mien, ...seul })) {
    const { [f]: _, ...reste } = manifeste(equipe);
    ecrire(equipe, { [MANIFESTE]: JSON.stringify(reste) });
  }
  const neuf = tmp();
  for (const dir of [equipe, neuf]) {
    ecrire(dir, { ...mien, ...seul, ...appel });
    const annonce = await previewInit({ targetDir: dir, lang: "fr", tools: "claude", ci: "none" });
    for (const f of Object.keys(mien)) assert.ok(!annonce.replaced.includes(f) && annonce.kept.includes(f), f);
    const sortie = await mettreAJour(dir, { lang: "fr", tools: "claude", ci: "none" });
    assert.match(sortie, /Ces fichiers du projet portent le nom d'un fichier du kit/);
    assert.doesNotMatch(sortie, /ne servent plus/, "jamais pris pour un ancien fichier du kit, à supprimer");
    assert.doesNotMatch((await montee(dir)).detail ?? "", /glob\.mjs/, "ni par doctor");
    for (const [f, texte] of Object.entries({ ...mien, ...seul })) {
      assert.equal(read(dir, f), texte);
      assert.ok(sortie.includes(`  - ${f}`), sortie);
      assert.equal(f in manifeste(dir), false, "jamais inscrit comme au kit");
    }
    assert.equal(node(dir, "scripts/risque.mjs").stdout, "1\n", "le projet garde son module");
  }
});

test("QUA-401 : le fichier commun modifié à la main est montré par ses seules différences, sans tout comparer à tout", async () => {
  const dir = tmp();
  await quiet(() => init({ lang: "fr", targetDir: dir, git: false, ci: "none", tools: "claude" }));
  const commun = read(dir, ".githooks/drwil.mjs");
  const lignes = commun.split("\n");
  // Deux changements éloignés, et l'ancienne version d'une section : ce qu'une mise à jour compare vraiment.
  const change = [lignes[0], "// du projet", ...lignes.slice(1, -400), "// à la fin", ...lignes.slice(-400)].join("\n");
  const avant = process.memoryUsage().heapUsed;
  const diff = unifiedDiff(change, commun).split("\n");
  assert.ok(process.memoryUsage().heapUsed - avant < 400e6, "mémoire tenue");
  assert.deepEqual(diff, ["- // du projet", "- // à la fin"]);
  // Sans titre de section, et trop long pour être comparé ligne à ligne : tout est montré, rien n'est tu.
  const [a, b] = ["a", "b"].map((x) => Array.from({ length: 3000 }, (_, i) => `${x}${i}`).join("\n"));
  assert.equal(unifiedDiff(a, b).split("\n").length, 6000);
  ecrire(dir, { ".githooks/drwil.mjs": change });
  const montres = [];
  const confirmDrift = confirmDriftWith(async (question) => {
    montres.push(question);
    return "oui";
  });
  await quiet(() => init({ targetDir: dir, git: false, confirmDrift }));
  assert.equal(montres.length, 1);
  assert.match(montres[0], /\.githooks\/drwil\.mjs[\s\S]*- \/\/ du projet\n- \/\/ à la fin/);
  assert.ok(read(dir, ".githooks/drwil.mjs") === commun, "remplacé sur le oui de l'humain");
});

/** Un projet qui appelle des modules du kit par leur nom, de chaque façon. */
const APPELS = {
  // Un script du projet, par un import et par un chemin construit ; `engine.mjs` n'y est que lu.
  "scripts/verif.mjs":
    'import { readBlock } from "../.githooks/scope.mjs";\nimport { join } from "node:path";\nimport { pathToFileURL } from "node:url";\nconst { matchPaths } = await import(pathToFileURL(join(process.cwd(), ".githooks", "glob.mjs")).href);\nconsole.log(typeof readBlock, matchPaths(["a/**"])("a/b"));\n',
  ".githooks/regle.mjs": 'import { readContracts } from "./contracts.mjs";\nconsole.log(readContracts("").length);\n',
  ".claude/hooks/a-moi.mjs":
    'const { isCode } = await import("../../.githooks/scope-derived.mjs").catch(() => ({}));\nconsole.log(typeof isCode);\n',
  "package.json": '{ "name": "demo", "scripts": { "architecture": "node .githooks/check-architecture.mjs" } }\n',
  "docs/recipes/a-moi.md": "# À moi\n\nLancer `node .githooks/check-contract-tests.mjs`. Le moteur est `.githooks/engine.mjs`.\n",
};
const CONTROLE = { id: "entetes", name: "en-têtes", run: "node .githooks/check-control-coverage.mjs" };
const APPELES = [
  "check-architecture.mjs",
  "check-contract-tests.mjs",
  "check-control-coverage.mjs",
  "contracts.mjs",
  "glob.mjs",
  "scope-derived.mjs",
  "scope.mjs",
];

test("QUA-402 : un module du kit que le projet appelle par son nom — contrôle, script, hook, commande d'un document — marche encore après la mise à jour", async () => {
  for (const depot of [true, false]) {
    const dir = await ancien(APPELS);
    ecrire(dir, { ".drwil/ia-first.json": JSON.stringify({ ...config(dir), checks: [...config(dir).checks, CONTROLE] }) });
    if (depot) git(dir, "init", "-q");
    const lancer = () => [
      ...["scripts/verif.mjs", ".githooks/regle.mjs", ".claude/hooks/a-moi.mjs", ".githooks/check-architecture.mjs"].map((f) =>
        node(dir, f),
      ),
      ...[".githooks/check-contract-tests.mjs", ".githooks/check-control-coverage.mjs"].map((f) => node(dir, f)),
    ];
    const dit = () => lancer().map(({ status, stdout, stderr }) => ({ status, stdout, stderr }));
    const avant = dit();
    assert.equal(avant[0].stdout, "function true\n");
    await mettreAJour(dir);
    assert.deepEqual(dit(), avant, "même code, même sortie");
    assert.deepEqual(
      enPlus(dir).filter((f) => f !== "regle.mjs"),
      APPELES,
      "un lanceur par module appelé ; celui qu'un document ne fait que citer n'en a pas",
    );
    for (const f of APPELES) assert.ok(`.githooks/${f}` in manifeste(dir), `${f} au manifeste`);
    await mettreAJour(dir);
    assert.deepEqual(
      enPlus(dir).filter((f) => f !== "regle.mjs"),
      APPELES,
      "stable",
    );
    assert.equal((await montee(dir)).state, "ok");
    // L'appel retiré, le lanceur part avec la mise à jour suivante.
    rmSync(join(dir, "scripts/verif.mjs"));
    await mettreAJour(dir);
    for (const f of ["scope.mjs", "glob.mjs"]) assert.equal(existsSync(join(dir, ".githooks", f)), false, f);
  }
});

test("QUA-402 : un module modifié par le projet et appelé par lui sert encore : gardé, et ce qu'il appelle retrouve un fichier", async () => {
  const dir = await ancien({ "scripts/x.mjs": 'import { readBlock } from "../.githooks/scope.mjs";\nconsole.log(typeof readBlock);\n' });
  const mien = `${read(dir, ".githooks/scope.mjs")}// du projet\n`;
  ecrire(dir, { ".githooks/scope.mjs": mien });
  const sortie = await mettreAJour(dir);
  assert.equal(read(dir, ".githooks/scope.mjs"), mien);
  assert.doesNotMatch(sortie, /ne servent plus/);
  assert.match(sortie, /modifiés à la main, laissés tels quels[\s\S]*- \.githooks\/scope\.mjs/);
  const r = node(dir, "scripts/x.mjs");
  assert.equal(r.stdout, "function\n", r.stderr);
});

test("QUA-402 : aucun lanceur du module de release chez un projet qui a sa version, même s'il appelle un de ses modules (QUA-340)", async () => {
  const dir = await ancien();
  const reste = Object.fromEntries(
    Object.entries(manifeste(dir)).filter(([f]) => !/\/(acceptance-sheet|create-release|promote-release|recette-note|release-)/.test(f)),
  );
  for (const f of Object.keys(manifeste(dir))) if (!(f in reste)) rmSync(join(dir, f));
  const mienne =
    'import { readBlock } from "./scope.mjs";\n// puis ./release-review.mjs, pas encore écrit\nconsole.log(typeof readBlock);\n';
  ecrire(dir, { [MANIFESTE]: JSON.stringify(reste), ".githooks/create-release.mjs": mienne });
  await mettreAJour(dir);
  assert.deepEqual(
    livres(dir).filter((f) => /^(acceptance-sheet|create-release|promote-release|recette-note|release-)/.test(f)),
    ["create-release.mjs"],
  );
  assert.equal(read(dir, ".githooks/create-release.mjs"), mienne);
  assert.equal(node(dir, ".githooks/create-release.mjs").stdout, "function\n");
});

test("QUA-403 : la PR de mise à jour passe ses contrôles et le rejeu avec les hooks d'avant ; annuler son commit rend le projet d'avant, contrôles verts", async () => {
  const dir = tmp();
  for (const [cle, valeur] of [
    ["user.email", "t@t"],
    ["user.name", "t"],
    ["core.autocrlf", "false"],
  ]) {
    git(dir, "init", "-q", "-b", "main");
    git(dir, "config", cle, valeur);
  }
  await quiet(() => init({ lang: "fr", targetDir: dir, git: false, ci: "github", tools: "claude" }));
  // Une recette d'avant, jamais réécrite, et la fiche des mécaniques citent des fichiers que la mise à jour retire.
  enFichiers(dir);
  ecrire(dir, { "scripts/verif.mjs": APPELS["scripts/verif.mjs"], "docs/projects/mes-scripts.md": FICHE });
  ecrire(dir, { ".drwil/install.json": JSON.stringify({ format: 1, version: "0.0.1", firstVersion: "0.0.1" }) });
  const recette = "docs/recipes/refactor-without-breaking.md";
  ecrire(dir, {
    [recette]: `${read(dir, recette)}\nPlafonds : \`.githooks/check-file-size.legacy.json\` ; grammaire : \`.githooks/scope.mjs\`.\n`,
  });
  ecrire(dir, { "docs/architecture.md": `${read(dir, "docs/architecture.md")}\n- \`scripts/\` — scripts du projet\n` });
  git(dir, "add", "-A");
  assert.equal(git(dir, "commit", "-q", "-m", "projet d'avant").status, 0);
  // Comme la CI livrée, où la branche principale se contrôle aussi.
  const env = { ...envTest, CI: "true", DRWIL_BASE: "main" };
  const passe = (...args) => spawnSync(process.execPath, args, { cwd: dir, encoding: "utf8", env });
  const avant = passe(".githooks/run-checks.mjs");
  assert.doesNotMatch(avant.stdout + avant.stderr, /✗ échec/, avant.stdout + avant.stderr);

  const sortie = (await capture(() => init({ targetDir: dir }))).join("\n");
  assert.match(sortie, /Fait : mise à jour du kit vers .* commitée sur la branche « workstream\/kit-update »/, sortie);
  assert.equal(git(dir, "status", "--porcelain").stdout, "", "hooks actifs, rien de refusé");
  assert.deepEqual(enPlus(dir), ["glob.mjs", "scope.mjs"]);

  // Première passe sur la branche, puis rejeu avec les hooks de la branche principale.
  const premiere = passe(".githooks/run-checks.mjs");
  assert.doesNotMatch(premiere.stdout + premiere.stderr, /✗ échec/, premiere.stdout + premiere.stderr);
  const rejeu = passe(".githooks/base-checks.mjs", "--base", "main");
  assert.doesNotMatch(rejeu.stdout + rejeu.stderr, /✗ échec/, rejeu.stdout + rejeu.stderr);
  assert.match(rejeu.stdout, /main/, "les hooks de la branche principale ont bien jugé");
  assert.deepEqual(enPlus(dir), ["glob.mjs", "scope.mjs"], "la copie de travail est rendue");

  // Fusionnée puis annulée : le projet d'avant, à l'identique, et ses hooks d'avant jugent de nouveau.
  git(dir, "config", "core.hooksPath", "/dev/null");
  git(dir, "checkout", "-q", "main");
  const depart = git(dir, "rev-parse", "HEAD").stdout.trim();
  assert.equal(git(dir, "merge", "-q", "--ff-only", "workstream/kit-update").status, 0);
  assert.equal(git(dir, "revert", "--no-edit", "HEAD").status, 0);
  assert.equal(git(dir, "diff", "--stat", depart, "HEAD").stdout, "");
  assert.ok(existsSync(join(dir, ".githooks/engine.mjs")) && !existsSync(join(dir, ".githooks/drwil.mjs")));
  const apres = passe(".githooks/run-checks.mjs");
  assert.doesNotMatch(apres.stdout + apres.stderr, /✗ échec/, apres.stdout + apres.stderr);
});
const FICHE =
  "# Projet : mes scripts\n\n**Statut** : cadré le 2027-01-01.\n**Risque** : LOW\n\n<!-- scope\nfiles:\n  - scripts/verif.mjs\n-->\n\n## Reprise\n\n- rien\n";
