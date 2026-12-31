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
  - packages/drwil/templates/common/tools/claude/.claude/hooks/attest-poll.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/attest-batch.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/prepared-poll.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/portable-attest.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/attest-adapters.mjs
  - packages/drwil/src/attest-texts.ts
  - packages/drwil/test/claude-hooks.test.mjs
  - packages/drwil/test/portable-attest.test.mjs
  - packages/drwil/test/cursor-acp.test.mjs
  - packages/drwil/templates/common/base/.githooks/promote-release.mjs
  - .githooks/promote-release.test.mjs
  - outils/tri-des-preuves-humaines.md
  - outils/tri-preuves-humaines.test.mjs
  - outils/pas-de-contournement.test.mjs
  - outils/releves-preuves.mjs
  - outils/releves-preuves.test.mjs
  - outils/releve-controles-ci.json
  - outils/releve-appels-forges.json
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
  `QUA-371`
- Une attestation refusée ouvre une intention qui bloque la release jusqu'à sa correction — `QUA-372`
- Chaque contrat à preuve humaine de ce dépôt est trié : devenu test, gardé pour la release, ou retiré avec sa raison [humain] —
  `QUA-374`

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
- `.drwil/ia-first.json` — réglage `release.attestationsInCi` mis à vrai : validé par le demandeur le 2026-12-30 (étape de CI qui refuse
  la release), par le sondage du chat ; il a validé l'ajout de cette étape, et ce réglage est ce qui l'active dans ce dépôt
- `.claude/hooks/attest-poll.mjs` — le refus de l'humain au sondage ouvre l'intention qui retient la release, sans dépendre de l'agent
  (validé par le demandeur le 2026-12-31)
- `.claude/hooks/attest-batch.mjs` — la même chose par lot : un contrat non coché est refusé, et le sondage le dit (validé par le demandeur le 2026-12-31)
- `.claude/hooks/prepared-poll.mjs` — le message d'un refus humain peut porter sa suite (validé par le demandeur le 2026-12-31)
- `.claude/hooks/portable-attest.mjs` — la même ouverture sous Gemini, Codex et Cursor (validé par le demandeur le 2026-12-31)
- `.claude/hooks/attest-adapters.mjs` — y lire le refus explicite, distinct d'un résultat invalide (validé par le demandeur le 2026-12-31)
- `.githooks/promote-release.mjs` — une candidate n'est plus promue tant qu'une attestation est due, mode `team` excepté comme pour la
  release (validé par le demandeur le 2026-12-31)
- `.githooks/promote-release.test.mjs` — cas ajoutés sur ce refus ; aucun retiré (validé par le demandeur le 2026-12-31)
- `QUA-019` — ancien critère : « Preuve : humaine » — raison : un test le remplace, la part humaine et les fichiers couverts sont retirés
  (validé par le demandeur le 2026-12-31)
- `SEC-001` — ancien critère : les droits d'accès sont décidés par le backend, attesté à la main — raison : retiré, sans objet : drwil n'a pas de backend
  (validé par le demandeur le 2026-12-31)
- `QUA-122` — ancien critère : la mesure du job `checks` est relue et attestée — raison : retiré, mesure historique d'un chantier clos
  (validé par le demandeur le 2026-12-31)
- `QUA-151` — ancien critère : cinq passes sous charge, attestées — raison : retiré, essai ponctuel ; la cause est tenue par `QUA-150`
  (validé par le demandeur le 2026-12-31)
- `QUA-186` — ancien critère : les attestations tombées sont redonnées en une séance — raison : retiré, séance passée ; règle tenue par `QUA-370` et `QUA-371`
  (validé par le demandeur le 2026-12-31)
- `QUA-218` — ancien critère : la section d'`INSTALL.md` sur `node` et fnm est relue et attestée — raison : retiré, doublon de `QUA-041`, qui couvre désormais `INSTALL.md`
  (validé par le demandeur le 2026-12-31)
- `QUA-332` — ancien critère : une mise à jour réelle, puis un commit qui reprend les verdicts, attestés — raison : retiré, son dernier point passe à `QUA-326`
  (validé par le demandeur le 2026-12-31)
- `QUA-015` — ancien critère : justesse du contenu des fiches, attestée — raison : part humaine retirée : le demandeur la juge au lancement
  (validé par le demandeur le 2026-12-31)
- `QUA-048` — ancien critère : un essai réel d'une clôture, attesté — raison : part humaine retirée : chaque clôture est cet essai
  (validé par le demandeur le 2026-12-31)
- `QUA-060` — ancien critère : le banc lancé sur le poste, attesté — raison : part humaine retirée, doublon de `QUA-063`
  (validé par le demandeur le 2026-12-31)
- `QUA-067` — ancien critère : la ligne Gemini de la matrice, attestée — raison : part humaine retirée, doublon de `QUA-063`
  (validé par le demandeur le 2026-12-31)
- `QUA-041` — ancien critère : seuls les deux README étaient couverts — raison : `INSTALL.md` l'est aussi, et le jugement demandé le nomme
  (validé par le demandeur le 2026-12-31)
- `QUA-236` — ancien critère : les phrases du sondage n'étaient pas couvertes — raison : `packages/drwil/src/attest-texts.ts` l'est
  (validé par le demandeur le 2026-12-31)
