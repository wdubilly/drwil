# Projet : les attestations se donnent en lot avant la release, sans arrêter les chantiers

**Statut** : cadré le 2026-12-30, tranché par le demandeur le même jour.
**Risque** : HIGH
**Maturité** : prêt
**Intention** : `docs/intentions/full-ia-sans-perte.md` (volet 3)

<!-- scope
files:
  - packages/drwil/src/verify.ts
  - packages/drwil/src/verify-types.ts
  - packages/drwil/src/verify-texts.ts
  - packages/drwil/src/verdict.ts
  - packages/drwil/src/verdict-texts.ts
  - packages/drwil/src/criteria.ts
  - packages/drwil/src/criteria-texts.ts
  - packages/drwil/src/agent.ts
  - packages/drwil/src/due.ts
  - packages/drwil/test/attestations-dues.test.mjs
  - packages/drwil/test/criteria.test.mjs
  - packages/drwil/test/kit-verify.test.mjs
  - packages/drwil/test/kit-attestation.test.mjs
  - packages/drwil/test/attest-guidance.test.mjs
  - packages/drwil/test/cycle.test.mjs
  - packages/drwil/templates/common/base/.githooks/state-evidence.mjs
  - packages/drwil/templates/common/base/.githooks/state-messages-fr.mjs
  - packages/drwil/templates/common/base/.githooks/state-messages-en.mjs
  - .githooks/state.test.mjs
  - packages/drwil/templates/common/base/.githooks/closure-proof.mjs
  - .githooks/close.test.mjs
  - packages/drwil/templates/common/base/.githooks/create-release.mjs
  - packages/drwil/templates/common/base/.githooks/create-release-texts.mjs
  - .githooks/create-release.test.mjs
  - packages/drwil/templates/common/base/.githooks/release-gesture-plan.mjs
  - packages/drwil/templates/common/base/.githooks/release-gesture-texts.mjs
  - .githooks/release-gesture-plan.test.mjs
  - .drwil/ia-first.json
  - packages/drwil/templates/common/base/docs/ia-first/7-governance-state.md
  - packages/drwil/templates/common/base/docs/ia-first/7-starting-and-closing.md
  - packages/drwil/templates/common/base/docs/ia-first/8-conduct-rules.md
  - packages/drwil/templates/common/base/docs/recipes/attest-a-contract.md
  - packages/drwil/templates/common/base/docs/recipes/create-a-release.md
  - packages/drwil/CHANGELOG.md
  - docs/contracts.md
  - docs/architecture.md
  - packages/drwil/src/cli-verify.ts
  - packages/drwil/README.md
  - packages/drwil/templates/common/base/.githooks/state-context-texts.mjs
  - packages/drwil/templates/common/base/docs/ia-first/5-proving-the-work.md
  - packages/drwil/templates/common/base/docs/recipes/working-with-branches.md
  - docs/recipes/working-with-branches.md
  - packages/drwil/templates/common/tools/claude/.claude/skills/drwil/SKILL.md
  - packages/drwil/templates/common/tools/claude/.claude/skills/start-a-workstream/SKILL.md
  - README.md
  - packages/drwil/templates/common/base/.githooks/release-attestations.mjs
  - packages/drwil/templates/common/base/.githooks/release-attestations-texts.mjs
  - .githooks/release-attestations.test.mjs
  - .github/workflows/ia-first.yml
  - packages/drwil/templates/common/ci/github/.github/workflows/ia-first.yml
  - packages/drwil/templates/common/ci/gitlab/.gitlab-ci.yml
  - packages/drwil/src/release-module.ts
  - docs/recipes/create-a-release.md
  - packages/drwil/templates/common/base/docs/projects/kit-mechanics.md
  - docs/projects/kit-mechanics.md
-->

(Un fichier du gabarit couvre sa copie installée. Les découpes au plafond de 200 lignes se listent au lot qui les crée.)

## 1. Besoin

Une attestation humaine attendue a arrêté 18 chantiers sur 65 (relevé du 2026-12-08). La plupart jugent une lisibilité ou un essai
réel : utiles avant de publier, pas avant chaque fusion.

