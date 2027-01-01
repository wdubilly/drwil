// QUA-371, QUA-372, QUA-373 : les attestations dues barrent la release, en local et en CI. QUA-382 : la CI les liste. Le `drwil` du projet d'essai est
// factice (réponses de `due` et de `verify` lues dans un fichier) ; le vrai est éprouvé par attestations-dues.test.mjs.
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parse } from "yaml";
import { dueBarrier, openRefusal, refusedAtPoll, refusedAttestations } from "./release-attestations.mjs";

// Voir scope-gate.test.mjs : des GIT_* hérités feraient agir les tests sur le dépôt qui les lance.
for (const nom of Object.keys(process.env)) if (/^(GIT_|GITHUB_|CI)/.test(nom)) delete process.env[nom];

const SCRIPT = fileURLToPath(new URL("./release-attestations.mjs", import.meta.url));
const RACINE = join(dirname(SCRIPT), "..");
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
const du = (...ids) => ({
  exitCode: ids.length ? 1 : 0,
  due: ids.map((id) => ({ id, title: `titre ${id}`, manual: "relire" })),
  errors: [],
});
const REGISTRE = `# Contrats

## QUA-001 — humain
**Règle** : r.
**Manuel** : relire

## QUA-002 — automatique
**Règle** : r.
**Contrôle** : \`ok\`

## QUA-003 — retiré
**Retiré** : 2026-12-01 — remplacé

| ID | Règle |
|---|---|
| SEC-006 | historique |
`;
/** Projet d'essai ; `repond(due, verify)` règle ce que son drwil factice répond (texte brut ou objet). */
function projet({ lang = "fr", release, drwil = true, registre = true, dirs } = {}) {
  const racine = mkdtempSync(join(tmpdir(), "drwil-dues-"));
  dossiers.push(racine);
  ecrire(racine, ".drwil/ia-first.json", JSON.stringify({ lang, release, dirs }));
  if (registre) ecrire(racine, dirs?.contracts ?? "docs/contracts.md", REGISTRE);
  ecrire(racine, ".gitignore", "node_modules/\n");
  const repond = (due, verify = { status: "pass", results: [] }) =>
    ecrire(racine, "node_modules/drwil/reponses.json", JSON.stringify({ due, verify }));
  if (drwil) {
    ecrire(
      racine,
      "node_modules/drwil/bin/drwil.js",
      `const r = JSON.parse(require("fs").readFileSync(__dirname + "/../reponses.json", "utf8"))[process.argv[2]];
process.stdout.write(typeof r === "string" ? r : JSON.stringify(r));
process.exitCode = r.exitCode ?? 1;`,
    );
    repond(du());
  }
  return { racine, repond };
}

