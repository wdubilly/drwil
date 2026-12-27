// QUA-361 : le skill de relecture avant la clôture est livré, borné, contraignant pour l'agent et jamais bloquant.
// Tests en dur sur les textes installés par `init` : ils tiennent ce que le skill demande, pas la qualité d'une vraie relecture.
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { init } from "../dist/index.js";
import { quiet, read, tmp } from "./kit-commun.mjs";

const SKILL = ".claude/skills/review-before-closing/SKILL.md";
const plat = (texte) => texte.replace(/\s+/g, " ");
// Le corps seul : l'en-tête résume presque tout et suffirait à faire passer un skill vidé.
const corps = (skill) => plat(skill.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, ""));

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
const manques = (skill) => Object.keys(EXIGENCES).filter((nom) => !EXIGENCES[nom].test(corps(skill)));

async function projet(lang) {
  const dir = tmp();
  await quiet(() => init({ lang, targetDir: dir, tools: "claude", git: false, ci: "none" }));
  return dir;
}

test("QUA-361 : le skill installé est borné, oblige l'agent à corriger puis à relire, et ne bloque jamais ; vidé de son corps, il est refusé", async () => {
  const skill = read(await projet("en"), SKILL);
  assert.deepEqual(manques(skill), [], "exigences absentes du skill livré");
  assert.doesNotMatch(skill, /advisory/i, "la relecture n'est plus consultative");
  const vide = skill.replace(/^(---\r?\n[\s\S]*?\r?\n---\r?\n)[\s\S]*$/, "$1");
  assert.match(vide, /^name: review-before-closing$/m, "l'en-tête reste");
  assert.deepEqual(manques(vide), Object.keys(EXIGENCES), "un skill vidé de son corps ne tient aucune exigence");
});

test("QUA-361 : la relecture est demandée par le skill de lancement, la section 7 et le rappel de BUILD d'un projet installé", async () => {
  for (const lang of ["fr", "en"]) {
    const dir = await projet(lang);
    const lancement = plat(read(dir, ".claude/skills/start-a-workstream/SKILL.md"));
    assert.match(
      lancement,
      /At the end of BUILD .*, before the limits poll and VERIFY, whoever carries the workstream runs the skill `review-before-closing`: .* binding for the agent, .* never blocks the closing/,
    );
    const section7 = plat(read(dir, "docs/ia-first/7-starting-and-closing.md"));
    assert.match(
      section7,
      /\*\*Review before closing\*\*: at the end of BUILD, before the limits poll and VERIFY, .*`\.claude\/skills\/review-before-closing\/SKILL\.md`.* binds the agent, who fixes each established finding within the scope without asking, .* three passes at most; a finding outside the scope goes to the limits poll.* never blocks the closing or the merge/,
    );
    const { context } = await import(pathToFileURL(join(dir, ".githooks/state.mjs")).href);
    const etat = { version: 1, activity: "BUILD", active_brief: "docs/projects/x.md", active_request: null, since: "2026-12-27T10:00:00Z" };
    assert.match(context({ state: etat, source: "file", problems: [] }, dir), /`review-before-closing`/, `rappel de BUILD (${lang})`);
  }
});