## Critères d'acceptation

- Un chantier dont tous les contrôles passent se clôt même s'il lui manque une attestation ; `verify` dit alors « à attester avant la
  release », jamais « prouvé » — `QUA-369`
- Un contrôle en échec ou non exécuté bloque toujours la clôture : jamais reporté comme une attestation — `QUA-013`
- La liste des attestations dues se lit d'une commande, calculée depuis le registre, sans fichier à tenir à jour — `QUA-370`
- La release est refusée tant qu'une attestation est due ; la liste est proposée en sondages groupés, quatre par question au plus —
  contrat à créer
- Une attestation refusée ouvre une intention qui bloque la release jusqu'à sa correction — contrat à créer
- Chaque contrat à preuve humaine de ce dépôt est trié : devenu test, gardé pour la release, ou retiré avec sa raison [humain] —
  contrat à créer

## Contrats modifiés

- `QUA-034` — ancien critère : un critère humain non attesté bloque la clôture — raison : il bloque la release à la place (validé le
  2026-12-30)
- `.githooks/state-evidence.mjs` — une attestation due ne bloque plus le passage en CLOSING, un contrôle en échec toujours
  (validé par le demandeur le 2026-12-30)
- `.githooks/state-messages-fr.mjs` — messages sur les attestations dues avant la release (validé par le demandeur le 2026-12-30)
- `.githooks/state-messages-en.mjs` — les mêmes messages, en anglais (validé par le demandeur le 2026-12-30)
- `.githooks/state.test.mjs` — cas ajoutés sur les attestations dues ; aucun retiré (validé par le demandeur le 2026-12-30)
- `.githooks/closure-proof.mjs` — la preuve de clôture dit « à attester avant la release », jamais « prouvé » (validé par le
  demandeur le 2026-12-30)
- `.githooks/close.test.mjs` — cas ajoutés sur une clôture avec attestation due ; aucun retiré (validé par le demandeur le
  2026-12-30)
- `.githooks/create-release.mjs` — release refusée tant qu'une attestation est due (validé par le demandeur le 2026-12-30)
- `.githooks/create-release-texts.mjs` — messages de ce refus (validé par le demandeur le 2026-12-30)
- `.githooks/create-release.test.mjs` — cas ajoutés sur ce refus ; aucun retiré (validé par le demandeur le 2026-12-30)
- `.githooks/release-gesture-plan.mjs` — la liste des attestations dues, en sondages groupés avant la release (validé par le
  demandeur le 2026-12-30)
- `.githooks/release-gesture-texts.mjs` — textes de ces sondages (validé par le demandeur le 2026-12-30)
- `.githooks/release-gesture-plan.test.mjs` — cas ajoutés sur ces sondages ; aucun retiré (validé par le demandeur le 2026-12-30)
- `QUA-037` — ancien critère : une attestation manquante arrête la file — raison : elle est due avant la release, un contrôle rouge ou
  non exécuté arrête toujours (validé par le demandeur le 2026-12-30, sondage du chat)
- `QUA-149` — ancien critère : une attestation manquante arrête le sous-agent en file parallèle — raison : la même (validé par le
  demandeur le 2026-12-30, sondage du chat)
- `QUA-084` — ancien critère : « avec un verdict non passant » — raison : préciser qu'un `MANUAL` fait des seules attestations dues
  permet d'écrire la preuve (validé par le demandeur le 2026-12-30, sondage du chat)
- `.githooks/state-context-texts.mjs` — rappel de VERIFY, arrêt de la file et fusion : une attestation manquante n'arrête plus rien
  avant la release (validé par le demandeur le 2026-12-30, sondage du chat)
- `docs/ia-first/5-proving-the-work.md`, `docs/ia-first/7-starting-and-closing.md`, `docs/ia-first/8-conduct-rules.md`,
  `docs/recipes/working-with-branches.md`, `.claude/skills/drwil/SKILL.md`, `.claude/skills/start-a-workstream/SKILL.md` — les
  mêmes phrases alignées (validé par le demandeur le 2026-12-30, sondage du chat)
