// Chaque commande que citent les consignes, les réglages, la CI livrée et la configuration garde son nom, son code de sortie et sa sortie
// (QUA-399) : le même projet, hooks en fichiers puis assemblés, reçoit la même suite de lancements, comparés un à un.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { delimiter, dirname, join } from "node:path";
import { test } from "node:test";
import { init } from "../dist/index.js";
import { COMMANDES, ENTIERS } from "../../../outils/assembler-hooks.mjs";
import { citerParFichier, enFichiers } from "./hooks-a-jour.mjs";
import { config, envTest, GABARIT, git, quiet, read, tmp } from "./kit-commun.mjs";

const ecrire = (dir, fichiers) => {
  for (const [f, texte] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(dir, f)), { recursive: true });
    writeFileSync(join(dir, f), texte);
  }
};
const FICHE = "docs/projects/chantier.md";
const PROJET = {
  [FICHE]:
    "# Projet : Chantier\n\n**Statut** : cadré le 2027-01-01.\n**Risque** : LOW\n**Maturité** : prêt\n\n<!-- scope\nfiles:\n  - src/couvert.js\n  - src/couvert.test.js\n  - docs/architecture.md\n-->\n\n## Critères d'acceptation\n\n- une somme juste — `SEC-007`\n\n## 5. Points à trancher\n\nAucun.\n\n## 6. Increments\n\n- **Lot 1 — la somme** [IA] : l'écrire.\n\n## Reprise\n\n- Rien.\n",
  "src/couvert.js": "export const somme = (a, b) => a + b;\n",
  "src/couvert.test.js":
    'import { test } from "node:test";\nimport assert from "node:assert/strict";\nimport { somme } from "./couvert.js";\ntest("SEC-007 : somme", () => assert.equal(somme(1, 2), 3));\n',
  "package.json": '{ "name": "demo", "version": "0.1.0", "private": true, "type": "module" }\n',
};

/** Les lancements comparés : tous ceux d'une ligne, dans l'ordre, avec les mêmes effets dans les deux projets. */
const LANCEMENTS = [
  "state.mjs",
  "state.mjs reminder",
  "state.mjs briefs",
  "state.mjs briefs --json",
  "state.mjs lot",
  "state.mjs move",
  "state.mjs move BUILD",
  "state.mjs inconnue",
  "state.mjs start",
  "state.mjs reopen",
  "state.mjs move EXPECTATION --brief docs/projects/chantier.md",
  "state.mjs",
  "state.mjs reminder",
  "state.mjs move SCOPING",
  "state.mjs start docs/projects/chantier.md",
  "state.mjs reminder",
  "state.mjs lot",
  "weakening.mjs main...HEAD",
  "weakening-accord.mjs diff",
  "close.mjs --check",
  "state.mjs move VERIFY",
  "state.mjs move CLOSING",
  "detour.mjs open petit --title défaut",
  "detour.mjs resume",
  "state.mjs move SCOPING",
  "state.mjs start docs/projects/chantier.md",
  "state.mjs move EVIDENCE",
  "state.mjs move VERIFY",
  "state.mjs move SCOPING",
  "glossary.mjs",
  "glossary.mjs SEC-007",
  "glossary.mjs --contracts",
  "glossary.mjs --contract QUA-016",
  "glossary.mjs --contract QUA-999",
  "glossary.mjs --journal chantier",
  "check-docs.mjs",
  "check-file-size.mjs .",
  "check-file-size.mjs src 1 js",
  "check-kit-size.mjs",
  "check-code-rules.mjs",
  "contract-tests.mjs",
  "contract-tests.mjs SEC-007 src/couvert.test.js",
  "contract-tests.mjs SEC-001 src/couvert.test.js",
  "contract-tests.mjs --all src/couvert.test.js",
  "contract-tests.mjs --runner inconnu SEC-007",
  "weakening.mjs",
  "weakening.mjs --base main",
  "weakening-accord.mjs",
  "weakening-accord.mjs show",
  "note.mjs",
  "note.mjs une idée",
  "detour.mjs",
  "detour.mjs open petit --title défaut",
  "detour.mjs resume",
  "close.mjs --check",
  "close.mjs",
  "consumption.mjs",
  "consumption.mjs --json",
  "wait-command.mjs",
  "wait-command.mjs node --version",
  "wait-command.mjs node src/absent.js",
  "pr-watch.mjs",
  "pr-watch.mjs 1",
  "merge-auto.mjs",
  "merge-auto.mjs 1",
  "create-release.mjs --dry-run",
  "create-release.mjs --candidate --dry-run",
  "promote-release.mjs",
  "recette-note.mjs",
  "recette-note.mjs v0.1.0",
  "release-attestations.mjs",
  "release-attestations.mjs list",
  "release-attestations.mjs ci",
  "release-gesture.mjs",
  "release-gesture.mjs poll",
  "release-verdict.mjs",
  "release-verdict-poll.mjs",
  "base-checks.mjs",
  "base-checks.mjs --base main",
  "run-checks.mjs",
  "run-checks.mjs --tout-rejouer",
  "run-checks.mjs --aggregate-shards",
];

