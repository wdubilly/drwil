# Projet : la CI de release installe gitleaks sous Windows sans `unzip`

**Statut** : cadré le 2026-12-11.
**Risque** : HIGH
**Maturité** : prêt

<!-- scope
files:
  - .github/workflows/ia-first.yml
-->

## 1. Besoin

La release v0.11.3 s'est arrêtée avant le tag : sa version est fusionnée sur master (PR #492), sans tag ni release.
Le lancement manuel du workflow sur le commit `b469eda` (run 48826158531) a échoué dans `kit-tests (windows-latest)`,
à l'étape « Installer gitleaks 8.21.2 » : `unzip: command not found`. Cause : l'image Windows des runners est passée de
`20261111.635` (dernière release réussie, 2026-11-25) à `20261207.648`, dont le Git Bash n'a plus `unzip`. Une PR saute
cette étape (Windows n'est testé qu'à la release, `QUA-045`) : la PR #492 était verte.

## Critères d'acceptation

- Le lancement manuel du workflow sur master fait tourner la suite du kit sous Windows, gitleaks installé — `QUA-045`

## 2. Hors périmètre

- Le gabarit livré (`packages/drwil/templates/`) : il n'a pas cette étape.
- Toute autre étape de la CI ; le run annulé compté comme réussi (`docs/intentions/ci-checks-annule.md`, 0.11.4).

## 3. Contraintes

- Ne pas dépendre d'un outil de Git Bash que l'image peut retirer : extraire le `.zip` par `Expand-Archive`
  (PowerShell intégré à Windows), dans le dossier déjà ajouté au `PATH`.
- Pas de reproduction locale possible (image GitHub) : la preuve est le lancement manuel du workflow sur la branche
  avant la PR (`gh workflow run ia-first.yml --ref <branche>`), puis le geste de release.

## 4. Décisions

- 2026-12-11 : correctif décidé par le demandeur après l'arrêt de la release v0.11.3 ; la release est relancée par
  `/drwil-release` une fois ce chantier fusionné.

## 6. Increments

- **Lot 1 — extraction sans `unzip`** [IA] : l'étape « Installer gitleaks » de `kit-tests` extrait le `.zip` par
  `Expand-Archive`. Critère de sortie : `kit-tests (windows-latest)` vert sur un lancement manuel du workflow sur la
  branche.

## 7. Reprise

- **Dernier état** (2026-12-11) : cadré ; correctif écrit hors dépôt, à appliquer au lancement.
- **Prochaine étape** : [humain] lancer le chantier (`/drwil-start`).
