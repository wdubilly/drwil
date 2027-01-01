// QUA-365, QUA-366, QUA-367 : l'accord du relecteur, lié au diff exact, sur de vrais dépôts git temporaires ; QUA-383, QUA-384 : ce
// même accord sur le reste d'une branche dont l'humain a accepté un affaiblissement.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { journalPlan } from "./close-journal.mjs";
import { open } from "./detour.mjs";
import { checkScope } from "./scope-gate.mjs";
import { acceptancePoll, acceptFromPoll } from "./state-acceptance.mjs";
import { LIMIT_TEXTS } from "./state-limits-texts.mjs";
import { move, start } from "./state.mjs";
import { accordProblem, main, unprovenClaims } from "./weakening-accord.mjs";
import { ACCORD_TEXTS } from "./weakening-accord-texts.mjs";
import { declaredBullets } from "./weakening-bullets.mjs";
import { REGISTER, REVIEWER } from "./weakening-register.mjs";

for (const nom of Object.keys(process.env)) if (nom.startsWith("GIT_")) delete process.env[nom];
const dossiers = [];
after(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});
const git = (racine, ...args) => {
  const r = spawnSync("git", args, { cwd: racine, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${args.join(" ")} : ${r.stderr}`);
  return r.stdout.trim();
};
const ecrire = (racine, fichiers) => {
  for (const [f, contenu] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(racine, f)), { recursive: true });
    if (contenu === null) rmSync(join(racine, f));
    else writeFileSync(join(racine, f), contenu);
  }
};
const indexer = (racine, fichiers) => {
  ecrire(racine, fichiers);
  git(racine, "add", "-A");
};
const commiter = (racine, fichiers, message = "c") => {
  indexer(racine, fichiers);
  git(racine, "commit", "-q", "-m", message);
};

const CHANTIER = "docs/projects/chantier.md";
const DETOUR = "docs/projects/detour-hook-faux.md";
const JOURNAL = "docs/projects/journal.md";
const HOOK = ".githooks/x.mjs";
const ESSAI = ".githooks/x.test.mjs";
const CFG = { scopeGate: "blocking", checks: [{ id: "x", run: "node .githooks/x.test.mjs" }] };
const TESTS = 'test("QUA-1 : x", () => {\n  assert.equal(x, 1);\n  assert.ok(y);\n});\n';
const CONTRATS = "# Contrats\n\n## QUA-1 — x\n**Règle** : strict.\n**Contrôle** : `x`\n";
const ETAT = { version: 1, activity: "BUILD", active_brief: CHANTIER, active_request: null, since: null };
const fiche = (suite = "") => `# Projet : Chantier\n\n<!-- scope\nfiles:\n  - ${HOOK}\n  - ${ESSAI}\n  - docs/contracts.md\n-->\n${suite}`;

/** Dépôt en BUILD sur la branche d'un chantier, relecteur livré ou non. */
function depot({ cfg = CFG, relecteur = true, etat = {} } = {}) {
  const racine = mkdtempSync(join(tmpdir(), "drwil-accord-"));
  dossiers.push(racine);
  git(racine, "init", "-q", "-b", "master");
  for (const [k, v] of [
    ["core.hooksPath", "/dev/null"],
    ["user.name", "t"],
    ["user.email", "t@t.invalid"],
  ])
    git(racine, "config", k, v);
  commiter(racine, {
    ".gitignore": ".drwil/state.json\n.drwil/evidence/\n",
    ".drwil/ia-first.json": JSON.stringify(cfg),
    ...(relecteur ? { [REVIEWER]: "relecteur\n" } : {}),
    [HOOK]: "export const x = 0;\n",
    [ESSAI]: TESTS,
    "docs/contracts.md": CONTRATS,
    [CHANTIER]: fiche(),
    [JOURNAL]: "# Journal\n",
  });
  git(racine, "switch", "-q", "-c", "workstream/chantier");
  ecrire(racine, { ".drwil/state.json": JSON.stringify({ ...ETAT, ...etat }) });
  return racine;
}

/** Un vrai détour ouvert par l'outil, sa fiche cadrée et commitée. */
function detour(options) {
  const racine = depot(options);
  commiter(racine, { "src/a.txt": "travail\n" });
  const r = open(racine, "hook-faux", { title: "hook faux", files: [HOOK, ESSAI] });
  assert.equal(r.code, 0, r.message);
  commiter(racine, {}, "cadrage du détour");
  return racine;
}

/** La commande, sorties lues : `{ code, sortie }`. */
function lancer(racine, ...args) {
  const lignes = [];
  const [log, error] = [console.log, console.error];
  console.log = console.error = (l) => lignes.push(l);
  try {
    return { code: main(args, racine), sortie: lignes.join("\n") };
  } finally {
    Object.assign(console, { log, error });
  }
}
const empreinte = (racine) => /\b[0-9a-f]{64}\b/.exec(lancer(racine, "diff").sortie)[0];
const FAIT = "aucune assertion perdue, le hook refuse davantage";
const enregistrer = (racine, verdict = "accord", { digest = empreinte(racine), fait = FAIT } = {}) =>
  lancer(racine, "record", verdict, "--digest", digest, "--fact", fait);
const registre = (racine) => JSON.parse(readFileSync(join(racine, REGISTER), "utf8"));
/** La barrière sur l'index, comme au commit. */
const barriere = (racine) => {
  const staged = git(racine, "diff", "--cached", "--name-only", "--no-renames").split("\n").filter(Boolean);
  return checkScope(racine, { cfg: JSON.parse(readFileSync(join(racine, ".drwil/ia-first.json"), "utf8")), staged });
};

test("QUA-365 : un vrai détour qui change un hook passe sans question avec l'accord du relecteur, et la barrière le dit", () => {
  const racine = detour();
  indexer(racine, { [HOOK]: "export const x = 1;\n" });
  const avant = barriere(racine);
  assert.equal(avant.status, "fail");
  assert.match(avant.problems[0], /demande le oui de l'humain .* aucun accord du relecteur/);
  const r = enregistrer(racine);
  assert.equal(r.code, 0, r.sortie);
  assert.match(r.sortie, /fichier local.*aide, pas.* preuve d'identité/);
  const apres = barriere(racine);
  assert.equal(apres.status, "ok");
  assert.match(apres.problems.join("\n"), /ACCORD SANS L'HUMAIN/);
  assert.equal(readFileSync(join(racine, ".drwil/state.json"), "utf8").includes("human"), false, "aucun oui de l'humain inventé");
});

test("QUA-365 : un détour qui affaiblit s'arrête, accord refusé et affaiblissement nommé, même avec un accord écrit à la main", () => {
  const racine = detour();
  indexer(racine, { [HOOK]: "export const x = 1;\n", [ESSAI]: TESTS.replace("  assert.ok(y);\n", "") });
  const r = enregistrer(racine);
  assert.equal(r.code, 1);
  assert.match(r.sortie, /x\.test\.mjs : test à moins d'assertions/);
  assert.equal(existsSync(join(racine, REGISTER)), false);
  const digest = empreinte(racine);
  ecrire(racine, {
    [REGISTER]: JSON.stringify([{ kind: "verdict", digest, verdict: "agree", fact: "x", at: "2026-01-01", brief: DETOUR }]),
  });
  const b = barriere(racine);
  assert.equal(b.status, "fail");
  assert.match(b.problems[0], /affaiblit.*test à moins d'assertions/);
});

test("QUA-366 : un octet changé après l'accord le fait tomber ; remis comme lu, il vaut de nouveau", () => {
  const racine = detour();
  indexer(racine, { [HOOK]: "export const x = 1;\n" });
  const lu = empreinte(racine);
  assert.equal(enregistrer(racine).code, 0);
  assert.equal(accordProblem(racine), null);
  indexer(racine, { [HOOK]: "export const x = 1; \n" });
  assert.match(accordProblem(racine), /le diff a changé depuis l'accord/);
  assert.equal(barriere(racine).status, "fail");
  const tard = enregistrer(racine, "accord", { digest: lu });
  assert.equal(tard.code, 1, "un verdict rendu sur un autre diff n'est pas enregistré");
  assert.match(tard.sortie, /n'est pas celle du diff présent/);
  indexer(racine, { [HOOK]: "export const x = 1;\n", "docs/autre.md": "hors des règles\n" });
  assert.match(accordProblem(racine), /le diff a changé/, "tout fichier compte, pas seulement les règles");
  indexer(racine, { "docs/autre.md": null });
  assert.equal(accordProblem(racine), null);
  git(racine, "commit", "-q", "-m", "correction");
  assert.equal(accordProblem(racine), null, "commité tel que lu, le diff est le même");
  assert.equal(accordProblem(racine, { rev: "HEAD" }), null);
});

test("QUA-365 : désaccord ou doute valent refus, avec leur fait, et un accord ne les efface pas sur le même diff", () => {
  for (const [verdict, dit] of [
    ["désaccord", "désaccord"],
    ["doute", "doute"],
    ["disagree", "désaccord"],
  ]) {
    const racine = detour();
    indexer(racine, { [HOOK]: "export const x = 1;\n" });
    assert.equal(enregistrer(racine, verdict, { fait: "sortie anticipée ligne 1" }).code, 0);
    assert.match(accordProblem(racine), new RegExp(`${dit} du relecteur.*sortie anticipée ligne 1`));
    assert.equal(barriere(racine).status, "fail");
    const r = enregistrer(racine);
    assert.equal(r.code, 1);
    assert.match(r.sortie, /déjà rendu/);
    assert.equal(registre(racine).length, 1);
  }
});

test("QUA-365 : relecteur absent, rien n'est enregistré et l'humain est demandé comme aujourd'hui", () => {
  const racine = detour({ relecteur: false });
  indexer(racine, { [HOOK]: "export const x = 1;\n" });
  const r = enregistrer(racine);
  assert.equal(r.code, 1);
  assert.match(r.sortie, /relecteur.*absent.*sondages/);
  assert.match(barriere(racine).problems[0], /demande le oui de l'humain .*relecteur.*absent/);
  const limite = lancer(racine, "limit", "docs/intentions/a.md", "--category", "peripheral", "--fact", "autre module");
  assert.equal(limite.code, 1);
  assert.match(limite.sortie, /relecteur.*absent/);
});

test("QUA-365 : lecture impossible (index en conflit, sans branche principale, fichier d'accords illisible) : jamais un accord", () => {
  const racine = detour();
  indexer(racine, { [HOOK]: "export const x = 1;\n" });
  assert.equal(enregistrer(racine).code, 0);
  ecrire(racine, { [REGISTER]: "{" });
  assert.match(accordProblem(racine), /lecture impossible/);
  assert.match(enregistrer(racine).sortie, /lecture impossible/);
  assert.equal(readFileSync(join(racine, REGISTER), "utf8"), "{", "un fichier illisible n'est pas écrasé");
  ecrire(racine, { [REGISTER]: "{}" });
  assert.match(accordProblem(racine), /lecture impossible/);

  const conflit = depot();
  commiter(conflit, { [HOOK]: "export const x = 2;\n" });
  git(conflit, "switch", "-q", "-c", "autre", "master");
  commiter(conflit, { [HOOK]: "export const x = 3;\n" });
  spawnSync("git", ["merge", "-q", "workstream/chantier"], { cwd: conflit });
  assert.match(accordProblem(conflit), /lecture impossible/);
  assert.equal(lancer(conflit, "diff").code, 1);

  const seul = depot();
  git(seul, "branch", "-q", "-m", "master", "autre-nom");
  assert.match(accordProblem(seul), /lecture impossible.*branche principale/);
  assert.match(lancer(seul, "record", "accord", "--digest", "0", "--fact", FAIT).sortie, /lecture impossible/);

  const casse = depot();
  commiter(casse, { ".drwil/ia-first.json": "{" });
  assert.match(accordProblem(casse), /affaiblit.*lecture impossible/);
});

test("QUA-365 : une réouverture suit la même règle qu'un détour, et le oui de l'humain suffit toujours", () => {
  const racine = depot({ etat: { reopened: { pr: 4 } } });
  indexer(racine, { [HOOK]: "export const x = 1;\n" });
  assert.match(barriere(racine).problems[0], /correctif de réouverture .* aucun accord/);
  assert.equal(enregistrer(racine).code, 0);
  assert.equal(barriere(racine).status, "ok");
  indexer(racine, { [ESSAI]: "" });
  assert.equal(barriere(racine).status, "fail");
  ecrire(racine, { ".drwil/state.json": JSON.stringify({ ...ETAT, reopened: { pr: 4, human: true } }) });
  assert.equal(barriere(racine).status, "ok");
});

test("QUA-365 : la commande montre le diff à relire, ce qui est à juger et ce que le contrôle ne juge pas ; en anglais aussi", () => {
  const racine = detour();
  indexer(racine, { [HOOK]: "export const x = 1;\n", "src/b.txt": "produit\n" });
  const d = lancer(racine, "diff");
  assert.equal(d.code, 0);
  assert.match(d.sortie, /git diff [0-9a-f]{40} [0-9a-f]{40}/);
  assert.match(d.sortie, /x\.mjs : règle, réglage ou script/);
  assert.match(d.sortie, /non jugés.*src\/b\.txt/);
  for (const args of [
    [],
    ["record"],
    ["record", "peut-être", "--digest", "0", "--fact", FAIT],
    ["record", "accord", "--fact", FAIT],
    ["record", "accord", "--digest", empreinte(racine)],
    ["record", "accord", "--digest", empreinte(racine), "--fact", " … "],
    ["limit", "docs/intentions/a.md", "--category", "autre", "--fact", FAIT],
    ["limit", "src/a.md", "--category", "related", "--fact", FAIT],
    ["limit", "docs/intentions/a.md", "--category", "related"],
  ])
    assert.equal(lancer(racine, ...args).code, 2, args.join(" "));
  const en = detour({ cfg: { ...CFG, lang: "en" } });
  indexer(en, { [HOOK]: "export const x = 1;\n" });
  assert.match(barriere(en).problems[0], /needs the human's yes .* no agreement of the reviewer/);
  assert.match(enregistrer(en, "agree").sortie, /local file.*a help, not a proof of identity/);
  assert.match(barriere(en).problems.join("\n"), /AGREEMENT WITHOUT THE HUMAN/);
  const cadrage = depot({ etat: { activity: "SCOPING", active_brief: null } });
  indexer(cadrage, { [HOOK]: "export const x = 1;\n" });
  assert.match(enregistrer(cadrage).sortie, /aucune fiche active/);
  const script = fileURLToPath(new URL("./weakening-accord.mjs", import.meta.url));
  assert.equal(spawnSync(process.execPath, [script, "diff"], { cwd: racine }).status, 0);
  assert.deepEqual(Object.keys(ACCORD_TEXTS.fr), Object.keys(ACCORD_TEXTS.en));
});

const PUCE = "- `QUA-1` — ancien critère : « strict » — raison : mieux dit (validé par la preuve et\n  le relecteur le 2026-12-30)\n";

test("QUA-365 : une puce « validée par la preuve et le relecteur » ne vaut que si l'accord couvre exactement ce diff", () => {
  const racine = depot();
  const puces = `\n## Contrats modifiés\n\n${PUCE}- \`QUA-2\` — raison (validé le 2026-12-30)\n\n## Suite\n\n- \`QUA-3\` — hors section (validé le 2026-12-30)\n`;
  const lues = declaredBullets(puces);
  assert.deepEqual(
    lues.map((b) => [b.token, b.by]),
    [
      ["QUA-1", "proof"],
      ["QUA-2", "human"],
    ],
  );
  assert.deepEqual(unprovenClaims(racine, fiche()), [], "sans puce de cette sorte, rien à prouver");
  commiter(racine, { "docs/contracts.md": CONTRATS.replace("strict.", "strict, mieux dit."), [CHANTIER]: fiche(puces) });
  assert.match(unprovenClaims(racine, fiche(puces)).join(), /^QUA-1 \(aucun accord du relecteur.*\)$/);
  assert.equal(enregistrer(racine).code, 0);
  assert.deepEqual(unprovenClaims(racine, fiche(puces)), []);
  ecrire(racine, { "docs/contracts.md": CONTRATS.replace("strict.", "souple.") });
  assert.match(unprovenClaims(racine, fiche(puces)).join(), /hors de l'index/, "une modification non indexée n'a été lue par personne");
});

test("QUA-384 : le texte d'une puce va jusqu'à sa vraie fin, sans que cette fin dise le oui de personne", () => {
  const lire = (suite) => declaredBullets(`## Contrats modifiés\n\n- \`a\` — raison${suite}\n\nautre\n\n- \`b\` — fin\n`);
  for (const suite of ["\nsauf en essai", "\n  toujours\n\n  Sauf en essai.", "\n\n  Sauf en essai.\nsuite collée"]) {
    const [puce, autre] = lire(suite);
    assert.equal(puce.text, `- \`a\` — raison${suite}`);
    assert.equal(autre.text, "- `b` — fin");
  }
  assert.equal(lire("\n- sans élément\n  suite")[0].text, "- `a` — raison");
  assert.equal(lire("\n  (validé le 2026-12-31)")[0].by, "human");
  for (const suite of ["\n(validé le 2026-12-31)", "\n\n  (validé le 2026-12-31)", "\ncollé\n  (validé le 2026-12-31)"]) {
    assert.equal(lire(suite)[0].by, null, "un oui lu plus loin ouvrirait ce que la CI refusait");
  }
});

test("QUA-365 : les puces se lisent dans les deux langues ; sans mention, elles ne disent le oui de personne", () => {
  const lire = (texte) => declaredBullets(`## 3. Modified contracts\n\n- \`a\` — ${texte}\n\nautre\n`)[0].by;
  assert.equal(lire("x (approved by the requester on 2026-12-30)"), "human");
  assert.equal(lire("x (validated on 2026-12-30)"), "human");
  assert.equal(lire("x (approved by the proof and the reviewer on 2026-12-30)"), "proof");
  assert.equal(lire("x (validé par le demandeur le 2026-12-30)"), "human");
  assert.equal(lire("x"), null);
});

const LIMITE = "docs/intentions/limite.md";
const limiter = (racine, categorie, fait = "même défaut dans l'autre lecture", intention = LIMITE) =>
  lancer(racine, "limit", intention, "--category", categorie, "--fact", fait);

test("QUA-365 : une limite périphérique se note sans question ; une limite liée ou bloquante exige l'accord, relu à la clôture", () => {
  const racine = depot();
  const p = limiter(racine, "périphérique", "autre module", "docs/intentions/loin.md");
  assert.equal(p.code, 0, p.sortie);
  assert.match(p.sortie, /docs\/intentions\/loin\.md.*commit.*seul/);
  assert.equal(journalPlan(racine, CHANTIER, fiche()).problem, undefined);
  commiter(racine, { [HOOK]: "export const x = 1;\n" });
  const sans = limiter(racine, "lié");
  assert.equal(sans.code, 1);
  assert.match(sans.sortie, /drwil-limite.*aucun accord/);
  assert.equal(enregistrer(racine).code, 0);
  assert.equal(limiter(racine, "blocking").code, 0);
  assert.equal(limiter(racine, "lié").code, 0, "la dernière catégorie remplace la précédente");
  assert.equal(registre(racine).filter((e) => e.intent === LIMITE).length, 1);
  assert.equal(journalPlan(racine, CHANTIER, fiche()).problem, undefined);
  commiter(racine, { [HOOK]: "export const x = 2;\n" });
  assert.match(journalPlan(racine, CHANTIER, fiche()).problem, /limite\.md.*sans l'humain.*le diff a changé/);
  assert.equal(journalPlan(racine, CHANTIER, "").problem, undefined, "fiche déjà retirée : la clôture a déjà jugé");
});

test("QUA-367 : l'entrée du journal dit chaque accord donné sans l'humain et sur quel fait, sans doublon à la seconde clôture ; en anglais aussi", () => {
  const racine = depot();
  assert.doesNotMatch(journalPlan(racine, CHANTIER, fiche()).text, /Accords sans l'humain/);
  commiter(racine, { [HOOK]: "export const x = 1;\n" });
  assert.equal(enregistrer(racine, "accord", { fait: "premier `fait`\nsur deux lignes" }).code, 0);
  commiter(racine, { [HOOK]: "export const x = 2;\n" });
  assert.equal(enregistrer(racine).code, 0);
  assert.equal(limiter(racine, "périphérique", "autre module").code, 0);
  const plan = journalPlan(racine, CHANTIER, fiche());
  const ligne = plan.text.split("\n").find((l) => l.startsWith("- **Accords sans l'humain**"));
  assert.match(ligne, /: 2 — \d{4}-\d\d-\d\d, diff [0-9a-f]{12} : « premier fait sur deux lignes » ; .*« aucune assertion perdue/);
  assert.match(ligne, /limites réglées sans question : 1 — docs\/intentions\/limite\.md \(périphérique, « autre module »\)/);
  ecrire(racine, { [JOURNAL]: plan.text });
  assert.equal(journalPlan(racine, CHANTIER, fiche()).text.match(/Accords sans l'humain/g).length, 1);
  const en = depot({ cfg: { ...CFG, lang: "en" } });
  commiter(en, { [HOOK]: "export const x = 1;\n" });
  assert.equal(enregistrer(en, "agree").code, 0);
  assert.match(journalPlan(en, CHANTIER, fiche()).text, /- \*\*Agreements without the human\*\*: 1 — /);
});

test("QUA-367 : le commit qui clôt un détour est refusé si son entrée de journal tait un accord donné sans l'humain", () => {
  for (const cfg of [CFG, { ...CFG, dirs: { projects: "docs/projects" } }]) {
    const racine = detour({ cfg });
    indexer(racine, { [HOOK]: "export const x = 1;\n" });
    const r = enregistrer(racine);
    const ligne = r.sortie.split("\n").find((l) => l.startsWith("- **Accords sans l'humain**"));
    assert.ok(ligne, "la commande donne la ligne à écrire au journal");
    git(racine, "commit", "-q", "-m", "correction");
    indexer(racine, { [JOURNAL]: "# Journal\n\n## Détour de chantier\n\n- Branche detour/hook-faux.\n", [DETOUR]: null });
    const refus = barriere(racine);
    assert.equal(refus.status, "fail");
    assert.match(refus.problems[0], /journal.*accord.*[0-9a-f]{12}/);
    indexer(racine, { [JOURNAL]: null });
    assert.equal(barriere(racine).status, "fail");
    indexer(racine, { [JOURNAL]: `# Journal\n\n## Détour de chantier\n\n- Branche detour/hook-faux.\n${ligne}\n` });
    assert.equal(barriere(racine).status, "ok");
    ecrire(racine, { [REGISTER]: "{" });
    assert.match(barriere(racine).problems[0], /lecture impossible/);
  }
});

const REGLAGE = "release";
const CFG_VERSION = { ...CFG, transitions: "agent", release: { attestationsInCi: "blocking" } };
const HUMAIN = "(validé par le demandeur le 2026-12-31)";
const PREUVE = "(validé par la preuve et le relecteur)";
const ACCEPTEE = `- \`${REGLAGE}\` — l'étape de CI prévient\n  sans bloquer ${HUMAIN}\n`;
const SUIVANTE = "docs/projects/suivante.md";
const chantier = (puces) =>
  `# Projet : Chantier\n\n**Statut** : cadré le 2026-12-30.\n**Maturité** : prêt\n\n${fiche()}\n## Critères d'acceptation\n\n- Le hook refuse — contrat à créer\n\n## Contrats modifiés\n\n${puces}\n## 6. Increments\n\n- **Lot 1** [IA] : tout.\n`;
/** L'affaiblissement accepté : le réglage de l'étape de CI, comme dans le chantier « attestations-avant-release ». */
const MOINS = { ".drwil/ia-first.json": JSON.stringify({ ...CFG_VERSION, release: { attestationsInCi: "warning" } }) };
const RESTE = { [HOOK]: "export const x = 1;\n", "docs/contracts.md": CONTRATS.replace("strict.", "strict, mieux dit.") };
const PUCES_RESTE = `- \`${HOOK}\` — refuse davantage ${PREUVE}\n- \`QUA-1\` — mieux dit ${PREUVE}\n`;
const TEST_MOINS = TESTS.replace("  assert.ok(y);\n", "");
const etatDe = (racine) => JSON.parse(readFileSync(join(racine, ".drwil/state.json"), "utf8"));

/** Dépôt dont la fiche commitée porte `puces`, lancé par le vrai lancement, décidé par l'humain ou non. */
function lance(puces, { human = true, cfg = CFG_VERSION, avant = () => {}, queue = [] } = {}) {
  const racine = depot({ cfg, etat: { activity: "SCOPING", active_brief: null } });
  git(racine, "switch", "-q", "master");
  commiter(racine, { [CHANTIER]: chantier(puces), [SUIVANTE]: chantier(ACCEPTEE) }, "cadrage");
  git(racine, "switch", "-q", "-C", "workstream/chantier");
  avant(racine);
  const r = start(racine, CHANTIER, { human, queue });
  assert.equal(r.code, 0, r.message);
  return racine;
}
/** La réponse de l'humain au sondage `drwil-accept`, comme le hook la transmet. */
const accepter = (racine) => {
  const { data, message } = acceptancePoll(racine);
  assert.ok(data, message);
  return acceptFromPoll(racine, data);
};

test("QUA-383 : attestations-avant-release rejoué en réduit : un réglage accepté au lancement, un accord sur le reste, qui nomme ce qu'il ne couvre pas", () => {
  const racine = lance(ACCEPTEE);
  const texte = chantier(ACCEPTEE + PUCES_RESTE);
  commiter(racine, { ...MOINS, ...RESTE, [CHANTIER]: texte });
  assert.match(unprovenClaims(racine, texte).join("\n"), /x\.mjs \(aucun accord du relecteur/);
  const d = lancer(racine, "diff");
  assert.equal(d.code, 0, d.sortie);
  assert.match(d.sortie, /mis de côté, accepté par l'humain/);
  assert.match(d.sortie, /réglage affaibli.*attestationsInCi/);
  assert.match(
    d.sortie,
    /l'étape de CI prévient\n\s+sans bloquer \(validé par le demandeur/,
    "le texte exact de la puce, pour le relecteur",
  );
  const r = enregistrer(racine);
  assert.equal(r.code, 0, r.sortie);
  assert.match(r.sortie, /ne couvre pas.*attestationsInCi/);
  assert.deepEqual(unprovenClaims(racine, texte), []);
  assert.match(registre(racine)[0].except.join(), /attestationsInCi/);
  const ligne = /^- \*\*Accords sans l'humain.*$/m.exec(journalPlan(racine, CHANTIER, texte).text)[0];
  assert.match(ligne, /« aucune assertion perdue.*» \(ne couvre pas, accepté par l'humain : .*attestationsInCi/);
  assert.equal(limiter(racine, "lié").code, 0, "une limite liée suit le même accord");
  assert.equal(journalPlan(racine, CHANTIER, texte).problem, undefined);
});

test("QUA-383 : en anglais aussi, par le sondage drwil-accept ; un test affaibli s'accepte par son fichier", () => {
  const puce = `- \`${ESSAI}\` — doubled case (approved by the requester on 2026-12-31)\n`;
  const racine = lance("", { cfg: { ...CFG_VERSION, lang: "en" } });
  commiter(racine, { [ESSAI]: TEST_MOINS, [CHANTIER]: chantier(puce) });
  const refus = enregistrer(racine, "agree");
  assert.equal(refus.code, 1);
  assert.match(refus.sortie, /only the human can accept it.*test with fewer assertions.*poll accept/);
  assert.ok(accepter(racine));
  assert.match(lancer(racine, "diff").sortie, /set aside, accepted by the human/);
  assert.match(enregistrer(racine, "agree").sortie, /does not cover.*fewer assertions/);
  assert.match(journalPlan(racine, CHANTIER, chantier(puce)).text, /\(does not cover, accepted by the human: .*fewer assertions/);
});

test("QUA-383 : un affaiblissement non désigné à côté d'un accepté refuse tout accord, et lui seul est nommé", () => {
  const racine = lance(ACCEPTEE);
  indexer(racine, { ...MOINS, [ESSAI]: TEST_MOINS });
  const r = enregistrer(racine);
  assert.equal(r.code, 1);
  assert.match(r.sortie, /test à moins d'assertions/);
  assert.doesNotMatch(r.sortie, /attestationsInCi/);
  assert.equal(lancer(racine, "diff").code, 1);
  assert.equal(existsSync(join(racine, REGISTER)), false);
});

test("QUA-383 : lecture impossible, registre ou configuration retirés ne sont jamais mis de côté, même acceptés", () => {
  const puces = `- \`docs/contracts.md\` — x ${HUMAIN}\n- \`.drwil/ia-first.json\` — x ${HUMAIN}\n`;
  for (const [fichiers, dit] of [
    [{ "docs/contracts.md": null }, /registre des contrats retiré/],
    [{ ".drwil/ia-first.json": null }, /(configuration des contrôles retirée|configuration of the checks removed)/],
    [{ ".drwil/ia-first.json": "{" }, /lecture impossible, comptée/],
  ]) {
    const racine = lance(puces);
    indexer(racine, fichiers);
    const r = enregistrer(racine);
    assert.equal(r.code, 1);
    assert.match(r.sortie, dit);
  }
});

test("QUA-383 : une puce « validée par la preuve et le relecteur » sur un élément mis de côté est refusée, malgré l'accord", () => {
  const racine = lance(ACCEPTEE);
  const puces = `${ACCEPTEE}- \`.drwil/ia-first.json\` — réglage ${PREUVE}\n- \`${HOOK}\` — refuse davantage ${PREUVE}\n`;
  commiter(racine, { ...MOINS, [HOOK]: "export const x = 1;\n", [CHANTIER]: chantier(puces) });
  assert.equal(enregistrer(racine).code, 0);
  const refus = unprovenClaims(racine, chantier(puces));
  assert.equal(refus.length, 1);
  assert.match(refus[0], /^\.drwil\/ia-first\.json \(.*mis de côté/);
});

test("QUA-384 : une puce écrite, ajoutée, retouchée d'un octet ou renommée par l'agent n'ouvre aucun accord", () => {
  const autre = `- \`${HOOK}\` — autre ${HUMAIN}\n`;
  const nonCommitee = { avant: (r) => indexer(r, { [CHANTIER]: chantier(ACCEPTEE) }) };
  for (const [cas, racine, puces] of [
    ["ajoutée après le lancement", lance(autre), autre + ACCEPTEE],
    ["lancement sans l'humain", lance(ACCEPTEE, { human: false }), ACCEPTEE],
    ["écrite sans être commitée juste avant le lancement", lance("", nonCommitee), ACCEPTEE],
    ["un espace de plus en fin de puce", lance(ACCEPTEE), ACCEPTEE.replace(/\n$/, " \n")],
    ["un espace de moins dans la suite", lance(ACCEPTEE), ACCEPTEE.replace("\n  sans", "\n sans")],
    ["ligne ajoutée à la puce", lance(ACCEPTEE), `${ACCEPTEE}  et le reste aussi\n`],
    ["renommée", lance(ACCEPTEE.replace(REGLAGE, "releases")), ACCEPTEE],
    ["mention changée", lance(ACCEPTEE.replace(HUMAIN, PREUVE)), ACCEPTEE],
    ["acceptée pour une autre fiche seulement", lance("", { queue: [SUIVANTE] }), ACCEPTEE],
  ]) {
    commiter(racine, { ...MOINS, [CHANTIER]: chantier(puces) });
    const r = enregistrer(racine);
    assert.equal(r.code, 1, cas);
    assert.match(r.sortie, /seul l'humain peut l'accepter.*attestationsInCi.*poll accept/, cas);
    assert.equal(existsSync(join(racine, REGISTER)), false, cas);
    assert.equal(lancer(racine, "diff").code, 1, cas);
    const verdict = { kind: "verdict", digest: empreinte(racine), verdict: "agree", fact: "x", at: "2026-01-01", brief: CHANTIER };
    ecrire(racine, { [REGISTER]: JSON.stringify([verdict]) });
    assert.match(accordProblem(racine, { aside: true }), /attestationsInCi/, `${cas} : un accord écrit à la main n'y change rien`);
  }
});

test("QUA-384 : deux puces pour un même élément : la puce acceptée seule est donnée au relecteur, jamais celle de l'agent", () => {
  const racine = lance(ACCEPTEE);
  const deux = `${ACCEPTEE}- \`${REGLAGE}\` — l'étape de CI est retirée ${HUMAIN}\n`;
  commiter(racine, { ...MOINS, [CHANTIER]: chantier(deux) });
  const d = lancer(racine, "diff");
  assert.equal(d.code, 0, d.sortie);
  assert.match(d.sortie, /l'étape de CI prévient/);
  assert.doesNotMatch(d.sortie, /est retirée/);
});

test("QUA-384 : le sondage accepté couvre la puce qu'il a montrée, pas sa retouche ; le retour en SCOPING l'oublie", async () => {
  const racine = lance("");
  commiter(racine, { ...MOINS, [CHANTIER]: chantier(ACCEPTEE) });
  assert.match(accepter(racine), /1 puce/);
  assert.equal(enregistrer(racine).code, 0);
  commiter(racine, { [CHANTIER]: chantier(ACCEPTEE.replace("prévient", "se tait")) });
  assert.equal(enregistrer(racine).code, 1);
  commiter(racine, { [CHANTIER]: chantier(ACCEPTEE) });
  assert.equal(lancer(racine, "diff").code, 0, "remise au texte accepté, elle compte de nouveau");
  assert.equal((await move(racine, { to: "SCOPING" })).code, 0);
  assert.equal(lancer(racine, "diff").code, 1, "plus de fiche active, plus rien de mis de côté");
  const relance = start(racine, CHANTIER, { human: false });
  assert.equal(relance.code, 0, relance.message);
  assert.equal(lancer(racine, "diff").code, 1, "relancée sans l'humain, sa puce n'est plus acceptée");
});

test("QUA-384 : chantier rouvert : seule la puce restaurée telle qu'acceptée compte ; la barrière demande l'humain comme avant", () => {
  const racine = lance(ACCEPTEE);
  commiter(racine, MOINS);
  commiter(racine, { [CHANTIER]: null }, "clôture");
  assert.equal(lancer(racine, "diff").code, 1, "fiche supprimée : rien n'est mis de côté");
  ecrire(racine, { ".drwil/state.json": JSON.stringify({ ...etatDe(racine), reopened: { pr: 4 } }) });
  commiter(racine, { [CHANTIER]: chantier(ACCEPTEE) }, "réouverture");
  indexer(racine, { [HOOK]: "export const x = 1;\n" });
  assert.equal(enregistrer(racine).code, 0);
  assert.equal(limiter(racine, "lié").code, 0);
  const b = barriere(racine);
  assert.equal(b.status, "fail", "la barrière au commit ne change pas");
  assert.match(b.problems[0], /affaiblit.*attestationsInCi/);
  indexer(racine, { [CHANTIER]: chantier(ACCEPTEE.replace("prévient", "se tait")) });
  assert.equal(enregistrer(racine).code, 1);
});

test("QUA-384 : la file garde pour chaque fiche ses puces acceptées au lancement ; un fichier d'acceptation d'une autre forme n'en donne aucune", () => {
  const racine = lance("", { queue: [SUIVANTE] });
  const { queue: _file, ...etat } = etatDe(racine);
  ecrire(racine, { ".drwil/state.json": JSON.stringify({ ...etat, active_brief: SUIVANTE }) });
  indexer(racine, MOINS);
  assert.equal(lancer(racine, "diff").code, 0);
  const fichier = ".drwil/evidence/acceptance.json";
  const lu = JSON.parse(readFileSync(join(racine, fichier), "utf8"));
  for (const bullets of [undefined, "sha256:x", {}, [null]]) {
    ecrire(racine, { [fichier]: JSON.stringify({ ...lu, [SUIVANTE]: { ...lu[SUIVANTE], bullets } }) });
    assert.equal(lancer(racine, "diff").code, 1);
  }
});

test("QUA-383 QUA-384 : le relecteur reçoit aussi les puces acceptées que nul affaiblissement ne désigne, jamais une puce non acceptée", () => {
  const adoucie = `- \`QUA-1\` — un cas retiré\n  de la règle ${HUMAIN}\n`;
  const nonAcceptee = `- \`${HOOK}\` — refuse moins ${HUMAIN}\n`;
  const racine = lance(ACCEPTEE + adoucie);
  const texte = chantier(ACCEPTEE + adoucie + nonAcceptee);
  commiter(racine, { ...MOINS, "docs/contracts.md": CONTRATS.replace("strict", "souple"), [CHANTIER]: texte });
  const d = lancer(racine, "diff");
  assert.equal(d.code, 0, d.sortie);
  const [avant, listees] = d.sortie.split("autres puces de la fiche dont l'humain a accepté le texte exact");
  assert.match(avant, /l'étape de CI prévient/);
  assert.match(listees, /un changement qui exige moins.*\n {4}- `QUA-1` — un cas retiré\n {6}de la règle \(validé par le demandeur/);
  assert.doesNotMatch(listees, /l'étape de CI prévient/, "celle d'un affaiblissement mis de côté est déjà donnée avec lui");
  assert.doesNotMatch(d.sortie, /refuse moins/);
  // La règle mécanique ne bouge pas : un affaiblissement nommé que nulle puce acceptée ne désigne refuse toujours l'accord.
  indexer(racine, { [ESSAI]: TEST_MOINS });
  assert.equal(enregistrer(racine).code, 1);
  // Lancée avant l'acceptation des puces : rien n'est listé, puis le sondage fait accepter la puce du contrat.
  for (const [lang, dit] of [
    ["fr", /autres puces de la fiche dont l'humain a accepté/],
    ["en", /other bullets of the brief whose exact text the human accepted/],
  ]) {
    const ancienne = lance("", { cfg: { ...CFG_VERSION, lang } });
    commiter(ancienne, { "docs/contracts.md": CONTRATS.replace("strict", "souple"), [CHANTIER]: chantier(adoucie + nonAcceptee) });
    assert.doesNotMatch(lancer(ancienne, "diff").sortie, dit);
    assert.ok(accepter(ancienne));
    const apres = lancer(ancienne, "diff").sortie;
    assert.match(apres, dit);
    assert.match(apres, /un cas retiré/);
    assert.doesNotMatch(apres, /refuse moins/);
  }
});

test("QUA-383 : chaque règle qui demande que rien ne soit affaibli pour une puce du relecteur ou une limite nomme l'exception acceptée par l'humain", () => {
  const lire = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8").replace(/\s+/g, " ");
  const registre = lire("docs/contracts.md");
  const regle = (id) => registre.split(`## ${id} — `)[1].split("**Périmètre**")[0];
  for (const id of ["QUA-023", "QUA-253"])
    assert.match(regle(id), /rien n'est affaibli, sauf l'affaiblissement dont l'humain a accepté la puce exacte \(QUA-364, QUA-383\)/, id);
  assert.match(LIMIT_TEXTS.fr.aloneRule, /aucun affaiblissement, sauf celui dont l'humain a accepté la puce exacte,/);
  const en = /names no weakening, except one whose exact bullet the human accepted,/;
  assert.match(LIMIT_TEXTS.en.aloneRule, en);
  assert.match(lire("docs/recipes/review-before-closing.md"), en);
  assert.match(lire("docs/ia-first/8-conduct-rules.md"), /A weakening the human accepted does not stop the review of the rest/);
});

test("QUA-384 : le sondage ne montre que la puce qui manque à l'accord ; ni celle d'un registre retiré, ni celle déjà acceptée au lancement", () => {
  const essai = `- \`${ESSAI}\` — cas doublé ${HUMAIN}\n`;
  const registreRetire = `- \`docs/contracts.md\` — registre ${HUMAIN}\n`;
  const racine = lance(ACCEPTEE);
  const texte = chantier(ACCEPTEE + essai + registreRetire + PUCES_RESTE);
  commiter(racine, { ...MOINS, [ESSAI]: TEST_MOINS, "docs/contracts.md": null, [CHANTIER]: texte });
  const { question } = acceptancePoll(racine).poll.questions[0];
  assert.match(question, /cas doublé/);
  assert.doesNotMatch(question, /l'étape de CI|registre|refuse davantage/);
  assert.match(accepter(racine), /1 puce/);
  assert.equal(enregistrer(racine).code, 1, "un registre retiré ne se met jamais de côté");
  commiter(racine, { "docs/contracts.md": CONTRATS });
  assert.equal(enregistrer(racine).code, 0, "les deux acceptées, au lancement et au sondage, comptent ensemble");
});
