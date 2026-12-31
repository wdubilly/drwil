// QUA-363 : la recette des tests de bout en bout (sans doublon, et revus quand un parcours change) est livrée à chaque outil, et
// les consignes y mènent. QUA-385 : cette revue est demandée au cadrage par le modèle de fiche, avant la clôture par la relecture.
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
  "un parcours qui change : lister au cadrage":
    /When a workstream changes a path At scoping, before any code: 1\. \*\*List the end-to-end tests the changed path goes through\*\*/,
  "décider pour chacun, avec la raison": /\*\*Decide for each one\*\* and write it, with its reason, in the brief/,
  garder: /\| Keep \| The steps and the result it checks do not change \|/,
  adapter: /\| Adapt \| The path stays, its steps or its result change \|/,
  "compléter le test du parcours changé": /\| Complete \| The path gains a result this test can check \|/,
  "retirer seulement si": /\| Remove \| Only if the path no longer exists, or if another test, \*\*named\*\*, checks the same thing \|/,
  "retrait soumis à l'humain": /\*\*A removal is the human's decision\*\*, never yours/,
  "projet sans test de bout en bout": /No end-to-end test in the project: say it in one line and go on/,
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
    assert.match(read(dir, "AGENTS.md"), /\| an end-to-end test, or a path that changes \|[^\n]*`docs\/recipes\/add-an-e2e-test\.md` \|/);
    assert.match(
      read(dir, "docs/contracts-catalog.md"),
      /look for\s+the existing test it could complete: `docs\/recipes\/add-an-e2e-test\.md`/,
    );
  });

test("QUA-385 : le modèle de fiche fait lister les parcours changés et la décision par test, la relecture les vérifie", async () => {
  for (const lang of ["fr", "en"]) {
    const dir = tmp();
    await quiet(() => init({ lang, targetDir: dir, tools: "codex", git: false, ci: "none" }));
    const modele = read(dir, "docs/projects/model-brief.md");
    // Dans les contraintes, lues au cadrage : avant les lots, donc avant tout code.
    const contraintes = plat(modele.slice(modele.indexOf("\n## 3. "), modele.indexOf("\n## 4. ")));
    assert.match(contraintes, /\*\*Changed paths and their end-to-end tests\*\*: none, or .* keep, adapt, complete or remove, and why/);
    assert.ok(contraintes.includes(`\`${RECETTE}\``), "le modèle mène à la recette");
    const relecture = plat(read(dir, "docs/recipes/review-before-closing.md"));
    const [consigne] = relecture.match(/\*\*Changed path\*\*: .*?(?= \d\. | ## )/) ?? [""];
    assert.match(consigne, /every end-to-end test it goes through has its decision and reason in the brief, and the diff follows them/);
    assert.match(consigne, /A test left out, or removed without the human's yes, is a finding/);
    assert.ok(consigne.includes(`\`${RECETTE}\``), "la relecture mène à la recette");
    assert.ok(relecture.indexOf(consigne) < relecture.indexOf("## 2. Give the findings"), "vérifié pendant la relecture");
  }
});
