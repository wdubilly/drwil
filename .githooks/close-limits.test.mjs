import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { close } from "./close.mjs";
import { limitProblems } from "./close-limits.mjs";
import { move } from "./state.mjs";

// Voir scope-gate.test.mjs : des GIT_* hérités feraient agir les tests sur le dépôt qui les lance.
for (const nom of Object.keys(process.env)) if (nom.startsWith("GIT_")) delete process.env[nom];

let dossiers = [];
afterEach(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  dossiers = [];
});
const dossier = () => {
  const d = mkdtempSync(join(tmpdir(), "drwil-limites-"));
  dossiers.push(d);
  return d;
};

const FICHE = "docs/projects/exemple.md";
const LIMITE = "docs/intentions/limite-a.md";
const git = (racine, ...args) => {
  const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t.invalid", "-c", "core.hooksPath=/dev/null", ...args], {
    cwd: racine,
    encoding: "utf8",
  });
  assert.equal(r.status, 0, `git ${args.join(" ")} : ${r.stderr}`);
  return r.stdout.trim();
};
const ecrire = (racine, fichiers) => {
  for (const [chemin, contenu] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(racine, chemin)), { recursive: true });
    writeFileSync(join(racine, chemin), contenu);
  }
};
const fiche = (intention = "") =>
  `# Projet : Exemple\n\n**Statut** : cadré le 2026-11-07.\n${intention}\n<!-- scope\nfiles:\n  - src/a.mjs\n-->\n\n## Critères d'acceptation\n\n- Un critère — \`QUA-001\`\n\n## 6. Increments\n\n- **Lot 1** [IA] : tout.\n\n## 7. Reprise\n\nRien.\n`;
const INTENTION = (titre) => `# Intention : ${titre}\n\n**Statut** : relevé le 2026-11-07.\n`;
const etat = (racine, activite, limits) =>
  ecrire(racine, {
    ".drwil/state.json": JSON.stringify({
      version: 1,
      activity: activite,
      active_brief: FICHE,
      active_request: null,
      since: null,
      ...(limits ? { limits } : {}),
    }),
  });

/**
 * Dépôt temporaire : master avec un contrat et une intention, branche chantier/exemple avec la fiche, l'index et
 * une fiche d'intention `LIMITE` ajoutée par la branche (commitée), état `activite` avec les réponses `limits`.
 */
function depot({ activite = "CLOSING", limits, lang, intention = "" } = {}) {
  const racine = dossier();
  git(racine, "init", "-q", "-b", "master");
  ecrire(racine, {
    ".drwil/ia-first.json": JSON.stringify({ ...(lang ? { lang } : {}), contractPrefixes: ["QUA"] }),
    ".gitignore": ".drwil/state.json\n.drwil/evidence/\n",
    "docs/contracts.md": "# Contrats\n\n## QUA-001 — Un\n",
    "docs/intentions/ancienne.md": INTENTION("ancienne"),
  });
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "-m", "initial");
  git(racine, "checkout", "-q", "-b", "chantier/exemple");
  ecrire(racine, {
    [FICHE]: fiche(intention),
    "docs/projects/pending.md": "# Index\n\n- [ ] [IA] Exemple — `docs/projects/exemple.md`.\n",
    [LIMITE]: INTENTION("limite a"),
  });
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "-m", "cadrage et limite");
  etat(racine, activite, limits);
  return racine;
}

/** Évidence de verify pour HEAD : ce que la clôture complète exige. */
function evidence(racine) {
  const contenu = {
    status: "pass",
    commit: git(racine, "rev-parse", "HEAD"),
    dirtyWorktree: false,
    evidence: [{ id: "QUA-001", status: "pass", checks: [{ id: "tests-qua-001", status: "ok", summary: "ok" }], manual: null }],
  };
  ecrire(racine, { ".drwil/evidence/verify-2026-11-07T10-00-00-000Z.json": JSON.stringify(contenu) });
}

/** Dossier de journaux de Claude Code vide : la clôture n'en mesure rien. */
const journaux = () => dossier();

