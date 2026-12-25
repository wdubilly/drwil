# Projet : une PR n'attend plus une machine macOS ou Windows qui ne teste rien

**Statut** : cadré le 2026-12-25 — P1 et P2 à trancher.
**Risque** : HIGH
**Maturité** : à affiner

<!-- scope
files:
  - .github/workflows/ia-first.yml
  - .github/scripts/ci-multi-os.mjs
  - .github/scripts/ci-multi-os.test.mjs
  - docs/contracts.md
  - docs/projects/pending.md
  - docs/projects/journal.md
-->

## 1. Besoin

Sur une PR, `kit-tests (macos-latest)` et `kit-tests (windows-latest)` ne testent rien : ils ne font que rapporter leur
nom, exigé par la protection de `master` (`QUA-045`). Ils réservent pourtant une vraie machine de leur système. GitHub
manque de machines macOS : le 2026-12-25, ce job a été annulé sur les PR #496, #498 et #499 (« The job was not acquired
by Runner »), et chaque fusion a attendu une relance faite à la main.

C'est un blocage mesuré, sans aucun gain : la PR attend une machine qui saute toutes ses étapes.

## Critères d'acceptation

- Sur une PR, un système qui n'est pas testé est rapporté sous son nom exigé, `kit-tests (<os>)`, depuis une machine
  Ubuntu, en disant toujours qu'il n'est pas testé et pourquoi — `QUA-045`
- Au push d'un tag de release et à un lancement manuel, Windows et macOS sont testés sur leur vraie machine — `QUA-045`
- Un système rapporté depuis Ubuntu ne compte jamais comme testé pour la barrière de release — `QUA-268`
- Les noms exigés par la protection de `master` ne changent pas — `QUA-121`

## Contrats modifiés

(À valider par le demandeur, P1.)

- `QUA-045` — ancien critère : « Windows et macOS y sont rapportés sous leur nom exigé par le ruleset de master mais
  sautent leurs étapes en disant pourquoi » — raison : le même rapport, fait depuis une machine Ubuntu, sans attendre la
  leur

## 2. Hors périmètre

- Tester Windows ou macOS à chaque PR.
- Retirer ces deux noms de la protection de `master` : un changement de réglage de la forge, et un garde-fou en moins.
- La release elle-même, qui a vraiment besoin de macOS : elle peut encore attendre une machine.
- Le livrable : sa CI n'a pas de matrice de systèmes.

## 3. Contraintes

- `runs-on` lit aujourd'hui `matrix.os` : la matrice gagne un champ pour la machine, distinct du nom rapporté. La matrice
  réduite d'un push sauté (étape `saute` de `matrice-os`) doit l'avoir aussi.
- La barrière de release lit la machine réelle du job (`labels`) et ses étapes jouées, jamais son nom (`testedOs`,
  `.githooks/acceptance-sheet.mjs`) : c'est ce qui rend le changement sûr. Un test doit le tenir.
- Preuve en réel : la PR du chantier elle-même, dont les trois noms doivent être verts sans machine macOS ni Windows, puis
  un lancement manuel du workflow sur la branche, où les deux systèmes sont vraiment testés.

## 4. Décisions

- 2026-12-25 (demandeur) : cadrer ce point.

## 5. Points à trancher

- [décision] P1 : accord pour modifier `QUA-045` comme décrit. Proposé : oui.
- [décision] P2 : priorité et version. Proposé : P0, en tête de la 0.11.4 : chaque PR suivante en profite.

## 6. Increments

- **Lot 1 — la machine distincte du nom** [IA] : tests en échec d'abord, matrice et `runs-on`, contrat réécrit. Critère de
  sortie : PR verte sans attendre macOS, et lancement manuel vert sur les trois vrais systèmes.

## 7. Reprise

- **Dernier état** (2026-12-25) : cadré, aucun code écrit.
- **Prochaine étape** : [humain] trancher P1 et P2.
