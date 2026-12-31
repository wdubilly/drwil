// QUA-369, QUA-370 : une attestation humaine manquante attend la release, elle ne retient plus la clôture d'un chantier ;
// un contrôle en échec, en erreur ou non exécuté la retient toujours. Vrais projets installés, vraie CLI, vrais hooks.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { attest, formatForAgent, formatVerdict, verdictJson, verify } from "../dist/index.js";
import { criteriaTable, criteriaVerdict, evaluateCriteria } from "../dist/criteria.js";
import { listDue } from "../dist/due.js";
import { cli, config, contrat, envTest, git, projetVerify, read } from "./kit-commun.mjs";

const AUTO = contrat("QUA-001", "**Contrôle** : `ok`");
const HUMAIN = contrat("QUA-002", "**Contrôle** : `ok`\n**Manuel** : relecture");
const FICHE = "docs/projects/essai.md";
const hook = (dir, ...args) => spawnSync(process.execPath, args, { cwd: dir, encoding: "utf8", env: envTest });
const activite = (dir) => JSON.parse(read(dir, ".drwil/state.json")).activity;

/** Projet commité, en VERIFY sur une fiche à deux critères : un automatique, un humain que personne n'a attesté. */
async function chantier(contrats = AUTO + HUMAIN, reglages = {}) {
  const criteres = "- Refusé — `QUA-001`\n- Relu [humain] — `QUA-002`\n";
  const dir = await projetVerify(contrats, reglages);
  writeFileSync(
    join(dir, FICHE),
    `# Projet : essai\n\n**Statut** : cadré le 2026-12-30.\n\n<!-- scope\nfiles:\n  - src/a.js\n-->\n\n## Critères d'acceptation\n\n${criteres}`,
  );
  git(dir, "init", "-q", "-b", "main");
  writeFileSync(
    join(dir, ".drwil/state.json"),
    JSON.stringify({ version: 1, activity: "VERIFY", active_brief: FICHE, active_request: null, since: null }),
  );
  commiter(dir);
  return dir;
}
function commiter(dir) {
  git(dir, "add", "-A");
  assert.equal(git(dir, "commit", "-q", "-m", "travail").status, 0);
}

