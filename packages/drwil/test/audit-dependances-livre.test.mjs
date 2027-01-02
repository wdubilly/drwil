// L'audit des dépendances d'un projet : posé par `drwil guarantees` et cité par SEC-006 (QUA-389), proposé par `drwil doctor`
// à un projet déjà installé ou d'une autre pile, jamais doublé ni ajouté en silence (QUA-390).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { doctor, formatGuarantees, guarantees, init } from "../dist/index.js";
import { noOwnCheck } from "../dist/own-checks.js";
import { enFichiers } from "./hooks-a-jour.mjs";
import { config, GABARIT, quiet, read, tmp } from "./kit-commun.mjs";

const ID = "audit-dependances";
const exec = () => ({ status: 1, stdout: "" });
const ecrire = (dir, fichiers) => {
  for (const [nom, contenu] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(dir, nom)), { recursive: true });
    writeFileSync(join(dir, nom), contenu);
  }
};
const NODE = { "package.json": '{ "name": "demo", "scripts": { "test": "node --test" } }\n' };
const PYTHON = { "api/requirements.txt": "flask==3.0.0\n" };
/** Projet installé, puis rempli : sa pile arrive après `init`, comme dans un projet neuf. */
async function projet(fichiers, { lang = "fr", ...reglages } = {}) {
  const dir = tmp();
  await quiet(() => init({ lang, targetDir: dir, git: false, ci: "none", tools: "claude" }));
  ecrire(dir, fichiers);
  regler(dir, reglages);
  return dir;
}
const regler = (dir, reglages) => ecrire(dir, { ".drwil/ia-first.json": `${JSON.stringify({ ...config(dir), ...reglages }, null, 2)}\n` });
const poser = (dir, options) => formatGuarantees(guarantees({ targetDir: dir, exec, ...options })).join("\n");
const audits = (dir) => config(dir).checks.filter((c) => c.id === ID);
const sec006 = (dir) => /## SEC-006[\s\S]*?(?=\n## )/.exec(read(dir, "docs/contracts.md"))[0];
const point = async (dir) => {
  const d = await doctor({ targetDir: dir, exec });
  return { code: d.code, point: d.points.find((p) => p.id === "dependency-audit") };
};
const declarer = (dir, ...plus) => regler(dir, { checks: [...config(dir).checks, ...plus] });

test("QUA-389 : guarantees déclare l'audit d'un projet Node et Python, et SEC-006 le cite à la place de son champ Manuel", async () => {
  const dir = await projet({ ...NODE, ...PYTHON });
  assert.match(sec006(dir), /\*\*Manual\*\*/);
  const dit = poser(dir);
  assert.match(dit, /contrôle `audit-dependances` déclaré pour npm:\., python:api/);
  assert.match(dit, /pip-audit/);
  assert.match(dit, /SEC-006 cite désormais `audit-dependances`/);
  const [controle, ...autres] = audits(dir);
  assert.deepEqual(autres, []);
  assert.equal(controle.run, "node .githooks/drwil.mjs check-dependencies npm:. python:api");
  assert.equal(controle.reuse, false, "une faille se découvre sans qu'un fichier change");
  for (const p of ["**/package-lock.json", "**/requirements*.txt", ".githooks/drwil.mjs"]) assert.ok(controle.paths.includes(p), p);
  assert.match(sec006(dir), /^\*\*Check\*\* : `audit-dependances`$/m);
  assert.doesNotMatch(sec006(dir), /Manual/);
  const { readContracts, validateContracts, knownChecks } = await import(pathToFileURL(join(GABARIT, "base/.githooks/contracts.mjs")).href);
  const registre = readContracts(read(dir, "docs/contracts.md"));
  assert.deepEqual(validateContracts(registre, knownChecks(config(dir)), "fr"), []);
  assert.doesNotMatch(poser(dir), /déclaré pour npm/, "une seconde fois : rien de plus");
  assert.equal(audits(dir).length, 1);
});

test("QUA-389 : --dry-run n'écrit rien ; sans pile, rien n'est posé ; en anglais aussi", async () => {
  const dir = await projet(NODE, { lang: "en" });
  const avant = [read(dir, ".drwil/ia-first.json"), read(dir, "docs/contracts.md")];
  assert.match(poser(dir, { dryRun: true }), /check `audit-dependances` declared for npm:\./);
  assert.deepEqual([read(dir, ".drwil/ia-first.json"), read(dir, "docs/contracts.md")], avant);
  const vide = await projet({});
  assert.doesNotMatch(poser(vide), /audit-dependances/);
  assert.deepEqual(audits(vide), []);
  assert.match(sec006(vide), /\*\*Manual\*\*/);
  rmSync(join(dir, "docs/contracts.md"));
  assert.match(poser(dir), /to cite in SEC-006/, "sans registre, la pose aboutit et le dit");
  assert.equal(audits(dir).length, 1);
});