test("QUA-371 : la release est barrée tant qu'une attestation est due ; le refus nomme les contrats et propose des sondages de quatre au plus", () => {
  const { racine, repond } = projet();
  assert.equal(dueBarrier(racine), null);
  repond(du("QUA-001", "QUA-004", "QUA-005", "QUA-006", "QUA-007"));
  const cause = dueBarrier(racine);
  assert.match(cause, /^5 attestation\(s\) due\(s\) avant la release/);
  assert.match(cause, /- QUA-001 — titre QUA-001 : relire\n/);
  assert.match(cause, /npx drwil attest-poll QUA-001 QUA-004 QUA-005 QUA-006 --tried "<essai>"\n\s+npx drwil attest-poll QUA-007 --tried/);
  assert.match(cause, /seul l'humain atteste/);
  assert.match(cause, /--tool/);
  assert.match(cause, /release-attestations\.mjs refused <ID> --fact/);
  // Un contrat historique n'a pas de champ Manuel.
  repond({ ...du("SEC-006"), due: [{ id: "SEC-006", title: "historique", manual: null }] });
  assert.match(dueBarrier(racine), /- SEC-006 — historique\n/);
});

test("QUA-371 : une liste impossible à établir barre comme une attestation due, avec sa cause ; jamais « rien n'est dû »", () => {
  const { racine, repond } = projet();
  repond({ exitCode: 2, due: [], errors: ["registre invalide"] });
  assert.match(dueBarrier(racine), /liste des attestations dues non établie : registre invalide/);
  for (const muette of [
    "",
    "null",
    { exitCode: 0 },
    { exitCode: 0, due: [{ id: "QUA-001" }] },
    { exitCode: 1, due: [] },
    { exitCode: 2 },
  ]) {
    repond(muette);
    assert.match(dueBarrier(racine), /non établie : .*`npx drwil due`/, JSON.stringify(muette));
  }
  assert.match(dueBarrier(projet({ drwil: false }).racine), /non établie : drwil n'est pas installé/);
  assert.equal(dueBarrier(projet({ drwil: false, registre: false }).racine), null, "ni registre ni drwil : aucun contrat à attester");
  assert.match(dueBarrier(projet({ drwil: false, dirs: { contracts: "regles.md" } }).racine), /non établie/, "registre déplacé");
  assert.match(dueBarrier(projet({ drwil: false, lang: "en" }).racine), /list of due attestations not established: drwil is not installed/);
});

test("QUA-371 : rien n'est dû, le verdict de drwil verify est encore exigé : FAIL, ERROR ou illisible barre, la seule règle de la branche principale non", () => {
  const { racine, repond } = projet();
  const juger = (verify) => {
    repond(du(), verify);
    return dueBarrier(racine, { verdict: true });
  };
  const k = (id, status, check = "ok") => ({ id, title: id, status, checks: [{ id: check, status }] });
  assert.equal(juger({ status: "pass", results: [] }), null);
  // Rien n'étant dû, un verdict MANUAL dit une preuve absente que `drwil due` ne voit pas : contrôle non applicable, critère sans preuve.
  const absent = (id, check, reste = {}) => ({ ...k(id, "manual", check), checks: [{ id: check, status: "not-applicable" }], ...reste });
  assert.match(
    juger({ status: "manual", results: [absent("QUA-002", "tests"), k("QUA-009", "pass")] }),
    /drwil verify.* MANUAL \(QUA-002\)/,
  );
  assert.match(juger({ status: "manual", results: [], criteria: [{ text: "x", status: "no-proof" }] }), /drwil verify.* MANUAL :/);
  // La règle de la branche principale, non applicable en CI, ne compte pas ; à côté d'un vrai manque ou d'une part humaine, il reste.
  const branche = absent("QUA-017", "main-branch");
  assert.equal(juger({ status: "manual", results: [branche, absent("QUA-008", "tests", { severity: "warning" })] }), null);
  assert.match(juger({ status: "manual", results: [branche, absent("QUA-002", "tests")] }), /MANUAL \(QUA-002\)/);
  assert.match(juger({ status: "manual", results: [{ ...branche, checks: [] }] }), /MANUAL \(QUA-017\)/, "aucun contrôle");
  assert.match(juger({ status: "manual", results: [{ ...branche, manual: "relire" }] }), /MANUAL \(QUA-017\)/);
  assert.match(juger({ status: "manual", results: [branche], criteria: [{ text: "x", status: "no-proof" }] }), /MANUAL :/);
  assert.match(juger({ status: "fail", results: [k("QUA-002", "fail"), k("QUA-009", "pass")] }), /drwil verify.* FAIL \(QUA-002\)/);
  assert.match(juger({ status: "error", results: [] }), /drwil verify.* ERROR/);
  assert.match(juger({ status: "error" }), /drwil verify.* ERROR :/, "projet illisible : aucun résultat");
  assert.match(juger(""), /verdict de `drwil verify` illisible/);
  assert.equal(juger({ status: "fail", results: [k("QUA-017", "fail", "main-branch")] }), null);
  repond(du(), { status: "fail", results: [k("QUA-002", "fail")] });
  assert.equal(dueBarrier(racine), null, "le verdict n'est lu que sur demande");
});

test("QUA-372 : une attestation refusée ouvre une intention qui barre la release, même une fois le contrat attesté, jusqu'à son retrait", () => {
  const { racine, repond } = projet();
  const fait = openRefusal(racine, "QUA-001", "  illisible\n sur mobile ", { now: new Date("2026-12-30T10:00:00Z") });
  assert.equal(fait.code, 0, fait.message);
  const fichier = "docs/intentions/attestation-refusee-qua-001.md";
  assert.match(fait.message, new RegExp(fichier));
  const texte = readFileSync(join(racine, fichier), "utf8");
  assert.match(texte, /^\*\*Statut\*\* : ouverte le 2026-12-30/m);
  assert.match(texte, /^\*\*Attestation refusée\*\* : `QUA-001`/m);
  assert.match(texte, /illisible sur mobile/);
  for (const titre of ["Besoin", "Existant", "Questions à trancher"]) assert.match(texte, new RegExp(`^## ${titre}`, "m"));
  assert.deepEqual(refusedAttestations(racine), [{ id: "QUA-001", file: fichier }]);
  assert.match(dueBarrier(racine), /1 attestation\(s\) refusée\(s\).*\n\s+- QUA-001 : docs\/intentions\/attestation-refusee-qua-001\.md/);
  // Encore dû : nommé, mais pas reproposé au sondage avant sa correction.
  repond(du("QUA-001", "QUA-004"));
  assert.match(dueBarrier(racine), /- QUA-001 — titre[\s\S]*attest-poll QUA-004 --tried/);
  repond(du("QUA-001"));
  assert.doesNotMatch(dueBarrier(racine), /attest-poll/);
  // Un second refus n'écrase pas l'intention.
  const encore = openRefusal(racine, "QUA-001", "autre");
  assert.equal(encore.code, 0);
  assert.match(encore.message, /déjà ouverte/);
  assert.equal(readFileSync(join(racine, fichier), "utf8"), texte);
  repond(du());
  rmSync(join(racine, fichier));
  assert.equal(dueBarrier(racine), null);
  assert.match(dueBarrier(projet({ drwil: false, registre: false }).racine) ?? "rien", /rien/);
});

test("QUA-372 : le refus lu par le hook du sondage ouvre une intention par contrat, sans raison inventée ; un contrat sans part humaine, aucune", () => {
  const { racine } = projet();
  const dits = refusedAtPoll(racine, ["QUA-001", "QUA-002", "SEC-006"]);
  assert.match(dits[0], /intention ouverte : docs\/intentions\/attestation-refusee-qua-001\.md/);
  assert.match(dits[1], /QUA-002 : aucun contrat à preuve humaine/);
  assert.deepEqual(
    refusedAttestations(racine).map((r) => r.id),
    ["QUA-001", "SEC-006"],
  );
  const texte = readFileSync(join(racine, "docs/intentions/attestation-refusee-qua-001.md"), "utf8");
  assert.match(texte, /Sa raison : refus donné au sondage, qui n'en demande pas la raison : la demander à l'humain/);
});

test("QUA-372 : contrat inconnu, automatique ou retiré, raison absente ou commande mal formée : rien n'est écrit ; en anglais aussi", () => {
  const { racine } = projet();
  const lancer = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: racine, encoding: "utf8" });
  for (const id of ["QUA-002", "QUA-003", "QUA-999", "../x"]) {
    const r = lancer("refused", id, "--fact", "non");
    assert.equal(r.status, 1, id);
    assert.match(r.stderr, /aucun contrat à preuve humaine/);
  }
  for (const args of [[], ["refused"], ["refused", "QUA-001"], ["refused", "QUA-001", "--fact", " "], ["refused", "QUA-001", "non", "x"]]) {
    const r = lancer(...args);
    assert.equal(r.status, 2, args.join(" "));
    assert.match(r.stderr, /utilisation/);
  }
  assert.ok(!existsSync(join(racine, "docs/intentions")));
  assert.equal(openRefusal(projet({ registre: false }).racine, "QUA-001", "non").code, 1);
  assert.equal(lancer("refused", "SEC-006", "--fact", "non").status, 0, "un contrat historique se juge à la main");

  const en = projet({ lang: "en" });
  assert.equal(openRefusal(en.racine, "QUA-001", "unreadable").code, 0);
  const texte = readFileSync(join(en.racine, "docs/intentions/refused-attestation-qua-001.md"), "utf8");
  assert.match(texte, /^\*\*Refused attestation\*\*: `QUA-001`/m);
  assert.match(dueBarrier(en.racine), /1 refused attestation\(s\)/);
});

