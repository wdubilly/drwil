import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { candidateTag, decideVersion, detectBump, publicPackages, packageVersions, nextVersion } from "./create-release.mjs";
import { sha256 } from "./acceptance-sheet.mjs";
import { gitlabRefusal } from "./create-release-texts.mjs";

// Voir scope-gate.test.mjs : des GIT_* hérités feraient agir les tests sur le dépôt qui les lance.
for (const nom of Object.keys(process.env)) if (nom.startsWith("GIT_")) delete process.env[nom];
// Une session cloud pose cette variable, la CI non : chaque cas qui en dépend la pose lui-même (QUA-341).
delete process.env.CLAUDE_CODE_REMOTE;

const SCRIPT = fileURLToPath(new URL("./create-release.mjs", import.meta.url));
let dossiers = [];
afterEach(() => {
  delete process.env.CLAUDE_CODE_REMOTE;
  for (const d of dossiers) rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  dossiers = [];
});
const tmp = () => {
  const dir = mkdtempSync(join(tmpdir(), "drwil-release-"));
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
/** Dépôt avec un origin nu local (le push du tag n'en sort pas) et un commit par sujet. */
function depot(fichiers = {}, sujets = ["fix: a"]) {
  const racine = tmp();
  const origine = tmp();
  git(origine, "init", "-q", "--bare");
  git(racine, "init", "-q", "-b", "master");
  git(racine, "config", "user.email", "test@example.invalid");
  git(racine, "config", "user.name", "Test");
  git(racine, "remote", "add", "origin", origine);
  for (const [chemin, contenu] of Object.entries(fichiers)) ecrire(racine, chemin, contenu);
  sujets.forEach((s, i) => {
    ecrire(racine, `f${i}.txt`, s);
    git(racine, "add", "-A");
    git(racine, "commit", "-q", "-m", s);
  });
  git(racine, "push", "-q", "origin", "master");
  return { racine, origine };
}

const posix = { skip: process.platform === "win32" ? "outils factices en scripts sh" : false };
/** PATH réduit : git, node, et les outils factices demandés (gh, npm) ; jamais les vrais. */
function chemin({ gh = null, npm = null } = {}) {
  const outils = tmp();
  for (const nom of ["git", "node"]) {
    const r = spawnSync("which", [nom], { encoding: "utf8" });
    symlinkSync(r.stdout.trim(), join(outils, nom));
  }
  for (const [nom, corps] of Object.entries({ gh, npm })) {
    if (corps === null) continue;
    writeFileSync(join(outils, nom), `#!/bin/sh\n${corps}\n`);
    chmodSync(join(outils, nom), 0o755);
  }
  return outils;
}
const lancer = (racine, args, PATH) =>
  spawnSync(process.execPath, [SCRIPT, ...args], { cwd: racine, encoding: "utf8", env: { ...process.env, PATH } });

test("detectBump : rien sans commit, patch par défaut, minor sur feat, major sur rupture", () => {
  assert.equal(detectBump([]), null);
  assert.equal(detectBump([{ subject: "divers", body: "" }]), "patch");
  assert.equal(
    detectBump([
      { subject: "feat(x): a", body: "" },
      { subject: "fix: b", body: "" },
    ]),
    "minor",
  );
  assert.equal(detectBump([{ subject: "fix!: a", body: "" }]), "major");
  assert.equal(detectBump([{ subject: "fix: a", body: "BREAKING CHANGE: b" }]), "major");
  assert.equal(detectBump([{ subject: "BREAKING CHANGE partout", body: "" }]), "major");
});

test("nextVersion : depuis rien ou un tag, chaque bump ; numéros illisibles à zéro", () => {
  assert.equal(nextVersion(null, "patch"), "v0.0.1");
  assert.equal(nextVersion("v1.2.3", "major"), "v2.0.0");
  assert.equal(nextVersion("v1.2.3", "minor"), "v1.3.0");
  assert.equal(nextVersion("v1.2.x", "patch"), "v1.2.1");
});

test("decideVersion : commits seuls, paquets en désaccord, non semver, tag existant ou pas supérieur", () => {
  assert.equal(decideVersion({ latest: null, bump: null }), null);
  assert.deepEqual(decideVersion({ latest: null, bump: "minor" }), { next: "v0.1.0", source: "commits" });
  assert.deepEqual(decideVersion({ latest: "v1.0.0", bump: "minor" }), { next: "v1.1.0", source: "commits" });
  const v = (version, dossier = "p") => ({ dir: dossier, version });
  assert.match(decideVersion({ bump: "patch", versions: [v("1.0.0", "a"), v("2.0.0", "b")] }).error, /désaccord.*a@1\.0\.0, b@2\.0\.0/);
  assert.match(decideVersion({ bump: "patch", versions: [v(null)] }).error, /non semver \(null\) dans p\/package\.json/);
  assert.match(decideVersion({ bump: "patch", versions: [v("1.0.0")], existingTags: ["v1.0.0"] }).error, /v1\.0\.0 existe déjà/);
  assert.match(
    decideVersion({ latest: "v1.0.1", bump: "patch", versions: [v("1.0.0")] }).error,
    /n'est pas supérieure au dernier tag v1\.0\.1/,
  );
  assert.match(decideVersion({ latest: "v1.0.0", bump: "patch", versions: [v("1.0.0")] }).error, /n'est pas supérieure/);
  assert.deepEqual(decideVersion({ latest: "v0.9.9", bump: "patch", versions: [v("1.0.0", "a"), v("1.0.0", "b")] }), {
    next: "v1.0.0",
    source: "package.json (a, b)",
  });
  assert.deepEqual(decideVersion({ latest: "vx", bump: "patch", versions: [v("1.0.0")] }).next, "v1.0.0");
});

test("publicPackages et packageVersions : privés, sans nom, illisibles ignorés ; hors dépôt git, aucun", () => {
  const { racine } = depot({
    "package.json": JSON.stringify({ name: "racine", private: true }),
    "a/package.json": JSON.stringify({ name: "a", version: "1.0.0" }),
    "b/c/package.json": JSON.stringify({ version: "1.0.0" }),
    "d/package.json": "{ illisible",
    "e/package.json": JSON.stringify({ name: "e" }),
  });
  const avant = process.cwd();
  try {
    process.chdir(racine);
    assert.deepEqual(publicPackages(), ["a", "e"]);
    assert.deepEqual(packageVersions(["a", "e", "absent"]), [
      { dir: "a", version: "1.0.0" },
      { dir: "e", version: null },
      { dir: "absent", version: null },
    ]);
    process.chdir(tmp());
    assert.deepEqual(publicPackages(), []);
  } finally {
    process.chdir(avant);
  }
});

test("importé, le script ne lance rien ; lancé sans commit depuis le dernier tag : rien à publier", () => {
  const { racine } = depot();
  git(racine, "tag", "v1.0.0");
  const r = lancer(racine, [], process.env.PATH);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "[create-release] rien à publier depuis v1.0.0 (aucun commit).\n");
});

test("release refusée : paquets en désaccord", () => {
  const { racine } = depot({
    "a/package.json": JSON.stringify({ name: "a", version: "1.0.0" }),
    "b/package.json": JSON.stringify({ name: "b", version: "2.0.0" }),
  });
  const r = lancer(racine, ["--dry-run"], process.env.PATH);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /dernier tag : \(aucun\)/);
  assert.match(r.stderr, /✗ release refusée : paquets en désaccord/);
});

