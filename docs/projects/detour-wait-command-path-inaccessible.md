# Détour : Le test QUA-219 de wait-command attend ENOENT et reçoit EACCES quand le PATH contient un dossier illisible (détour de docs/projects/gitleaks-windows-sans-unzip.md)

**Statut** : ouvert le 2026-12-24 (détour de docs/projects/gitleaks-windows-sans-unzip.md, branche detour/wait-command-path-inaccessible).
**Risque** : HIGH
**Maturité** : en cours

<!-- scope
files:
  - .githooks/wait-command.test.mjs
-->

(cadrage : la correction et son test, rien d'autre ; le cadrage de docs/projects/gitleaks-windows-sans-unzip.md ne s'élargit jamais pour un détour.)

## 1. Besoin

Le test QUA-219 de wait-command attend ENOENT et reçoit EACCES quand le PATH contient un dossier illisible : défaut préalable rencontré pendant docs/projects/gitleaks-windows-sans-unzip.md, hors de son cadrage.

Cause : le test lance `programme-absent-drwil` avec le PATH de la machine. Quand ce PATH contient un dossier sans droit de parcours (sous WSL, le PATH Windows ajouté par défaut contient des dossiers d'autres comptes, par exemple `/mnt/c/Users/<autre>/AppData/Local/nvm`), la recherche du programme renvoie `EACCES` et non `ENOENT`. Le script livré (`.githooks/wait-command.mjs`) rapporte fidèlement l'erreur ; seul le test dépend de la machine. Le test n'existe que dans le dépôt : le livrable n'est pas touché.

Correction : le test lance le programme absent avec un PATH qu'il maîtrise (un dossier temporaire vide), donc `ENOENT` partout.

## Critères d'acceptation

- Le test QUA-219 de wait-command attend ENOENT et reçoit EACCES quand le PATH contient un dossier illisible : corrigé, gardé par un test de non-régression vu échouer avant la correction

## 4. Décisions

- Un détour s'ouvre sans demander : le contrôle est à la fusion de sa PR. Contrats concernés : QUA-017 (pas de travail direct sur la branche principale), QUA-019 (pas de contournement).

## 7. Reprise

- PR intitulée « Détour de docs/projects/gitleaks-windows-sans-unzip.md : Le test QUA-219 de wait-command attend ENOENT et reçoit EACCES quand le PATH contient un dossier illisible » ; avant le push, entrée de journal citant la branche detour/wait-command-path-inaccessible et suppression de cette fiche ; PR fusionnée : `node .githooks/detour.mjs resume`.
