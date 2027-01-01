// Où est un module de la gouvernance, hooks en fichiers séparés ou assemblés (QUA-404).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { commonText, find, launch, loadModule, onDisk, sections } from "./assembled.mjs";

const dossiers = [];
after(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});
/** Un dossier de hooks avec `fichiers` ({ nom: texte }). */
function dossier(fichiers) {
  const d = mkdtempSync(join(tmpdir(), "drwil-formes-"));
  dossiers.push(d);
  for (const [f, texte] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(d, f)), { recursive: true });
    writeFileSync(join(d, f), texte);
  }
  return d;
}

// Un fichier commun réduit : mêmes titres, même liste de commandes et même chargement que celui de l'assembleur.
const COMMUN = `// The common file.
const modules = { "scope.mjs": { dit: "section" }, "state.mjs": { dit: "section" } };
// ════════ scope.mjs ════════
// The text of scope.
// ════════ state.mjs ════════
// The text of state.
// ════════ entry ════════
const $commands = ["run-checks.mjs","state.mjs"];
export const load = async (name) => modules[name];
if (process.argv[2]) console.log("section", process.argv.slice(2).join(" "));
`;
const LANCEUR = 'import { load } from "./drwil.mjs";\nexport const { dit } = await load("state.mjs");\n';
const FICHIER = 'export const dit = "fichier";\nif (process.argv[2]) console.log("fichier", process.argv.slice(2).join(" "));\n';
const SEPARES = { "run-checks.mjs": FICHIER, "state.mjs": FICHIER, "glossary.mjs": FICHIER, "scope.mjs": FICHIER };
const ASSEMBLES = { "drwil.mjs": COMMUN, "run-checks.mjs": LANCEUR, "state.mjs": LANCEUR, "glossary.mjs": LANCEUR };
const dit = async (d, nom) => (await loadModule(d, nom)).dit;
const lancer = (d, nom) => spawnSync(process.execPath, [...launch(d, nom), "a", "b"], { encoding: "utf8" }).stdout.trim();

test("QUA-404 : un module est trouvé, chargé et lancé dans les deux formes", async () => {
  const [separes, assembles] = [dossier(SEPARES), dossier(ASSEMBLES)];
  assert.deepEqual(find(onDisk(separes), "scope.mjs"), { file: FICHIER });
  assert.deepEqual(find(onDisk(assembles), "scope.mjs"), { section: "\n// The text of scope.\n" });
  assert.deepEqual([await dit(separes, "scope.mjs"), await dit(assembles, "scope.mjs")], ["fichier", "section"]);
  assert.deepEqual([lancer(separes, "scope.mjs"), lancer(assembles, "scope.mjs")], ["fichier a b", "section scope a b"]);
  // Une commande a son fichier dans les deux formes.
  assert.deepEqual([await dit(separes, "state.mjs"), await dit(assembles, "state.mjs")], ["fichier", "section"]);
  assert.deepEqual(launch(assembles, "state.mjs"), [join(assembles, "state.mjs")]);
});

test("QUA-404 : hooks assemblés, un fichier ajouté au nom d'une section ne la remplace pas", async () => {
  const d = dossier({ ...ASSEMBLES, "scope.mjs": FICHIER });
  assert.equal(await dit(d, "scope.mjs"), "section");
  assert.equal(lancer(d, "scope.mjs"), "section scope a b");
});

test("QUA-404 : hooks en fichiers, un fichier commun ajouté ne les remplace pas", async () => {
  const d = dossier({ ...SEPARES, "drwil.mjs": COMMUN });
  assert.equal(commonText(onDisk(d)), null);
  assert.equal(await dit(d, "scope.mjs"), "fichier");
  assert.equal(lancer(d, "scope.mjs"), "fichier a b");
});

test("QUA-404 : hooks assemblés, la version du projet d'une commande est celle qui sert, et un seul lanceur suffit à dire la forme", async () => {
  const d = dossier({ ...ASSEMBLES, "run-checks.mjs": FICHIER, "state.mjs": FICHIER });
  assert.equal(await dit(d, "state.mjs"), "fichier");
  assert.equal(await dit(d, "scope.mjs"), "section");
});

test("QUA-404 : un module absent des deux formes n'est jamais présumé ; un fichier propre au projet reste le sien", async () => {
  for (const fichiers of [SEPARES, ASSEMBLES, { "drwil.mjs": COMMUN }, {}]) {
    const d = dossier(fichiers);
    assert.equal(find(onDisk(d), "absent.mjs"), null);
    assert.equal(launch(d, "absent.mjs"), null);
    await assert.rejects(loadModule(d, "absent.mjs"), { code: "ERR_MODULE_NOT_FOUND" });
  }
  // Une commande dont le fichier a été retiré manque, comme en fichiers : sa section ne la remplace pas en silence.
  const { "state.mjs": _, ...sansEtat } = ASSEMBLES;
  assert.equal(find(onDisk(dossier(sansEtat)), "state.mjs"), null);
  assert.equal(await dit(dossier({ ...ASSEMBLES, "a-moi.mjs": FICHIER }), "a-moi.mjs"), "fichier");
});

test("QUA-404 : les sections se lisent aussi avec des fins de ligne Windows ; sans liste de commandes, toutes sont des sections", () => {
  const windows = COMMUN.replaceAll("\n", "\r\n");
  assert.deepEqual([...sections(windows).keys()], ["scope.mjs", "state.mjs"]);
  const lire = (commun) => (f) => ({ ...ASSEMBLES, "drwil.mjs": commun })[f] ?? null;
  assert.deepEqual(find(lire(windows), "state.mjs"), { file: LANCEUR });
  assert.ok(find(lire(COMMUN.replace("const $commands", "const autres")), "state.mjs").section);
});