- `QUA-326` — ancien critère : l'essai s'arrêtait à la mise à jour — raison : il reprend le dernier point de `QUA-332`
  (validé par le demandeur le 2026-12-31)
- `QUA-339` — ancien critère : l'attestation couvre les deux workflows entiers — raison : elle couvre le relevé des noms, conditions et déclencheurs
  (validé par le demandeur le 2026-12-31)
- `QUA-348` — ancien critère : l'attestation couvre six scripts entiers — raison : elle couvre le relevé des appels aux forges
  (validé par le demandeur le 2026-12-31)
- `QUA-371` — créé par ce chantier puis resserré : une fois tout attesté, un verdict `MANUAL` ne laisse plus passer la release (correction
  validée par le demandeur le 2026-12-31)
- `QUA-373` — créé par ce chantier puis resserré, constat du relecteur : le mode `team` n'exempte une PR que s'il est aussi celui de la
  branche principale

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

**Lots 1, 2 et 3 réalisés et commités.** Lot 1 : un chantier se clôt sans attestation (`QUA-369`), `drwil due` liste ce qui est dû
(`QUA-370`). Lot 2 : la release est refusée tant qu'une attestation est due (`QUA-371`) ou refusée (`QUA-372`), la CI refuse une PR ou un
tag de version (`QUA-373`). Lot 3 : le refus lu par le hook, la promotion d'une candidate, et le tri (`QUA-374`), jugé par le demandeur
le 2026-12-31 et appliqué : six contrats retirés, la part humaine de cinq autres, deux relevés versionnés pour `QUA-339` et `QUA-348`.

**Reste à faire** : VERIFY, clôture, push, PR et fusion programmée.

**Attestations dues avant la prochaine release**, au 2026-12-31 (`npx drwil due`) : `QUA-041` (doc d'entrée, `INSTALL.md` compris),
`QUA-236` (sondage d'attestation), `QUA-326` (installation et mise à jour sur un vrai projet), `QUA-339` (PR en échec jamais fusionnable),
`QUA-348` (release réelle sur chaque forge), `QUA-374` (tri appliqué comme jugé).

**Relecteur** : DÉSACCORD (empreinte `ec9d1d8c51f7…`), l'outil l'arrêtant au réglage `release.attestationsInCi`, puis avis consultatif de
lecture, sans accord. Ce n'est pas un accord : c'est le demandeur qui a validé les puces. Ses constats :

- Corrigé : une fois rien dû, un verdict `MANUAL` ne passe plus à la release. Test vu en échec d'abord.
- Corrigé : la PR qui passe au mode `team`, ou en sort, est jugée. Test vu en échec d'abord.
- Corrigé : `--agent` ne dit plus que tous les contrôles passent quand certains sont confiés à la CI.
- Limites ci-dessous pour le reste.

**Limites** :

- Retirer l'intention ouverte par un refus lève la barrière : personne ne vérifie que la correction est faite.
- Une attestation non commitée entre dans le commit de version. Aucune garde n'empêche un agent d'écrire un fichier dans
  `.drwil/evidence/attestations/` : vérifié le 2026-12-31, les gardes d'écriture et de commande laissent passer. Seule la relecture de la PR
  de version le verrait ; une identité forte est hors périmètre.
- Le réglage `release.attestationsInCi` se retire en deux temps : la PR qui l'éteint est jugée si elle change la version, les suivantes non.
- La promotion d'une candidate lit les attestations et le verdict du dossier courant, pas du commit de la candidate.
- Une release faite à la main depuis la page de la forge, sans PR de version, n'est vue qu'après coup, par la CI du tag.
- Relevé des appels aux forges : lu dans la forme du code, il ne voit pas un appel construit autrement que par les formes que son test
  liste, et couvre aussi des appels de modules partagés que la release n'utilise pas tous.
- Aucun essai interactif réel du refus au sondage : événements fictifs des cinq outils seulement.

Limites notées en intention, périphériques : `docs/intentions/accord-apres-affaiblissement-accepte.md` et
`docs/intentions/attestation-v2-sans-couverture.md` (`QUA-069` tient par une attestation qui ne regarde aucun fichier).

Choix à connaître :

- Sondage par lot : un contrat non coché vaut refus et ouvre une intention ; fermer sans répondre laisse le contrat dû.
- Projets adoptants : l'étape de CI est livrée mais ne juge rien sans `release.attestationsInCi`. En local, le refus vaut toujours, et
  drwil doit être installé dans le projet.
- L'aperçu (`--dry-run`) dit le refus sans refuser, comme pour les OS exigés.

Relecture du diff : deux passes le 2026-12-30 (MINOR, une ligne mal coupée dans la recette d'attestation, corrigée ; OBSERVATION, les
textes du sondage sans couverture, réglée par `QUA-236`). Passe du 2026-12-31 sur les correctifs et le tri : MAJOR, l'ajout d'`INSTALL.md` à
`QUA-041` restait sans effet, une attestation de version 2 tenant encore, corrigé en nommant `INSTALL.md` dans le jugement demandé ;
MINOR, un commentaire et le changelog disaient encore « FAIL ou ERROR », corrigés. Tests des lots 1 et 2 non relus ligne à ligne.