test("--dry-run : version calculée, rien créé (avec et sans paquet)", () => {
  const sans = depot({}, ["feat: a"]);
  git(sans.racine, "tag", "v1.0.0", "HEAD");
  ecrire(sans.racine, "x.txt", "x");
  git(sans.racine, "add", "-A");
  git(sans.racine, "commit", "-q", "-m", "fix: b", "-m", "corps");
  let r = lancer(sans.racine, ["--dry-run"], process.env.PATH);
  assert.equal(r.status, 0, r.stderr);
  assert.match(
    r.stdout,
    /dernier tag : v1\.0\.0\n.*bump détecté : patch \(1 commit\(s\) analysé\(s\)\)\n.*prochaine version : v1\.0\.1 \(source : commits\)\n[\s\S]*--dry-run/,
  );
  assert.equal(git(sans.racine, "tag", "-l"), "v1.0.0");
  const avec = depot({ "a/package.json": JSON.stringify({ name: "a", version: "0.2.0" }) });
  r = lancer(avec.racine, ["--dry-run"], process.env.PATH);
  assert.match(r.stdout, /suggestion d'après les commits : patch/);
  assert.match(r.stdout, /source : package\.json \(a\)/);
  assert.match(r.stdout, /tarball\(s\) à construire et attacher à la release : a/);
});

test("release : tag poussé, tarballs construits (un échec signalé) puis attachés par gh", posix, () => {
  const { racine, origine } = depot({
    "a/package.json": JSON.stringify({ name: "a", version: "0.3.0" }),
    "b/package.json": JSON.stringify({ name: "b", version: "0.3.0" }),
  });
  const PATH = chemin({
    npm: 'case "$PWD" in */a) echo "notice"; echo "a-0.3.0.tgz" ;; *) echo "pack impossible" >&2; exit 1 ;; esac',
    gh: `echo "$@" > "${join(racine, "..", "gh-appel")}"`,
  });
  const r = lancer(racine, [], PATH);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /tag v0\.3\.0 créé et poussé/);
  assert.equal(git(origine, "tag", "-l"), "v0.3.0");
  assert.match(git(racine, "tag", "-l", "-n9", "v0.3.0"), /Release v0\.3\.0\s+- fix: a/);
  assert.match(r.stderr, /"npm pack" a échoué pour b, tarball non attaché/);
  assert.match(r.stdout, /tarball\(s\) attaché\(s\) à la release : .*a-0\.3\.0\.tgz/);
});

test("release sans paquet : gh appelé sans tarball", posix, () => {
  const { racine, origine } = depot();
  const PATH = chemin({ gh: "exit 0" });
  const r = lancer(racine, [], PATH);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(git(origine, "tag", "-l"), "v0.1.0");
  assert.doesNotMatch(r.stdout, /attaché/);
});

test("gh indisponible : le tag reste, la commande de rattrapage est donnée (avec ou sans tarball)", posix, () => {
  const sans = depot();
  let r = lancer(sans.racine, [], chemin());
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stderr, /la release GitHub a échoué/);
  assert.match(r.stderr, /rattraper à la main : gh release create v0\.1\.0 --title v0\.1\.0 --notes-file \S+recette-v0\.1\.0\.md\n/);
  const avec = depot({ "a/package.json": JSON.stringify({ name: "a", version: "1.0.0" }) });
  r = lancer(avec.racine, [], chemin({ npm: 'echo "a-1.0.0.tgz"' }));
  assert.match(r.stderr, /gh release create v1\.0\.0 .*a-1\.0\.0\.tgz --title v1\.0\.0 --notes-file /);
});

