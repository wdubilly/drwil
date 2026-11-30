import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { announcement, isReleaseDocument, prepare, proposeVersion } from "./release-gesture-plan.mjs";
import { gestureLang, gestureTexts, TEXTS } from "./release-gesture-texts.mjs";

// Voir scope-gate.test.mjs : des GIT_* hérités feraient agir les tests sur le dépôt qui les lance.
for (const nom of Object.keys(process.env)) if (nom.startsWith("GIT_")) delete process.env[nom];

const CWD = process.cwd();
let dossiers = [];
afterEach(() => {
  process.chdir(CWD);
  for (const d of dossiers) rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  dossiers = [];
});
const tmp = () => {
  const dir = mkdtempSync(join(tmpdir(), "drwil-annonce-"));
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
/** Dépôt à jour avec son origin, sans tag, avec une configuration anglaise. */
function depot(config = { lang: "en" }) {
  const racine = tmp();
  const origine = tmp();
  git(origine, "init", "-q", "--bare");
  git(racine, "init", "-q", "-b", "master");
  git(racine, "config", "user.email", "test@example.invalid");
  git(racine, "config", "user.name", "Test");
  git(racine, "remote", "add", "origin", origine);
  const regler = (c) => ecrire(racine, ".drwil/ia-first.json", JSON.stringify(c));
  regler(config);
  const publier = (message) => {
    git(racine, "add", "-A");
    git(racine, "commit", "-q", "--allow-empty", "-m", message);
    git(racine, "push", "-q", "origin", "master");
  };
  publier("feat: a");
  process.chdir(racine);
  return { racine, origine, regler, publier };
}
const cause = (racine, options) => {
  const r = prepare(racine, options);
  assert.equal(r.ok, false, JSON.stringify(r.plan));
  return r.cause;
};

test("QUA-341 la version proposée : montée d'après les commits, ou celle des paquets déjà montés ; le reste est refusé", () => {
  const T = { exists: "{0} existe : {1}", fix: "à corriger", notHigher: "{0} <= {1} {2}", disagree: "désaccord {0}", notSemver: "{0} {1}" };
  const v = (version) => [{ dir: "a", version }];
  const proposer = (latest, versions, existingTags = [latest]) => proposeVersion({ latest, bump: "minor", versions, existingTags }, T);
  assert.equal(proposer("v1.0.0", v("1.0.0")).next, "v1.1.0");
  assert.equal(proposer("v1.0.0", v("1.4.0")).next, "v1.4.0");
  assert.equal(proposer(null, v("0.1.0"), []).next, "v0.1.0");
  assert.equal(proposer("v1.0.0", []).next, "v1.1.0");
  assert.match(proposer("v1.0.0", v("1.0.0"), ["v1.0.0", "v1.1.0"]).error, /v1\.1\.0 existe/);
  assert.match(proposer("v1.0.0", v("0.9.0")).error, /v0\.9\.0 <= v1\.0\.0/);
  assert.match(proposer("v1.0.0", [...v("1.0.0"), { dir: "b", version: "2.0.0" }]).error, /désaccord/);
  assert.ok(["README.md", "docs/release-review.md", "CHANGELOG.md", "a/CHANGELOG.md"].every(isReleaseDocument));
  assert.ok(!["a/README.md", "MONCHANGELOG.md", "app.js"].some(isReleaseDocument));
});

test("QUA-341 refus avant toute annonce : mode, forge, activité, branche, origin, version à jour, arbre propre", () => {
  const { racine, regler, publier, origine } = depot();
  regler({ lang: "en", release: { mode: "equipe" } });
  assert.match(cause(racine), /release\.mode is "equipe"/);
  regler({ lang: "en", release: { mode: "team" } });
  assert.match(cause(racine), /mode "team"/);
  publier("chore: config");
  regler({ lang: "en" });
  publier("chore: config");
  // GitLab est pris en charge (QUA-347), mais aucun OS exigé n'y est prouvable : dit avant toute annonce.
  ecrire(racine, ".gitlab-ci.yml", "a: 1\n");
  regler({ lang: "en", release: { requiredOs: ["ubuntu-latest"] } });
  assert.match(cause(racine), /release\.requiredOs is set: the gesture cannot prove a tested OS on GitLab CI/);
  regler({ lang: "en" });
  rmSync(join(racine, ".gitlab-ci.yml"));
  // Le lecteur d'état est injecté : le test n'écrit aucun fichier d'état de gouvernance.
  const enPreuve = () => ({ state: { activity: "EVIDENCE" } });
  assert.match(cause(racine, { state: enPreuve }), /governance in EVIDENCE: a release is published in SCOPING/);
  git(racine, "switch", "-q", "-c", "autre");
  assert.match(cause(racine), /not the main branch \(master\)/);
  git(racine, "switch", "-q", "master");
  git(racine, "commit", "-q", "--allow-empty", "-m", "local");
  assert.match(cause(racine), /master is not up to date with origin\/master/);
  git(racine, "push", "-q", "origin", "master");
  ecrire(racine, "x.js", "x");
  assert.match(cause(racine), /outside the release documents: x\.js/);
  rmSync(join(racine, "x.js"));
  git(racine, "remote", "set-url", "origin", join(origine, "absent"));
  assert.match(cause(racine), /origin unreachable/);
  git(racine, "branch", "-m", "master", "tronc");
  assert.match(cause(racine), /main branch not found/);
});

test("QUA-341 refus sur le contenu : rien à publier, version refusée, documents non examinés, essai mal réglé", () => {
  const { racine, regler, publier } = depot();
  git(racine, "tag", "v0.1.0");
  assert.match(cause(racine), /nothing to publish since v0\.1\.0/);
  ecrire(racine, "a/package.json", JSON.stringify({ name: "a", version: "0.0.1" }));
  publier("fix: b");
  assert.match(cause(racine), /v0\.0\.1 is not higher than the latest tag v0\.1\.0/);
  rmSync(join(racine, "a"), { recursive: true });
  ecrire(racine, "README.md", "# (to describe)\n");
  publier("fix: c");
  assert.match(cause(racine), /document review not done: v0\.1\.1\n[\s\S]*skeleton text/);
  ecrire(racine, "README.md", "# a\n");
  publier("docs: d");
  for (const trial of ["  ", 3]) {
    regler({ lang: "en", release: { trial } });
    publier("chore: e");
    assert.match(cause(racine), /release\.trial must be the project's trial command/);
  }
});

test("QUA-341 un document préparé sans commit compte, entre dans le commit et change l'empreinte annoncée", () => {
  const { racine, publier } = depot();
  ecrire(racine, "README.md", "# a\n");
  publier("docs: a");
  git(racine, "tag", "v1.0.0");
  publier("fix: b");
  assert.match(cause(racine), /README\.md: unchanged since the latest tag/);
  ecrire(racine, "README.md", "# préparé\n");
  const un = prepare(racine, { date: "2026-01-01" }).plan;
  assert.deepEqual([un.version, un.docs, un.edits, un.changelog], ["v1.0.1", ["README.md"], {}, []]);
  ecrire(racine, "README.md", "# autre\n");
  assert.notEqual(prepare(racine).plan.digest, un.digest);
  const texte = announcement(un, TEXTS.en);
  assert.match(texte, /proposed version: v1\.0\.1 \(since v1\.0\.0\)[\s\S]*- fix: b[\s\S]*files of the version commit: README\.md$/);
});

test("QUA-341 la date du changelog ne change pas l'empreinte ; l'annonce sans tag ni fichier le dit", () => {
  const { racine, publier } = depot({});
  const sans = prepare(racine).plan;
  assert.match(announcement({ ...sans, requiredOs: [] }, gestureTexts(racine)), /depuis \(aucun tag\)\)[\s\S]*pas de PR[^\n]*$/);
  ecrire(racine, "CHANGELOG.md", "## Unreleased\n\n- a\n");
  publier("fix: b");
  const [a, b] = ["2026-01-01", "2026-01-02"].map((date) => prepare(racine, { date }).plan);
  assert.equal(a.digest, b.digest);
  assert.notDeepEqual(a.edits, b.edits);
  ecrire(racine, ".drwil/ia-first.json", "{ illisible");
  assert.equal(gestureLang(racine), "fr");
});