test("QUA-264 : une fiche d'intention ajoutée par la branche sans réponse « Noter en intention » refuse la clôture avant toute écriture, en nommant la limite et le sondage", () => {
  const racine = depot();
  const refus = close(racine, { logs: journaux() });
  assert.equal(refus.code, 1);
  assert.match(
    refus.message,
    /^Avant le commit, ce qui ferait échouer la clôture :\n {2}⚠ `docs\/intentions\/limite-a\.md` : fiche d'intention/,
  );
  assert.match(refus.message, /sans réponse « Noter en intention » de l'humain/);
  assert.match(refus.message, /sondage des limites \(en-tête `drwil-limite`, une question nommant ce chemin/);
  assert.ok(existsSync(join(racine, FICHE)), "fiche gardée");
  assert.match(readFileSync(join(racine, "docs/projects/pending.md"), "utf8"), /exemple/, "index intact");
  assert.ok(!existsSync(join(racine, "docs/preuves/exemple.md")), "aucune preuve écrite");
  assert.ok(!existsSync(join(racine, ".drwil/usage.jsonl")), "aucune consommation consignée");

  const verif = close(racine, { check: true });
  assert.equal(verif.code, 1);
  assert.match(verif.message, /⚠ `docs\/intentions\/limite-a\.md` : fiche d'intention ajoutée par la branche/);
});

test("QUA-264 : une limite répondue « Traiter maintenant » qui finit en fiche d'intention refuse la clôture ; répondue « Noter en intention », elle passe", () => {
  const racine = depot({ limits: [{ intent: LIMITE, choice: "now" }] });
  const refus = close(racine, { logs: journaux() });
  assert.equal(refus.code, 1);
  assert.match(
    refus.message,
    /`docs\/intentions\/limite-a\.md` : limite répondue « Traiter maintenant » par l'humain, devenue fiche d'intention/,
  );
  assert.match(refus.message, /`drwil-limite`/);
  assert.ok(existsSync(join(racine, FICHE)), "fiche gardée");

  etat(racine, "CLOSING", [{ intent: LIMITE, choice: "note" }]);
  assert.deepEqual(limitProblems(racine, readFileSync(join(racine, FICHE), "utf8")), []);
  evidence(racine);
  const r = close(racine, { logs: journaux() });
  assert.doesNotMatch(r.message, /limite-a/, r.message);
  assert.ok(!existsSync(join(racine, FICHE)), "réponse « Noter en intention » : la clôture passe");
});

test("QUA-264 : l'intention d'origine de la fiche, le README, les notes, une intention venue de la branche principale ne comptent pas ; une fiche non commitée compte", () => {
  const racine = depot({ intention: "**Intention** : `docs/intentions/origine.md`\n", limits: [{ intent: LIMITE, choice: "note" }] });
  git(racine, "checkout", "-q", "master");
  ecrire(racine, { "docs/intentions/venue-de-master.md": INTENTION("venue de master") });
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "-m", "intention sur master");
  git(racine, "checkout", "-q", "chantier/exemple");
  git(racine, "merge", "-q", "--no-edit", "master");
  ecrire(racine, {
    "docs/intentions/origine.md": INTENTION("origine"),
    "docs/intentions/README.md": "# Intentions\n",
    "docs/intentions/notes.md": INTENTION("notes"),
  });
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "-m", "origine, readme, notes");
  const texte = readFileSync(join(racine, FICHE), "utf8");
  assert.deepEqual(limitProblems(racine, texte), []);

  ecrire(racine, { "docs/intentions/non-commitee.md": INTENTION("non commitée") });
  const signaux = limitProblems(racine, texte);
  assert.equal(signaux.length, 1);
  assert.match(signaux[0], /^`docs\/intentions\/non-commitee\.md` : fiche d'intention ajoutée par la branche/);
});

test("QUA-264 : le refus est dit en quittant BUILD (ce qui ferait échouer la clôture), et en anglais", async () => {
  const racine = depot({ activite: "BUILD" });
  const m = await move(racine, { to: "EVIDENCE" });
  assert.equal(m.code, 0, m.message);
  assert.match(m.message, /Ce qui ferait échouer la clôture/);
  assert.match(m.message, /`docs\/intentions\/limite-a\.md` : fiche d'intention ajoutée par la branche/);

  const en = depot({ lang: "en", limits: [{ intent: LIMITE, choice: "now" }] });
  const refus = close(en, { logs: journaux() });
  assert.equal(refus.code, 1);
  assert.match(refus.message, /`docs\/intentions\/limite-a\.md`: limit answered « Handle now » by the human, turned into an intent brief/);
  const sans = depot({ lang: "en" });
  assert.match(close(sans, { check: true }).message, /intent brief added by the branch without the human's « Record as intent » answer/);
});

test("QUA-264 : une intention ajoutée par un commit de cadrage (fiches et intentions seules, sans la fiche active) ne demande pas la réponse ; ailleurs, si", () => {
  const racine = depot({ limits: [{ intent: LIMITE, choice: "note" }] });
  const CADREE = "docs/intentions/cadree.md";
  ecrire(racine, {
    "docs/projects/autre.md": "# Projet : autre\n",
    "docs/projects/pending.md":
      "# Index\n\n- [ ] [IA] Exemple — `docs/projects/exemple.md`.\n- [ ] [IA] Autre — `docs/projects/autre.md`.\n",
    [CADREE]: INTENTION("cadrée en BUILD"),
  });
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "-m", "cadrage en BUILD\n\nDrwil-Brief: docs/projects/exemple.md");
  ecrire(racine, { [CADREE]: INTENTION("cadrée en BUILD, précisée") });
  const texte = readFileSync(join(racine, FICHE), "utf8");
  assert.deepEqual(limitProblems(racine, texte), [], "cadrage commité, puis modifié dans l'arbre de travail");
  assert.doesNotMatch(close(racine, { check: true }).message, /cadree\.md/);

  // Le même ajout, commité avec du code, ou avec la fiche active : une limite, jugée comme avant.
  for (const [nom, autre] of [
    ["avec-code.md", { "src/a.mjs": "export const a = 1;\n" }],
    ["avec-fiche.md", { [FICHE]: `${texte}\nRemarque.\n` }],
  ]) {
    ecrire(racine, { [`docs/intentions/${nom}`]: INTENTION(nom), ...autre });
    git(racine, "add", "-A");
    git(racine, "commit", "-q", "-m", `intention ${nom}`);
  }
  const signaux = limitProblems(racine, texte).join("\n");
  assert.match(signaux, /`docs\/intentions\/avec-code\.md` : fiche d'intention ajoutée par la branche/);
  assert.match(signaux, /`docs\/intentions\/avec-fiche\.md` : fiche d'intention ajoutée par la branche/);
  assert.doesNotMatch(signaux, /cadree\.md/);

  // Une limite répondue « Traiter maintenant » reste refusée, même commitée comme un cadrage.
  etat(racine, "CLOSING", [{ intent: CADREE, choice: "now" }]);
  assert.match(limitProblems(racine, texte).join("\n"), /`docs\/intentions\/cadree\.md` : limite répondue « Traiter maintenant »/);
});

const JOURNAL = "docs/projects/journal.md";
const lire = (racine, chemin) => readFileSync(join(racine, chemin), "utf8");
const avecScope = (...chemins) => fiche().replace("  - src/a.mjs\n", ["src/a.mjs", ...chemins].map((c) => `  - ${c}\n`).join(""));
const commiter = (racine, message) => {
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "-m", message);
};

/**
 * Dépôt de `depot` dont le cadrage est fusionné dans la branche principale `principale` (lancement : `src/a.mjs`), puis
 * la fiche élargie de `ajouts` sur la branche du chantier ; évidence de HEAD, journal `journal` s'il est donné.
 */
function depotElargi({ ajouts = [], limits, lang, principale = "master", journal } = {}) {
  const racine = depot({ limits, lang });
  if (journal) {
    ecrire(racine, { [JOURNAL]: journal });
    commiter(racine, "journal");
  }
  git(racine, "branch", "-f", "master", "HEAD");
  if (principale !== "master") git(racine, "branch", "-m", "master", principale);
  git(racine, "checkout", "-q", "-b", "workstream/exemple");
  ecrire(racine, { [FICHE]: avecScope(...ajouts), "src/a.mjs": "export const a = 1;\n" });
  commiter(racine, "lot 1, périmètre élargi");
  evidence(racine);
  return racine;
}
const clore = (racine) => {
  const r = close(racine, { logs: journaux() });
  assert.equal(r.code, 0, r.message);
  return r;
};

test("QUA-360 : la clôture écrit dans l'entrée du journal les chemins ajoutés au bloc scope depuis le lancement, et chaque limite avec sa catégorie et la réponse ; --check l'annonce sans rien écrire", () => {
  const avant = "# Journal\n\n## Ancien\n\nRien.\n\n## 2026-12-27 — Exemple\n\n- **Défaut** : un.\n\n## Suivant\n\nÀ venir.\n";
  const racine = depotElargi({
    ajouts: ["src/b.mjs", "docs/x.md"],
    journal: avant,
    limits: [
      { intent: LIMITE, choice: "now", category: "blocking" },
      { intent: "docs/intentions/limite-b.md", choice: "note", category: "peripheral" },
      { intent: "docs/intentions/limite-c.md", choice: "note" },
    ],
  });
  const compte =
    "2 chemins ajoutés au bloc scope depuis le lancement — src/b.mjs, docs/x.md ; limites soumises à l'humain : 3 — " +
    "docs/intentions/limite-a.md (bloquant, « Traiter maintenant »), docs/intentions/limite-b.md (périphérique, « Noter en intention »), " +
    "docs/intentions/limite-c.md (sans catégorie, « Noter en intention »).";
  const vu = close(racine, { check: true });
  assert.equal(vu.code, 0, vu.message);
  assert.ok(vu.message.includes(`Élargissement du périmètre, à écrire dans l'entrée du journal à la clôture : ${compte}`), vu.message);
  assert.equal(lire(racine, JOURNAL), avant, "--check n'écrit rien");

  const r = clore(racine);
  assert.match(r.message, /Élargissement du périmètre écrit dans l'entrée du journal : 2 chemins ajoutés, 3 limites\./);
  const journal = lire(racine, JOURNAL);
  assert.equal(
    journal,
    avant.replace(
      "- **Défaut** : un.\n",
      `- **Élargissement du périmètre** : ${compte}\n- **Défaut** : un.\n\n- **Preuve de clôture** : \`docs/preuves/exemple.md\`.\n`,
    ),
  );
  assert.match(clore(racine).message, /^clôture déjà faite/);
  assert.equal(lire(racine, JOURNAL), journal, "relancée : rien n'est réécrit ni doublé");
});

test("QUA-360 : zéro élargissement mesuré se dit, un chemin retiré ne compte pas ; sans entrée, la ligne suit la preuve ; en anglais aussi", () => {
  const racine = depotElargi();
  clore(racine);
  assert.match(
    lire(racine, JOURNAL),
    /## exemple\n\n- \*\*Preuve de clôture\*\* : `docs\/preuves\/exemple\.md`\.\n- \*\*Élargissement du périmètre\*\* : 0 chemin ajouté au bloc scope depuis le lancement ; limites soumises à l'humain : 0\.\n$/,
  );
  const echange = depotElargi();
  ecrire(echange, { [FICHE]: fiche().replace("src/a.mjs", "src/b.mjs\n  - ./src/b.mjs") });
  assert.match(close(echange, { check: true }).message, /: 1 chemin ajouté au bloc scope depuis le lancement — src\/b\.mjs ;/);

  const en = depotElargi({
    lang: "en",
    ajouts: ["src/b.mjs"],
    limits: [
      { intent: LIMITE, choice: "note", category: "related" },
      { intent: "docs/intentions/b.md", choice: "now" },
    ],
  });
  const compte =
    "1 path added to the scope block since the start — src/b.mjs; limits put to the human: 2 — " +
    "docs/intentions/limite-a.md (related, « Record as intent »), docs/intentions/b.md (no category, « Handle now »).";
  const vu = close(en, { check: true }).message;
  assert.ok(vu.includes(`Scope widening, to be written in the journal entry at closing: ${compte}`), vu);
  assert.match(clore(en).message, /Scope widening written in the journal entry: 1 path added, 2 limits\./);
  assert.ok(lire(en, JOURNAL).endsWith(`- **Scope widening**: ${compte}\n`), lire(en, JOURNAL));
  assert.match(clore(depotElargi({ lang: "en" })).message, /0 paths added, 0 limits\./);
});

test("QUA-360 : la base suit la branche principale déjà intégrée, origin comprise, et une branche principale d'un autre nom", () => {
  const racine = depotElargi({ ajouts: ["src/b.mjs"] });
  // origin/master avance (le master local reste en retard), puis est intégrée dans la branche du chantier.
  git(racine, "checkout", "-q", "-b", "distante", "master");
  ecrire(racine, { "src/z.mjs": "export const z = 1;\n" });
  commiter(racine, "autre chantier");
  git(racine, "update-ref", "refs/remotes/origin/master", "HEAD");
  git(racine, "checkout", "-q", "workstream/exemple");
  git(racine, "merge", "-q", "--no-edit", "origin/master");
  assert.match(close(racine, { check: true }).message, /: 1 chemin ajouté au bloc scope depuis le lancement — src\/b\.mjs ;/);

  const tronc = depotElargi({ principale: "tronc", ajouts: ["src/b.mjs"] });
  assert.match(close(tronc, { check: true }).message, /: non mesuré, branche principale introuvable \(DRWIL_BASE, origin\/HEAD/);
  git(tronc, "update-ref", "refs/remotes/origin/tronc", "tronc");
  git(tronc, "symbolic-ref", "refs/remotes/origin/HEAD", "refs/remotes/origin/tronc");
  assert.match(close(tronc, { check: true }).message, /: 1 chemin ajouté au bloc scope/);
});

test("QUA-360 : sans mesure possible, « non mesuré » et pourquoi, jamais zéro ; la clôture n'est pas refusée", () => {
  const creee = depot({ limits: [{ intent: LIMITE, choice: "note", category: "related" }] });
  evidence(creee);
  const base = git(creee, "rev-parse", "master").slice(0, 10);
  assert.match(clore(creee).message, /Élargissement du périmètre écrit dans l'entrée du journal : non mesuré, 1 limite\./);
  assert.ok(
    lire(creee, JOURNAL).includes(
      `- **Élargissement du périmètre** : non mesuré, fiche introuvable à la base de fusion ${base} ; limites soumises à l'humain : 1 — ${LIMITE} (lié, « Noter en intention »).`,
    ),
    lire(creee, JOURNAL),
  );

  const surPrincipale = depotElargi({ ajouts: ["src/b.mjs"] });
  git(surPrincipale, "branch", "-f", "master", "HEAD");
  assert.match(close(surPrincipale, { check: true }).message, /: non mesuré, aucun commit de la branche depuis la branche principale/);

  const illisible = depotElargi({ lang: "en" });
  ecrire(illisible, { [FICHE]: fiche().replace("files:", "fichiers:") });
  assert.match(close(illisible, { check: true }).message, /: not measured, unreadable scope block in the brief at closing;/);
  const sansBloc = depotElargi({ ajouts: ["src/b.mjs"] });
  git(sansBloc, "checkout", "-q", "master");
  ecrire(sansBloc, { [FICHE]: "# Projet : Exemple\n" });
  commiter(sansBloc, "fiche sans bloc");
  git(sansBloc, "checkout", "-q", "workstream/exemple");
  git(sansBloc, "merge", "-q", "-s", "ours", "--no-edit", "master");
  assert.match(close(sansBloc, { check: true }).message, /: non mesuré, bloc scope illisible dans la fiche au lancement ;/);

  const anglaise = depot({ lang: "en", limits: [{ intent: LIMITE, choice: "note" }] });
  assert.match(
    close(anglaise, { check: true }).message,
    /: not measured, brief not found at the merge base [0-9a-f]{10}; limits put to the human: 1 —/,
  );

  // L'état suit une autre fiche : ses limites ne sont pas celles de cette clôture.
  const AUTRE = "docs/projects/autre.md";
  for (const [lang, annonce, ecrit] of [
    [
      undefined,
      /limites soumises à l'humain : non lues, l'état ne suit pas cette fiche ou se lit mal\./,
      /: non mesuré, limites non lues\./,
    ],
    ["en", /limits put to the human: not read, the state does not follow this brief or is invalid\./, /: not measured, limits not read\./],
  ]) {
    const autre = depotElargi({ lang, limits: [{ intent: LIMITE, choice: "note", category: "related" }] });
    ecrire(autre, { [AUTRE]: fiche() });
    assert.match(close(autre, { check: true, brief: AUTRE }).message, annonce);
    assert.match(close(autre, { brief: AUTRE, logs: journaux() }).message, ecrit);
  }
});

test("QUA-360 : un chantier rouvert puis reclos réécrit la ligne à sa place ; sans la fiche, la mesure déjà écrite reste", () => {
  const racine = depotElargi({ ajouts: ["src/b.mjs"], journal: "# J\n\n## exemple\n\nDécision.\n" });
  clore(racine);
  const premier = lire(racine, JOURNAL);
  assert.match(premier, /## exemple\n\n- \*\*Élargissement du périmètre\*\* : 1 chemin ajouté .*\n\nDécision\.\n\n- \*\*Preuve/);
  // L'agent a replié la ligne ; la réouverture rend la fiche, élargie encore.
  ecrire(racine, { [JOURNAL]: premier.replace("; limites", ";\n  limites"), [FICHE]: avecScope("src/b.mjs", "src/c.mjs") });
  clore(racine);
  const second = lire(racine, JOURNAL);
  assert.equal(second, premier.replace("1 chemin ajouté", "2 chemins ajoutés").replace("src/b.mjs", "src/b.mjs, src/c.mjs"));

  // Preuve perdue, fiche déjà retirée : la clôture suit son cours sans remplacer la mesure par « non mesuré ».
  rmSync(join(racine, "docs/preuves/exemple.md"));
  close(racine, { logs: journaux() });
  assert.equal(lire(racine, JOURNAL), second);
  assert.doesNotMatch(close(racine, { check: true }).message, /largissement/, "fiche partie : déjà compté, rien à annoncer");
  ecrire(racine, { [JOURNAL]: "# J\n" });
  rmSync(join(racine, "docs/preuves/exemple.md"));
  close(racine, { logs: journaux() });
  assert.match(lire(racine, JOURNAL), /du périmètre\*\* : non mesuré, fiche absente de la copie de travail ;/);
});

test("QUA-360 : aucun refus dû au compte — un chemin jamais créé n'est pas une citation, un motif se lit ; un journal ambigu refuse comme avant, le compte annoncé", () => {
  const racine = depotElargi({
    ajouts: ["JAMAIS-CREE.md", "src/vues/ecran*", "src/**"],
    journal: "# J\n\n## exemple\n",
    limits: [{ intent: "docs/intentions/traitee.md", choice: "now", category: "related" }],
  });
  assert.match(clore(racine).message, /Rien ne ferait échouer la clôture/);
  const journal = lire(racine, JOURNAL);
  assert.match(
    journal,
    /## exemple\n\n- \*\*Élarg.* : 3 chemins ajoutés .* — JAMAIS-CREE\.md, `src\/vues\/ecran\*`, `src\/\*\*` ;.*\n\n- \*\*Preuve/,
  );
  assert.doesNotMatch(journal, /`JAMAIS-CREE\.md`|`docs\/intentions\/traitee\.md`/);

  const ambigu = depotElargi({ ajouts: ["src/b.mjs"], journal: "# J\n\n## exemple\n\nUn.\n\n## Exemple\n\nDeux.\n" });
  const vu = close(ambigu, { check: true });
  assert.equal(vu.code, 1);
  assert.match(vu.message, /2 entrées correspondent/);
  assert.match(vu.message, /1 chemin ajouté au bloc scope/);
  assert.equal(close(ambigu, { logs: journaux() }).code, 1);
  assert.ok(existsSync(join(ambigu, FICHE)), "fiche gardée");
});