/** Dépôt cloné, branche de travail coupée de `main` ; `ci(env)` joue l'étape de CI dans ce clone. */
function depotCi(options = {}) {
  const p = projet({ release: { attestationsInCi: true }, ...options });
  const { racine } = p;
  ecrire(racine, "a/package.json", JSON.stringify({ name: "a", version: "1.0.0" }));
  git(racine, "init", "-q", "-b", "main");
  git(racine, "config", "user.email", "test@example.invalid");
  git(racine, "config", "user.name", "Test");
  const commit = () => {
    git(racine, "add", "-A");
    git(racine, "commit", "-q", "--allow-empty", "-m", "x");
  };
  commit();
  git(racine, "update-ref", "refs/remotes/origin/main", "HEAD");
  git(racine, "switch", "-q", "-c", "travail");
  const monter = (version = "1.1.0") => {
    ecrire(racine, "a/package.json", JSON.stringify({ name: "a", version }));
    commit();
  };
  const ci = (env) => {
    const r = spawnSync(process.execPath, [SCRIPT, "ci"], { cwd: racine, encoding: "utf8", env: { ...process.env, ...env } });
    return { status: r.status, sortie: r.stdout + r.stderr };
  };
  p.repond(du("QUA-001"));
  return { ...p, commit, monter, ci };
}
const PR = { GITHUB_REF: "refs/pull/3/merge", GITHUB_BASE_REF: "main", GITHUB_HEAD_REF: "travail" };
const BRANCHE = { CI_COMMIT_BRANCH: "travail", CI_DEFAULT_BRANCH: "main" };

