// Lancer toute une suite de fiches en une réponse (QUA-375) : le hook livré, joué dans des projets jetables installés par
// `init`, reçoit les événements du sondage comme l'outil les envoie. Hors des fichiers kit-<thème>, dont l'inventaire est figé.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { init } from "../dist/index.js";
import { moduleDe } from "./hooks-a-jour.mjs";
import { tmp, quiet, git, read, consignes, envTest } from "./kit-commun.mjs";

/** Projet jetable aux fiches de `fiches` ([nom, prête ?]), dans l'ordre de l'index, et de quoi jouer le sondage comme le ferait l'outil. */
async function projetSuite(fiches, { lang = "fr" } = {}) {
  const parent = tmp();
  const dir = join(parent, "projet");
  mkdirSync(dir);
  await quiet(() => init({ lang, targetDir: dir, tools: "claude", git: false }));
  const chemin = (nom) => `docs/projects/${nom}.md`;
  const ecrire = (nom, prete) =>
    writeFileSync(
      join(dir, chemin(nom)),
      `# Projet : ${nom}\n\n**Statut** : cadré le 2026-12-30.\n**Maturité** : prêt\n\n<!-- scope\nfiles:\n  - src/${nom}.ts\n-->\n\n## Critères d'acceptation\n\n- Essai — \`APP-001\`\n\n## Points à trancher\n\n${prete ? "Aucun." : "- [décision] reste à choisir"}\n\n## Incréments\n\n- **Lot 1** : essai\n`,
    );
  for (const [nom, prete] of fiches) ecrire(nom, prete);
  writeFileSync(
    join(dir, "docs/projects/pending.md"),
    `# Index\n\n## ${lang === "en" ? "Scoped briefs" : "Fiches cadrées"}\n\n${fiches.map(([nom]) => `- [ ] [P1] ${nom} — \`${chemin(nom)}\``).join("\n")}\n`,
  );
  git(dir, "init", "-q");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "init");
  const pretes = fiches.filter(([, prete]) => prete).map(([nom]) => chemin(nom));
  const liste = (chemins) => chemins.map((c, i) => `${i + 1}. ${c}`).join("\n");
  const toutes = (n) => (lang === "en" ? `All ready briefs (${n})` : `Toutes les fiches prêtes (${n})`);
  const claude = ({ options = [toutes(pretes.length), ...pretes.slice(0, 3)], affichees = pretes, autres = [] } = {}) => ({
    questions: [
      {
        question: `Que lancer ? Dans cet ordre :\n${liste(affichees)}`,
        header: "drwil-start",
        multiSelect: true,
        options: options.map((label) => ({ label })),
      },
      { question: "Où ?", header: "drwil-worktree", multiSelect: false, options: [{ label: "Nouveau worktree" }, { label: "Ce dossier" }] },
      ...autres,
    ],
  });
  const hook = (entree) =>
    spawnSync(process.execPath, [".claude/hooks/prompt-hook.mjs"], { cwd: dir, encoding: "utf8", input: JSON.stringify(entree) });
  const poser = (tool_input) => hook({ hook_event_name: "PreToolUse", tool_name: "AskUserQuestion", tool_input });
  const dit = (r) => JSON.parse(r.stdout).hookSpecificOutput.additionalContext;
  // L'événement tel que l'outil l'envoie : le sondage affiché, puis la réponse de l'humain.
  const repondre = (tool_input, choix, reste = { "Où ?": "Ce dossier" }) =>
    dit(
      hook({
        hook_event_name: "PostToolUse",
        tool_name: "AskUserQuestion",
        tool_input,
        tool_response: { ...tool_input, answers: { [tool_input.questions[0].question]: choix, ...reste } },
      }),
    );
  const etat = (d = dir) => (existsSync(join(d, ".drwil/state.json")) ? JSON.parse(read(d, ".drwil/state.json")) : null);
  return { parent, dir, chemin, ecrire, pretes, liste, toutes, claude, hook, poser, repondre, dit, etat };
}

// L'ordre de l'index n'est ni alphabétique ni celui des fichiers ; la fiche non prête est au milieu.
const SEPT = [
  ["socle", true],
  ["compte", true],
  ["export", true],
  ["a-trancher", false],
  ["alertes", true],
  ["zones", true],
  ["bilan", true],
];

test("QUA-375 : six fiches prêtes et une non prête : la réponse « Toutes les fiches prêtes (6) » lance la première et met les cinq autres en file, dans l'ordre de l'index", async () => {
  const p = await projetSuite(SEPT);
  const sondage = p.claude();
  assert.equal(p.poser(sondage).status, 0, "plus de quatre fiches : quatre options, toute la suite dans la question");
  assert.equal(p.etat(), null, "rien n'est lancé avant la réponse de l'humain");
  assert.match(p.repondre(sondage, p.toutes(6)), /✓ [\s\S]*BUILD \(lancé : docs\/projects\/socle\.md\)/);
  assert.equal(p.etat().activity, "BUILD");
  assert.deepEqual(
    [p.etat().active_brief, ...p.etat().queue],
    ["socle", "compte", "export", "alertes", "zones", "bilan"].map((n) => `docs/projects/${n}.md`),
  );
  assert.doesNotMatch(JSON.stringify(p.etat()), /a-trancher/);
});

test("QUA-375 : la liste a changé entre l'affichage et la réponse : refus avec les deux listes, rien n'est lancé", async () => {
  const p = await projetSuite(SEPT);
  const sondage = p.claude();
  assert.equal(p.poser(sondage).status, 0);
  p.ecrire("a-trancher", true);
  git(p.dir, "commit", "-qam", "tranché");
  const plus = p.repondre(sondage, p.toutes(6));
  assert.match(plus, /✗ .*a changé depuis l'affichage/);
  assert.match(plus, /4\. docs\/projects\/a-trancher\.md/);
  assert.equal(p.etat(), null);
  // Même nombre, autre fiche : le nombre seul ne suffit pas.
  p.ecrire("bilan", false);
  git(p.dir, "commit", "-qam", "bilan à trancher");
  assert.match(p.repondre(sondage, p.toutes(6)), /✗ .*a changé/);
  assert.equal(p.etat(), null);
  // Mêmes fiches, autre ordre dans l'index.
  p.ecrire("a-trancher", false);
  p.ecrire("bilan", true);
  const index = join(p.dir, "docs/projects/pending.md");
  const lignes = readFileSync(index, "utf8").split("\n");
  writeFileSync(index, [...lignes.slice(0, 4), lignes[5], lignes[4], ...lignes.slice(6)].join("\n"));
  git(p.dir, "commit", "-qam", "ordre");
  assert.match(p.repondre(sondage, p.toutes(6)), /✗ .*a changé/);
  assert.equal(p.etat(), null);
});

test("QUA-386 : une liste de fiches prêtes trop longue pour une question : l'option est à retirer, jamais la liste à recopier — en anglais aussi", async () => {
  const fiches = Array.from({ length: 30 }, (_, i) => [`une-fiche-au-nom-vraiment-tres-long-pour-la-question-${i}`, true]);
  for (const [lang, dit] of [
    ["fr", /fait \d{4} caractères, trop .*1800.*retirer l'option de toute la suite/],
    ["en", /is \d{4} characters long, too much .*1800.*remove the option for the whole series/],
  ]) {
    const p = await projetSuite(fiches, { lang });
    const r = p.poser(p.claude({ affichees: [] }));
    assert.equal(r.status, 2);
    assert.match(r.stderr, dit);
    assert.doesNotMatch(r.stderr, /\n1\. docs/);
  }
});

test("QUA-375 : l'option est refusée avant l'affichage si N ou la liste de la question est faux, si une fiche non prête y figure, si une réponse est remplie", async () => {
  const p = await projetSuite(SEPT);
  const refus = (sondage, motif) => {
    const r = p.poser(sondage);
    assert.equal(r.status, 2);
    assert.match(r.stderr, motif);
  };
  // Le refus donne l'option et la liste à recopier.
  const attendu = /Toutes les fiches prêtes \(6\)[\s\S]*1\. docs\/projects\/socle\.md\n2\. docs\/projects\/compte\.md/;
  refus(p.claude({ options: [p.toutes(7), ...p.pretes.slice(0, 3)] }), attendu);
  refus(p.claude({ options: ["Toutes les fiches prêtes", p.pretes[0]] }), attendu);
  refus(p.claude({ affichees: [] }), attendu);
  refus(p.claude({ affichees: p.pretes.toReversed() }), attendu);
  refus(p.claude({ affichees: SEPT.map(([n]) => p.chemin(n)) }), attendu);
  const sondage = p.claude();
  refus({ ...sondage, answers: { [sondage.questions[0].question]: p.toutes(6) } }, /ni réponse ni valeur par défaut/);
  // Sans cette option, la question reste libre.
  assert.equal(p.poser(p.claude({ options: p.pretes.slice(0, 2), affichees: [] })).status, 0);
  assert.equal(p.etat(), null);
});

test("QUA-375 : cochée avec d'autres options : une fiche prête ne change rien, une fiche hors de la suite fait tout refuser, « Pas maintenant » l'emporte ; tapée sans être proposée, elle est refusée", async () => {
  const p = await projetSuite(SEPT);
  const sondage = p.claude();
  assert.match(p.repondre(sondage, `${p.toutes(6)}, docs/projects/a-trancher.md`), /✗ .*docs\/projects\/a-trancher\.md/);
  assert.equal(p.etat(), null);
  assert.match(p.repondre(sondage, `${p.toutes(6)}, Pas maintenant`), /rien n'est lancé/);
  assert.equal(p.etat(), null);
  assert.match(p.repondre(p.claude({ options: p.pretes.slice(0, 2) }), p.toutes(6)), /✗ .*pas proposée/);
  assert.equal(p.etat(), null);
  p.repondre(sondage, `docs/projects/export.md, ${p.toutes(6)}`);
  assert.deepEqual([p.etat().active_brief, ...p.etat().queue], p.pretes);
});

test("QUA-375 : avec un nouveau worktree, la suite est refusée comme toute file et une seule fiche prête y part ; en parallèle, les règles de la file parallèle s'appliquent", async () => {
  const p = await projetSuite(SEPT);
  const parallele = {
    question: "Mode ?",
    header: "drwil-parallel",
    options: [{ label: "File en parallèle" }, { label: "File séquentielle" }],
  };
  const sondage = p.claude({ autres: [parallele] });
  assert.match(p.repondre(sondage, p.toutes(6), { "Où ?": "Nouveau worktree" }), /✗/);
  assert.match(
    p.repondre(sondage, p.toutes(6), { "Où ?": "Ce dossier", "Mode ?": "File en parallèle" }),
    /✗ .*6.*3/,
    "plafond maxParallel",
  );
  assert.equal(p.etat(), null);
  assert.deepEqual(readdirSync(p.parent), ["projet"], "aucun worktree créé");

  const deux = await projetSuite([
    ["un", true],
    ["deux", true],
    ["trois", false],
  ]);
  deux.repondre(deux.claude({ autres: [parallele] }), deux.toutes(2), { "Où ?": "Ce dossier", "Mode ?": "File en parallèle" });
  assert.deepEqual(deux.etat().parallel, deux.pretes);

  const seule = await projetSuite([
    ["un", true],
    ["deux", false],
  ]);
  assert.equal(seule.poser(seule.claude()).status, 0);
  assert.match(seule.repondre(seule.claude(), seule.toutes(1), { "Où ?": "Nouveau worktree" }), /✓/);
  assert.equal(seule.etat(join(seule.parent, "projet-un")).active_brief, "docs/projects/un.md");
  assert.equal(seule.etat(), null);

  const aucune = await projetSuite([["un", false]]);
  assert.match(aucune.poser(aucune.claude({ options: [aucune.toutes(0), "Pas maintenant"] })).stderr, /aucune fiche n'est prête/);
});

test("QUA-375 : sous Copilot CLI, choix unique : la même option, la liste dans le message ; en anglais, All ready briefs (N)", async () => {
  const p = await projetSuite(SEPT, { lang: "en" });
  const sondage = (message, extra = {}) => ({
    message,
    requestedSchema: {
      properties: {
        fiche: { type: "string", enum: [p.toutes(6), ...p.pretes, "Not now"], ...extra },
        "drwil-worktree": { type: "string", enum: ["New worktree", "This folder"] },
      },
    },
  });
  const bon = sondage(`drwil-start : which one? In this order:\n${p.liste(p.pretes)}`);
  assert.equal(p.poser(bon).status, 0);
  assert.match(p.poser(sondage("drwil-start : which one?")).stderr, /All ready briefs \(6\)[\s\S]*6\. docs\/projects\/bilan\.md/);
  assert.equal(p.poser(sondage(bon.message, { default: p.toutes(6) })).status, 2);
  const repondre = (texte) =>
    p.dit(
      p.hook({
        hook_event_name: "PostToolUse",
        tool_name: "ask_user",
        tool_input: bon,
        tool_result: { result_type: "success", text_result_for_llm: `User responded: fiche=${texte}, drwil-worktree=This folder` },
      }),
    );
  p.ecrire("a-trancher", true);
  git(p.dir, "commit", "-qam", "decided");
  assert.match(repondre(p.toutes(6)), /✗ .*changed since/);
  assert.equal(p.etat(), null);
  p.ecrire("a-trancher", false);
  git(p.dir, "commit", "-qam", "undecided");
  assert.match(repondre(p.toutes(6)), /✓/);
  assert.deepEqual([p.etat().active_brief, ...p.etat().queue], p.pretes);
});

test("QUA-375 : la skill livrée dit de proposer toute la suite avec sa liste dans la question, et ce que le hook refuse", async () => {
  const dir = tmp();
  await quiet(() => init({ lang: "fr", targetDir: dir, tools: "claude", git: false }));
  const skill = read(dir, ".claude/skills/start-a-workstream/SKILL.md").replace(/\s+/g, " ");
  assert.match(skill, /"All ready briefs \(N\)" \("Toutes les fiches prêtes \(N\)" in a French project\)/);
  assert.match(skill, /the text of the question itself \(Copilot CLI: in `message`/);
  assert.match(skill, /changed before the answer starts nothing/);
  assert.match(consignes(dir).replace(/\s+/g, " "), /starts nothing if they differ/);
});

// La séance de cadrage d'un projet neuf (QUA-377, QUA-378) : la recette livrée, puis la suite qu'elle décrit, jouée dans un
// projet installé comme chez un utilisateur (branche d'installation, hooks actifs, barrière bloquante).
const RECETTE_NEUF = "docs/recipes/scope-a-new-project.md";
const plat = (texte) => texte.replace(/\s+/g, " ");

test("QUA-377 : la recette livrée pose toutes les questions avant de coder, groupées et avec une recommandation ; un point sans réponse reçoit un choix par défaut écrit et daté, montré au demandeur", async () => {
  // Sans Claude Code aussi : la recette ne dépend pas de la skill.
  for (const tools of ["claude", "codex"]) {
    const dir = tmp();
    await quiet(() => init({ lang: "fr", targetDir: dir, tools, git: false }));
    const recette = read(dir, RECETTE_NEUF);
    const questions = recette.split(/^## /m).find((s) => s.startsWith("1. Ask everything, before any code"));
    const points = [...questions.matchAll(/^\| ([^|]+?) \| (?!To settle)[^|]{15,}\|$/gm)].map((m) => m[1]);
    assert.deepEqual(points, [
      "Users",
      "First version",
      "Business rules",
      "Accounts and roles",
      "Personal data",
      "Hosting",
      "Load",
      "Budget",
    ]);
    assert.match(plat(questions), /short grouped polls \(Claude Code: `AskUserQuestion`.*your recommendation first with its reason/);
    assert.match(plat(questions), /\*\*No answer\*\*.*never a `\[decision\]` left open.*`- YYYY-MM-DD, default choice: … — reason: …`/);
    assert.match(plat(recette), /then \*\*every default choice\*\*/);
    assert.match(plat(read(dir, "docs/recipes/adopt-the-kit.md")), /scope it first\.\*\* Follow `docs\/recipes\/scope-a-new-project\.md`/);
    if (tools === "codex") continue;
    const skill = plat(read(dir, ".claude/skills/adopt-the-kit/SKILL.md"));
    assert.match(
      skill,
      /\*\*New project, no application code yet\*\*: `docs\/recipes\/scope-a-new-project\.md`, also to resume an interrupted session, even if its layers already exist/,
    );
    assert.match(skill, /\*\*Existing project\*\* \(application code present\): `docs\/recipes\/adopt-the-kit\.md`/);
  }
});

test("QUA-378 : la recette livrée finit par une suite ordonnée de fiches prêtes, la première donnant une application qui démarre et son test de bout en bout, relue avant le lancement dont le oui vaut accord", async () => {
  const dir = tmp();
  await quiet(() => init({ lang: "fr", targetDir: dir, tools: "claude", git: false }));
  const recette = plat(read(dir, RECETTE_NEUF));
  assert.match(recette, /\*\*First brief: an application that starts, with its end-to-end test\.\*\*/);
  assert.match(
    recette,
    /`npx drwil guarantees` \(`--protect` if the requester agreed[^)]*\)\. That command waits for this brief: run earlier, it writes blocking briefs/,
  );
  assert.match(
    recette,
    /mandatory guarantees \(100 % coverage, end-to-end test, protected forge, presentation\), which never leave this brief/,
  );
  assert.match(recette, /More than eight criteria: move some/);
  assert.match(recette, /On that yes, never before, end each of those bullets with `\(approved on YYYY-MM-DD\)`/);
  assert.match(recette, /a `scope` whose paths exist or are created by it or a brief before it/);
  assert.match(recette, /`## Scoped briefs` \(`## Fiches cadrées` in French\), one line per brief in building order/);
  assert.match(recette, /`node \.githooks\/check-docs\.mjs` without error/);
  assert.match(recette, /\*\*their yes to the launch is their agreement to these criteria and default choices\*\*/);
  assert.match(recette, /« All ready briefs \(N\) » \(« Toutes les fiches prêtes \(N\) »\)\. The requester alone answers it/);
});

