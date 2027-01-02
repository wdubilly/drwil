import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync } from "node:fs";
import { symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assembler, COMMANDES, ecrire, ENTIERS } from "./assembler-hooks.mjs";
import { remplacer } from "./assembler-hooks-lecture.mjs";

const SCRIPT = fileURLToPath(new URL("./assembler-hooks.mjs", import.meta.url));
const SOURCES = fileURLToPath(new URL("../packages/drwil/templates/common/base/.githooks", import.meta.url));
let dossiers = [];
afterEach(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  dossiers = [];
});

/** Un dossier temporaire avec `fichiers` ({ nom: texte }). */
function dossier(fichiers = {}) {
  const d = mkdtempSync(join(tmpdir(), "drwil-assembler-"));
  dossiers.push(d);
  for (const [f, texte] of Object.entries(fichiers)) writeFileSync(join(d, f), texte);
  return d;
}

const lancer = (args, options = {}) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, args, { encoding: "utf8", ...options });
  return { status, stdout, stderr };
};

// Deux sources qui s'importent en rond, une constante lue par l'autre, un chargement à la demande, un réexport écrit sous du code.
const PETITS = {
  "cmd.mjs": `#!/usr/bin/env node
// The command of this test. Its second sentence.
import { existsSync, realpathSync } from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { double as twice, NAME } from "./lib.mjs";

/** A constant the library reads. */
export const BASE = 21;
export function main(args) {
  return \`\${NAME} \${twice()} \${args.join("+")} \${path.basename(fileURLToPath(import.meta.url))} \${existsSync(".")}\`;
}
export { NAME as label } from "./lib.mjs";
export { LATE } from "./late.mjs";
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  console.log(main(process.argv.slice(2)));
  import("./late.mjs").then(({ LATE }) => {
    console.log(LATE);
    process.exitCode = 3;
  });
}
`,
  "lib.mjs": `import { BASE } from "./cmd.mjs";

const NAME = "lib";
export { NAME };
// Kept comment: import { nothing } from "./nowhere.mjs".
export const double = () => BASE * 2;
`,
  "late.mjs": `export const LATE = "late";
export default function late() {
  return LATE;
}
`,
};
const petits = (ajouts = {}) => dossier({ ...PETITS, ...ajouts });
const OPTIONS = { lanceurs: ["cmd.mjs"], entiers: [] };

function assemble(sources, options = OPTIONS) {
  const sortie = dossier();
  ecrire(assembler(sources, options), sortie);
  return join(sortie, "delivered");
}

test("QUA-400 : une commande assemblée rend le code et la sortie de sa source, lancée par son fichier, par un lien ou par le fichier commun", () => {
  const sources = petits();
  const livre = assemble(sources);
  const attendu = lancer([join(sources, "cmd.mjs"), "a", "b"]);
  assert.deepEqual(attendu, { status: 3, stdout: "lib 42 a+b cmd.mjs true\nlate\n", stderr: "" });
  assert.deepEqual(readdirSync(livre).sort(), ["cmd.mjs", "drwil.mjs"]);
  assert.deepEqual(lancer([join(livre, "cmd.mjs"), "a", "b"]), attendu);
  assert.deepEqual(lancer([join(livre, "drwil.mjs"), "cmd", "a", "b"]), attendu);
  if (process.platform !== "win32") {
    symlinkSync(join(livre, "cmd.mjs"), join(livre, "lien.mjs"));
    assert.deepEqual(lancer([join(livre, "lien.mjs"), "a", "b"]), attendu, "par un lien symbolique (QUA-044)");
  }
  const inconnu = lancer([join(livre, "drwil.mjs"), "absent"]);
  assert.deepEqual([inconnu.status, inconnu.stdout], [2, ""]);
  assert.match(inconnu.stderr, /^usage: node \.githooks\/drwil\.mjs <module>/);
});

