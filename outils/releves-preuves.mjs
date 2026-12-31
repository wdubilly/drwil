#!/usr/bin/env node
// Relevés versionnés que couvrent deux attestations, au lieu de fichiers entiers dont chaque retouche les ferait tomber :
//   outils/releve-controles-ci.json : noms, conditions et déclencheurs des jobs des CI GitHub du dépôt et livrée (QUA-339) ;
//   outils/releve-appels-forges.json : appels à GitHub et à GitLab atteints par le geste de release (QUA-348).
// Tout est lu dans le YAML et dans le code (arbre syntaxique) ; le test compare le relevé versionné à celui du jour.
//   node outils/releves-preuves.mjs            dit ce qui a changé (code 1)
//   node outils/releves-preuves.mjs --ecrire   réécrit les relevés : les attestations qui les couvrent sont alors à redonner
import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { parse } from "yaml";

const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..");
const CI = [".github/workflows/ia-first.yml", "packages/drwil/templates/common/ci/github/.github/workflows/ia-first.yml"];
const ENTREES = ["release-gesture.mjs", "create-release.mjs"];

/** Modules atteints par leurs imports, mais dont les appels ne servent pas au geste : chacun avec sa raison. */
export const HORS_GESTE = {
  "close-branches.mjs": "suppression des branches fusionnées, au lancement d'un chantier",
  "pr-watch-held.mjs": "ce qui retient une fusion programmée : le geste fusionne lui-même, il n'en programme aucune",
  "recette-note.mjs": "PR de la note de recette, à la promotion d'une candidate",
  "release-attestations-list.mjs": "liste des attestations d'une version, écrite par la CI seule",
  "state-reopen.mjs": "réouverture d'un chantier en CLOSING",
  "worktree.mjs": "copie de travail d'un chantier, à son lancement",
};

/** Déclencheurs d'un workflow et, par job, ce qui décide de son nom rapporté et de son exécution. */
export function controlesCi(texte) {
  const { on, jobs } = parse(texte);
  return {
    on,
    jobs: Object.fromEntries(
      Object.entries(jobs).map(([cle, j]) => [
        cle,
        { name: j.name ?? null, if: j.if ?? null, needs: j.needs ?? null, matrix: j.strategy?.matrix ?? null },
      ]),
    ),
  };
}

// Premier mot d'une liste d'arguments qui part vers une forge : commande de `gh` ou `glab`, méthode HTTP, option ajoutée à
// l'une d'elles, ou commande de Git qui parle au dépôt distant.
const VERBE = /^(api|auth|ci|issue|mr|pr|project|release|repo|run|workflow|GET|POST|PUT|PATCH|DELETE|push|fetch|ls-remote|--[a-z].*)$/;
const CLIENTS = ["gh", "glab", "ghRun", "glabRun", "ghJson", "api", "pages", "send", "fetch"];
// Une commande lancée d'une seule chaîne : `execSync("gh api …")`.
const LANCEUR = /^(exec|spawn|run)/;
const TROU = "…";

/** Texte d'une expression, ses valeurs calculées remplacées par « … » : renommer une variable ne change pas l'appel. */
function rendre(n) {
  if (ts.isStringLiteralLike(n)) return n.text;
  if (ts.isTemplateExpression(n)) return n.head.text + n.templateSpans.map((s) => TROU + s.literal.text).join("");
  if (ts.isArrayLiteralExpression(n)) return n.elements.map(rendre).join(" ");
  if (ts.isConditionalExpression(n)) return `(${rendre(n.whenTrue)}|${rendre(n.whenFalse)})`;
  if (ts.isParenthesizedExpression(n) || ts.isSpreadElement(n)) return rendre(n.expression);
  return TROU;
}

/** Nom appelé : `f(…)`, `x.f(…)` ou `x?.f(…)`. */
const nomAppele = ({ expression: e }) => (ts.isIdentifier(e) ? e.text : ts.isPropertyAccessExpression(e) ? e.name.text : null);
const parcourir = (n, voir) => {
  voir(n);
  ts.forEachChild(n, (e) => parcourir(e, voir));
};

/** Un paramètre de `noms` est transmis tel quel, étalé, ou placé dans un chemin : l'appelant choisit l'appel. */
function transmet(n, noms) {
  if (ts.isIdentifier(n)) return noms.has(n.text);
  if (ts.isSpreadElement(n)) return transmet(n.expression, noms);
  if (ts.isTemplateExpression(n)) return n.templateSpans.some((s) => transmet(s.expression, noms));
  if (ts.isArrayLiteralExpression(n)) return n.elements.some((e) => !ts.isIdentifier(e) && transmet(e, noms));
  return false;
}

