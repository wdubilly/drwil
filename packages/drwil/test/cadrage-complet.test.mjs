// Lancer toute une suite de fiches en une réponse (QUA-375) : le hook livré, joué dans des projets jetables installés par
// `init`, reçoit les événements du sondage comme l'outil les envoie. Hors des fichiers kit-<thème>, dont l'inventaire est figé.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { init } from "../dist/index.js";
import { tmp, quiet, git, read, consignes } from "./kit-commun.mjs";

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