test("QUA-389 : un SEC-006 réécrit par le projet n'est pas touché : à citer, et c'est dit", async () => {
  const dir = await projet(NODE);
  const registre = read(dir, "docs/contracts.md").replace(
    /^\*\*Manual\*\* : no dependency audit declared.*$/m,
    "**Manual** : revue chaque lundi",
  );
  ecrire(dir, { "docs/contracts.md": registre });
  assert.match(poser(dir), /à citer dans SEC-006/);
  assert.equal(read(dir, "docs/contracts.md"), registre);
});

test("QUA-389 : l'audit posé, joué dans le projet, refuse ce qu'il n'a pas pu auditer et ne laisse passer qu'un commit hors ligne", async () => {
  const dir = await projet(NODE);
  poser(dir);
  const [{ run }] = audits(dir);
  const temporaire = tmp();
  const env = { ...process.env, npm_config_registry: "http://127.0.0.1:9", npm_config_fetch_retries: "0" };
  for (const k of ["TMPDIR", "TMP", "TEMP"]) env[k] = temporaire;
  for (const k of ["CI", "DRWIL_HOOK"]) delete env[k];
  const jouer = (plus) => spawnSync(run, { cwd: dir, shell: true, encoding: "utf8", env: { ...env, ...plus } });
  const refuse = (plus, motif) => {
    const r = jouer(plus);
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stderr, motif);
  };
  for (const plus of [{ CI: "true" }, { DRWIL_HOOK: "pre-commit" }])
    refuse(plus, /audit des dépendances \(npm, \.\) : non exécuté : verrou absent/);
  const dependencies = { minimist: "1.2.8" };
  ecrire(dir, {
    "package.json": JSON.stringify({ name: "demo", dependencies }),
    "package-lock.json": JSON.stringify({
      name: "demo",
      lockfileVersion: 3,
      packages: { "": { name: "demo", dependencies }, "node_modules/minimist": { version: "1.2.8" } },
    }),
  });
  refuse({ CI: "true" }, /non exécuté : registre injoignable/);
  const commit = jouer({ DRWIL_HOOK: "pre-commit" });
  assert.equal(commit.status, 0, commit.stderr);
  assert.match(commit.stdout, /^\[ia-first-warning\] .* registre injoignable/);
  assert.deepEqual(readdirSync(temporaire), [], "rien ne reste dans le dossier temporaire du contrôle");
});

test("QUA-390 : doctor propose l'audit à un projet déjà installé, sans rien écrire ni changer son code", async () => {
  const dir = await projet({ ...NODE, ...PYTHON });
  const avant = read(dir, ".drwil/ia-first.json");
  const averti = await point(dir);
  assert.equal(averti.point.state, "warning");
  assert.match(averti.point.detail, /"run":"node \.githooks\/drwil\.mjs check-dependencies npm:\. python:api"/);
  assert.match(averti.point.detail, /SEC-006/);
  assert.equal(read(dir, ".drwil/ia-first.json"), avant);
  const propose = JSON.parse(/`(\{.*?\})`/.exec(averti.point.detail)[1]);
  declarer(dir, propose);
  assert.deepEqual(await point(dir), { code: averti.code, point: undefined });
  poser(dir);
  assert.deepEqual(audits(dir), [propose], "la proposition est ce que guarantees aurait posé");
  assert.match(sec006(dir), /\*\*Check\*\* : `audit-dependances`/);
});

test("QUA-390 : un kit installé trop ancien se met d'abord à jour ; une nouvelle mise à jour n'ajoute aucun audit", async () => {
  const dir = await projet(NODE, { lang: "en" });
  enFichiers(dir);
  rmSync(join(dir, ".githooks/check-dependencies.mjs"));
  assert.match((await point(dir)).point.detail, /^update the kit first, `npx drwil init`/);
  await quiet(() => init({ lang: "en", targetDir: dir, git: false, ci: "none", tools: "claude" }));
  assert.deepEqual(audits(dir), []);
  assert.doesNotMatch((await point(dir)).point.detail, /npx drwil init/);
});

