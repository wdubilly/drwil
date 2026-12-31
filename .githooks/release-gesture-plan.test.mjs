import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { announcement, isReleaseDocument, prepare, proposeVersion, releaseBarred } from "./release-gesture-plan.mjs";
import { gestureLang, gestureTexts, TEXTS } from "./release-gesture-texts.mjs";

// Voir scope-gate.test.mjs : des GIT_* hérités feraient agir les tests sur le dépôt qui les lance.
for (const nom of Object.keys(process.env)) if (nom.startsWith("GIT_")) delete process.env[nom];
// Une session cloud pose cette variable, la CI non : chaque cas qui en dépend la pose lui-même (QUA-341).
delete process.env.CLAUDE_CODE_REMOTE;

const CWD = process.cwd();
let dossiers = [];
afterEach(() => {
  delete process.env.CLAUDE_CODE_REMOTE;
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

/** Les deux libellés du refus de GraphQL, relevés en session cloud (gh 2.89.0). */
const REFUS_GRAPHQL = [
  "HTTP 403: GitHub GraphQL is not available from Claude Code sessions; use the REST API (https://api.github.com/graphql)",
  'non-200 OK status code: 403 Forbidden body: "{\\"message\\":\\"GitHub GraphQL is not available from Claude Code sessions\\"}"',
];
const PAGE = "https://github.com/o/r/releases/new?tag=v1.1.0&target=master&title=v1.1.0";
/** Un `gh` de session cloud, GraphQL refusé (`refus`) et REST accepté, qui note ses appels ; `page` : la réponse de REST. */
function ghCloud(refus, page = { status: 0, stdout: '{"html_url":"https://github.com/o/r"}', stderr: "" }) {
  const appels = [];
  const gh = (a) => {
    appels.push(a.join(" "));
    return a[0] === "api" ? page : { status: 1, stdout: "", stderr: refus };
  };
  return { gh, appels };
}
/** Un projet publié en v1.0.0, avec un commit à publier ; `paquet` : une version à commiter avant le tag. */
function aPublier({ paquet = true, lang = "fr" } = {}) {
  const d = depot({ lang });
  if (paquet) {
    ecrire(d.racine, "package.json", JSON.stringify({ name: "a", version: "1.0.0" }));
    ecrire(d.racine, "CHANGELOG.md", "# Journal\n\n## Unreleased\n\n- une nouveauté\n");
  }
  d.publier("chore: base");
  git(d.racine, "tag", "v1.0.0");
  d.publier("feat: une nouveauté");
  return d;
}

test("QUA-341 session cloud : GraphQL refusé, sous ses deux libellés — l'annonce est refusée, l'humain a ses étapes puis la page", () => {
  const { racine, origine } = aPublier();
  const vu = () => [
    git(racine, "rev-parse", "HEAD"),
    git(racine, "branch"),
    git(racine, "status", "--porcelain"),
    git(origine, "show-ref"),
  ];
  const avant = vu();
  process.env.CLAUDE_CODE_REMOTE = "true";
  for (const refus of REFUS_GRAPHQL) {
    const { gh, appels } = ghCloud(refus);
    const dit = cause(racine, { gh });
    assert.match(dit, /^GitHub refuse GraphQL à cette session.*ni pousser le tag v1\.1\.0 ni créer sa release/);
    assert.match(dit, /\n- mettre la version v1\.1\.0 sur master par une PR.*n'y est pas encore \(package\.json, CHANGELOG\.md\)/);
    assert.match(dit, /\n- sur master à jour, sa CI verte, lancer « node \.githooks\/create-release\.mjs --dry-run »/);
    assert.ok(dit.endsWith(`\n- alors seulement, publier depuis ${PAGE}`), dit);
    assert.ok(dit.indexOf("par une PR") < dit.indexOf("--dry-run"), dit);
    assert.deepEqual(appels, ["pr list --limit 1 --json number", "api repos/{owner}/{repo}"], "deux lectures, aucune écriture");
  }
  assert.deepEqual(vu(), avant);
});

test("QUA-341 session cloud : sans commit de version, pas de PR à faire ; la page non lue est dite ; en anglais aussi", () => {
  const { racine } = aPublier({ paquet: false, lang: "en" });
  process.env.CLAUDE_CODE_REMOTE = "true";
  const dit = cause(racine, { gh: ghCloud(REFUS_GRAPHQL[0]).gh });
  assert.match(dit, /^GitHub refuses GraphQL to this session/);
  assert.doesNotMatch(dit, /pull request/);
  assert.ok(dit.endsWith(PAGE), dit);
  const panne = { status: 1, stdout: "", stderr: "error connecting to api.github.com" };
  assert.match(
    cause(racine, { gh: ghCloud(REFUS_GRAPHQL[0], panne).gh }),
    /"Releases" page .*\(link not read: error connecting to api\.github\.com\)$/,
  );
  // Ni main ni master : la page vise la branche courante.
  git(racine, "branch", "-m", "master", "tronc");
  assert.match(releaseBarred("v1.1.0", { gh: ghCloud(REFUS_GRAPHQL[0]).gh }), /releases\/new\?tag=v1\.1\.0&target=tronc&title=v1\.1\.0$/);
});

test("QUA-341 hors session cloud, sur GitLab ou déjà refusée pour une autre cause : l'annonce n'appelle pas gh", () => {
  const { racine, publier } = aPublier();
  const gh = () => assert.fail("gh appelé");
  for (const valeur of [undefined, "false", ""]) {
    if (valeur !== undefined) process.env.CLAUDE_CODE_REMOTE = valeur;
    assert.equal(prepare(racine, { gh }).plan.version, "v1.1.0");
  }
  process.env.CLAUDE_CODE_REMOTE = "true";
  ecrire(racine, "x.js", "x");
  assert.match(cause(racine, { gh }), /x\.js/);
  rmSync(join(racine, "x.js"));
  ecrire(racine, ".gitlab-ci.yml", "a: 1\n");
  publier("chore: gitlab");
  assert.equal(prepare(racine, { gh }).plan.forge, "gitlab");
});

test("QUA-341 session cloud : réseau, authentification, quota ou délai ne sont pas dits « GraphQL refusé », l'annonce est la même", () => {
  const { racine } = aPublier();
  const attendu = prepare(racine).plan;
  process.env.CLAUDE_CODE_REMOTE = "true";
  for (const r of [
    { status: 1, stdout: "", stderr: "error connecting to api.github.com" },
    { status: 1, stdout: "", stderr: "HTTP 401: Bad credentials (https://api.github.com/graphql)" },
    { status: 1, stdout: "", stderr: "HTTP 403: API rate limit exceeded (https://api.github.com/graphql)" },
    { status: null, stdout: "", stderr: "gh : délai de 60 s dépassé (time limit reached)" },
    { status: 0, stdout: "[]", stderr: "" },
  ])
    assert.deepEqual(prepare(racine, { gh: () => r }).plan, attendu, r.stderr);
});

/** drwil factice du projet : ses réponses à `due` et `verify` sont lues dans un fichier, hors de git. */
function drwilFactice(racine, ids, verify = "pass") {
  ecrire(racine, ".git/info/exclude", "node_modules/\n");
  const due = { exitCode: ids.length ? 1 : 0, due: ids.map((id) => ({ id, title: "lisible", manual: "relire" })), errors: [] };
  ecrire(racine, "node_modules/drwil/reponses.json", JSON.stringify({ due, verify: { status: verify, results: [] } }));
  const bin = 'const r = require("../reponses.json")[process.argv[2]]; console.log(JSON.stringify(r)); process.exitCode = 1;';
  ecrire(racine, "node_modules/drwil/bin/drwil.js", bin);
}

test("QUA-371 le geste de release refuse avant tout sondage de release tant qu'une attestation est due ; l'attestation donnée part dans le commit de version", () => {
  const { racine } = depot();
  drwilFactice(racine, ["QUA-001", "QUA-002"]);
  assert.match(cause(racine), /^2 attestation\(s\) due before the release:[\s\S]*npx drwil attest-poll QUA-001 QUA-002 --tried/);
  drwilFactice(racine, []);
  const attestation = ".drwil/evidence/attestations/QUA-001-essai.json";
  ecrire(racine, attestation, "{}");
  const r = prepare(racine);
  assert.ok(r.ok, r.cause);
  assert.deepEqual(r.plan.docs, [attestation]);
  assert.ok(!isReleaseDocument(".drwil/evidence/attestations/x.js"));
});