test("--dry-run en anglais : messages selon .drwil/ia-first.json", () => {
  const { racine } = depot({ ".drwil/ia-first.json": JSON.stringify({ lang: "en" }) }, ["feat: a"]);
  const r = lancer(racine, ["--dry-run"], process.env.PATH);
  assert.equal(r.status, 0, r.stderr);
  assert.match(
    r.stdout,
    /latest tag: \(none\)\n.*detected bump: minor \(1 commit\(s\) analysed\)\n.*next version: v0\.1\.0 \(source: commits\)\n[\s\S]*--dry-run: no tag nor release created/,
  );
});

const GH_PR_OK = (appel) => `echo "$@" >> "${appel}"; case "$1" in pr) echo "https://exemple.invalid/pull/3" ;; esac`;

test(
  "QUA-079 : release directe (solo) — la note « sans verdict » (changements, empreinte du tarball) est le corps de la release, sans branche ni PR",
  posix,
  () => {
    const { racine, origine } = depotCandidat();
    const appel = join(racine, "..", `gh-directe-${Date.now()}`);
    dossiers.push(appel);
    const masterAvant = git(origine, "rev-parse", "master");
    const gh = `echo "$@" >> "${appel}"; while [ $# -gt 0 ]; do [ "$1" = --notes-file ] && node -e 'require("fs").copyFileSync(process.argv[1], process.argv[2])' "$2" "${appel}.note"; shift; done`;
    dossiers.push(`${appel}.note`);
    const r = lancer(racine, [], chemin({ npm: NPM_PACK, gh }));
    assert.equal(r.status, 0, r.stderr);
    assert.equal(git(origine, "tag", "-l"), "v1.1.0");
    assert.match(readFileSync(appel, "utf8"), /^release create v1\.1\.0 .*--notes-file /);
    const note = readFileSync(`${appel}.note`, "utf8");
    assert.match(note, /^# Note de recette de v1\.1\.0\n/);
    assert.match(note, /Verdict : sans verdict — version publiée sans candidate ni verdict de recette ; à compléter par l'humain/);
    assert.match(note, /- `a-1\.1\.0\.tgz` — sha256 `[0-9a-f]{64}`/);
    assert.match(note, /## À compléter/);
    assert.match(note, /## Changements\n\n- feat: b\n$/);
    assert.doesNotMatch(note, /Candidate/);
    assert.doesNotMatch(readFileSync(appel, "utf8"), /^pr /m);
    assert.equal(git(origine, "branch", "--list", "recette/*"), "");
    assert.equal(git(racine, "status", "--porcelain"), "");
    assert.equal(git(origine, "rev-parse", "master"), masterAvant, "master distante intacte");
  },
);

test(
  "QUA-079 : --dry-run — solo montre la note et dit qu'elle sera le corps de la release ; la candidate dit qu'elle viendra par la PR",
  posix,
  () => {
    const { racine, origine } = depotCandidat();
    const r = lancer(racine, ["--dry-run"], chemin());
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /sera le corps de la release GitHub \(aucune branche ni PR\) :\n\n# Note de recette de v1\.1\.0\n/);
    assert.match(r.stdout, /sans verdict/);
    assert.match(r.stdout, /Empreintes des tarballs\n\n- calculées à la publication/);
    assert.match(r.stdout, /--dry-run : aucun tag ni release créé/);
    assert.equal(git(origine, "tag", "-l"), "");
    assert.equal(git(origine, "branch", "--list", "recette/*"), "");
    const t = lancer(racine, ["--candidate", "--dry-run"], chemin());
    assert.match(t.stdout, /proposée par une PR à la promotion, après le verdict/);
    assert.equal(git(origine, "tag", "-l"), "");
  },
);

test(
  "QUA-080 : release directe (solo) — la release GitHub en échec ne défait pas le tag ; rattrapage dit, avec la note gardée dans un fichier",
  posix,
  () => {
    const { racine, origine } = depotCandidat();
    const r = lancer(racine, [], chemin({ npm: NPM_PACK, gh: "exit 1" }));
    assert.equal(r.status, 1, r.stderr);
    assert.equal(git(origine, "tag", "-l"), "v1.1.0");
    const [, fichier] = /--notes-file (\S+)/.exec(r.stderr);
    assert.match(readFileSync(fichier, "utf8"), /^# Note de recette de v1\.1\.0\n/);
    assert.equal(git(origine, "branch", "--list", "recette/*"), "");
  },
);

test("QUA-051 : candidateTag — rc.1 d'abord, puis un de plus que la plus haute candidate de la version", () => {
  assert.equal(candidateTag("v1.1.0", []), "v1.1.0-rc.1");
  assert.equal(candidateTag("v1.1.0", ["v1.1.0-rc.1", "v1.1.0-rc.3", "v1.2.0-rc.9", "v1.1.0-rc.x"]), "v1.1.0-rc.4");
});

test("QUA-051 : une candidate n'est jamais le dernier tag définitif", () => {
  const { racine } = depot({}, ["feat: a"]);
  git(racine, "tag", "v1.0.0");
  ecrire(racine, "y.txt", "y");
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "-m", "fix: b");
  git(racine, "tag", "v1.0.1-rc.1");
  const r = lancer(racine, ["--dry-run"], process.env.PATH);
  assert.match(r.stdout, /dernier tag : v1\.0\.0\n/);
});

/** Dépôt avec un tag définitif v1.0.0 puis un paquet a@1.1.0 : la prochaine candidate est v1.1.0-rc.N. */
function depotCandidat() {
  const d = depot({}, ["feat: a"]);
  git(d.racine, "tag", "v1.0.0");
  ecrire(d.racine, "a/package.json", JSON.stringify({ name: "a", version: "1.1.0" }));
  git(d.racine, "add", "-A");
  git(d.racine, "commit", "-q", "-m", "feat: b");
  return d;
}
const NPM_PACK = 'echo "tarball" > "$4/a-1.1.0.tgz"; echo "a-1.1.0.tgz"';

test("QUA-051 : --candidate --dry-run montre la fiche de recette de la candidate sans rien publier", posix, () => {
  const { racine, origine } = depotCandidat();
  git(racine, "tag", "v1.1.0-rc.1");
  const r = lancer(racine, ["--candidate", "--dry-run"], chemin());
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /candidate : v1\.1\.0-rc\.2 \(pré-release/);
  assert.match(r.stdout, /fiche de recette de v1\.1\.0-rc\.2 :\n\n# Fiche de recette — v1\.1\.0-rc\.2/);
  assert.match(r.stdout, /du dernier tag définitif v1\.0\.0/);
  assert.match(r.stdout, /Empreinte du tarball : calculée à la création du tarball/);
  assert.match(r.stdout, /--dry-run : aucun tag ni release créé/);
  assert.equal(git(origine, "tag", "-l"), "");
});

test("QUA-051 : --candidate publie une pré-release avec tarball et fiche de recette (empreinte du tarball)", posix, () => {
  const { racine, origine } = depotCandidat();
  const appel = join(racine, "..", `gh-candidate-${Date.now()}`);
  dossiers.push(appel);
  const PATH = chemin({ npm: NPM_PACK, gh: `case "$1" in release) echo "$@" > "${appel}" ;; *) exit 1 ;; esac` });
  const r = lancer(racine, ["--candidate"], PATH);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(git(origine, "tag", "-l"), "v1.1.0-rc.1");
  const args = readFileSync(appel, "utf8").trim().split(" ");
  assert.deepEqual(args.slice(0, 3), ["release", "create", "v1.1.0-rc.1"]);
  assert.ok(args.includes("--prerelease"));
  const tgz = args.find((a) => a.endsWith("a-1.1.0.tgz"));
  const fiche = args.at(-1);
  assert.match(fiche, /recette-v1\.1\.0-rc\.1\.md$/);
  assert.ok(args.includes(fiche) && args.indexOf(fiche) < args.indexOf("--prerelease"));
  assert.match(readFileSync(fiche, "utf8"), new RegExp(`\`a-1\\.1\\.0\\.tgz\` — sha256 \`${sha256(tgz)}\``));
  assert.match(r.stdout, /pré-release v1\.1\.0-rc\.1 publiée avec sa fiche de recette/);
});

test("QUA-051 : --candidate, gh indisponible : le tag reste, la commande de rattrapage est donnée", posix, () => {
  const { racine } = depotCandidat();
  const r = lancer(racine, ["--candidate"], chemin({ npm: NPM_PACK }));
  assert.equal(r.status, 1, r.stderr);
  assert.match(
    r.stderr,
    /rattraper à la main : gh release create v1\.1\.0-rc\.1 .*a-1\.1\.0\.tgz .*recette-v1\.1\.0-rc\.1\.md --prerelease/,
  );
});

test("QUA-051 : --candidate sans paquet npm : la fiche dit qu'il n'y a pas de tarball", () => {
  const { racine } = depot({}, ["feat: a"]);
  const r = lancer(racine, ["--candidate", "--dry-run"], process.env.PATH);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /candidate : v0\.1\.0-rc\.1/);
  assert.match(r.stdout, /Empreinte du tarball : aucun paquet npm publiable : pas de tarball/);
});

test("QUA-098 release refusée tant que l'examen des documents n'est pas fait (aperçu compris)", () => {
  const { racine } = depot({ "README.md": "# Produit\n" }, ["feat: a"]);
  git(racine, "tag", "v1.0.0", "HEAD");
  ecrire(racine, "x.txt", "x");
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "-m", "fix: b");
  let r = lancer(racine, ["--dry-run"], process.env.PATH);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /✗ README\.md : inchangé depuis le dernier tag, sans raison enregistrée/);
  assert.match(r.stderr, /✗ release refusée : examen des documents non fait : v1\.0\.1/);
  ecrire(racine, "docs/release-review.md", "- v1.0.1 — `README.md` — inchangé : correctif interne\n");
  r = lancer(racine, ["--dry-run"], process.env.PATH);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /✓ README\.md : inchangé — correctif interne/);
});

function reglerMode(racine, release) {
  ecrire(racine, ".drwil/ia-first.json", JSON.stringify({ lang: "fr", release }));
}

test("QUA-199 : release.mode inconnu ou illisible — release refusée, rien publié ; absent, solo", posix, () => {
  const { racine, origine } = depotCandidat();
  reglerMode(racine, { mode: "equipe" });
  for (const args of [[], ["--dry-run"], ["--candidate"]]) {
    const r = lancer(racine, args, chemin());
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stderr, /release refusée : release\.mode vaut « equipe » .* « solo » ou « team » attendu/);
  }
  assert.equal(git(origine, "tag", "-l"), "");
  reglerMode(racine, {});
  const r = lancer(racine, ["--dry-run"], chemin());
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /mode de release : solo/);
});

