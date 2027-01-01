#!/usr/bin/env node
// Contrôle propre au dépôt drwil, jamais livré (QUA-400) : les hooks assemblés valent leurs sources.
// 1. L'assemblé du paquet (`packages/drwil/dist/hooks/`, écrit par son script `build`) est, à l'octet, ce que rendent deux
//    assemblages des sources d'aujourd'hui : une source changée sans réassembler, ou un octet changé dans l'assemblé, échoue.
// 2. Les tests des sources (`.githooks/*.test.mjs`) passent sur cet assemblé, dans une copie du dépôt où il remplace les sources.
//    Un test qui lit le texte d'une source y échoue par nature : EXCEPTIONS les nomme un à un. Une exception qui passe, ou
//    qu'aucun test ne porte, échoue aussi : la liste ne garde que ce qui lui sert.
// Usage : node outils/verifier-hooks-assembles.mjs [--sans-tests] [racine]
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { command, parse } from "../.githooks/contract-tests-reporters.mjs";
import { COMMUN, assembler } from "./assembler-hooks.mjs";

const SOURCES = join("packages", "drwil", "templates", "common", "base", ".githooks");
const ASSEMBLE = join("packages", "drwil", "dist", "hooks");
const REFAIRE = "réassembler : npm run build --workspace packages/drwil";

/**
 * Tests qui lisent, copient ou ajoutent le fichier d'une source, pris pour son code : son lanceur ne le porte plus. `cause` : ce que leur échec
 * affiche, pour n'en excuser aucun autre.
 */
export const EXCEPTIONS = [
  {
    // Il copie ce seul fichier ailleurs ; le même comportement est prouvé sur l'assemblé (outils/verifier-hooks-assembles.test.mjs).
    fichier: ".githooks/scope.test.mjs",
    test: "QUA-173 : sans ensemble donné, outsideBriefs lit le dépôt où le hook est installé",
    cause: "drwil.mjs' imported from",
  },
  {
    fichier: ".githooks/contracts.test.mjs",
    test: "les identifiants de SOCLE de check-control-coverage.mjs sont des contrôles connus",
    cause: "SOCLE introuvable",
  },
  {
    fichier: ".githooks/doc-coherence.test.mjs",
    test: "QUA-075 : check-docs et la clôture lisent la même règle, dans le même module — une incohérence vue par les deux",
    cause: "check-docs.mjs lit le module partagé",
  },
  {
    // Il ajoute un fichier du moteur : assemblé, l'empreinte prend ses seules sections, ce fichier n'est lu par rien (QUA-404).
    fichier: ".githooks/engine-shards.test.mjs",
    test: "QUA-288 : un fichier du moteur ajouté par la PR reste dans l'empreinte des tranches jouées avec les hooks de la branche principale",
    cause: "l'empreinte sans le fichier ajouté n'est pas celle des tranches",
  },
  {
    // Il relance des tests du paquet, dont QUA-270, qui compare le texte des hooks installés à celui des hooks du dépôt.
    fichier: ".githooks/engine.test.mjs",
    test: "QUA-212 : les tests du moteur et du paquet ne dépendent pas des variables DRWIL_PUSH_* du pre-push",
    cause: "paquet posé comme au push",
  },
];

/** Ce qui sépare l'assemblé écrit dans `sortie` de ses sources ; vide quand il leur correspond à l'octet. */
export function ecarts(sources, sortie, rendre = assembler) {
  const [attendu, encore] = [rendre(sources), rendre(sources)];
  const problemes = [];
  for (const [sous, fichiers] of Object.entries(attendu)) {
    const dossier = join(sortie, sous);
    if (!existsSync(dossier)) return [`${dossier} absent : ${REFAIRE}`];
    for (const f of readdirSync(dossier)) if (!fichiers.has(f)) problemes.push(`${sous}/${f} : aucune source ne le rend ; ${REFAIRE}`);
    for (const [f, texte] of fichiers) {
      if (encore[sous].get(f) !== texte) problemes.push(`${sous}/${f} : deux assemblages des mêmes sources diffèrent`);
      if (!existsSync(join(dossier, f))) problemes.push(`${sous}/${f} : absent ; ${REFAIRE}`);
      else {
        const ecrit = readFileSync(join(dossier, f), "utf8");
        if (ecrit !== texte) problemes.push(`${sous}/${f}${ou(texte, ecrit)} : ne correspond pas à ses sources ; ${REFAIRE}`);
      }
    }
  }
  return problemes;
}

/** La première ligne qui diffère, et la section où elle est. */
function ou(attendu, ecrit) {
  const [a, b] = [attendu, ecrit].map((t) => t.split("\n"));
  const i = a.findIndex((l, n) => l !== b[n]);
  if (i < 0) return `:${a.length}`;
  const titre = a
    .slice(0, i + 1)
    .findLast((l) => l.startsWith("// ════════ "))
    ?.split(" ")[2];
  return `:${i + 1}${titre ? ` (section ${titre})` : ""}`;
}