/** Ce qui diffère d'un lancement à l'autre sans rien dire de la commande : dossier, durées, dates, empreintes, processus. */
const neutre = (texte, dir) =>
  texte
    .replaceAll(dir, "<projet>")
    .replaceAll(dir.replaceAll("\\", "/"), "<projet>")
    .replace(/\b\d+([.,]\d+)?\s?(ms|s|min)\b/g, "<durée>")
    .replace(/\b\d{4}-\d{2}-\d{2}T[\d:.]+Z?/g, "<date>")
    .replace(/\b\d{1,2}:\d{2}(:\d{2})?(AM|PM)?\b/g, "<heure>")
    .replace(/\b[0-9a-f]{7,64}\b/g, "<empreinte>")
    .replace(/drwil-[\w-]*[A-Za-z0-9]{6}\b/g, "<temporaire>")
    // Le dépôt a moins de fichiers de code, hooks assemblés : c'est le but.
    .replace(/fichiers de code touchés : \d+/g, "fichiers de code touchés")
    // L'ordre des plus lents suit les durées ; chaque ligne reste comparée.
    .replace(/les plus lents : .*/g, "les plus lents")
    .replace(/^ +<durée> {2}.*$/gm, "");

async function projet(forme, outils) {
  const dir = tmp();
  await quiet(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci: "github", tools: "claude" }));
  if (forme === "fichiers") enFichiers(dir);
  else citerParFichier(dir); // mêmes documents des deux côtés : seuls les hooks diffèrent
  ecrire(dir, PROJET);
  ecrire(dir, { "docs/architecture.md": `${read(dir, "docs/architecture.md")}\n- \`src/\` — le code\n` });
  ecrire(dir, { ".drwil/ia-first.json": JSON.stringify({ ...config(dir), transitions: "agent", codePrefixes: ["src"] }) });
  for (const args of [
    ["init", "-q", "-b", "main"],
    ["config", "user.name", "t"],
    ["config", "user.email", "t@t"],
    ["config", "core.autocrlf", "false"],
    ["add", "-A"],
    ["commit", "-q", "-m", "feat: projet"],
    ["checkout", "-q", "-b", "workstream/chantier"],
  ])
    assert.equal(git(dir, ...args).status, 0, args.join(" "));
  // Ni forge, ni compte, ni historique de l'agent : ce que la machine a ne compte pas.
  const env = { ...envTest, PATH: `${outils}${delimiter}${process.env.PATH}`, HOME: outils, USERPROFILE: outils };
  return { dir, env };
}

test("QUA-399 : chaque commande garde son code de sortie et sa sortie, hooks en fichiers ou assemblés", async () => {
  const outils = tmp();
  for (const f of ["gh", "glab", "claude"]) {
    writeFileSync(join(outils, f), "#!/bin/sh\necho 'forge absente' >&2\nexit 1\n");
    chmodSync(join(outils, f), 0o755);
  }
  const formes = [await projet("fichiers", outils), await projet("sections", outils)];
  assert.ok(existsSync(join(formes[0].dir, ".githooks/engine.mjs")) && !existsSync(join(formes[1].dir, ".githooks/engine.mjs")));
  const codes = new Set();
  for (const lancement of LANCEMENTS) {
    const [avant, apres] = formes.map(({ dir, env }) => {
      const [f, ...args] = lancement.split(" ");
      const r = spawnSync(process.execPath, [join(".githooks", f), ...args], { cwd: dir, encoding: "utf8", env, input: "" });
      const etat = existsSync(join(dir, ".drwil/state.json")) ? JSON.parse(read(dir, ".drwil/state.json")).activity : null;
      return { code: r.status, sortie: neutre(r.stdout, dir), erreur: neutre(r.stderr, dir), etat };
    });
    assert.deepEqual(apres, avant, lancement);
    assert.ok(avant.code !== null, `${lancement} : aucun code`);
    codes.add(avant.code);
  }
  assert.ok(codes.has(0) && codes.size > 2, `codes vus : ${[...codes].join()}`);
  assert.ok(LANCEMENTS.length >= 55);
});

test("QUA-399 : chaque commande est lancée au moins une fois, et chaque commande que le kit cite a son fichier", () => {
  for (const c of COMMANDES)
    assert.ok(
      LANCEMENTS.some((l) => l.split(" ")[0] === c),
      c,
    );
  const connus = new Set([...COMMANDES, ...ENTIERS, "drwil.mjs", "dashboard.mjs"]); // dashboard : module optionnel, copié par le projet
  for (const f of readdirSync(GABARIT, { recursive: true, withFileTypes: true }).filter((e) => e.isFile())) {
    const chemin = join(f.parentPath, f.name);
    if (/[\\/](base[\\/]\.githooks|optional)[\\/]/.test(chemin)) continue;
    for (const [cite, nom] of readFileSync(chemin, "utf8").matchAll(/\bnode\s+\.githooks\/([\w-]+\.mjs)/g))
      assert.ok(connus.has(nom), `${chemin} : ${cite}`);
  }
});