test("QUA-200 : en solo, la release sans --candidate publie directement, sans candidate ni verdict", posix, () => {
  const { racine, origine } = depotCandidat();
  reglerMode(racine, { mode: "solo" });
  const appel = join(racine, "..", `gh-solo-${Date.now()}`);
  dossiers.push(appel);
  const r = lancer(racine, [], chemin({ npm: NPM_PACK, gh: GH_PR_OK(appel) }));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /mode de release : solo/);
  assert.equal(git(origine, "tag", "-l"), "v1.1.0", "tag définitif, pas de v1.1.0-rc.N");
  assert.doesNotMatch(readFileSync(appel, "utf8"), /--prerelease/);
});

test("QUA-201 : en team, la release directe est refusée (aperçu compris) et renvoie à --candidate", posix, () => {
  const { racine, origine } = depotCandidat();
  reglerMode(racine, { mode: "team" });
  for (const args of [[], ["--dry-run"]]) {
    const r = lancer(racine, args, chemin({ npm: NPM_PACK, gh: "exit 1" }));
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stderr, /release refusée : mode « team » : la release directe est refusée.*--candidate/);
  }
  assert.equal(git(origine, "tag", "-l"), "");
  const c = lancer(racine, ["--candidate", "--dry-run"], chemin());
  assert.equal(c.status, 0, c.stderr);
  assert.match(c.stdout, /mode de release : team/);
  assert.match(c.stdout, /candidate : v1\.1\.0-rc\.1/);
});

