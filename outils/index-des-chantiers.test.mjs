// QUA-394 : les fiches prêtes de ce dépôt sont celles de « La suite en cours » de l'index, ni plus ni moins.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { briefMaturity } from "../.githooks/briefs.mjs";

const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..");
const DOSSIER = "docs/projects";

/** Fiches citées par les cases ouvertes de « La suite en cours » ; null sans cette section. */
function suite(index) {
  const [, section] = index.split(/^### La suite en cours$/m);
  if (section === undefined) return null;
  const puces = section.split(/^#{2,3} /m)[0].split(/\n(?=- \[)/);
  return puces.filter((p) => p.startsWith("- [ ]")).flatMap((p) => [...p.matchAll(/`(docs\/projects\/[^`]+\.md)`/g)].map((m) => m[1]));
}

/** Écarts, en clair, entre l'index et les fiches `{ chemin: texte }` ; vide : ils concordent. */
function ecarts(index, fiches) {
  const citees = suite(index);
  if (citees === null) return ["section « La suite en cours » absente de l'index"];
  const pretes = Object.keys(fiches).filter((f) => briefMaturity(fiches[f]) === "ready");
  return [
    ...pretes.filter((f) => !citees.includes(f)).map((f) => `${f} : prête, mais hors de « La suite en cours »`),
    ...citees.filter((f) => !pretes.includes(f)).map((f) => `${f} : dans « La suite en cours », mais absente ou non prête`),
  ];
}

const index = (...noms) =>
  `# Index\n\n### La suite en cours\n\nTexte.\n\n${noms.map((n) => `- [ ] [IA] sujet —\n  \`${DOSSIER}/${n}.md\`.\n`).join("")}\n### Plus tard\n\n- [ ] [IA] \`${DOSSIER}/tard.md\`\n`;
const fiche = (maturite) => `# Projet\n\n**Maturité** : ${maturite}\n`;

test("QUA-394 : une fiche prête hors de la suite, une fiche de la suite non prête ou absente, une section absente sont nommées", () => {
  const un = `${DOSSIER}/un.md`;
  const tard = `${DOSSIER}/tard.md`;
  assert.deepEqual(ecarts(index("un"), { [un]: fiche("prêt"), [tard]: fiche("à affiner — plus tard") }), []);
  assert.deepEqual(ecarts(index(), {}), []);
  const horsSuite = [`${tard} : prête, mais hors de « La suite en cours »`];
  assert.deepEqual(ecarts(index("un"), { [un]: fiche("prêt"), [tard]: fiche("prêt") }), horsSuite);
  const nonPrete = [`${un} : dans « La suite en cours », mais absente ou non prête`];
  assert.deepEqual(ecarts(index("un"), { [un]: fiche("à affiner") }), nonPrete);
  assert.deepEqual(ecarts(index("un"), {}), nonPrete);
  assert.deepEqual(ecarts("# Index\n", {}), ["section « La suite en cours » absente de l'index"]);
});

test("QUA-394 : dans ce dépôt, les fiches prêtes sont celles de la suite en cours", () => {
  const lire = (f) => readFileSync(join(RACINE, f), "utf8");
  const noms = readdirSync(join(RACINE, DOSSIER)).filter((n) => n.endsWith(".md") && !n.startsWith("model-"));
  const fiches = Object.fromEntries(noms.map((n) => [`${DOSSIER}/${n}`, lire(`${DOSSIER}/${n}`)]));
  assert.deepEqual(ecarts(lire(`${DOSSIER}/pending.md`), fiches), []);
});
