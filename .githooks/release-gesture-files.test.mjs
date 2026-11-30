import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  bumpLock,
  bumpManifest,
  commitRelease,
  cutChangelog,
  freeBranch,
  gitRun,
  restoreMain,
  versionEdits,
} from "./release-gesture-files.mjs";

// Voir scope-gate.test.mjs : des GIT_* hérités feraient agir les tests sur le dépôt qui les lance.
for (const nom of Object.keys(process.env)) if (nom.startsWith("GIT_")) delete process.env[nom];

let dossiers = [];
afterEach(() => {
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
const lire = (racine, f) => readFileSync(join(racine, f), "utf8");
function git(racine, ...args) {
  const r = spawnSync("git", args, { cwd: racine, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${args.join(" ")} : ${r.stderr}`);
  return r.stdout.trim();
}
function depot(fichiers) {
  const racine = tmp();
  const origine = tmp();
  git(origine, "init", "-q", "--bare");
  git(racine, "init", "-q", "-b", "master");
  git(racine, "config", "user.email", "test@example.invalid");
  git(racine, "config", "user.name", "Test");
  git(racine, "config", "core.autocrlf", "false");
  git(racine, "remote", "add", "origin", origine);
  for (const [f, c] of Object.entries(fichiers)) ecrire(racine, f, c);
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "-m", "feat: a");
  git(racine, "push", "-q", "origin", "master");
  return { racine, origine };
}

test("QUA-341 la version d'un manifeste change seule, à l'octet près ; sans champ, rien", () => {
  const texte = '{\n    "name": "a",\n    "config": { "version": "9" },\n    "version":   "1.0.0",\n    "files": ["x", "y"]\n}\n';
  assert.equal(bumpManifest(texte, "1.1.0"), texte.replace('"1.0.0"', '"1.1.0"'));
  assert.equal(bumpManifest('{"name":"a"}', "1.1.0"), '{"name":"a"}');
});

test("QUA-341 le verrou npm : les seules versions des paquets de l'espace de travail", () => {
  const verrou = {
    name: "r",
    version: "1.0.0",
    packages: { "": { version: "1.0.0" }, "p/a": { version: "1.0.0" }, "node_modules/x": { version: "1.0.0" } },
  };
  const texte = `${JSON.stringify(verrou, null, 4)}\n`;
  const suivant = bumpLock(texte, "1.1.0", [".", "p/a", "absent"]);
  assert.match(suivant, /^\{\n {4}"name"/);
  const lu = JSON.parse(suivant);
  assert.deepEqual(
    [lu.version, lu.packages[""].version, lu.packages["p/a"].version, lu.packages["node_modules/x"].version],
    ["1.1.0", "1.1.0", "1.1.0", "1.0.0"],
  );
  assert.equal(bumpLock('{"lockfileVersion":3}', "1.1.0", ["."]), '{\n  "lockfileVersion": 3\n}\n');
});

const CHANGELOG =
  "# Journal\n\n## Unreleased\n\nChaque chantier ajoute sa ligne.\n\n### Fixed\n\n- un défaut\n\n## 1.0.0 (2026-01-01)\n\n- début\n";

test("QUA-341 le changelog : la liste passe sous la version, la prose reste sous « Unreleased »", () => {
  const r = cutChangelog(CHANGELOG, "1.1.0", "2026-11-28");
  assert.equal(
    r.text,
    "# Journal\n\n## Unreleased\n\nChaque chantier ajoute sa ligne.\n\n## 1.1.0 (2026-11-28)\n\n### Fixed\n\n- un défaut\n\n## 1.0.0 (2026-01-01)\n\n- début\n",
  );
  assert.equal(r.content, "### Fixed\n\n- un défaut");
  // Dernière section, sans prose, fins de ligne CRLF.
  const court = cutChangelog("## [Non publié]\r\n- a\r\n", "0.1.0", "2026-11-28");
  assert.equal(court.text, "## [Non publié]\n\n## 0.1.0 (2026-11-28)\n\n- a\n");
});

test("QUA-341 le changelog sans nouveauté reste tel quel ; une version déjà coupée reçoit les ajouts", () => {
  for (const t of ["# vide\r\n", "## Unreleased\r\n\r\nde la prose\r\n"]) {
    assert.deepEqual(cutChangelog(t, "1.1.0", "d"), { text: t, content: "" });
  }
  const coupe = cutChangelog(CHANGELOG, "1.1.0", "2026-11-28").text;
  assert.deepEqual(cutChangelog(coupe, "1.1.0", "2026-11-29"), { text: coupe, content: "### Fixed\n\n- un défaut" });
  const ajoute = coupe.replace("sa ligne.\n", "sa ligne.\n\n- correctif\n");
  const r = cutChangelog(ajoute, "1.1.0", "2026-11-29");
  assert.equal(r.content, "### Fixed\n\n- un défaut\n\n- correctif");
  assert.match(r.text, /## Unreleased\n\nChaque chantier ajoute sa ligne\.\n\n## 1\.1\.0 \(2026-11-28\)\n/);
  assert.match(r.text, /- correctif\n\n## 1\.0\.0/);
});

test("QUA-341 les fichiers de la version : manifestes des paquets, racine privée à la même version, verrou et changelogs", () => {
  const racine = tmp();
  const manifeste = (version, extra = {}) => `${JSON.stringify({ name: "x", version, ...extra }, null, 2)}\n`;
  ecrire(racine, "package.json", manifeste("1.0.0", { private: true }));
  ecrire(racine, "p/a/package.json", manifeste("1.0.0"));
  ecrire(racine, "package-lock.json", `${JSON.stringify({ version: "1.0.0", packages: { "p/a": { version: "1.0.0" } } }, null, 2)}\n`);
  ecrire(racine, "p/a/CHANGELOG.md", CHANGELOG);
  const suivis = ["package.json", "p/a/package.json", "package-lock.json", "p/a/CHANGELOG.md"];
  const options = { number: "1.1.0", packages: ["p/a"], tracked: suivis, date: "2026-11-28" };
  const r = versionEdits(racine, options);
  assert.deepEqual(Object.keys(r.edits).sort(), ["p/a/CHANGELOG.md", "p/a/package.json", "package-lock.json", "package.json"]);
  assert.deepEqual(r.changelog, [{ file: "p/a/CHANGELOG.md", content: "### Fixed\n\n- un défaut" }]);
  // La racine d'une autre version n'est pas touchée ; sans verrou ni changelog suivis, rien d'autre.
  ecrire(racine, "package.json", manifeste("5.0.0", { private: true }));
  const sans = versionEdits(racine, { ...options, tracked: ["package.json", "p/a/package.json"] });
  assert.deepEqual(Object.keys(sans.edits), ["p/a/package.json"]);
  // Le paquet à la racine, déjà à la version visée : aucun changement ; sans paquet, aucun manifeste.
  ecrire(racine, "package.json", manifeste("1.1.0"));
  assert.deepEqual(versionEdits(racine, { ...options, packages: ["."], tracked: ["package.json"] }).edits, {});
  assert.deepEqual(versionEdits(racine, { ...options, packages: [], tracked: suivis }).edits, {});
});

test("QUA-341 la branche de release n'écrase jamais une branche existante, ici ou sur origin", () => {
  const { racine } = depot({ "a.txt": "a" });
  assert.equal(freeBranch(racine, "v1.0.0"), "release/v1.0.0");
  git(racine, "branch", "release/v1.0.0");
  git(racine, "push", "-q", "origin", "master:refs/heads/release/v1.0.0-2");
  assert.equal(freeBranch(racine, "v1.0.0"), "release/v1.0.0-3");
});

test("QUA-341 un commit de version refusé laisse l'arbre comme trouvé et supprime la branche vide", () => {
  const { racine } = depot({ "a.txt": "a\n", "README.md": "# a\n" });
  ecrire(racine, ".git/hooks/pre-commit", "#!/bin/sh\necho refus du hook\nexit 1\n");
  spawnSync("chmod", ["+x", join(racine, ".git/hooks/pre-commit")]);
  ecrire(racine, "README.md", "# préparé\n");
  const base = { main: "master", docs: ["README.md"], edits: { "a.txt": "b\n" } };
  if (process.platform !== "win32") {
    const r = commitRelease(racine, { ...base, branch: "release/v1", version: "v1.0.0", body: "corps" });
    assert.match(r.error, /refus du hook/);
    assert.deepEqual(restoreMain(racine, { ...base, branch: "release/v1" }), { kept: false });
    assert.equal(lire(racine, "a.txt"), "a\n");
    assert.equal(lire(racine, "README.md"), "# préparé\n");
    assert.equal(git(racine, "branch", "--list", "release/*"), "");
  }
});

test("QUA-341 le commit de version porte son trailer ; au retour, la branche est gardée et les documents remis", () => {
  const { racine } = depot({ "a.txt": "a\n", "README.md": "# a\n" });
  ecrire(racine, "README.md", "# préparé\n");
  const base = { main: "master", docs: ["README.md"], edits: { "a.txt": "b\n" } };
  const r = commitRelease(racine, { ...base, branch: "release/v1.0.0", version: "v1.0.0", body: "corps" });
  assert.match(r.sha, /^[0-9a-f]{40}$/);
  assert.equal(git(racine, "log", "-1", "--format=%(trailers:key=Drwil-Release,valueonly)").trim(), "v1.0.0");
  assert.deepEqual(restoreMain(racine, { ...base, branch: "release/v1.0.0", sha: r.sha }), { kept: true });
  assert.equal(git(racine, "rev-parse", "--abbrev-ref", "HEAD"), "master");
  assert.equal(git(racine, "status", "--porcelain"), "M README.md");
  assert.equal(lire(racine, "a.txt"), "a\n");
  // Sans document préparé, rien à remettre.
  git(racine, "checkout", "-q", "--", "README.md");
  assert.deepEqual(restoreMain(racine, { ...base, docs: [], branch: "release/v1.0.0", sha: r.sha }), { kept: true });
});

test("QUA-341 une branche, un ajout ou un retour impossibles sont dits, jamais tus", () => {
  const { racine } = depot({ "a.txt": "a\n", ".gitignore": "ignore\n" });
  git(racine, "branch", "release/pris");
  const base = { version: "v1.0.0", body: "c", docs: [], edits: {} };
  assert.match(commitRelease(racine, { ...base, branch: "release/pris" }).error, /release\/pris/);
  assert.match(commitRelease(racine, { ...base, branch: "release/ajout", docs: ["ignore"] }).error, /ignore|did not match/);
  git(racine, "switch", "-q", "master");
  assert.match(restoreMain(racine, { main: "absente", branch: "x", sha: "x", docs: [], edits: {} }).error, /absente/);
  assert.ok(restoreMain(racine, { main: "master", branch: "x", sha: "0".repeat(40), docs: ["a.txt"], edits: {} }).error);
  assert.notEqual(gitRun(join(racine, "absent"), ["status"]).status, 0);
});