/** gh simulé (PATH réduit : ni cat ni coreutils) : la CI du commit (jobs donnés, étapes de test jouées ou sautées), puis la création de release, notée. */
function ghCi(racine, testes) {
  const jobs = join(racine, "..", `jobs-${Date.now()}.json`);
  const appel = `${jobs}.appel`;
  dossiers.push(jobs, appel);
  const etapes = (oui) => ["Run npm ci", "Run npm test"].map((name) => ({ name, conclusion: oui ? "success" : "skipped" }));
  const liste = ["ubuntu-latest", "windows-latest", "macos-latest"].map((os) => ({
    conclusion: "success",
    labels: [os],
    steps: etapes(testes.includes(os)),
  }));
  writeFileSync(jobs, JSON.stringify({ jobs: liste }));
  return {
    appel,
    gh: `case "$1" in run) echo '[{"databaseId":1}]' ;; api) node -e 'process.stdout.write(require("fs").readFileSync(process.argv[1]))' "${jobs}" ;; *) echo "$@" >> "${appel}" ;; esac`,
  };
}
const EXIGES = { mode: "solo", requiredOs: ["ubuntu-latest", "windows-latest", "macos-latest"] };

test(
  "QUA-268 : OS exigé sans CI verte — release directe et candidate refusées sans rien créer ; --dry-run le dit sans refuser",
  posix,
  () => {
    const { racine, origine } = depotCandidat();
    ecrire(racine, ".drwil/ia-first.json", JSON.stringify({ lang: "fr", ciFiles: [".github/workflows/ia-first.yml"], release: EXIGES }));
    const { appel, gh } = ghCi(racine, ["ubuntu-latest"]);
    for (const args of [[], ["--candidate"]]) {
      const r = lancer(racine, args, chemin({ npm: NPM_PACK, gh }));
      assert.equal(r.status, 1, r.stdout);
      assert.match(r.stderr, /release refusée : CI verte manquante sur le commit \w{7} pour : windows-latest, macos-latest/);
      assert.match(r.stderr, /`gh workflow run ia-first\.yml --ref master`/);
    }
    assert.equal(git(origine, "tag", "-l"), "");
    assert.equal(git(racine, "tag", "-l", "v1.1.0*"), "");
    assert.throws(() => readFileSync(appel), "gh n'a créé aucune release");
    const d = lancer(racine, ["--dry-run"], chemin({ gh }));
    assert.equal(d.status, 0, d.stderr);
    assert.match(
      d.stdout,
      /⚠ --dry-run : sans cette CI verte, la création serait refusée — CI verte manquante .*windows-latest, macos-latest/,
    );
    const sansGh = lancer(racine, [], chemin({ npm: NPM_PACK }));
    assert.equal(sansGh.status, 1);
    assert.match(sansGh.stderr, /release refusée : CI illisible sur le commit .*jamais une release devinée verte/);
    assert.equal(git(origine, "tag", "-l"), "");
  },
);

test("QUA-268 : HEAD détaché sans workflow déclaré — la commande de rattrapage vise le commit, avec un workflow générique", posix, () => {
  const { racine } = depotCandidat();
  ecrire(racine, ".drwil/ia-first.json", JSON.stringify({ lang: "fr", release: EXIGES }));
  const { gh } = ghCi(racine, ["ubuntu-latest"]);
  git(racine, "checkout", "--detach", "-q");
  const sha = git(racine, "rev-parse", "HEAD");
  const d = lancer(racine, ["--dry-run"], chemin({ gh }));
  assert.equal(d.status, 0, d.stderr);
  assert.ok(d.stdout.includes(`gh workflow run <workflow> --ref ${sha}`), d.stdout);
});

