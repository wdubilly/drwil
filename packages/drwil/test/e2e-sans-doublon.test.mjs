// QUA-363 : la recette des tests de bout en bout sans doublon est livrée à chaque outil, et les consignes y mènent.
// Tests en dur sur les textes installés par `init` : ils tiennent ce que la recette demande, pas la qualité d'une recherche.
import { test } from "node:test";
import assert from "node:assert/strict";
import { init, TOOLS } from "../dist/index.js";
import { quiet, read, tmp } from "./kit-commun.mjs";

const RECETTE = "docs/recipes/add-an-e2e-test.md";
const plat = (texte) => texte.replace(/\s+/g, " ");
const EXIGENCES = {
  "le parcours en une ligne": /\*\*Say the path in one line\*\*: where it starts, .* the result that must be seen, the rule it proves/,
  "lister avant d'écrire": /\*\*List the existing paths\*\*, before writing anything/,
  "lire les étapes et les vérifications": /read the steps and the assertions of the closest tests, not only their names/,
  "dire le choix et sa raison": /\*\*Choose\*\*, and say which and why in the brief \(or in the pull request\)/,
  compléter: /\| The same path, one check missing \| Complete the existing test \|/,
  "réutiliser la préparation": /\| The same start, another goal \| A new test, the shared setup reused/,
  créer: /\| Nothing close \| A new test \|/,
  "descendre au test unitaire": /\| A limit case of a business rule \| A unit or integration test/,
  "vu en échec": /see it fail once for the right reason/,
  "mêmes pages, pas un doublon": /What is not a duplicate: - going through the same pages/,
  "mêmes lignes, pas un doublon": /Two tests may run the same code and protect two rules/,
  "pas de test géant": /What is not done: - one giant test that checks everything/,
  "aucune vérification perdue": /losing a check when two tests are merged: every assertion, and every contract ID/,
  "aucun test affaibli": /removing or weakening an existing test to make room for the new one/,
};

for (const outil of TOOLS)
  test(`QUA-363 : installé pour ${outil} seul, un projet reçoit la recette, AGENTS.md et le catalogue y mènent`, async () => {
    const dir = tmp();
    await quiet(() => init({ lang: "en", targetDir: dir, tools: outil, git: false, ci: "none" }));
    const recette = plat(read(dir, RECETTE));
    assert.deepEqual(
      Object.keys(EXIGENCES).filter((nom) => !EXIGENCES[nom].test(recette)),
      [],
    );
    assert.match(read(dir, "AGENTS.md"), /\| an end-to-end test \|[^\n]*`docs\/recipes\/add-an-e2e-test\.md` \|/);
    assert.match(
      read(dir, "docs/contracts-catalog.md"),
      /look for\s+the existing test it could complete: `docs\/recipes\/add-an-e2e-test\.md`/,
    );
  });
