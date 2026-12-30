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
-->

(Un fichier du gabarit couvre sa copie installée. Les découpes au plafond de 200 lignes se listent au lot qui les crée.)

## 1. Besoin

Une attestation humaine attendue a arrêté 18 chantiers sur 65 (relevé du 2026-12-08). La plupart jugent une lisibilité ou un essai
réel : utiles avant de publier, pas avant chaque fusion.

## Critères d'acceptation

- Un chantier dont tous les contrôles passent se clôt même s'il lui manque une attestation ; `verify` dit alors « à attester avant la
  release », jamais « prouvé » — contrat à créer
- Un contrôle en échec ou non exécuté bloque toujours la clôture : jamais reporté comme une attestation — `QUA-013`
- La liste des attestations dues se lit d'une commande, calculée depuis le registre, sans fichier à tenir à jour — contrat à créer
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

Rien de commencé.