test("QUA-268 : les trois OS exigés verts — la release est créée ; réglage absent — la CI n'est pas lue", posix, () => {
  const { racine, origine } = depotCandidat();
  ecrire(racine, ".drwil/ia-first.json", JSON.stringify({ lang: "fr", ciFiles: [".github/workflows/ia-first.yml"], release: EXIGES }));
  const { appel, gh } = ghCi(racine, EXIGES.requiredOs);
  const r = lancer(racine, [], chemin({ npm: NPM_PACK, gh }));
  assert.equal(r.status, 0, r.stderr);
  assert.match(
    r.stdout,
    /✓ CI verte sur le commit \w{7} pour les OS exigés \(release\.requiredOs\) : ubuntu-latest, windows-latest, macos-latest/,
  );
  assert.equal(git(origine, "tag", "-l"), "v1.1.0");
  assert.match(readFileSync(appel, "utf8"), /^release create v1\.1\.0 /);
  const autre = depotCandidat();
  reglerMode(autre.racine, { mode: "solo" });
  const sansReglage = lancer(autre.racine, [], chemin({ npm: NPM_PACK, gh: 'case "$1" in run|api) exit 1 ;; esac' }));
  assert.equal(sansReglage.status, 0, sansReglage.stderr);
  // Les chemins temporaires aléatoires (« create-release-2XsCIS ») contiendraient « CI » par hasard : retirés d'abord.
  const sansChemins = (sansReglage.stdout + sansReglage.stderr).replace(
    new RegExp(`${tmpdir().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\S*`, "g"),
    "<tmp>",
  );
  assert.doesNotMatch(sansChemins, /CI|requiredOs/);
  assert.equal(git(autre.origine, "tag", "-l"), "v1.1.0");
});

test("QUA-268 : la recette dit l'ordre — lancer le workflow, attendre les OS verts, créer la release", () => {
  const racine = join(dirname(SCRIPT), "..");
  const recette = readFileSync(join(racine, "docs/recipes/create-a-release.md"), "utf8");
  const livree = readFileSync(join(racine, "packages/drwil/templates/common/base/docs/recipes/create-a-release.md"), "utf8");
  assert.match(
    recette,
    /1\. Run the workflow on the commit to release:\s+`gh workflow run ia-first\.yml --ref master`\.\n2\. Wait for the three OS to be green[^\n]*\n3\. Create the release/,
  );
  assert.match(
    livree,
    /gh workflow run <workflow file> --ref <branch>[\s\S]*2\. Wait for every required OS to be green[\s\S]*?\n3\. Create the release/,
  );
});

test("QUA-341 --expect : une autre version que l'annoncée, ou un tarball manquant, refuse avant tout tag", posix, () => {
  const { racine, origine } = depotCandidat();
  for (const args of [["--expect", "v1.2.0"], ["--expect"]]) {
    const r = lancer(racine, args, chemin({ npm: NPM_PACK, gh: "exit 0" }));
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stderr, /la version calculée \(v1\.1\.0\) n'est pas la version attendue/);
  }
  const r = lancer(racine, ["--expect", "v1.1.0"], chemin({ npm: "exit 1", gh: "exit 0" }));
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /un tarball manque : rien n'est publié/);
  assert.equal(git(origine, "tag", "-l"), "");
  assert.equal(git(racine, "tag", "-l"), "v1.0.0");
  const ok = lancer(racine, ["--expect", "v1.1.0"], chemin({ npm: NPM_PACK, gh: "exit 0" }));
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(git(origine, "tag", "-l"), "v1.1.0");
});

test("QUA-342 un tag non poussé est retiré en local et la commande échoue, release directe ou candidate", posix, () => {
  const { racine, origine } = depotCandidat();
  git(racine, "remote", "set-url", "--push", "origin", join(origine, "absent"));
  for (const args of [[], ["--candidate"]]) {
    const r = lancer(racine, args, chemin({ npm: NPM_PACK, gh: "exit 0" }));
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stderr, /tag v1\.1\.0(-rc\.1)? non poussé, retiré en local/);
    assert.equal(git(racine, "tag", "-l"), "v1.0.0");
  }
});

/** Le dépôt candidat, vu comme un projet GitLab ; `gh` et `npm` simulés notent chaque appel dans `appels`. */
function depotGitlab(release) {
  const d = depotCandidat();
  ecrire(d.racine, ".gitlab-ci.yml", "stages: []\n");
  reglerMode(d.racine, release);
  const appels = join(tmp(), "appels");
  const PATH = chemin({ gh: `echo gh >> "${appels}"; exit 1`, npm: `echo npm >> "${appels}"; exit 1` });
  const sansAppelNiTag = () => {
    assert.equal(existsSync(appels), false, "ni gh ni npm appelés");
    assert.equal(git(d.racine, "tag", "-l", "v1.1.0*"), "", "aucun tag local");
    assert.equal(git(d.origine, "tag", "-l"), "", "aucun tag distant");
  };
  return { ...d, appels, PATH, sansAppelNiTag };
}