test("QUA-390 : une autre pile, ou un autre gestionnaire de paquets Node, reçoit la commande de son outil, rien n'est posé", async () => {
  for (const [fichiers, commande] of [
    [{ "go.mod": "module x\n" }, /`\.` \(Go\).*`govulncheck \.\/\.\.\.`/],
    [{ "svc/Cargo.toml": "[package]\n" }, /`svc` \(Rust\).*`cargo audit`/],
    [{ "pubspec.yaml": "name: x\n" }, /`\.` \(Dart\).*`osv-scanner/],
    [{ ...NODE, "pnpm-lock.yaml": "" }, /`\.` \(pnpm\).*`pnpm audit --audit-level high`/],
    [{ "web/package.json": NODE["package.json"], "yarn.lock": "" }, /`web` \(Yarn\).*`yarn npm audit/],
    [{ ...NODE, "bun.lock": "" }, /`\.` \(Bun\).*`bun audit/],
  ]) {
    const dir = await projet(fichiers);
    assert.match((await point(dir)).point.detail, commande);
    assert.match(poser(dir), commande);
    assert.deepEqual(audits(dir), []);
    assert.match(sec006(dir), /\*\*Manual\*\*/);
  }
  const npm = await projet({ "web/package.json": NODE["package.json"], "web/package-lock.json": "{}", "yarn.lock": "" });
  assert.match((await point(npm)).point.detail, /npm:web/, "le verrou de la couche l'emporte sur celui de la racine");
});

test("QUA-390 : un audit déjà déclaré par le projet n'est ni doublé ni remplacé, quel que soit son nom", async () => {
  for (const [fichiers, audit] of [
    [NODE, { id: "deps", run: "npm audit --audit-level=high" }],
    [NODE, { id: "deps", run: "npm run audit" }],
    [PYTHON, { id: "deps", run: "pip-audit -r requirements.txt", cwd: "api" }],
    [
      { ...NODE, ...PYTHON },
      { id: "deps", run: "osv-scanner scan ." },
    ],
    [{ "go.mod": "module x\n" }, { id: "deps", run: "govulncheck ./..." }],
    [NODE, { id: ID, run: "make audit" }],
  ]) {
    const dir = await projet(fichiers);
    declarer(dir, audit);
    assert.equal((await point(dir)).point, undefined, audit.run);
    poser(dir);
    assert.deepEqual(
      config(dir).checks.filter((c) => c.id === ID || c.id === "deps"),
      [audit],
    );
  }
  // Le mot « audit » ailleurs dans une commande n'est pas un audit des dépendances : l'audit reste proposé, puis posé.
  for (const [run, reconnu] of [
    ["npm --prefix web audit", true],
    ["npm run deps:audit -- --json", true],
    ["npm ci && npm audit; echo fini", true],
    ["npx audit-ci --high", true],
    ["npx vitest run -t audit", false],
    ["npm test -- test/audit.test.js", false],
    ["npm run audit:a11y", false],
  ]) {
    const dir = await projet(NODE);
    declarer(dir, { id: "autre", run });
    assert.equal((await point(dir)).point === undefined, reconnu, run);
    poser(dir);
    assert.equal(audits(dir).length, reconnu ? 0 : 1, run);
  }
  // Une commande que rien ne reconnaît, mais que SEC-006 cite.
  const dir = await projet(NODE);
  declarer(dir, { id: "securite", run: "make securite" });
  ecrire(dir, {
    "docs/contracts.md": read(dir, "docs/contracts.md").replace(
      /^\*\*Manual\*\* : no dependency audit declared.*$/m,
      "**Check** : `securite`",
    ),
  });
  assert.equal((await point(dir)).point, undefined);
  poser(dir);
  assert.deepEqual(audits(dir), []);
  assert.match(sec006(dir), /`securite`/);
});

test("QUA-390 : une couche ajoutée après coup est signalée, la commande déclarée n'est pas réécrite", async () => {
  const dir = await projet(NODE);
  poser(dir);
  ecrire(dir, PYTHON);
  const attendu = /ajouter `python:api` à la commande de `audit-dependances`/;
  assert.match((await point(dir)).point.detail, attendu);
  assert.match(poser(dir), attendu);
  assert.equal(audits(dir)[0].run, "node .githooks/drwil.mjs check-dependencies npm:.");
});

test("QUA-390 : l'audit ne teste pas le code : il ne fait pas taire l'avertissement, au paquet comme au hook livré", async () => {
  const livre = await import(pathToFileURL(join(GABARIT, "base/.githooks/run-checks-texts.mjs")).href);
  for (const [id, teste] of [
    ["taille-kit", false],
    [ID, false],
    [`${ID}-go`, false],
    ["audit", true],
    [undefined, true],
  ]) {
    assert.equal(noOwnCheck({ checks: [{ id, run: "x" }] }, "fr") === null, teste, String(id));
    assert.equal(livre.testsNothing(id), !teste, String(id));
  }
});

test("QUA-389 : une couche au nom inhabituel est passée entre guillemets à la commande", async () => {
  const dir = await projet({ "mon api/requirements.txt": "flask==3.0.0\n" });
  poser(dir);
  assert.equal(audits(dir)[0].run, 'node .githooks/drwil.mjs check-dependencies "python:mon api"');
  assert.equal((await point(dir)).point, undefined, "reconnue dans la commande déclarée");
});
