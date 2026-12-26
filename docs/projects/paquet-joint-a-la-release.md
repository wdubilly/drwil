# Projet : GitHub joint lui-même le paquet à chaque release

**Statut** : cadré le 2026-12-25.
**Risque** : HIGH
**Maturité** : prêt

<!-- scope
files:
  - .github/workflows/paquet-release.yml
  - .github/scripts/paquet-release.mjs
  - .github/scripts/paquet-release.test.mjs
  - .github/scripts/workflows-yaml.test.mjs
  - outils/miroirs.json
  - .drwil/ia-first.json
  - docs/contracts.md
  - docs/recipes/create-a-release.md
  - docs/architecture.md
  - .githooks/acceptance-sheet.mjs
  - .githooks/acceptance-sheet-ci.mjs
  - .githooks/acceptance-sheet.test.mjs
  - .githooks/release-gesture-forge.mjs
  - .githooks/create-release.test.mjs
  - packages/drwil/templates/common/base/.githooks/acceptance-sheet.mjs
  - packages/drwil/templates/common/base/.githooks/acceptance-sheet-ci.mjs
  - packages/drwil/templates/common/base/.githooks/release-gesture-forge.mjs
  - packages/drwil/templates/common/base/docs/recipes/create-a-release.md
  - packages/drwil/templates/common/base/docs/projects/kit-mechanics.md
  - packages/drwil/src/release-module.ts
  - packages/drwil/CHANGELOG.md
  - docs/projects/kit-mechanics.md
  - docs/projects/pending.md
  - docs/intentions/essais-reels-en-attente.md
  - docs/projects/journal.md
-->

## 1. Besoin

La v0.11.3 a été publiée depuis la page GitHub, car une session cloud n'a le droit ni de pousser un tag ni de créer une
release. Elle est donc restée sans paquet pendant plus d'une heure, alors qu'elle était affichée comme dernière version :
l'adresse d'installation du README répondait 404. Le demandeur a dû ouvrir un Codespace pour construire et joindre
`drwil-0.11.3.tgz` à la main.

Seul `.githooks/create-release.mjs` joint aujourd'hui le paquet, et il ne tourne pas quand la release est créée à la
main. Avec ce chantier, publier depuis la page GitHub, même d'un téléphone, donne une release installable.

Concerne le **dépôt** drwil seulement (`QUA-018`) : c'est lui qui publie le paquet `packages/drwil`.

## Critères d'acceptation

- Une release `vX.Y.Z` publiée sans paquet reçoit `drwil-X.Y.Z.tgz`, construit par la CI sur le commit de son tag —
  `QUA-350`
- Une release qui porte déjà ce paquet n'est jamais modifiée : le paquet n'est ni remplacé ni doublé — `QUA-351`
- Un tag dont la version n'est pas celle de `packages/drwil/package.json` ne reçoit rien, et le job échoue en disant
  pourquoi — `QUA-352`
- Tant que la suite du kit n'est pas verte sur les trois systèmes exigés pour le commit du tag, rien n'est joint : le job
  attend la CI du tag, puis joint le paquet ou échoue en le disant — `QUA-353`
- Le job se relance à la main pour un tag donné, pour rattraper une release déjà publiée — `QUA-354`
- Seul ce job a le droit d'écrire sur les releases ; les autres workflows gardent leurs droits — `QUA-355`

## Contrats modifiés

- `QUA-268` — ancien critère : « tant qu'un OS exigé n'a pas de job de CI réussi qui a réellement lancé ses étapes de test sur le commit visé » — raison : un job vert étranger aux tests (CodeQL) suffisait à tenir son OS pour testé ; un OS n'est testé que par un job de la suite de tests (validé par le demandeur le 2026-12-26, réponse « Traiter maintenant » au sondage des limites)
- `.githooks/acceptance-sheet.mjs` — la lecture des OS testés ne compte que les jobs de la suite de tests (validé par le demandeur le 2026-12-26, réponse « Traiter maintenant » au sondage des limites)
- `.githooks/release-gesture-forge.mjs` — la release en un geste lit la même suite de tests que la barrière, et son message dit quels jobs comptent (validé par le demandeur le 2026-12-26)
- `.githooks/create-release.test.mjs` — un projet de test déclare son workflow de CI, que la barrière lit désormais (validé par le demandeur le 2026-12-26)