test("QUA-400 : importée, une section rend les mêmes exports que sa source et ne lance rien", async () => {
  const sources = petits();
  const livre = assemble(sources);
  const source = await import(pathToFileURL(join(sources, "cmd.mjs")).href);
  const lanceur = await import(pathToFileURL(join(livre, "cmd.mjs")).href);
  assert.deepEqual(Object.keys(lanceur).sort(), Object.keys(source).sort());
  assert.deepEqual([lanceur.BASE, lanceur.label, lanceur.LATE], [source.BASE, source.label, source.LATE]);
  assert.equal(lanceur.main(["x"]), source.main(["x"]));
  const { load } = await import(pathToFileURL(join(livre, "drwil.mjs")).href);
  assert.equal((await load("late.mjs")).default(), "late");
  await assert.rejects(load("absent.mjs"), /no section absent\.mjs/);
});

test("QUA-400 : une section est le texte de sa source : seuls changent imports, exports et test du lancement direct", () => {
  const commun = assembler(petits(), OPTIONS).delivered.get("drwil.mjs");
  assert.match(commun, /^#!\/usr\/bin\/env node\n\/\/ drwil: /);
  assert.match(commun, /^\/\/ Modules: cmd, late, lib\.$/m);
  for (const garde of [
    "/** A constant the library reads. */\nconst BASE = 21;",
    '// Kept comment: import { nothing } from "./nowhere.mjs".',
  ])
    assert.ok(commun.includes(garde), garde);
  assert.match(commun, /^\/\/ ════════ lib\.mjs ════════$/m);
});

test("QUA-400 : le lanceur dit en tête ce que fait la commande ; une commande qui ne le dit pas est refusée", () => {
  const { delivered, named } = assembler(petits(), OPTIONS);
  assert.match(delivered.get("cmd.mjs"), /^#!\/usr\/bin\/env node\n\/\/ The command of this test\.\n\/\/ Its code is in drwil\.mjs/);
  assert.deepEqual([...named.keys()], ["late.mjs", "lib.mjs"]);
  assert.match(named.get("late.mjs"), /^export default \(await load\("late\.mjs"\)\)\.default;$/m);
  const muette = petits({ "cmd.mjs": "export const a = 1;\n" });
  assert.throws(() => assembler(muette, OPTIONS), /cmd\.mjs : aucun commentaire de tête/);
});

test("QUA-400 : un hook sans fichier est lancé par le fichier commun et son nom, depuis un module ou un hook git", () => {
  const sources = petits({
    "lib.mjs": 'export const NAME = "lib";\nexport const double = () => ["node", [".githooks/late.mjs"], [".githooks/cmd.mjs", "x"]];\n',
    "pre-commit": '#!/bin/sh\nnode "$(dirname "$0")/late.mjs" --x || exit 1\nexec node "$(dirname "$0")/cmd.mjs"\n',
    "plafonds.json": "{}\n",
    "cmd.test.mjs": "// Un test n'est jamais assemblé.\n",
  });
  const { delivered } = assembler(sources, OPTIONS);
  assert.deepEqual([...delivered.keys()].sort(), ["cmd.mjs", "drwil.mjs", "pre-commit"]);
  assert.ok(delivered.get("drwil.mjs").includes('["node", [".githooks/drwil.mjs", "late"], [".githooks/cmd.mjs", "x"]]'));
  assert.equal(
    delivered.get("pre-commit"),
    '#!/bin/sh\nnode "$(dirname "$0")/drwil.mjs" late --x || exit 1\nexec node "$(dirname "$0")/cmd.mjs"\n',
  );
  const perdu = petits({ "pre-push": 'exec node "$(dirname "$0")/perdu.mjs"\n' });
  assert.throws(() => assembler(perdu, OPTIONS), /pre-push : lance perdu\.mjs, absent des sources/);
});

test("QUA-400 : un hook livré entier garde son texte et reste importable ; il ne peut dépendre d'aucun autre", () => {
  const sources = petits({
    "entier.mjs": "export const ENTIER = 7;\n",
    "lib.mjs": 'import { ENTIER } from "./entier.mjs";\nexport const NAME = "lib";\nexport const double = () => ENTIER;\n',
  });
  const options = { lanceurs: ["cmd.mjs"], entiers: ["entier.mjs"] };
  const livre = assemble(sources, options);
  assert.equal(readFileSync(join(livre, "entier.mjs"), "utf8"), "export const ENTIER = 7;\n");
  assert.equal(lancer([join(livre, "cmd.mjs")]).stdout, "lib 7  cmd.mjs true\nlate\n");
  writeFileSync(join(sources, "entier.mjs"), 'import { NAME } from "./lib.mjs";\nexport const ENTIER = NAME;\n');
  assert.throws(() => assembler(sources, options), /entier\.mjs : livré seul/);
});

test("QUA-400 : une section qui échoue rend la même erreur à chaque chargement, comme un module", async () => {
  const livre = assemble(petits({ "late.mjs": 'export const LATE = 1;\nthrow new Error("cassée");\n' }));
  const { load } = await import(pathToFileURL(join(livre, "drwil.mjs")).href);
  await assert.rejects(load("late.mjs"), /cassée/);
  await assert.rejects(load("late.mjs"), /cassée/);
});

test("QUA-400 : une forme que l'assembleur ne sait pas rendre est refusée, source et ligne nommées", () => {
  const refuse = (texte, motif) => assert.throws(() => assembler(petits({ "late.mjs": texte }), OPTIONS), motif);
  refuse('\nimport fs from "node:fs";\n', /late\.mjs:2 : import par défaut ou sans nom/);
  refuse('import "./lib.mjs";\n', /late\.mjs:1 : import par défaut ou sans nom/);
  refuse('export const LATE = 1;\nimport { NAME } from "./lib.mjs";\n', /late\.mjs:2 : import écrit après du code/);
  refuse('export * from "./lib.mjs";\n', /late\.mjs:1 : export de tout un module/);
  refuse('export { join } from "node:path";\n', /late\.mjs:1 : réexport d'un module hors des sections/);
  refuse("export let LATE = 1;\n", /late\.mjs:1 : export d'une variable qui peut changer/);
  refuse("export const { LATE } = { LATE: 1 };\n", /late\.mjs:1 : export sans nom simple/);
  refuse("export default 1;\n", /late\.mjs:1 : export par défaut d'une expression/);
  refuse("export const LATE = 1;\nconst $use = 2;\n", /late\.mjs:2 : nom \$use réservé/);
  refuse("export const LATE = 1;\n// ════════ lib.mjs ════════\n", /late\.mjs:2 : titre de section dans une source/);
  refuse('import { x } from "./perdu.mjs";\n', /late\.mjs : module perdu\.mjs absent des sources/);
  assert.throws(() => assembler(petits(), { lanceurs: ["cmd.mjs", "perdu.mjs"], entiers: [] }), /perdu\.mjs : attendu dans/);
});

test("QUA-400 : un await de premier niveau n'est accepté que dans une source que rien n'importe ; son lanceur l'attend", () => {
  const attend = "// A command that waits.\nawait new Promise((r) => setTimeout(r, 20));\nconsole.log('fini');\n";
  assert.throws(() => assembler(petits({ "late.mjs": attend }), OPTIONS), /late\.mjs : await de premier niveau .* importée par cmd\.mjs/);
  const livre = assemble(petits({ "seule.mjs": attend }), { lanceurs: ["cmd.mjs", "seule.mjs"], entiers: [] });
  assert.deepEqual(lancer([join(livre, "seule.mjs")]), { status: 0, stdout: "fini\n", stderr: "" });
  writeFileSync(join(livre, "apres.mjs"), 'await import("./seule.mjs");\nconsole.log("après");\n');
  assert.equal(lancer([join(livre, "apres.mjs")]).stdout, "fini\naprès\n");
});

test("QUA-400 : les sections se chargent dans l'ordre des modules, un réexport écrit sous du code compris", () => {
  const sources = petits({
    "lib.mjs": 'console.log("lib");\nexport const NAME = "lib";\nexport const double = () => 0;\n',
    "late.mjs": 'console.log("late");\nexport const LATE = "late";\n',
    "ordre.mjs":
      '#!/usr/bin/env node\n// Says the order.\nimport { NAME } from "./lib.mjs";\nconsole.log("ordre", NAME);\nexport { LATE } from "./late.mjs";\n',
    "sans.mjs": '#!/usr/bin/env node\n// Says the order.\nconsole.log("sans");\nexport { LATE } from "./late.mjs";\n',
  });
  const livre = assemble(sources, { lanceurs: ["cmd.mjs", "ordre.mjs", "sans.mjs"], entiers: [] });
  for (const [f, attendu] of [
    ["ordre.mjs", "lib\nlate\nordre lib\n"],
    ["sans.mjs", "late\nsans\n"],
  ]) {
    assert.equal(lancer([join(sources, f)]).stdout, attendu);
    assert.equal(lancer([join(livre, f)]).stdout, attendu);
  }
});

test("QUA-400 : deux assemblages des sources du gabarit sont identiques à l'octet, et chaque fichier livré est en clair", () => {
  const [un, deux] = [assembler(SOURCES), assembler(SOURCES)];
  assert.deepEqual(un, deux);
  for (const f of [...COMMANDES, ...ENTIERS, "drwil.mjs", "pre-commit", "pre-push", "prepare-commit-msg"])
    assert.ok(un.delivered.has(f), f);
  const commun = un.delivered.get("drwil.mjs");
  for (const f of readdirSync(SOURCES).filter((f) => f.endsWith(".mjs") && !ENTIERS.includes(f))) {
    assert.ok(commun.includes(`\n// ════════ ${f} ════════\n`), f);
    // Aucune ligne de commentaire d'une source n'est perdue : rien n'est minifié.
    for (const l of readFileSync(join(SOURCES, f), "utf8").split("\n"))
      if (/^\s*\/\/ /.test(l)) assert.ok(commun.includes(l), `${f} : ${l}`);
  }
});

test("QUA-400 : l'écriture ne touche qu'à ce qui change et n'y laisse rien d'un assemblage précédent ; sans sortie, l'usage est dit", () => {
  const sortie = dossier();
  assert.equal(lancer([SCRIPT, SOURCES, sortie]).status, 0);
  const commun = join(sortie, "delivered", "drwil.mjs");
  const avant = statSync(commun).mtimeMs;
  writeFileSync(join(sortie, "named", "vieux.mjs"), "");
  assert.deepEqual(lancer([SCRIPT, SOURCES, sortie]), { status: 0, stdout: "", stderr: "" });
  assert.equal(statSync(commun).mtimeMs, avant);
  assert.equal(existsSync(join(sortie, "named", "vieux.mjs")), false);
  assert.match(lancer([SCRIPT]).stderr, /^usage : /);
  mkdirSync(join(sortie, "named", "dossier"));
  assert.equal(lancer([SCRIPT, SOURCES, sortie]).status, 0);
  assert.equal(existsSync(join(sortie, "named", "dossier")), false);
});

test("QUA-400 : sous Windows, un fichier tenu ouvert par un autre assemblage est réessayé ; s'il porte déjà le même texte, rien à refaire", () => {
  const d = dossier();
  const [neuf, cible] = [join(d, "neuf"), join(d, "cible")];
  const refus = (code) => Object.assign(new Error(code), { code });
  const jouer = (echecs, { ensuite = () => {}, code = "EPERM" } = {}) => {
    writeFileSync(neuf, "assemblé");
    writeFileSync(cible, "ancien");
    let essais = 0;
    const renommer = (de, vers) => {
      if (++essais > echecs) return renameSync(de, vers);
      ensuite();
      throw refus(code);
    };
    try {
      remplacer(neuf, cible, "assemblé", renommer);
    } catch (e) {
      return [essais, readFileSync(cible, "utf8"), existsSync(neuf), e.code];
    }
    return [essais, readFileSync(cible, "utf8"), existsSync(neuf)];
  };
  assert.deepEqual(jouer(0), [1, "assemblé", false]);
  assert.deepEqual(jouer(2), [3, "assemblé", false], "libéré entre-temps : remplacé");
  assert.deepEqual(jouer(99, { ensuite: () => writeFileSync(cible, "assemblé") }), [1, "assemblé", false], "l'autre l'a écrit");
  assert.deepEqual(jouer(1, { ensuite: () => rmSync(cible) }), [2, "assemblé", false], "illisible un instant : réessayé");
  assert.deepEqual(jouer(99), [40, "ancien", false, "EPERM"], "jamais libéré : échec dit, rien ne traîne");
  assert.deepEqual(jouer(99, { code: "ENOSPC" }), [1, "ancien", false, "ENOSPC"], "une autre erreur n'est pas réessayée");
});
