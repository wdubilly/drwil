#!/usr/bin/env node
// Assemble les hooks livrés (QUA-400) : les sources du gabarit restent découpées et testées ici ; un projet en reçoit un fichier commun,
// `drwil.mjs`, et un lanceur par commande. Chaque source y est une section en clair, son texte gardé ligne pour ligne ; seuls changent ses
// `import` et `export`, le test « lancé directement », `import.meta.url` et le chemin d'un hook sans fichier. Une section ne s'exécute
// qu'à son premier usage, comme un module. Même entrée, même sortie, à l'octet. Sortie : `delivered/`, ce que `.githooks/` reçoit ;
// `named/`, un lanceur pour chaque autre source, posé si le projet l'appelle (QUA-402).
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { alias, cercles, ecrireSection, lireSource, refuserAttentes } from "./assembler-hooks-lecture.mjs";

export const COMMUN = "drwil.mjs";
/** Commandes citées par les consignes, les réglages, la CI ou la configuration des projets : chacune garde son nom. */
export const COMMANDES = [
  ...["check-docs", "check-file-size", "check-kit-size", "close", "consumption", "contract-tests", "create-release", "detour"],
  ...["glossary", "merge-auto", "note", "pr-watch", "promote-release", "recette-note", "release-attestations", "release-gesture"],
  ...["release-verdict", "release-verdict-poll", "run-checks", "state", "wait-command", "weakening", "weakening-accord"],
].map((c) => `${c}.mjs`);
/** Livrés tels quels : la CI extrait le premier, seul, de la branche principale ; le projet écrit ses règles dans le second. */
export const ENTIERS = ["base-checks.mjs", "check-code-rules.mjs"];
/** Reçu par `node --test` comme rapporteur, par le chemin de son propre fichier. */
const RAPPORTEUR = "contract-tests-reporters.mjs";

const CHARGEUR = `const $dir = dirname(fileURLToPath(import.meta.url));
const $sections = new Map();
const $modules = new Map();
let $entry = null;
let $depth = 0;
let $circles = [];
function $section(name, run) {
  $sections.set(name, run);
}
/** The exports of a section, which runs at its first use, as a module does. */
function $use(name) {
  const known = $modules.get(name);
  if (known?.error) throw known.error;
  if (known) return known.exports;
  if (!$sections.has(name)) throw new Error(\`drwil.mjs: no section \${name}\`);
  const module = { exports: {}, done: null, error: null };
  $modules.set(name, module);
  // While sections that import each other start, a constant not set yet reads as undefined: $link reads it again afterwards.
  const read = (get) => () => {
    try {
      return get();
    } catch (e) {
      if ($depth && e instanceof ReferenceError) return undefined;
      throw e;
    }
  };
  $depth++;
  try {
    module.done = $sections.get(name)((table) => {
      for (const [key, get] of Object.entries(table)) Object.defineProperty(module.exports, key, { get: read(get), enumerable: true });
    });
  } catch (e) {
    module.error = e;
    throw e;
  } finally {
    for (const bind of $circles) bind();
    if (--$depth === 0) $circles = [];
  }
  return module.exports;
}
/** Binds the names of sections that import each other: at once, then again each time one of them is ready. */
function $link(name, bind) {
  const exports = $use(name);
  $circles.push(() => bind(exports));
  bind(exports);
}
/** What a dynamic import was in the source. */
async function $load(name) {
  const exports = $use(name);
  await $modules.get(name).done;
  return exports;
}
const $url = (name) => pathToFileURL(join($dir, name)).href;
/** Is this section the command being run? Real paths on both sides, a symbolic link included (QUA-044). */
function $direct(name) {
  const file = join($dir, name);
  const run = $entry ? $entry === name : existsSync(file) && realpathSync(process.argv[1]) === realpathSync(file);
  // The command starts before its own section is over: what others read of it is set by now.
  if (run) for (const bind of $circles) bind();
  return run;
}
`;

const entree = (rapporteur, lanceurs) => `// ════════ entry ════════
/** The modules with a launcher of their own, as \`assembled.mjs\` reads them. */
const $commands = ${JSON.stringify(lanceurs)};
export { $commands as commands, $load as load };
${
  rapporteur
    ? `/** \`node --test\` receives this file as its reporter (${RAPPORTEUR}). */
export default async function* reporter(source) {
  yield* $use("${RAPPORTEUR}").default(source);
}
`
    : ""
}if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [name] = process.argv.splice(2, 1);
  $entry = \`\${name}.mjs\`;
  if ($sections.has($entry)) await $load($entry);
  else {
    console.error("usage: node .githooks/drwil.mjs <module> [arguments]");
    process.exitCode = 2;
  }
}
`;