## 2. Hors périmètre

- Le livrable (`packages/drwil/templates/`), pour le paquet joint : un projet adoptant n'a pas forcément de paquet npm.
  Seule la barrière de release (`QUA-268`), limite traitée dans ce chantier, y change.
- La publication sur npm.
- La création du tag ou de la release par la CI : le geste de publication reste humain.
- L'essai réel sur une vraie release, possible seulement après la fusion : suivi dans
  `docs/intentions/essais-reels-en-attente.md`.

## 3. Contraintes

- Déclencheur `release` (`published`) : il part pour une release publiée par une personne ou par `gh`, avec son compte ;
  pas pour une release créée avec le jeton d'un autre workflow.
- `gh release create` avec un fichier publie la release une fois le fichier envoyé : le job doit alors trouver le paquet
  déjà là et ne rien faire.
- Droit `contents: write` donné au seul job, jamais au workflow entier ; aucune donnée de la release (titre, note) n'est
  passée au shell.
- `npm pack` est reproductible : trois constructions du 2026-12-25 (script, copie neuve, Codespace) ont donné la même
  empreinte sha256. Le job affiche l'empreinte.

## 4. Décisions

- 2026-12-25 (demandeur) : cadrer l'ajout automatique du paquet à chaque release.
- 2026-12-25 (demandeur) : P1, ce seul job reçoit le droit d'écrire sur les releases du dépôt.
- 2026-12-25 (demandeur) : P2, une release publiée à la main ne passe pas par la barrière des trois systèmes
  (`QUA-268`) : le job attend la CI du tag, qui teste déjà les trois, avant de joindre le paquet.
- 2026-12-25 (demandeur) : P3, priorité P1, en 0.11.4, pour qu'elle en profite.
- 2026-12-26 (demandeur) : la limite de la barrière de release (`QUA-268`), tout job vert y valait un OS testé, est
  traitée dans ce chantier (réponse « Traiter maintenant » au sondage des limites).
- 2026-12-26 (demandeur) : l'essai réel (critère, lot 2 et son contrat) sort du chantier, car il n'est possible qu'une fois
  le workflow fusionné et bloquait sa clôture ; il est suivi avec les essais réels en attente.

## 5. Points à trancher

Aucun.

## 6. Increments

- **Lot 1 — le job et ses contrôles** [IA] : script testé avec un `gh` simulé (paquet absent, présent, version
  différente, CI rouge), workflow, contrats, recette de release mise à jour.

## 7. Reprise

- **Dernier état** (2026-12-26) : lot 1 fait. Script, workflow, contrats QUA-350 à QUA-355, recette. Essayé à la main sur
  v0.11.3 avec la vraie CI et le vrai tag, envoi simulé : même empreinte sha256 que le paquet publié.
- **Ambiguïté** : le job part aussi pour une candidate `vX.Y.Z-rc.N` et finit alors en échec, rien joint (lecture stricte
  du critère sur la version) ; son paquet est joint par `.githooks/create-release.mjs`.
- **Limite traitée** (2026-12-26, sondage « Traiter maintenant ») : la barrière de release (QUA-268) ne compte que la
  suite de tests, nommée par `release.testJobs` (ici `kit-tests`), sinon un passage entièrement vert de `ciFiles`.
  Lecture déplacée dans `.githooks/acceptance-sheet-ci.mjs` : `.githooks/acceptance-sheet.mjs` était à son plafond de
  200 lignes.
- **Attestation à refaire** : QUA-348 (release en un geste, essai réel sur GitHub et GitLab) couvre
  `.githooks/release-gesture-forge.mjs`, modifié ici (lecture des OS exigés, message) : l'humain juge s'il la redonne.
- **Prochaine étape** : [humain] accepter de nouveau les critères, juger QUA-018 et QUA-348 ; puis vérifier et clore.