test("QUA-369 : un chantier dont seule une attestation manque se clôt ; verify, la preuve et le verdict d'après disent « à attester avant la release », jamais « prouvé »", async () => {
  const dir = await chantier();
  const v = cli(dir, "verify", "--evidence");
  assert.equal(v.status, 1, "pas un succès : le code de sortie ne change pas");
  assert.match(v.stdout, /À attester avant la release \(la clôture n'attend pas\) : QUA-002/);
  assert.match(v.stdout, /Critères à attester avant la release : « Relu »/);
  assert.match(v.stdout, /\nGOVERNANCE: MANUAL REVIEW REQUIRED \(to attest before the release\)\n$/);
  assert.doesNotMatch(v.stdout, /GOVERNANCE: PASS|non prouvés/);
  const table = readdirSync(join(dir, ".drwil/evidence")).find((f) => f.startsWith("criteria-"));
  assert.match(
    read(dir, `.drwil/evidence/${table}`),
    /\| Relu \[human\] \| `QUA-002` \(manual[^)]*\) \| ⏳ à attester avant la release \|/,
  );

  const clore = hook(dir, ".githooks/state.mjs", "move", "CLOSING");
  assert.equal(clore.status, 0, clore.stdout + clore.stderr);
  assert.equal(activite(dir), "CLOSING");
  const fin = hook(dir, ".githooks/close.mjs");
  assert.ok(!existsSync(join(dir, FICHE)), fin.stdout + fin.stderr);
  const preuve = read(dir, "docs/preuves/essai.md");
  assert.match(preuve, /verdict `drwil verify` : MANUAL — à attester avant la release, pas encore prouvé : `QUA-002`/);
  assert.match(preuve, /\| Refusé \| `QUA-001` \|/);
  assert.match(preuve, /\| Relu \[humain\] \| `QUA-002` — à attester avant la release \|/);

  // Après la clôture, l'attestation reste due et la preuve recopiée se relit : ni échec, ni succès.
  const apres = await verify({ targetDir: dir });
  assert.equal(apres.status, "MANUAL");
  assert.deepEqual(apres.proofs, []);
  assert.deepEqual(verdictJson(apres).toAttestBeforeRelease, ["QUA-002"]);
});

test("QUA-369 : un contrôle en échec, inconnu ou non applicable retient la clôture, même à côté d'une attestation due", async () => {
  for (const [cas, preuve, reglages] of [
    ["échec", "**Contrôle** : `ko`"],
    ["échec sur un contrat à part humaine", "**Contrôle** : `ko`\n**Manuel** : relecture"],
    ["contrôle inconnu", "**Contrôle** : `inexistant`"],
    // En mode minimal, la recherche de secrets ne tourne pas : verdict MANUAL, comme pour une attestation, mais rien n'est prouvé.
    ["contrôle non exécuté", "**Contrôle** : `secrets`\n**Manuel** : relecture", { mode: "minimal" }],
  ]) {
    const dir = await chantier(AUTO + HUMAIN + contrat("QUA-003", preuve), reglages);
    const v = cli(dir, "verify", "--evidence", "--json");
    assert.notEqual(v.status, 0, cas);
    assert.deepEqual(JSON.parse(v.stdout).toAttestBeforeRelease, [], `${cas} : rien n'est reporté`);
    const r = hook(dir, ".githooks/state.mjs", "move", "CLOSING");
    assert.equal(r.status, 1, cas);
    assert.equal(activite(dir), "VERIFY", cas);
  }
});

test("QUA-369 : seul un MANUAL fait d'attestations dues est reporté ; contrôle non exécuté, critère sans preuve ou verdict partiel, jamais", () => {
  const k = (id, plus) => ({
    id,
    title: id,
    status: "MANUAL",
    severity: "blocking",
    attestable: true,
    manual: "m",
    checks: [],
    reasons: [],
    ...plus,
  });
  const verdict = (contracts, plus = {}) => ({ lang: "fr", status: "MANUAL", code: 1, contracts, errors: [], unattached: [], ...plus });
  const dues = (v) => verdictJson(v).toAttestBeforeRelease;
  const du = k("QUA-002");
  const nonJoue = k("QUA-003", { attestable: false, checks: [{ id: "e2e", status: "not-applicable" }] });
  assert.deepEqual(
    dues(verdict([du, k("QUA-001", { status: "PASS", attestable: false }), k("QUA-004", { status: "ATTESTED", attestable: false })])),
    ["QUA-002"],
  );
  assert.deepEqual(dues(verdict([du, nonJoue])), []);
  assert.match(formatVerdict(verdict([du, nonJoue])), /GOVERNANCE: MANUAL REVIEW REQUIRED$/);
  assert.deepEqual(dues(verdict([du, { ...nonJoue, severity: "advisory" }])), ["QUA-002"], "un contrat indicatif ne décide de rien");
  assert.deepEqual(dues(verdict([du], { partial: { previous: null, replayed: [], manual: [], skipped: 0 } })), []);
  assert.deepEqual(dues(verdict([du], { status: "FAIL" })), []);
  const critere = (status) => ({ text: "C", link: "QUA-002", human: true, status, proof: "manual" });
  assert.deepEqual(dues(verdict([du], { criteria: [critere("to-attest"), critere("pass")] })), ["QUA-002"]);
  assert.deepEqual(dues(verdict([du], { criteria: [critere("not-pass")] })), []);
  // Contrôle confié à la CI en attente : dit à côté, jamais compté passé.
  const enAttente = k("QUA-005", {
    status: "PASS",
    attestable: false,
    checks: [{ id: "lent", status: "not-applicable", ciPending: true }],
  });
  const agent = formatForAgent(verdictJson(verdict([du, enAttente])));
  assert.match(agent, /pending the PR or MR CI: lent/);
  assert.match(agent, /Next step: Work is NOT proven yet: .*the closing does not wait.*before the release/);
  assert.match(agent, /Human attestation required\.\n {2}- QUA-002/);
  assert.doesNotMatch(agent, /Work is verified/);
  // Un statut que cette version ne connaît pas n'est jamais lu comme un succès.
  const inconnu = formatForAgent({ ...verdictJson(verdict([du])), status: "autre", label: "?" });
  assert.match(inconnu, /Next step: drwil could not establish the verdict/);
});

test("QUA-034 : un critère humain dont le contrat bloquant attend son attestation est « to-attest », tout autre manque reste un critère non prouvé", () => {
  const k = { id: "QUA-002", status: "MANUAL", severity: "blocking", attestable: true, manual: "m", checks: [] };
  const juger = (contract, human = true) => evaluateCriteria([{ text: "Relu", link: "QUA-002", human }], [contract])[0];
  assert.equal(juger(k).status, "to-attest");
  assert.equal(juger({ ...k, attestable: false }).status, "not-pass", "contrôle non exécuté : non prouvé");
  assert.equal(juger({ ...k, severity: "warning" }).status, "not-pass", "un contrat non bloquant ne retiendrait pas la release");
  assert.equal(juger({ ...k, status: "FAIL", attestable: false }).status, "not-pass");
  assert.equal(juger(k, false).status, "not-durable");
  assert.equal(criteriaVerdict([juger(k)]), "MANUAL");
  assert.equal(criteriaVerdict([juger(k), juger({ ...k, status: "FAIL", attestable: false })]), "FAIL");
  assert.match(criteriaTable([juger(k)], "en"), /⏳ to attest before the release/);
});

test("QUA-370 : `drwil due` lit la liste dans le registre et les attestations, sans jouer un contrôle ni rien écrire ; elle suit chaque attestation donnée ou tombée", async () => {
  const indicatif = contrat("QUA-003", "**Manuel** : avis\n**Sévérité** : indicatif");
  const retire = contrat("QUA-004", "**Retiré** : 2026-12-01 — remplacé");
  const dir = await projetVerify(AUTO + HUMAIN + indicatif + retire);
  git(dir, "init", "-q");
  const cfg = config(dir);
  cfg.checks[0].run = `node -e "require('fs').writeFileSync('joue.txt', '')"`;
  writeFileSync(join(dir, ".drwil/ia-first.json"), JSON.stringify(cfg));
  let r = cli(dir, "due");
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /^À attester avant la release : 1 contrat\(s\), lus dans docs\/contracts\.md/);
  assert.match(r.stdout, /- QUA-002 — titre QUA-002 : jamais attesté\n {4}à juger : relecture/);
  assert.doesNotMatch(r.stdout, /QUA-00[134]/, "automatique, indicatif ou retiré : rien à attester avant la release");
  assert.match(r.stdout, /aucun contrôle n'est joué ici/);
  assert.ok(r.stdout.indexOf("drwil attest-poll") < r.stdout.indexOf("drwil attest <ID>"), "le sondage d'abord (QUA-267)");
  assert.ok(!existsSync(join(dir, "joue.txt")), "aucun contrôle joué");
  assert.ok(!existsSync(join(dir, ".drwil/evidence")), "aucun fichier écrit");

  assert.equal((await attest({ targetDir: dir, id: "QUA-002", confirm: async () => true })).code, 0);
  r = cli(dir, "due", "--json");
  assert.equal(r.status, 0);
  assert.deepEqual(JSON.parse(r.stdout), { version: 1, exitCode: 0, registry: "docs/contracts.md", due: [], errors: [] });
  assert.match(cli(dir, "due").stdout, /^Aucune attestation due/);

  writeFileSync(join(dir, "docs/contracts.md"), read(dir, "docs/contracts.md").replace("relecture", "relecture complète"));
  const [du] = (await listDue({ targetDir: dir })).due;
  assert.equal(du.id, "QUA-002");
  assert.match(du.obsoleteSince, /^\d{4}-/);
  assert.match(cli(dir, "due").stdout, /QUA-002 — titre QUA-002 : attestation du .* obsolète/);
  assert.deepEqual(
    verdictJson(await verify({ targetDir: dir })).toAttestBeforeRelease,
    ["QUA-002"],
    "verify et la liste nomment les mêmes contrats",
  );
});

test("QUA-370 : registre invalide, vide ou projet illisible : code 2 et la cause, jamais « aucune attestation due » ; en anglais aussi", async () => {
  const casse = await projetVerify(AUTO + contrat("QUA-002", "**Contrôle** : `inexistant`\n**Manuel** : relecture"));
  let r = cli(casse, "due");
  assert.equal(r.status, 2);
  assert.match(r.stdout, /inexistant/);
  assert.doesNotMatch(r.stdout, /Aucune attestation due/);
  // Contrat historique en tableau, sans contrôle ni champ Manuel : sa preuve est humaine, il est dû.
  writeFileSync(join(casse, "docs/contracts.md"), "# Contrats\n\n| ID | Règle |\n|---|---|\n| SEC-006 | historique |\n");
  assert.match(cli(casse, "due").stdout, /SEC-006 — .* : jamais attesté\n {4}à juger : contrat historique sans contrôle/);
  writeFileSync(join(casse, "docs/contracts.md"), "# Contrats\n");
  assert.match((await listDue({ targetDir: casse })).errors[0], /aucun contrat/);
  rmSync(join(casse, "docs/contracts.md"));
  r = cli(casse, "due", "--json");
  assert.equal(r.status, 2);
  assert.match(JSON.parse(r.stdout).errors[0], /registre des contrats absent/);

  const anglais = await projetVerify("", { lang: "en" });
  writeFileSync(
    join(anglais, "docs/contracts.md"),
    "# Contracts\n\n## QUA-002 — title\n**Rule**: r.\n**Check**: `ok`\n**Manual**: reading\n",
  );
  assert.match(
    cli(anglais, "due").stdout,
    /^To attest before the release: 1 contract\(s\)[\s\S]*QUA-002 — title: never attested\n {4}to judge: reading/,
  );
});

test("QUA-369 : règles, recette et skills livrés n'arrêtent plus un chantier ni la file sur une attestation ; contrôle rouge, geste humain et release y restent dits", () => {
  const texte = (f) => readFileSync(new URL(`../templates/common/${f}`, import.meta.url), "utf8").replace(/\s+/g, " ");
  const skill = "tools/claude/.claude/skills";
  const depart = "base/docs/ia-first/7-starting-and-closing.md";
  const regles = "base/docs/ia-first/8-conduct-rules.md";
  const branches = "base/docs/recipes/working-with-branches.md";
  const lancement = `${skill}/start-a-workstream/SKILL.md`;
  for (const f of [depart, regles, branches, lancement]) {
    assert.doesNotMatch(
      texte(f),
      /\((human )?attestation( awaited)?, |after verify PASS/,
      `${f} : l'attestation n'est plus un motif d'arrêt`,
    );
    assert.match(
      texte(f),
      /\((unfixed FAIL or ERROR|FAIL or ERROR not fixed), check not run, /,
      `${f} : un contrôle rouge ou non exécuté arrête toujours`,
    );
    assert.match(texte(f), /missing (human )?attestation stops (neither|no)/, f);
    assert.match(texte(f), /due before the release/, f);
  }
  const preuves = texte("base/docs/ia-first/5-proving-the-work.md");
  assert.match(preuves, /MANUAL → only the human attests/);
  assert.match(preuves, /the closing does not wait for it, the release is refused while one is due/);
  assert.match(preuves, /A check that failed, is in error or did not run always blocks the closing/);
  assert.match(texte(lancement), /stops its own subagent .*A missing attestation stops no subagent, it is due before the release/);
  const manuel = texte(`${skill}/drwil/SKILL.md`);
  assert.match(manuel, /`\(to attest before the release\)`.* the closing does not wait, .* the release is refused while one is due/);
  assert.match(manuel, /Without that mention, .* a check did not run or a proof is missing: the closing is blocked/);
});