const git = (cwd, ...args) => {
  const r = spawnSync("git", args, { cwd, encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`git ${args[0]} : ${r.stderr.trim()}`);
  return r.stdout;
};

/**
 * Une copie du dépôt dans `copie`, fichiers de travail compris, où l'assemblé remplace les sources des hooks. Seule différence avec ce
 * qu'un projet recevra : le moteur y lance ses contrôles internes par leur fichier, parce que ses tests en posent de factices sous ce
 * nom. Le lancement livré, par le fichier commun, est prouvé à part (outils/verifier-hooks-assembles.test.mjs).
 */
export function preparer(racine, copie) {
  const suivis = git(racine, "ls-files", "-z", "-c", "-o", "--exclude-standard").split("\0").filter(Boolean);
  for (const f of suivis) {
    if (!existsSync(join(racine, f))) continue;
    mkdirSync(dirname(join(copie, f)), { recursive: true });
    cpSync(join(racine, f), join(copie, f));
  }
  for (const d of ["node_modules", join("packages", "drwil", "node_modules")])
    if (existsSync(join(racine, d))) symlinkSync(join(racine, d), join(copie, d), "junction");
  const dist = join("packages", "drwil", "dist");
  cpSync(join(racine, dist), join(copie, dist), { recursive: true });
  for (const sous of ["delivered", "named"]) cpSync(join(copie, ASSEMBLE, sous), join(copie, ".githooks"), { recursive: true });
  const commun = join(copie, ".githooks", COMMUN);
  writeFileSync(commun, readFileSync(commun, "utf8").replace(/"\.githooks\/drwil\.mjs", "([\w-]+)"/g, '".githooks/$1.mjs"'));
  return readdirSync(join(copie, ".githooks")).filter((f) => f.endsWith(".test.mjs"));
}

/** Joue les tests de `copie` ; rend { tests, broken } comme le lit le contrôle des contrats. */
function jouer(copie, fichiers) {
  const resultats = join(copie, "node-test.jsonl");
  const { args } = command(
    "node",
    fichiers.map((f) => join(".githooks", f)),
    resultats,
    copie,
  );
  // Ce que la passe ou un test transmet à ses commandes ne vaut pas pour une autre copie du dépôt.
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(DRWIL_|GIT_|NODE_TEST_CONTEXT$)/.test(k)));
  const r = spawnSync(process.execPath, args, { cwd: copie, env, encoding: "utf8", maxBuffer: 1 << 28 });
  if (!existsSync(resultats)) throw new Error(`node --test n'a rien rendu (code ${r.status}) : ${r.stderr.trim()}`);
  return { ...parse("node", readFileSync(resultats, "utf8")), sortie: r.stdout };
}

/** { problemes, reussis, sautes, admis } : ce que valent ces résultats, les exceptions nommées mises à part. */
export function juger({ tests, broken, sortie }, fichiers, copie, exceptions = EXCEPTIONS) {
  const nom = (f) => relative(copie, f).replaceAll("\\", "/");
  const problemes = broken.map((b) => `${nom(b.file)} : fichier de tests en erreur, pas un test`);
  for (const f of fichiers) if (!tests.some((t) => nom(t.file) === `.githooks/${f}`)) problemes.push(`.githooks/${f} : aucun test joué`);
  const est = (e) => (t) => nom(t.file) === e.fichier && t.title === e.test;
  const rates = tests.filter((t) => t.state === "failed");
  for (const t of rates) if (!exceptions.some((e) => est(e)(t))) problemes.push(`${nom(t.file)} : ✖ ${t.title}`);
  for (const e of exceptions) {
    if (!rates.some(est(e))) problemes.push(`${e.fichier} : exception à retirer, le test passe ou n'existe plus — ${e.test}`);
    else if (!sortie.includes(e.cause)) problemes.push(`${e.fichier} : ✖ ${e.test} (échec sans sa cause connue : ${e.cause})`);
  }
  const compte = (etat) => tests.filter((t) => t.state === etat).length;
  return { problemes, reussis: compte("passed"), sautes: compte("skipped"), admis: rates.length };
}

/** Joue le contrôle sur `racine` ; rend le code de sortie. */
export function principal(racine, { sansTests = false, exceptions = EXCEPTIONS } = {}) {
  const echec = (problemes) => {
    console.error(`✗ ${problemes.join("\n✗ ")}`);
    return 1;
  };
  const problemes = ecarts(join(racine, SOURCES), join(racine, ASSEMBLE));
  if (problemes.length) return echec(problemes);
  console.log("✓ hooks assemblés : identiques à l'assemblage de leurs sources, deux fois de suite");
  if (sansTests) return 0;
  const copie = realpathSync(mkdtempSync(join(tmpdir(), "drwil-assembles-")));
  try {
    const fichiers = preparer(racine, copie);
    const resultats = jouer(copie, fichiers);
    const r = juger(resultats, fichiers, copie, exceptions);
    if (r.problemes.length) return echec([...r.problemes, resultats.sortie.slice(resultats.sortie.lastIndexOf("✖ failing tests"))]);
    console.log(`✓ tests des sources sur l'assemblé : ${r.reussis} réussis, ${r.sautes} sautés, ${r.admis} exception(s) nommée(s)`);
    return 0;
  } finally {
    rmSync(copie, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}

// Chemins réels comparés : un dossier en lien symbolique ne doit pas faire passer le contrôle à vide.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  process.exitCode = principal(args.find((a) => !a.startsWith("--")) ?? process.cwd(), { sansTests: args.includes("--sans-tests") });
}
