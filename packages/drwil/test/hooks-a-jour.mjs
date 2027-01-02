// `init` livre les hooks assemblés de `dist/hooks/` (QUA-398), que `tsc --build` seul n'écrit pas : importé par tout test qui installe un
// projet, ce fichier les assemble depuis les sources du moment, pour qu'aucun test ne juge un assemblé absent ou périmé.
// `enFichiers` rend un projet tel qu'une version d'avant l'assemblage l'a laissé : un fichier par module.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { assembler, ecrire } from "../../../outils/assembler-hooks.mjs";
import { hookText, loadHook } from "../dist/hook-files.js";

/** Sources des hooks du gabarit, et l'assemblé que le paquet livre. */
export const SOURCES_HOOKS = fileURLToPath(new URL("../templates/common/base/.githooks/", import.meta.url));
export const LIVRES = fileURLToPath(new URL("../dist/hooks/", import.meta.url));

/** Ce que rendent les sources du moment : { delivered, named }, chacun nom → texte. */
export const ASSEMBLE = assembler(SOURCES_HOOKS);
ecrire(ASSEMBLE, LIVRES);

/** Un module des hooks installés dans `dir`, quelle que soit leur forme. */
export const moduleDe = (dir, nom) => loadHook(dir, nom);
/** Son texte : son fichier, ou sa section ; null quand il n'est pas installé. */
export const texteDe = (dir, nom) => hookText(dir, nom);

const MANIFESTE = ".drwil/installed-files.json";
/** Documents livrés qui citent le fichier commun. */
const CITENT = [
  "docs/projects/kit-mechanics.md",
  "docs/recipes/create-a-release.md",
  "docs/contracts.md",
  "docs/ia-first/4-checks-in-git.md",
];
const sha = (texte) => createHash("sha256").update(texte).digest("hex");

/**
 * Met les hooks de `dir` en fichiers séparés, inscrits au manifeste comme `init` les posait ; `change` : nom → texte qui diffère des
 * sources d'aujourd'hui, celui de l'ancienne version. Les fichiers du projet restent.
 */
export function enFichiers(dir, change = {}) {
  const installes = JSON.parse(readFileSync(join(dir, MANIFESTE), "utf8"));
  for (const f of [...ASSEMBLE.delivered.keys(), ...ASSEMBLE.named.keys()]) {
    rmSync(join(dir, ".githooks", f), { force: true });
    delete installes[`.githooks/${f}`];
  }
  for (const f of readdirSync(SOURCES_HOOKS)) {
    const texte = change[f] ?? readFileSync(join(SOURCES_HOOKS, f), "utf8");
    writeFileSync(join(dir, ".githooks", f), texte, { mode: 0o755 });
    installes[`.githooks/${f}`] = sha(texte);
  }
  writeFileSync(join(dir, MANIFESTE), `${JSON.stringify(installes, null, 2)}\n`);
  citerParFichier(dir);
}

/** Les documents livrés avant l'assemblage citaient chaque module par son fichier. */
export function citerParFichier(dir) {
  const installes = JSON.parse(readFileSync(join(dir, MANIFESTE), "utf8"));
  for (const f of CITENT) {
    const avant = readFileSync(join(dir, f), "utf8");
    const texte = avant
      .replace(/the `([\w-]+)` module of `\.githooks\/drwil\.mjs`/g, "`.githooks/$1.mjs`")
      .replaceAll("node .githooks/drwil.mjs", "node .githooks/state.mjs")
      .replaceAll(".githooks/drwil.mjs", ".githooks/engine.mjs");
    writeFileSync(join(dir, f), texte);
    if (installes[f] === sha(avant)) installes[f] = sha(texte);
  }
  writeFileSync(join(dir, MANIFESTE), `${JSON.stringify(installes, null, 2)}\n`);
}