test("QUA-373 : la CI refuse une PR de version ou un tag de version tant qu'une attestation est due, sur GitHub et GitLab ; elle passe une fois rien dû", () => {
  const p = depotCi();
  p.monter();
  const cas = {
    PR,
    BRANCHE,
    tagGithub: { GITHUB_REF: "refs/tags/v1.1.0" },
    tagGitlab: { CI_COMMIT_TAG: "v1.1.0", CI_DEFAULT_BRANCH: "main" },
  };
  for (const [nom, env] of Object.entries(cas)) {
    p.repond(du("QUA-001"));
    const refus = p.ci(env);
    assert.equal(refus.status, 1, `${nom} : ${refus.sortie}`);
    assert.match(refus.sortie, /QUA-001 — titre QUA-001/, nom);
    assert.equal(/déjà étiquetée/.test(refus.sortie), nom.startsWith("tag"), nom);
    p.repond({ exitCode: 2, due: [], errors: ["illisible"] });
    assert.equal(p.ci(env).status, 1, `${nom} : liste non établie`);
    p.repond(du());
    const passe = p.ci(env);
    assert.equal(passe.status, 0, passe.sortie);
    assert.match(passe.sortie, /aucune attestation due/, nom);
  }
  // Une branche de release sans paquet monté est une PR de version.
  const sansPaquet = depotCi();
  sansPaquet.commit();
  assert.equal(sansPaquet.ci({ ...PR, GITHUB_HEAD_REF: "release/v1.1.0" }).status, 1);
});

test("QUA-373 : PR ordinaire, branche principale, tag d'une candidate ou d'autre chose : jamais refusés, attestation due ou non", () => {
  const p = depotCi();
  ecrire(p.racine, "b/package.json", JSON.stringify({ name: "b", version: "0.1.0" }));
  p.commit();
  for (const env of [
    PR,
    BRANCHE,
    { GITHUB_REF: "refs/heads/main" },
    { CI_COMMIT_BRANCH: "main", CI_DEFAULT_BRANCH: "main" },
    { GITHUB_REF: "refs/tags/v1.1.0-rc.1" },
    { CI_COMMIT_TAG: "essai", CI_DEFAULT_BRANCH: "main" },
    {},
  ]) {
    const r = p.ci(env);
    assert.equal(r.status, 0, `${JSON.stringify(env)} : ${r.sortie}`);
    assert.match(r.sortie, /ni PR de version ni tag de version/);
  }
  // Retard sur la branche principale : sa version y a monté, pas dans la branche.
  p.monter("2.0.0");
  git(p.racine, "update-ref", "refs/remotes/origin/main", "HEAD");
  git(p.racine, "switch", "-q", "-c", "ancienne", "HEAD~1");
  assert.equal(p.ci(BRANCHE).status, 0);
});