/** Ce que dit d'elle-même une source : la première phrase de son commentaire de tête, repliée ; rien sans ce commentaire. */
function presentation(texte) {
  const tete = /^(?:\/\/.*\n)+/.exec(texte.replace(/^#!.*\n/, ""))?.[0];
  if (!tete) return "";
  const phrase = tete.replace(/^\/\/ ?|\n$/gm, "").replace(/\s+/g, " ");
  return `${replier(/^.+?\.(?= )/.exec(phrase)?.[0] ?? phrase)}\n`;
}
const replier = (texte) => `// ${texte.replace(/(.{1,125})(?: |$)/g, "$1\n// ").replace(/\n\/\/ $/, "")}`;

function fichierCommun(sources, lanceurs) {
  const groupe = cercles(sources);
  refuserAttentes(sources);
  const modules = [...sources.keys()];
  const dehors = new Set(["node:fs", "node:path", "node:url", ...[...sources.values()].flatMap((s) => [...s.dehors])]);
  return `#!/usr/bin/env node
// drwil: the code behind the commands of this folder, one section per module of the drwil repository, in plain text.
// Written by the kit, do not edit: \`npx drwil init\` updates it. To find a module, search for its name between ════ signs.
// A module without a file of its own runs by its name: \`node .githooks/drwil.mjs <module> [arguments]\`.
${replier(`Modules: ${modules.map((n) => n.replace(/\.mjs$/, "")).join(", ")}.`)}
${[...dehors]
  .sort()
  .map((m) => `import * as ${alias(m)} from "${m}";`)
  .join("\n")}

const { existsSync, realpathSync } = $node_fs;
const { dirname, join } = $node_path;
const { fileURLToPath, pathToFileURL } = $node_url;
${CHARGEUR}
${[...sources.values()].map((s) => ecrireSection(s, groupe)).join("\n")}
${entree(sources.has(RAPPORTEUR), lanceurs)}`;
}

function lanceur(s) {
  const noms = s.exports.map(([n]) => n).filter((n) => n !== "default");
  const liste = noms.length ? `export const { ${noms.join(", ")} } = ` : "";
  const defaut = noms.length < s.exports.length ? `export default (await load("${s.nom}")).default;\n` : "";
  return `#!/usr/bin/env node
${presentation(s.texte)}// Its code is in ${COMMUN}, next to this file, section ${s.nom}.
import { load } from "./${COMMUN}";

${liste}await load("${s.nom}");
${defaut}`;
}

/** Un hook git lance un module par son chemin : sans fichier à lui, par le fichier commun et son nom. */
const hookGit = (nom, texte, sources, lanceurs) =>
  texte.replace(/\/([\w-]+\.mjs)"/g, (tel, f) => {
    if (!sources.has(f)) throw new Error(`${nom} : lance ${f}, absent des sources`);
    return lanceurs.includes(f) ? tel : `/${COMMUN}" ${f.replace(/\.mjs$/, "")}`;
  });

/** Ce qui sort des sources de `dossier` : { delivered, named }, chacun nom → texte. */
export function assembler(dossier, { lanceurs = COMMANDES, entiers = ENTIERS } = {}) {
  const lire = (f) => readFileSync(join(dossier, f), "utf8");
  // Le fichier des plafonds hérités appartient au projet qui en a : il n'est pas assemblé.
  const fichiers = readdirSync(dossier).filter((f) => !/\.(test\.mjs|json)$/.test(f));
  const noms = fichiers.filter((f) => f.endsWith(".mjs") && !entiers.includes(f)).sort();
  for (const f of [...lanceurs, ...entiers]) if (!fichiers.includes(f)) throw new Error(`${f} : attendu dans ${dossier}, absent`);
  const sources = new Map(noms.map((n) => [n, lireSource(n, lire(n), { lanceurs, entiers })]));
  for (const f of entiers) if (/\bfrom "\.\//.test(lire(f))) throw new Error(`${f} : livré seul, il ne peut importer aucun autre hook`);
  const delivered = new Map([[COMMUN, fichierCommun(sources, lanceurs)], ...entiers.map((f) => [f, lire(f)])]);
  for (const f of fichiers) if (!f.endsWith(".mjs")) delivered.set(f, hookGit(f, lire(f), sources, lanceurs));
  for (const f of lanceurs) {
    if (!presentation(lire(f))) throw new Error(`${f} : aucun commentaire de tête, son lanceur ne dirait pas ce qu'il contient`);
    delivered.set(f, lanceur(sources.get(f)));
  }
  return { delivered, named: new Map(noms.filter((n) => !lanceurs.includes(n)).map((n) => [n, lanceur(sources.get(n))])) };
}

/** Écrit l'assemblé dans `sortie` : seulement ce qui change, et rien d'un assemblage précédent n'y reste. */
export function ecrire(assemble, sortie) {
  for (const [sous, fichiers] of Object.entries(assemble)) {
    const dossier = join(sortie, sous);
    mkdirSync(dossier, { recursive: true });
    for (const f of readdirSync(dossier)) if (!fichiers.has(f)) rmSync(join(dossier, f), { recursive: true });
    for (const [f, texte] of fichiers) {
      const chemin = join(dossier, f);
      if (existsSync(chemin) && readFileSync(chemin, "utf8") === texte) continue;
      const neuf = join(sortie, `.${process.pid}-${sous}-${f}`); // puis renommé : des tests assemblent ensemble, rien n'est lu à moitié écrit
      writeFileSync(neuf, texte, { mode: 0o755 });
      renameSync(neuf, chemin);
    }
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [dossier, sortie] = process.argv.slice(2);
  if (sortie) ecrire(assembler(dossier), sortie);
  else console.error("usage : node outils/assembler-hooks.mjs <dossier des sources> <dossier de sortie>");
  process.exitCode = sortie ? 0 : 1;
}
