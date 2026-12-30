// QUA-365, QUA-366, QUA-367 : l'accord du relecteur, lié au diff exact, sur de vrais dépôts git temporaires.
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