test("QUA-377 : la recette livrée dit la limite d'un dépôt GitHub privé gratuit, le second tour, l'accord d'avance, les cas nouveaux et la reprise d'une séance interrompue", async () => {
  const dir = tmp();
  await quiet(() => init({ lang: "fr", targetDir: dir, tools: "codex", git: false }));
  const recette = plat(read(dir, RECETTE_NEUF));
  assert.match(recette, /\*\*GitHub, private repository, free plan\*\*: no branch protection there, and automatic merge is to be checked/);
  assert.match(recette, /a public repository, a paid plan, or GitLab.*A public repository or a paid plan is never a default choice/);
  assert.match(recette, /\*\*Each answer may open new cases\*\*: before the next poll, look for them and ask/);
  assert.match(recette, /\*\*Second round, once these answers are known\*\*.*the stack and its layers, the optional contracts/);
  assert.match(recette, /« Agreed in advance ».*It never covers a cost, a public repository or the branch protection/);
  assert.match(recette, /\*\*Interrupted session\*\*: stay on this recipe as long as no application code exists, even if the layers do/);
  assert.match(plat(read(dir, "docs/recipes/adopt-the-kit.md")), /the layers it created do not make the project an existing one/);
});

test("QUA-377 : la recette livrée prévoit l'audit des dépendances dans la première fiche et conseille les alertes Dependabot, qui voient une faille découverte après coup", async () => {
  const dir = tmp();
  await quiet(() => init({ lang: "fr", targetDir: dir, tools: "codex", git: false }));
  const suite = read(dir, RECETTE_NEUF)
    .split(/^## /m)
    .find((s) => s.startsWith("2. Write the series"));
  const premiere = plat(suite.split(/^(?=\d\. )/m).find((s) => /\*\*First brief/.test(s)));
  assert.match(premiere, /\*\*dependency audit\*\*.*`npx drwil guarantees` declares it for npm and Python.*SEC-006/);
  assert.match(premiere, /needs the network, and `pip-audit` installed in the CI for Python/);
  assert.match(premiere, /another stack: `npx drwil doctor` names its tool/);
  assert.match(premiere, /Dependabot alerts.*a flaw discovered after the last push/);
});

const IDENTITE = { GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" };

// Prêt d'outils entre voisins (idée inventée) : [nom, titre, fichiers de son périmètre].
const SUITE = [
  ["socle", "Voir la liste des outils", ["app/serveur.mjs", "app/test/serveur.test.mjs", "e2e/liste.test.mjs", "AGENTS.md", "README.md"]],
  ["pret", "Emprunter un outil", ["app/pret.mjs", "app/test/pret.test.mjs"]],
  ["compte", "Se connecter", ["app/compte.mjs", "app/test/compte.test.mjs"]],
  ["retard", "Voir les retards", ["app/retard.mjs", "app/test/retard.test.mjs"]],
  ["export", "Exporter ses prêts", ["app/export.mjs", "app/test/export.test.mjs"]],
];
const COMMUNS = ["docs/contracts.md", "docs/architecture.md", "docs/features.md", ".drwil/ia-first.json"];
const ficheDeLaSuite = ([, titre, fichiers]) => `# Projet : ${titre}

**Statut** : cadré le 2026-12-31.
**Risque** : HIGH
**Maturité** : prêt

<!-- scope
files:
${[...fichiers, ...COMMUNS].map((f) => `  - ${f}`).join("\n")}
-->

## 1. Besoin

${titre}, pour les voisins d'un immeuble.

## Critères d'acceptation

- ${titre} : un voisin le fait depuis son téléphone — contrat à créer

## 4. Décisions

- 2026-12-31, demandeur : aucun compte payant ; un contrôle non exécuté n'est pas passé (\`QUA-013\`).
- 2026-12-31, choix par défaut : données gardées un an — raison : le plus court qui couvre une saison.

## 5. Points à trancher

Aucun.

## 6. Incréments

- **Lot 1 — ${titre}** [IA] : écran, règle et tests. Critère de sortie : contrôles verts.

## 7. Reprise

- **Prochaine étape** : [IA] lancer le lot 1.
`;

// Une intention aux titres que la recette donne pour un projet en français.
const INTENTION = `# Intention : caution

**Statut** : proposée le 2026-12-31.

## Besoin

Demander une caution.

## Existant

Aucun code au 2026-12-31.

## Questions à trancher

- [décision] Mention ou paiement ?
`;

/** Un dossier neuf où la suite est écrite et commitée comme la recette le dit ; `gater` abîme une fiche avant le commit. */
async function projetCadre(gater = (_nom, texte) => texte) {
  const dir = tmp();
  const avant = Object.fromEntries(Object.keys(IDENTITE).map((k) => [k, process.env[k]]));
  Object.assign(process.env, IDENTITE);
  try {
    await quiet(() => init({ lang: "fr", targetDir: dir, name: "demo", tools: "claude" }));
    await quiet(() => init({ lang: "fr", targetDir: dir, layers: "app", ci: "github" }));
  } finally {
    for (const [k, v] of Object.entries(avant)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
  for (const f of SUITE) writeFileSync(join(dir, `docs/projects/${f[0]}.md`), gater(f[0], ficheDeLaSuite(f)));
  writeFileSync(join(dir, "docs/intentions/caution.md"), INTENTION);
  const index = read(dir, "docs/projects/pending.md");
  const lignes = SUITE.map(([nom, titre]) => `- [ ] [IA] ${titre} — \`docs/projects/${nom}.md\``).join("\n");
  writeFileSync(join(dir, "docs/projects/pending.md"), `${index}\n## Fiches cadrées\n\n${lignes}\n`);
  const node = (...args) => spawnSync(process.execPath, args, { cwd: dir, encoding: "utf8", env: envTest });
  const commit = (message) => {
    git(dir, "add", "-A");
    return git(dir, "commit", "-m", message);
  };
  const sondage = (chemins) => ({
    questions: [
      {
        question: `Que lancer ? Dans cet ordre :\n${chemins.map((c, i) => `${i + 1}. ${c}`).join("\n")}`,
        header: "drwil-start",
        multiSelect: true,
        options: [`Toutes les fiches prêtes (${chemins.length})`, ...chemins.slice(0, 3)].map((label) => ({ label })),
      },
      { question: "Où ?", header: "drwil-worktree", multiSelect: false, options: [{ label: "Nouveau worktree" }, { label: "Ce dossier" }] },
    ],
  });
  const hook = (entree) =>
    spawnSync(process.execPath, [".claude/hooks/prompt-hook.mjs"], {
      cwd: dir,
      encoding: "utf8",
      env: envTest,
      input: JSON.stringify({ tool_name: "AskUserQuestion", ...entree }),
    });
  const poser = (chemins) => hook({ hook_event_name: "PreToolUse", tool_input: sondage(chemins) });
  return { dir, node, commit, sondage, hook, poser };
}
const CHEMINS = SUITE.map(([nom]) => `docs/projects/${nom}.md`);

test("QUA-378 : la suite écrite comme la recette le dit se commite hooks actifs, passe check-docs et part entière d'une réponse, dans l'ordre de l'index", async () => {
  const p = await projetCadre();
  const docs = p.node(".githooks/check-docs.mjs");
  assert.equal(docs.status, 0, docs.stdout + docs.stderr);
  const c = p.commit("Cadrage : la suite de l'application");
  assert.equal(c.status, 0, c.stdout + c.stderr);
  const vues = JSON.parse(p.node(".githooks/state.mjs", "briefs", "--json").stdout);
  assert.deepEqual(
    vues.map((b) => [b.path, b.ready, b.maturity, b.decisions]),
    CHEMINS.map((chemin) => [chemin, true, "ready", 0]),
  );
  git(p.dir, "branch", "main");
  assert.equal(p.poser(CHEMINS).status, 0, p.poser(CHEMINS).stderr);
  const tool_input = p.sondage(CHEMINS);
  const answers = { [tool_input.questions[0].question]: "Toutes les fiches prêtes (5)", "Où ?": "Ce dossier" };
  p.hook({ hook_event_name: "PostToolUse", tool_input, tool_response: { ...tool_input, answers } });
  const etat = JSON.parse(read(p.dir, ".drwil/state.json"));
  assert.deepEqual([etat.activity, etat.active_brief, ...etat.queue], ["BUILD", ...CHEMINS]);
});

test("QUA-378 : les formes que la recette donne sont celles que l'outil lit : titres français d'une intention, critère au contrat à créer, règle du catalogue sans accents graves, date d'accord", async () => {
  const p = await projetCadre();
  const recette = plat(read(p.dir, RECETTE_NEUF));
  for (const [, titre] of INTENTION.matchAll(/^(## .+)$/gm)) assert.ok(recette.includes(`\`${titre}\``), titre);
  // La traduction évidente, elle, n'est pas lue : la recette doit donc donner le titre.
  writeFileSync(join(p.dir, "docs/intentions/caution.md"), INTENTION.replace("## Existant", "## État actuel"));
  const docs = p.node(".githooks/check-docs.mjs");
  assert.notEqual(docs.status, 0);
  assert.match(docs.stdout + docs.stderr, /caution\.md.*Existant/);

  const { acceptanceCriteria } = await moduleDe(p.dir, "briefs-criteria.mjs");
  const lien = (critere) => acceptanceCriteria(`## Critères d'acceptation\n\n- ${critere} — contrat à créer\n`)[0].link;
  assert.equal(lien("Un accès non déclaré est refusé (catalog:SEC-001)"), null, "encore à créer");
  assert.equal(lien("Un accès non déclaré est refusé (`catalog:SEC-001`)"), "catalog:SEC-001", "lu comme une preuve");

  const { declaredBullets } = await moduleDe(p.dir, "weakening-bullets.mjs");
  const accord = (fin) => declaredBullets(`## Contrats modifiés\n\n- \`APP-001\` — exemple remplacé ${fin}\n`)[0].by;
  assert.equal(accord(""), null);
  for (const fin of ["(approved on 2026-12-31)", "(validé par le demandeur le 2026-12-31)"]) assert.equal(accord(fin), "human");
});

test("QUA-378 : une fiche mal faite n'entre pas dans la suite : décision ouverte, maturité à affiner ou critères absents ; le sondage ne part qu'avec les autres", async () => {
  const defauts = {
    pret: (t) => t.replace("Aucun.", "- [décision] combien de jours ?"),
    compte: (t) => t.replace("**Maturité** : prêt", "**Maturité** : à affiner"),
    export: (t) => t.replace(/## Critères d'acceptation\n\n.*\n/, ""),
  };
  const p = await projetCadre((nom, texte) => defauts[nom]?.(texte) ?? texte);
  // check-docs refuse ce qui se dit prêt sans l'être ; la fiche « à affiner » est licite, mais pas lançable en file.
  const docs = p.node(".githooks/check-docs.mjs");
  // check-docs affiche le chemin à la façon du système : sous Windows, avec des barres obliques inversées.
  const dit = (docs.stdout + docs.stderr).replaceAll("\\", "/");
  for (const nom of ["pret", "export"]) assert.match(dit, new RegExp(`docs/projects/${nom}\\.md`));
  // Commitées malgré tout, hooks coupés dans ce seul projet jetable : le sondage les écarte lui-même.
  git(p.dir, "config", "core.hooksPath", "/dev/null");
  assert.equal(p.commit("suite mal faite").status, 0);
  const refus = p.poser(CHEMINS);
  assert.equal(refus.status, 2);
  assert.match(refus.stderr, /Toutes les fiches prêtes \(2\)[\s\S]*1\. docs\/projects\/socle\.md\n2\. docs\/projects\/retard\.md/);
  assert.equal(p.poser(["socle", "retard"].map((n) => `docs/projects/${n}.md`)).status, 0);
});

test("QUA-378 : pourquoi la première fiche porte AGENTS.md, le README et les garanties : en SCOPING la barrière refuse ces fichiers, et `guarantees` lancé trop tôt retire la suite du sondage", async () => {
  const p = await projetCadre();
  writeFileSync(join(p.dir, "README.md"), "# Prêt d'outils\n");
  const refus = p.commit("README pendant le cadrage");
  assert.notEqual(refus.status, 0);
  assert.match(refus.stdout + refus.stderr, /hors fiches commité\(s\) en SCOPING/);
  git(p.dir, "restore", "--staged", "--worktree", "README.md");
  assert.equal(p.commit("Cadrage : la suite").status, 0);
  assert.equal(p.poser(CHEMINS).status, 0);
  const { guarantees } = await import("../dist/guarantees.js");
  guarantees({ targetDir: p.dir });
  git(p.dir, "add", "docs/projects");
  git(p.dir, "commit", "-m", "garanties trop tôt");
  assert.equal(p.poser(CHEMINS).status, 2, "seules les fiches de garantie sont proposées");
});
