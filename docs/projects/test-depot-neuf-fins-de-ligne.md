# Projet : le test du dépôt neuf ne dépend plus des fins de ligne de la machine

**Statut** : cadré le 2026-12-28.
**Risque** : MEDIUM
**Maturité** : prêt

<!-- scope
files:
  - packages/drwil/test/montee-de-version.test.mjs
  - docs/projects/pending.md
  - docs/projects/journal.md
-->

## 1. Besoin

Le workflow des trois OS, exigé avant la `v0.11.4`, est rouge sous Windows sur un seul test (`QUA-237`, run 52280063605) : le git
de Windows réécrit les fichiers avec ses fins de ligne (`core.autocrlf`), et `init` note alors un fichier de plus. Reproduit
sous Linux avec ce réglage. Les autres tests du paquet le fixent dans leur dépôt d'essai ; celui-ci l'a oublié.

## Critères d'acceptation

- Les tests du dépôt neuf donnent le même résultat quel que soit le réglage de fins de ligne de la machine, sans aucune
  attente modifiée — `QUA-237`

## Contrats modifiés

Aucun.

## 2. Hors périmètre

- Le défaut du produit que ce test a révélé, déjà présent en 0.11.3, noté dans `docs/intentions/notes.md` : sous Windows, dans un
  dépôt cloné avec ce réglage, une mise à jour prend des fichiers du kit pour modifiés à la main et ne les rafraîchit pas.

## 3. Contraintes

- Rejouer les trois OS sur la branche avant la fusion.

## 4. Décisions

- 2026-12-28 (agent) : corriger le test, pas l'attente.

## 5. Points à trancher

Aucun.

## 6. Increments

- **Lot 1 — le réglage** [IA] : `core.autocrlf` à `false` dans le dépôt d'essai. Critère de sortie : trois OS verts sur la branche.

## 7. Reprise

- **Dernier état** (2026-12-28) : cadré, cause reproduite.
- **Prochaine étape** : [humain] lancer le chantier.
