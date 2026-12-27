// QUA-361 : la recette de relecture avant la clôture est livrée à chaque outil, bornée, contraignante pour l'agent et
// jamais bloquante ; le skill y mène.
// Tests en dur sur les textes installés par `init` : ils tiennent ce que la recette demande, pas la qualité d'une vraie relecture.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { init, TOOLS } from "../dist/index.js";
import { quiet, read, tmp } from "./kit-commun.mjs";

const RECETTE = "docs/recipes/review-before-closing.md";
const SKILL = ".claude/skills/review-before-closing/SKILL.md";
const plat = (texte) => texte.replace(/\s+/g, " ");

const EXIGENCES = {
  "le diff du chantier seulement": /Read the workstream's diff only, from the merge base/,
  "contre les critères de la fiche": /Read the active brief .*: criteria, out of scope, constraints/,
  "sans rien modifier pendant la relecture": /Review, without changing anything/,
  "avant le sondage des limites et VERIFY": /at the end of BUILD .*, before the limits poll and before VERIFY/,
  "cherche un bug": /\*\*Bug\*\*:/,
  "cherche un critère non couvert": /\*\*Criterion\*\*:/,
  "cherche l'optimisation": /\*\*Optimisation\*\*:/,
  "cherche la performance": /\*\*Performance\*\*:/,
  "cherche la sécurité": /\*\*Security\*\*:/,
  "cherche la documentation": /\*\*Documentation\*\*:/,
  "question de preuve": /\*\*Proof\*\*: can a test of the workstream pass while the expected behaviour is wrong\?/,
  "question de biais": /\*\*Bias\*\*: was a criterion read too broadly, or the scope reduced without saying so\?/,
  "10 constats au plus": /At most \*\*10\*\* per pass/,
  "quatre sévérités": /`BLOCKER`: .*`MAJOR`: .*`MINOR`: .*`OBSERVATION`: /,
  "preuve réelle, sinon une question": /The evidence is real: .* Without it, write a \*\*question\*\*.* never an established defect/,
  "corrige sans demander, quelle que soit la sévérité":
    /\*\*Within the scope\*\*: fix every established finding yourself, whatever its severity, without asking the human/,
  "écarter demande un fait":
    /\*\*Set aside\*\* only a finding that is false, or whose fix would do harm, with a reason based on a fact, never to save time/,
  "relit le diff corrigé": /After fixing, review the corrected diff again/,
  "trois passes au plus": /until a pass finds nothing new to fix, \*\*three passes at most\*\*/,
  "ce qui reste est dit au journal": /What is left after the third pass is said in the journal entry/,
  "corrections commitées avant VERIFY": /Commit the fixes once, after the last pass and before VERIFY/,
  "jamais bloquant": /\*\*binding for you, never blocking\*\*: .* no finding, not even a `BLOCKER`, stops the closing or the merge/,
  "hors cadre, le sondage": /\*\*Outside the scope\*\*: .* put to the human by the `drwil-limite` poll with its category/,
  "classe d'erreurs, intention de contrat":
    /\*\*A class of errors\*\* .* propose a contract intent .* never a contract written straight away\. An isolated defect or a preference is not one/,
  "trace au journal":
    /Keep each pass's findings and their outcome \(fixed, recorded as intent, set aside with its reason\) .* sum them up in the workstream's journal entry before running `node \.githooks\/close\.mjs`/,
};
const manques = (recette) => Object.keys(EXIGENCES).filter((nom) => !EXIGENCES[nom].test(plat(recette)));

async function projet(tools, lang = "en") {
  const dir = tmp();
  await quiet(() => init({ lang, targetDir: dir, tools, git: false, ci: "none" }));
  return dir;
}

for (const outil of TOOLS) {
  test(`QUA-361 : installé pour ${outil} seul, un projet reçoit la recette de relecture, et l'agent y est mené`, async () => {
    for (const lang of ["fr", "en"]) {
      const dir = await projet(outil, lang);
      assert.deepEqual(manques(read(dir, RECETTE)), [], `exigences absentes de la recette livrée (${lang})`);
      assert.match(read(dir, "AGENTS.md"), /first action, `node \.githooks\/state\.mjs`/, "AGENTS.md mène au rappel d'état");
      const { context } = await import(pathToFileURL(join(dir, ".githooks/state.mjs")).href);
      const etat = {
        version: 1,
        activity: "BUILD",
        active_brief: "docs/projects/x.md",
        active_request: null,
        since: "2026-12-27T10:00:00Z",
      };
      const rappel = context({ state: etat, source: "file", problems: [] }, dir);
      assert.ok(rappel.includes(`\`${RECETTE}\``), `le rappel de BUILD nomme la recette (${lang})`);
      const section7 = plat(read(dir, "docs/ia-first/7-starting-and-closing.md"));
      assert.match(
        section7,
        /\*\*Review before closing\*\*: at the end of BUILD, before the limits poll and VERIFY, .*`docs\/recipes\/review-before-closing\.md`.* binds the agent, who fixes each established finding within the scope without asking, .* three passes at most; a finding outside the scope goes to the limits poll.* never blocks the closing or the merge/,
      );
    }
  });
}

test("QUA-361 : une recette vidée, ou réduite à son titre, est refusée ; elle n'est plus consultative", async () => {
  const recette = read(await projet("codex"), RECETTE);
  assert.doesNotMatch(recette, /advisory/i, "la relecture n'est plus consultative");
  const titre = recette.split(/\r?\n/)[0];
  assert.match(titre, /^# Recipe: review before closing$/);
  for (const vide of ["", titre]) assert.deepEqual(manques(vide), Object.keys(EXIGENCES), "aucune exigence tenue");
});

test("QUA-361 : le skill reste utilisable seul : il fait lire la recette puis la suivre, sans la recopier ; le skill de lancement le demande", async () => {
  const dir = await projet("claude");
  const skill = read(dir, SKILL);
  assert.match(skill, /^---\r?\nname: review-before-closing\r?\n/, "en-tête du skill");
  const corps = plat(skill.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, ""));
  // Le corps seul : l'en-tête résume la relecture et suffirait à faire passer un skill qui ne mène nulle part.
  assert.match(corps, /Read `docs\/recipes\/review-before-closing\.md` in full, then follow it/);
  assert.ok(existsSync(join(dir, RECETTE)), "la recette citée est livrée avec le skill");
  assert.deepEqual(manques(corps), Object.keys(EXIGENCES), "une seule source : le skill ne recopie aucune exigence");
  assert.match(
    plat(read(dir, ".claude/skills/start-a-workstream/SKILL.md")),
    /At the end of BUILD .*, before the limits poll and VERIFY, whoever carries the workstream runs the skill `review-before-closing`: .* binding for the agent, .* never blocks the closing/,
  );
});