test("QUA-051 : sur GitLab, --candidate est refusé avant tout tarball et tout tag, --dry-run compris", posix, () => {
  for (const mode of ["solo", "team"]) {
    const d = depotGitlab({ mode });
    for (const args of [["--candidate"], ["--candidate", "--dry-run"]]) {
      const r = lancer(d.racine, args, d.PATH);
      assert.equal(r.status, 1, r.stdout);
      assert.match(r.stderr, /release refusée : candidate, verdict et promotion sont propres à GitHub \(GitLab n'a pas de pré-release\)/);
    }
    d.sansAppelNiTag();
  }
});

test("QUA-201 : en team sur GitLab, le refus ne conseille pas --candidate et dit qu'il n'y a pas encore de chemin", posix, () => {
  const d = depotGitlab({ mode: "team" });
  for (const args of [[], ["--dry-run"]]) {
    const r = lancer(d.racine, args, d.PATH);
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stderr, /release refusée : mode « team » : pas encore de chemin sur GitLab/);
    assert.doesNotMatch(r.stderr, /--candidate/);
  }
  d.sansAppelNiTag();
});

test(
  "QUA-268 : sur GitLab avec des OS exigés, refus propre à GitLab sans lecture ni commande gh ; --dry-run le dit sans refuser",
  posix,
  () => {
    const d = depotGitlab(EXIGES);
    const r = lancer(d.racine, [], d.PATH);
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stderr, /release refusée : release\.requiredOs renseigné : aucun OS testé n'est prouvable sur la CI GitLab/);
    assert.match(r.stderr, /vider release\.requiredOs dans \.drwil\/ia-first\.json/);
    assert.doesNotMatch(r.stdout + r.stderr, /gh workflow/);
    d.sansAppelNiTag();
    const apercu = lancer(d.racine, ["--dry-run"], d.PATH);
    assert.equal(apercu.status, 0, apercu.stderr);
    assert.match(apercu.stdout, /sans cette CI verte, la création serait refusée — release\.requiredOs renseigné/);
    d.sansAppelNiTag();
  },
);

test("QUA-051 : le refus propre à GitLab suit la langue du projet, en français quand le réglage est illisible", () => {
  const racine = tmp();
  ecrire(racine, ".gitlab-ci.yml", "stages: []\n");
  assert.match(gitlabRefusal(racine, "promoteGitlab"), /la promotion est propre à GitHub/);
  ecrire(racine, ".drwil/ia-first.json", JSON.stringify({ lang: "en" }));
  assert.match(gitlabRefusal(racine, "promoteGitlab"), /the promotion is GitHub only/);
});

/** Les deux libellés du refus de GraphQL, relevés en session cloud (gh 2.89.0). */
const REFUS_GRAPHQL = [
  "HTTP 403: GitHub GraphQL is not available from Claude Code sessions; use the REST API (https://api.github.com/graphql)",
  'non-200 OK status code: 403 Forbidden body: "{\\"message\\":\\"GitHub GraphQL is not available from Claude Code sessions\\"}"',
];
/** Un `gh` factice de session cloud : GraphQL refusé (`refus`), REST accepté ; chaque appel noté dans `appels`. */
const GH_CLOUD = (refus, appels, page = `echo '{"html_url":"https://github.com/o/r"}'`) =>
  `echo "$@" >> "${appels}"; case "$1" in api) ${page} ;; *) echo '${refus}' >&2; exit 1 ;; esac`;

test(
  "QUA-341 : session cloud, GraphQL refusé sous ses deux libellés — ni tag ni release, la page GitHub préremplie est donnée",
  posix,
  () => {
    process.env.CLAUDE_CODE_REMOTE = "true";
    for (const refus of REFUS_GRAPHQL) {
      const { racine, origine } = depotCandidat();
      git(racine, "push", "-q", "origin", "master");
      const appels = join(tmp(), "appels");
      const r = lancer(racine, [], chemin({ npm: NPM_PACK, gh: GH_CLOUD(refus, appels) }));
      assert.equal(r.status, 1, r.stdout);
      assert.match(r.stderr, /✗ release refusée : GitHub refuse GraphQL à cette session/);
      assert.match(r.stderr, /https:\/\/github\.com\/o\/r\/releases\/new\?tag=v1\.1\.0&target=master&title=v1\.1\.0\n$/);
      assert.doesNotMatch(r.stderr, /par une PR|release create/);
      assert.equal(git(origine, "tag", "-l"), "");
      assert.equal(git(racine, "tag", "-l", "v1.1.0"), "");
      assert.equal(readFileSync(appels, "utf8"), "pr list --limit 1 --json number\napi repos/{owner}/{repo}\n");
    }
  },
);

test(
  "QUA-341 : session cloud, GraphQL refusé — candidate en pré-release ; commit absent de la branche principale dit ; page non lue dite",
  posix,
  () => {
    process.env.CLAUDE_CODE_REMOTE = "true";
    const { racine, origine } = depotCandidat();
    git(racine, "push", "-q", "origin", "master");
    const appels = join(tmp(), "appels");
    const gh = GH_CLOUD(REFUS_GRAPHQL[0], appels);
    const c = lancer(racine, ["--candidate"], chemin({ npm: NPM_PACK, gh }));
    assert.match(c.stderr, /--dry-run --candidate ».*\n.*tag=v1\.1\.0-rc\.1&target=master&title=v1\.1\.0-rc\.1&prerelease=1\n$/);
    ecrire(racine, "pas-encore.txt", "x");
    git(racine, "add", "-A");
    git(racine, "commit", "-q", "-m", "fix: pas encore poussé");
    const r = lancer(racine, [], chemin({ npm: NPM_PACK, gh }));
    assert.match(r.stderr, /mettre la version v1\.1\.0 sur master par une PR.*n'y est pas encore \(pas-encore\.txt\)/);
    git(racine, "update-ref", "-d", "refs/remotes/origin/master");
    const panne = GH_CLOUD(REFUS_GRAPHQL[0], appels, 'echo "error connecting to api.github.com" >&2; exit 1');
    const s = lancer(racine, [], chemin({ npm: NPM_PACK, gh: panne }));
    assert.match(s.stderr, /n'y est pas encore \(origin\/master \?\)/);
    assert.match(s.stderr, /page « Releases » du dépôt sur GitHub \(lien non lu : error connecting to api\.github\.com\)\n$/);
    for (const x of [c, r, s]) assert.equal(x.status, 1);
    assert.equal(git(origine, "tag", "-l"), "");
  },
);

test("QUA-341 : session cloud, GraphQL refusé — --dry-run reste utilisable, sans appeler gh", posix, () => {
  const { racine } = depotCandidat();
  const appels = join(tmp(), "appels");
  const PATH = chemin({ npm: NPM_PACK, gh: GH_CLOUD(REFUS_GRAPHQL[0], appels) });
  const ailleurs = lancer(racine, ["--dry-run"], PATH);
  process.env.CLAUDE_CODE_REMOTE = "true";
  const r = lancer(racine, ["--dry-run"], PATH);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, ailleurs.stdout);
  assert.equal(existsSync(appels), false);
});

test(
  "QUA-341 : hors session cloud, ou en session cloud sur une panne, une authentification ou un quota — mêmes gestes qu'avant",
  posix,
  () => {
    const essai = (cause, cloud) => {
      const { racine, origine } = depotCandidat();
      if (cloud) process.env.CLAUDE_CODE_REMOTE = "true";
      else delete process.env.CLAUDE_CODE_REMOTE;
      const appels = join(tmp(), "appels");
      const r = lancer(racine, [], chemin({ npm: NPM_PACK, gh: `echo "$1 $2" >> "${appels}"; echo '${cause}' >&2; exit 1` }));
      assert.equal(r.status, 1);
      assert.doesNotMatch(r.stderr, /refuse GraphQL/);
      assert.match(r.stderr, /rattraper à la main : gh release create v1\.1\.0/);
      assert.equal(git(origine, "tag", "-l"), "v1.1.0");
      assert.equal(readFileSync(appels, "utf8"), cloud ? "pr list\nrelease create\n" : "release create\n");
    };
    essai(REFUS_GRAPHQL[0], false);
    for (const cause of ["error connecting to api.github.com", "HTTP 401: Bad credentials", "HTTP 403: API rate limit exceeded"])
      essai(cause, true);
  },
);

/** drwil factice du projet : ses réponses à `due` et `verify` sont lues dans un fichier, hors de git. */
function drwilFactice(racine, ids, verify = "pass") {
  ecrire(racine, ".git/info/exclude", "node_modules/\n");
  const due = { exitCode: ids.length ? 1 : 0, due: ids.map((id) => ({ id, title: "lisible", manual: "relire" })), errors: [] };
  ecrire(racine, "node_modules/drwil/reponses.json", JSON.stringify({ due, verify: { status: verify, results: [] } }));
  const bin = 'const r = require("../reponses.json")[process.argv[2]]; console.log(JSON.stringify(r)); process.exitCode = 1;';
  ecrire(racine, "node_modules/drwil/bin/drwil.js", bin);
}

test(
  "QUA-371 release refusée tant qu'une attestation est due ou que verify est en échec, sans tag ; l'aperçu le dit ; acceptée ensuite",
  posix,
  () => {
    const { racine, origine } = depot();
    const PATH = chemin({ gh: "exit 0" });
    const refus = (args, motif) => {
      const r = lancer(racine, args, PATH);
      assert.equal(r.status, 1, r.stdout);
      assert.match(r.stderr, motif);
      assert.equal(git(racine, "tag", "-l") + git(origine, "tag", "-l"), "", "aucun tag, ni local ni poussé");
    };
    drwilFactice(racine, ["QUA-001"]);
    const apercu = lancer(racine, ["--dry-run"], PATH);
    assert.equal(apercu.status, 0, "comme les OS exigés (QUA-268) : dit, sans refuser");
    assert.match(apercu.stdout, /✗ en réel, la release serait refusée : 1 attestation\(s\) due\(s\)[\s\S]*QUA-001/);
    for (const args of [[], ["--expect", "v0.1.0"]])
      refus(args, /✗ release refusée : 1 attestation\(s\) due\(s\)[\s\S]*QUA-001 — lisible : relire[\s\S]*attest-poll QUA-001 --tried/);
    assert.equal(
      lancer(racine, ["--candidate", "--dry-run"], PATH).status,
      0,
      "une candidate part en recette, sa fiche liste les attestations",
    );
    drwilFactice(racine, [], "fail");
    refus([], /le verdict de `drwil verify` est FAIL/);
    assert.equal(lancer(racine, ["--dry-run"], PATH).status, 0, "l'aperçu ne joue pas verify");
    drwilFactice(racine, []);
    const r = lancer(racine, [], PATH);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(git(origine, "tag", "-l"), "v0.1.0");
  },
);

test("QUA-372 release refusée tant que l'intention d'une attestation refusée est là, même si plus rien n'est dû", posix, () => {
  const { racine, origine } = depot({ "docs/intentions/x.md": "# X\n\n**Attestation refusée** : `QUA-001`\n" });
  drwilFactice(racine, []);
  const r = lancer(racine, [], chemin({ gh: "exit 0" }));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /1 attestation\(s\) refusée\(s\)[\s\S]*QUA-001 : docs\/intentions\/x\.md/);
  assert.equal(git(origine, "tag", "-l"), "");
});