test("QUA-373 : sans le réglage, rien ne change pour le projet ; la PR qui l'éteint reste jugée ; mode team laissé à la recette ; base illisible : échec dit", () => {
  const sans = depotCi({ release: undefined });
  sans.monter();
  const r = sans.ci(PR);
  assert.equal(r.status, 0);
  assert.match(r.sortie, /release\.attestationsInCi/);
  const eteint = depotCi();
  ecrire(eteint.racine, ".drwil/ia-first.json", JSON.stringify({ lang: "fr", release: { attestationsInCi: false } }));
  eteint.monter();
  assert.equal(eteint.ci(PR).status, 1);
  const equipe = depotCi({ release: { mode: "team", attestationsInCi: true } });
  equipe.monter();
  const t = equipe.ci(PR);
  assert.equal(t.status, 0);
  assert.match(t.sortie, /mode « team »/);
  // La PR qui passe au mode « team », ou qui en sort, est jugée : le mode exempté est celui des deux côtés.
  for (const [avant, apres] of [
    ["solo", "team"],
    ["team", "solo"],
  ]) {
    const change = depotCi({ release: { mode: avant, attestationsInCi: true } });
    ecrire(change.racine, ".drwil/ia-first.json", JSON.stringify({ lang: "fr", release: { mode: apres, attestationsInCi: true } }));
    change.monter();
    assert.equal(change.ci(PR).status, 1, `${avant} vers ${apres}`);
    assert.equal(change.ci(BRANCHE).status, 1, `${avant} vers ${apres}, GitLab`);
  }
  assert.match(equipe.ci({ ...PR, GITHUB_BASE_REF: "absente" }).sortie, /origin\/absente/, "mode de la branche principale illisible");
  assert.match(equipe.ci({ GITHUB_REF: "refs/tags/v1.1.0" }).sortie, /mode « team »/, "un tag n'a pas de base");
  const perdu = depotCi();
  const b = perdu.ci({ ...PR, GITHUB_BASE_REF: "absente" });
  assert.equal(b.status, 1);
  assert.match(b.sortie, /origin\/absente/);
});

test("QUA-373 : les trois CI jouent l'étape après les contrôles, dans le job exigé ; les CI livrées l'ignorent si le module n'est pas installé", () => {
  const lire = (f) => parse(readFileSync(join(RACINE, f), "utf8"));
  const COMMANDE = "node .githooks/release-attestations.mjs ci";
  for (const f of [".github/workflows/ia-first.yml", "packages/drwil/templates/common/ci/github/.github/workflows/ia-first.yml"]) {
    const etapes = lire(f).jobs.checks.steps;
    const i = etapes.findIndex((e) => e.run?.includes(COMMANDE));
    assert.ok(i > etapes.findIndex((e) => /run-checks\.mjs --aggregate-shards/.test(e.run ?? "")), f);
    assert.ok(i < etapes.findIndex((e) => /git rev-parse 'HEAD\^\{tree\}' >/.test(e.run ?? "")), `${f} : avant l'arbre dit prouvé`);
    assert.equal(etapes[i]["continue-on-error"], undefined);
    if (f.startsWith("packages")) assert.match(etapes[i].if, /hashFiles\('\.githooks\/release-attestations\.mjs'\) != ''/);
    else assert.equal(etapes[i].if, "github.event_name == 'pull_request' || startsWith(github.ref, 'refs/tags/')");
  }
  const { script } = lire("packages/drwil/templates/common/ci/gitlab/.gitlab-ci.yml").checks;
  const i = script.findIndex((l) => l.includes(COMMANDE));
  assert.equal(script[i], `[ ! -f .githooks/release-attestations.mjs ] || ${COMMANDE}`);
  assert.ok(i > script.findIndex((l) => l.includes("base-checks.mjs")) && i < script.findIndex((l) => l.includes("proven-tree.txt")));
  assert.equal(
    JSON.parse(readFileSync(join(RACINE, ".drwil/ia-first.json"), "utf8")).release.attestationsInCi,
    true,
    "exigé dans ce dépôt",
  );
});

const ATTESTATIONS = ".drwil/evidence/attestations";
const LISTE = "node .githooks/release-attestations.mjs list";
function deposer(p, contract, jour, note = `essai du ${jour}`) {
  const texte = JSON.stringify({ contract, attestedAt: `${jour}T10:00:00.000Z`, note });
  ecrire(p.racine, `${ATTESTATIONS}/${contract}-${jour}T10-00-00-000Z.json`, texte);
}
const lister = (cwd, env) => spawnSync(process.execPath, [SCRIPT, "list"], { cwd, encoding: "utf8", env: { ...process.env, ...env } });

