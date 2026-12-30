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

**Lot 1, code commité ; il reste des textes de règles à aligner, avec le relecteur.** Un chantier se clôt sans attestation (`QUA-369`),
`drwil due` liste ce qui est dû (`QUA-370`), `QUA-034` est modifié. Essai sur une copie installée par la CLI, hooks actifs : contrôle
rouge, clôture refusée ; contrôle vert et quatre attestations manquantes, chantier clos, preuve « à attester avant la release ».

Reste du lot 1, fichiers de règles absents de cette fiche, donc non touchés : ils disent encore d'attendre l'attestation avant de clore.

- `.githooks/state-context-texts.mjs` : rappel de VERIFY (« MANUAL : attestation humaine »), arrêt de la file sur une attestation,
  fusion « après verify PASS », en français et en anglais ; `.githooks/state.test.mjs` cite une de ces phrases.
- `docs/ia-first/5-proving-the-work.md` (« MANUAL : l'agent s'arrête »), les skills `drwil` et `start-a-workstream`.
- Les contrats `QUA-037` et `QUA-149` (la file s'arrête sur une attestation) et `QUA-084` (« verdict non passant », à préciser).
- Avec eux : `docs/ia-first/7-starting-and-closing.md`, `docs/ia-first/8-conduct-rules.md` (la file) et
  `docs/recipes/working-with-branches.md`.

Attestation locale ou commitée : elle doit être commitée. Elle est déjà un fichier versionné (`.drwil/evidence/attestations/`) ; essayé,
un clone ne voit l'attestation qu'une fois commitée, et la clôture refuse un arbre modifié.

Pour le lot 2 :

- Lire `drwil due --json` (`due[].id`, `exitCode` 0, 1 ou 2) : aucun contrôle joué, donc rapide ; 2 refuse la release, comme 1.
- Cette liste ne juge aucun contrôle : la release exige en plus un verdict sans FAIL ni ERROR. `toAttestBeforeRelease` (`verify --json`)
  est vide aussi quand un contrôle échoue : vide ne veut pas dire « rien à attester », lire `status` avec.
- La CI ne joue pas `drwil verify` : le refus sur la PR de version est à y ajouter ; elle lit les attestations commitées.
- Seuls les contrats bloquants sont listés ; quatre par sondage, limite de `drwil attest-poll`.
