import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { checkScope } from "./scope-gate.mjs";
import { notReleaseFiles, onlyVersionChanged, RELEASE_ENV } from "./scope-gate-release.mjs";

// Voir scope-gate.test.mjs : des GIT_* hérités feraient agir les tests sur le dépôt qui les lance.
for (const nom of Object.keys(process.env)) if (nom.startsWith("GIT_")) delete process.env[nom];

let dossiers = [];
afterEach(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  dossiers = [];
});
function ecrire(racine, chemin, contenu) {
  mkdirSync(dirname(join(racine, chemin)), { recursive: true });
  writeFileSync(join(racine, chemin), contenu);
}
function git(racine, ...args) {
  const r = spawnSync("git", args, { cwd: racine, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${args.join(" ")} : ${r.stderr}`);
  return r.stdout.trim();
}
const manifeste = (version, extra = {}) => `${JSON.stringify({ name: "a", version, ...extra }, null, 2)}\n`;
/** Dépôt en SCOPING, barrière présente sur la branche principale, puis une branche de release. */
function depot() {
  const racine = mkdtempSync(join(tmpdir(), "drwil-barriere-release-"));
  dossiers.push(racine);
  git(racine, "init", "-q", "-b", "master");
  git(racine, "config", "user.email", "test@example.invalid");
  git(racine, "config", "user.name", "Test");
  ecrire(racine, ".githooks/scope-gate.mjs", "");
  ecrire(racine, "package.json", manifeste("1.0.0"));
  ecrire(racine, "CHANGELOG.md", "## Unreleased\n");
  ecrire(racine, "app.js", "1\n");
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "-m", "base");
  git(racine, "switch", "-q", "-c", "release/v1.1.0");
  return racine;
}
const cfg = { scopeGate: "blocking" };
const version = (racine) => {
  ecrire(racine, "package.json", manifeste("1.1.0"));
  ecrire(racine, "CHANGELOG.md", "## Unreleased\n\n## 1.1.0 (2026-11-28)\n\n- a\n");
  ecrire(racine, "README.md", "# a\n");
  git(racine, "add", "-A");
};
const index = (racine) => git(racine, "diff", "--cached", "--name-only").split("\n");

test("QUA-343 un manifeste n'est admis que si sa seule différence est sa version, à la valeur de la release", () => {
  assert.ok(onlyVersionChanged(manifeste("1.0.0"), manifeste("1.1.0"), "1.1.0"));
  const verrou = (v, tiers = "2.0.0") =>
    JSON.stringify({ version: v, packages: { "p/a": { version: v }, "node_modules/x": { version: tiers } }, liste: [1] });
  assert.ok(onlyVersionChanged(verrou("1.0.0"), verrou("1.1.0"), "1.1.0"));
  for (const [avant, apres] of [
    [manifeste("1.0.0"), manifeste("1.2.0")],
    [manifeste("1.0.0"), manifeste("1.1.0", { scripts: { postinstall: "x" } })],
    [verrou("1.0.0"), verrou("1.1.0", "1.1.0")],
    [JSON.stringify({ a: { version: "1.0.0" } }), JSON.stringify({ a: { version: "1.1.0" } })],
    [JSON.stringify({ a: 1 }), JSON.stringify({ b: 1 })],
    [JSON.stringify({ a: [1] }), JSON.stringify({ a: { 0: 1 } })],
    [JSON.stringify({ a: 1 }), JSON.stringify({ a: null })],
    [JSON.stringify({ version: 1 }), JSON.stringify({ version: "1.1.0" })],
    ["illisible", manifeste("1.1.0")],
    [null, manifeste("1.1.0")],
  ])
    assert.ok(!onlyVersionChanged(avant, apres, "1.1.0"), String(apres));
});

test("QUA-343 au commit en SCOPING, le commit de version passe avec la variable du geste ; sans elle, refus", () => {
  const racine = depot();
  version(racine);
  const juger = (env) => checkScope(racine, { cfg, staged: index(racine), env });
  assert.equal(juger({}).status, "fail");
  assert.equal(juger({ [RELEASE_ENV]: "v1.1.0" }).status, "ok");
  assert.equal(juger({ [RELEASE_ENV]: "v2.0.0" }).status, "fail", "autre version que celle des fichiers");
  ecrire(racine, "app.js", "2\n");
  git(racine, "add", "-A");
  const r = juger({ [RELEASE_ENV]: "v1.1.0" });
  assert.equal(r.status, "fail", "un correctif de code reste refusé");
  assert.match(r.problems[0], /1 fichier\(s\) hors fiches commité\(s\) en SCOPING/);
});

test("QUA-343 au rejeu, le trailer admet les seuls fichiers de la release, jamais à côté d'un trailer de fiche", () => {
  const racine = depot();
  version(racine);
  git(racine, "commit", "-q", "-m", "Release v1.1.0\n\nDrwil-Release: v1.1.0");
  assert.equal(checkScope(racine, { cfg, env: {} }).status, "ok");
  ecrire(racine, "app.js", "2\n");
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "-m", "x\n\nDrwil-Release: v1.1.0");
  const r = checkScope(racine, { cfg, env: {} });
  assert.equal(r.status, "fail");
  assert.deepEqual(r.problems.length, 1);
  git(racine, "commit", "-q", "--amend", "-m", "x\n\nDrwil-Brief: docs/projects/absente.md\nDrwil-Release: v1.1.0");
  assert.match(checkScope(racine, { cfg, env: {} }).problems[0], /hors du cadrage/);
});

test("QUA-343 une étiquette mal formée, un changelog sans la version ou un fichier absent ne sont pas admis", () => {
  const racine = depot();
  version(racine);
  const fichiers = ["README.md", "CHANGELOG.md", "package.json", "app.js", "docs/CHANGELOG.md", "x/package-lock.json"];
  assert.deepEqual(notReleaseFiles(racine, "HEAD", "", fichiers, "v1.1"), fichiers);
  assert.deepEqual(notReleaseFiles(racine, "HEAD", "", fichiers, undefined), fichiers);
  assert.deepEqual(notReleaseFiles(racine, "HEAD", "", fichiers, "v1.1.0"), ["app.js", "docs/CHANGELOG.md", "x/package-lock.json"]);
  assert.deepEqual(notReleaseFiles(racine, "HEAD", "", ["CHANGELOG.md"], "v1.1.1"), ["CHANGELOG.md"]);
});