/** Une version étiquetée v1.0.0 avec deux attestations, puis la branche qui monte à 1.1.0 ; `liste(env)` joue l'étape. */
function depotListe(options) {
  const p = depotCi(options);
  deposer(p, "QUA-001", "2026-01-01");
  deposer(p, "SEC-006", "2026-01-02");
  p.commit();
  git(p.racine, "tag", "v1.0.0");
  git(p.racine, "update-ref", "refs/remotes/origin/main", "HEAD");
  p.monter();
  const resume = join(p.racine, "resume.md");
  const liste = (env) => {
    rmSync(resume, { force: true });
    const r = lister(p.racine, { GITHUB_STEP_SUMMARY: resume, ...env });
    return { status: r.status, sortie: r.stdout + r.stderr, resume: existsSync(resume) ? readFileSync(resume, "utf8") : null };
  };
  return { ...p, liste };
}

test("QUA-382 : la CI d'une version liste les attestations données, renouvelées ou retirées depuis le dernier tag, en clair, sur GitHub et GitLab", () => {
  const p = depotListe();
  ecrire(p.racine, "docs/contracts.md", `${REGISTRE}\n## QUA-004 — neuf\n**Règle** : r.\n**Manuel** : lire l'écran\n`);
  deposer(p, "QUA-004", "2026-02-03", "lu\n::error:: sur <!-- mobile");
  deposer(p, "QUA-001", "2026-02-02");
  rmSync(join(p.racine, `${ATTESTATIONS}/SEC-006-2026-01-02T10-00-00-000Z.json`));
  p.commit();
  const gitlab = { GITHUB_STEP_SUMMARY: "" };
  for (const [nom, env, version] of [
    ["PR", PR, "travail"],
    ["branche GitLab", { ...BRANCHE, ...gitlab }, "travail"],
    ["tag GitLab", { CI_COMMIT_TAG: "v1.1.0", CI_DEFAULT_BRANCH: "main", ...gitlab }, "v1.1.0"],
  ]) {
    const { status, sortie, resume } = p.liste(env);
    assert.equal(status, 0, sortie);
    assert.ok(sortie.startsWith(`## Attestations humaines de ${version}, depuis v1.0.0\n`), `${nom} : ${sortie}`);
    for (const partie of [
      "### Données (1)\n\n- QUA-004 — neuf, le 2026-02-03\n  - à juger : lire l'écran\n  - essayé : lu ::error:: sur <!-- mobile\n",
      "### Renouvelées (1)\n\n- QUA-001 — humain, le 2026-02-02\n  - à juger : relire\n  - essayé : essai du 2026-02-02\n",
      "### Retirées (1)\n\n- SEC-006 — ",
      "Affichage seul",
    ])
      assert.ok(sortie.includes(partie), `${nom} : ${partie}\n${sortie}`);
    assert.doesNotMatch(sortie, /Réécrites|2026-01-01/);
    if (nom === "PR") assert.match(resume, /sur &lt;!-- mobile/, "le résumé neutralise le HTML");
    else assert.equal(resume, null, "pas de résumé sur GitLab : la sortie du job");
  }
  // Le tag que ce run publie n'est pas son propre point de comparaison ; une candidate non plus.
  git(p.racine, "tag", "v1.1.0-rc.1");
  git(p.racine, "tag", "v1.1.0");
  assert.match(p.liste({ GITHUB_REF: "refs/tags/v1.1.0" }).sortie, /de v1\.1\.0, depuis v1\.0\.0/);
});