/** Appels à une forge écrits dans `source`, triés et sans doublon. */
export function appelsForge(source) {
  const arbre = ts.createSourceFile("x.mjs", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const clients = new Set(CLIENTS);
  const enChaine = (n) => LANCEUR.test(nomAppele(n) ?? "") && n.arguments[0] && /^(gh|glab) /.test(rendre(n.arguments[0]));
  const versForge = (n) =>
    ts.isCallExpression(n) && (clients.has(nomAppele(n)) || ["gh", "glab"].includes(n.arguments[0]?.text) || enChaine(n));
  const fonctions = [];
  parcourir(arbre, (n) => {
    const f = ts.isFunctionDeclaration(n) ? n : n.initializer;
    if (f?.parameters && n.name) fonctions.push({ nom: n.name.text, corps: f.body, params: new Set(f.parameters.map((p) => p.name.text)) });
  });
  // Une fonction qui transmet son argument à un client en est un à son tour : `json(args)`, `project(chemin)`…
  for (let avant = -1; avant < clients.size; ) {
    avant = clients.size;
    for (const { nom, corps, params } of fonctions)
      parcourir(corps, (n) => {
        if (versForge(n) && n.arguments.some((a) => transmet(a, params))) clients.add(nom);
      });
  }
  const appels = new Set();
  const noter = (texte) => /[^\s…]/.test(texte) && appels.add(texte.replace(/\s+/g, " ").trim());
  parcourir(arbre, (n) => {
    if (ts.isArrayLiteralExpression(n) && VERBE.test(n.elements[0]?.text)) noter(rendre(n));
    else if (versForge(n)) for (const a of n.arguments) if (ts.isStringLiteralLike(a) || ts.isTemplateExpression(a)) noter(rendre(a));
  });
  const vus = [...appels].filter((a) => a !== "gh" && a !== "glab").sort();
  // Des options seules n'appellent rien : elles ne comptent qu'à côté d'un appel du même module.
  return vus.some((a) => !a.startsWith("--")) ? vus : [];
}

/** Modules de `dossier` atteints depuis `entrees` par leurs imports, `lire(nom)` rendant leur texte. */
export function modulesAtteints(entrees, lire) {
  const vus = new Map();
  const suivre = (nom) => {
    if (vus.has(nom)) return;
    vus.set(nom, lire(nom));
    for (const m of vus.get(nom).matchAll(/(?:from |import\()\s*"\.\/([^"]+)"/g)) suivre(m[1]);
  };
  entrees.forEach(suivre);
  return vus;
}

/** Appels par module, ceux de `HORS_GESTE` écartés ; une exclusion qui n'écarte plus rien est une erreur. */
export function appelsDuGeste(modules, hors = HORS_GESTE) {
  const tous = [...modules].map(([nom, texte]) => [nom, appelsForge(texte)]).filter(([, a]) => a.length);
  const inutile = Object.keys(hors).find((nom) => !tous.some(([n]) => n === nom));
  if (inutile) throw new Error(`${inutile} : écarté des relevés, mais sans appel atteint`);
  return Object.fromEntries(tous.filter(([nom]) => !Object.hasOwn(hors, nom)).sort(([a], [b]) => (a < b ? -1 : 1)));
}

/** Les relevés du jour : chemin → contenu. */
export function releves(racine = RACINE) {
  const lire = (f) => readFileSync(join(racine, f), "utf8");
  const modules = modulesAtteints(ENTREES, (nom) => lire(`.githooks/${nom}`));
  return {
    "outils/releve-controles-ci.json": Object.fromEntries(CI.map((f) => [f, controlesCi(lire(f))])),
    "outils/releve-appels-forges.json": appelsDuGeste(modules),
  };
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  for (const [f, contenu] of Object.entries(releves())) {
    const texte = `${JSON.stringify(contenu, null, 2)}\n`;
    const chemin = join(RACINE, f);
    if (existsSync(chemin) && readFileSync(chemin, "utf8").replaceAll("\r\n", "\n") === texte) console.log(`= ${f}`);
    else if (process.argv.includes("--ecrire")) {
      writeFileSync(chemin, texte);
      console.log(`~ ${f} réécrit : l'attestation qui le couvre est à redonner`);
    } else {
      console.error(`✗ ${f} n'est plus à jour : node outils/releves-preuves.mjs --ecrire`);
      process.exitCode = 1;
    }
  }
}
