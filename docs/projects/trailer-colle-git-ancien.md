# Projet : le trailer `Drwil-Brief` d'un commit de fusion reste lisible avec un git ancien

**Statut** : cadré le 2026-12-25 — P1 et P2 à trancher.
**Risque** : HIGH
**Maturité** : à affiner

<!-- scope
files:
  - packages/drwil/templates/common/base/.githooks/scope-gate.mjs
  - packages/drwil/templates/common/base/.githooks/prepare-commit-msg
  - .githooks/scope-gate.mjs
  - .githooks/prepare-commit-msg
  - .githooks/scope-gate.test.mjs
  - .githooks/scope.test.mjs
  - .drwil/ia-first.json
  - docs/contracts.md
  - docs/projects/pending.md
  - docs/projects/journal.md
  - packages/drwil/CHANGELOG.md
-->

## 1. Besoin

Avec git 2.43 (celui des sessions cloud, constaté le 2026-12-25), un commit de fusion fait pendant un chantier porte
un trailer `Drwil-Brief` que personne ne peut lire : il est collé au titre, sans ligne vide. La CI ne sait alors plus
à quelle fiche rattacher le commit. Un test de `QUA-050` (la reprise d'un détour,
`.githooks/detour-resume.test.mjs`) échoue aussi sur une telle machine, et fait refuser les commits dont le hook joue ce test.

C'est un défaut du **livrable** : les deux fichiers en cause sont livrés à tout projet.

**Cause**, reproduite sur un dépôt jetable avec git 2.43.0 :

- `git merge` donne au hook `prepare-commit-msg` un message sans saut de ligne final ; `git commit -m` et
  `git commit -F` en ajoutent un.
- Sur un texte sans saut de ligne final, `git interpret-trailers` de git 2.43.0 colle le trailer à la dernière ligne ;
  git 2.56.1 insère la ligne vide.

| Commande, avec git 2.43.0 | Trailer lu aujourd'hui | Avec un saut de ligne ajouté avant |
|---|---|---|
| `git commit -m` | oui | oui |
| `git commit -F`, fichier sans saut de ligne final | oui | oui |
| `git merge -m` | **non** | oui |
| `git merge --no-edit` | **non** | oui |
| message vide | non | non (autre défaut, voir « Hors périmètre ») |

Deux endroits appellent `git interpret-trailers` : `addTrailer` dans `.githooks/scope-gate.mjs`, et la fin de
`.githooks/prepare-commit-msg` (commit de clôture).

## Critères d'acceptation

- Un message sans saut de ligne final reçoit un trailer `Drwil-Brief` que git relit (`%(trailers:key=Drwil-Brief)`),
  quelle que soit la version de git ; de même pour `Drwil-Lot` — contrat à créer
- Un commit fait par `git merge -m` ou `git merge --no-edit` pendant un chantier porte un `Drwil-Brief` lisible —
  contrat à créer
- Le commit de clôture dont le message n'a pas de saut de ligne final garde un `Drwil-Brief` lisible — contrat à créer
- Un message qui finit déjà par un saut de ligne, ou qui porte déjà des trailers (`Co-Authored-By`), donne le même
  commit qu'aujourd'hui, sans ligne vide en trop — contrat à créer
- La reprise d'un détour par fusion passe avec git 2.43 — `QUA-050`

## Contrats modifiés

(À valider par le demandeur, P1 : ces deux fichiers sont des hooks.)

- `.githooks/scope-gate.mjs` — `addTrailer` termine le message par un saut de ligne avant d'ajouter les trailers
- `.githooks/prepare-commit-msg` — même précaution avant son propre ajout

## 2. Hors périmètre

- Le message vide, dont le trailer devient le sujet : `docs/intentions/trailer-sur-message-vide.md`, qui attend ses
  propres décisions. Ce chantier ne doit pas l'aggraver : un message vide reste traité comme aujourd'hui.
- Exiger une version minimale de git : inutile avec cette correction.
- Réécrire les commits déjà faits avec un trailer collé.

## 3. Contraintes

- `.githooks/scope-gate.mjs` est à 200 lignes, son plafond (`QUA-001`) : toute ligne ajoutée demande d'en retirer une
  ou d'extraire un module.
- Le test ne peut pas compter sur un git ancien, absent de la CI : il simule la version fautive, ou vérifie que le
  message passé à `git interpret-trailers` finit par un saut de ligne. Il doit échouer sur le code actuel.
- Le hook ne bloque jamais un commit : une écriture impossible laisse le message tel quel.
- On édite le gabarit, puis `npm run installer-depot` (`QUA-018`).

## 4. Décisions

- 2026-12-25 (demandeur) : cadrer ce défaut.

## 5. Points à trancher

- [décision] P1 : accord pour modifier ces deux hooks comme décrit. Proposé : oui.
- [décision] P2 : priorité et version. Proposé : P1, en 0.11.4 : sans cela, une session cloud doit installer un
  git plus récent pour travailler dans ce dépôt.

## 6. Increments

- **Lot 1 — trailer toujours séparé** [IA] : tests en échec d'abord, les deux hooks, contrat et son contrôle, ligne
  « Unreleased » du changelog. Critère de sortie : `node .githooks/run-checks.mjs` sans échec, joué aussi avec git 2.43.

## 7. Reprise

- **Dernier état** (2026-12-25) : cause reproduite et correction essayée sur un dépôt jetable ; aucun code du dépôt
  modifié.
- **Prochaine étape** : [humain] trancher P1 et P2.