test("QUA-382 : fichier réécrit sous le même nom, illisible, sans essai noté ou d'un contrat disparu : listé et dit, jamais omis ; en anglais aussi", () => {
  const p = depotListe({ lang: "en", dirs: { contracts: "regles.md" } });
  deposer(p, "QUA-001", "2026-01-01", "réécrit");
  ecrire(p.racine, `${ATTESTATIONS}/QUA-005-2026-02-01T10-00-00-000Z.json`, "pas du json");
  ecrire(p.racine, `${ATTESTATIONS}/libre.json`, "{}");
  deposer(p, "QUA-999", "2026-02-04", "");
  deposer(p, "QUA-999", "2026-02-05", "");
  // Le registre de la version précédente nomme encore un contrat retiré depuis.
  rmSync(join(p.racine, "regles.md"));
  p.commit();
  const { sortie } = p.liste(PR);
  assert.match(sortie, /### Rewritten under the same name \(1\)\n\n- QUA-001 — humain, on 2026-01-01\n.*relire\n.*tried: réécrit\n/);
  assert.match(sortie, /- QUA-005 — .+, on 2026-02-01\n.*\n {2}- tried: unreadable file\n/);
  assert.match(
    sortie,
    /- QUA-999 — contract absent from the registry, on 2026-02-04\n.*not said by the registry\n {2}- tried: nothing noted\n/,
  );
  assert.match(sortie, /### Renewed \(1\)\n\n- QUA-999 .*2026-02-05/);
  assert.match(sortie, /- libre — .*, on \?\n/);
});

test("QUA-382 : une liste impossible à établir le dit avec sa cause, jamais « aucune », et ne refuse rien", () => {
  const p = depotListe();
  git(p.racine, "tag", "-d", "v1.0.0");
  const impossible = (env, cause) => {
    const r = p.liste(env);
    assert.equal(r.status, 0, r.sortie);
    assert.match(r.sortie, cause);
    assert.match(r.sortie, /non établie/);
    assert.doesNotMatch(r.sortie, /aucune attestation/i);
    assert.match(r.resume, /non établie/, "dit aussi dans le résumé");
  };
  impossible(PR, /ls-remote/);
  impossible({ ...PR, GITHUB_BASE_REF: "absente" }, /origin\/absente/);
  // Une forge qui a des versions que ce clone n'a pas, puis une vraie première version.
  const origine = mkdtempSync(join(tmpdir(), "drwil-origine-"));
  dossiers.push(origine);
  git(origine, "init", "-q", "--bare");
  git(p.racine, "remote", "add", "origin", origine);
  git(p.racine, "push", "-q", "origin", "HEAD:refs/tags/v0.9.0", "HEAD:refs/heads/travail");
  impossible(PR, /v0\.9\.0/);
  git(p.racine, "push", "-q", "origin", ":refs/tags/v0.9.0");
  assert.match(p.liste(PR).sortie, /première version[\s\S]*### Données \(2\)/);
  git(origine, "clone", "-q", "--depth", "1", "--branch", "travail", pathToFileURL(origine).href, "court");
  const court = lister(join(origine, "court"), { GITHUB_REF: "refs/tags/v1.1.0", GITHUB_STEP_SUMMARY: "" });
  assert.equal(court.status, 0);
  assert.match(court.stdout, /non établie : .*historique/);
});

test("QUA-382 : sans changement, la liste dit « aucune » ; une PR ordinaire n'a pas de liste ; le réglage des attestations n'y change rien", () => {
  const p = depotListe({ release: undefined });
  assert.match(p.liste(PR).sortie, /Aucune attestation donnée, renouvelée ni retirée/);
  const ordinaire = p.liste({ GITHUB_REF: "refs/heads/main" });
  assert.equal(ordinaire.status, 0);
  assert.match(ordinaire.sortie, /ni PR de version ni tag de version/);
  assert.equal(ordinaire.resume, null);
});

test("QUA-382 : les trois CI jouent la liste avant le refus, même après un échec sur GitHub, sans droit d'écriture ; ignorée si le module n'est pas installé", () => {
  const lire = (f) => parse(readFileSync(join(RACINE, f), "utf8"));
  const REFUS = "node .githooks/release-attestations.mjs ci";
  // La CI livrée cherche la commande, qui a son fichier que les hooks soient séparés ou assemblés ; ce dépôt garde ses sources.
  for (const [f, cherche] of [
    [".github/workflows/ia-first.yml", "hashFiles('.githooks/release-attestations-list.mjs') != ''"],
    ["packages/drwil/templates/common/ci/github/.github/workflows/ia-first.yml", "hashFiles('.githooks/release-attestations.mjs') != ''"],
  ]) {
    const ci = lire(f);
    const { steps, permissions } = ci.jobs.checks;
    const i = steps.findIndex((e) => e.run?.includes(LISTE));
    assert.ok(i > 0 && i < steps.findIndex((e) => e.run?.includes(REFUS)), f);
    assert.match(steps[i].if, /always\(\)/, f);
    assert.ok(steps[i].if.includes(cherche), f);
    assert.ok(!Object.values({ ...ci.permissions, ...permissions }).includes("write"), `${f} : aucun droit d'écriture`);
  }
  const { script } = lire("packages/drwil/templates/common/ci/gitlab/.gitlab-ci.yml").checks;
  const i = script.findIndex((l) => l.includes(LISTE));
  assert.equal(script[i], `[ ! -f .githooks/release-attestations.mjs ] || ${LISTE}`);
  assert.ok(i < script.findIndex((l) => l.includes(REFUS)));
});