- `.github/workflows/ia-first.yml` — étape qui refuse une PR ou un tag de version tant qu'une attestation est due ; aucune étape retirée
  (validé par le demandeur le 2026-12-30, sondage du chat)
- `packages/drwil/templates/common/ci/github/.github/workflows/ia-first.yml` — la même étape livrée, sans effet sans le réglage
  `release.attestationsInCi` (étape validée par le demandeur le 2026-12-30, sondage du chat ; le réglage est un choix de l'agent)
- `packages/drwil/templates/common/ci/gitlab/.gitlab-ci.yml` — la même, sur GitLab (même accord, même réserve)
- `.githooks/release-attestations.mjs` (si présent) — fichier neuf, découpe de `.githooks/create-release.mjs` (plafond de 200 lignes)
  que lit aussi l'étape de CI : liste due, sondages groupés, intention ouverte sur un refus
- `.githooks/release-attestations-texts.mjs` (si présent) — fichier neuf, ses textes (même plafond)
- `.githooks/release-attestations.test.mjs` (si présent) — fichier neuf, ses tests

## 2. Hors périmètre

- Une identité forte de celui qui atteste.
- Le module de recette par une équipe séparée, inchangé.

## 3. Contraintes

- Une release publiée à la main depuis la page GitHub contourne la commande : la PR de version porte donc aussi le refus, vu en CI.
- Une attestation est locale au poste : en session cloud, attester et publier se font dans la même session, ou l'attestation est
  commitée si le lot 1 montre que c'est nécessaire.
- Le demandeur atteste, jamais l'agent (`QUA-235`).

## 4. Décisions

- 2026-12-30, demandeur : attestations en lot avant la release ; rien ne sort sans ses réponses ; un refus ouvre une correction ; ce
  qu'une machine peut prouver devient un test.

## 5. Points à trancher

Aucun.

## 6. Increments

- **Lot 1 — le verdict et la clôture** [IA] : statut « à attester », liste des dues. Critère de sortie : un chantier de copie se clôt
  sans attestation, un contrôle rouge le bloque encore.
- **Lot 2 — la release** [IA] : refus, sondages groupés, refus vu en CI. Critère de sortie : release d'essai refusée puis acceptée.
- **Lot 3 — le tri** [IA] : les contrats à preuve humaine de ce dépôt ; le tri est jugé par le demandeur avant la release.

## 7. Reprise

**Lot 1 terminé.** Un chantier se clôt sans attestation (`QUA-369`), `drwil due` liste ce qui est dû (`QUA-370`), `QUA-034` est modifié.
Essai sur une copie installée par la CLI, hooks actifs : contrôle rouge, clôture refusée ; contrôle vert et quatre attestations
manquantes, chantier clos, preuve « à attester avant la release ». Rappel d'état, méthode, recette, skills et contrats `QUA-037`,
`QUA-149` et `QUA-084` disent la même chose. Ils annoncent déjà le refus de la release : ne pas fusionner la branche sans le lot 2.

Attestation locale ou commitée : elle doit être commitée. Elle est déjà un fichier versionné (`.drwil/evidence/attestations/`) ; essayé,
un clone ne voit l'attestation qu'une fois commitée, et la clôture refuse un arbre modifié.

Pour le lot 2 :

- Lire `drwil due --json` (`due[].id`, `exitCode` 0, 1 ou 2) : aucun contrôle joué, donc rapide ; 2 refuse la release, comme 1.
- Cette liste ne juge aucun contrôle : la release exige en plus un verdict sans FAIL ni ERROR. `toAttestBeforeRelease` (`verify --json`)
  est vide aussi quand un contrôle échoue : vide ne veut pas dire « rien à attester », lire `status` avec.
- La CI ne joue pas `drwil verify` : le refus sur la PR de version est à y ajouter ; elle lit les attestations commitées.
- L'étape de CI qui refuse la release s'il reste une attestation due est acceptée par le demandeur (2026-12-30, sondage du chat) ; son
  fichier n'est pas encore au bloc scope : l'y ajouter, avec sa puce « Contrats modifiés », dans un commit séparé.
- Seuls les contrats bloquants sont listés ; quatre par sondage, limite de `drwil attest-poll`.
