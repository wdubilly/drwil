# Intention : une montée de version de drwil se commite en entier, `package.json` compris

**Statut** : cadrée le 2026-12-27 — `docs/projects/installer-et-mettre-a-jour-sans-contournement.md` ; notée le 2026-12-27, limite hors cadre du chantier `relecture-critique-avant-cloture` (sondage `drwil-limite`). Priorité proposée : P2.

## Besoin

Un adoptant monte drwil de version avec `npm install -D <nouvelle version>`, puis `npx drwil init`. Il voudrait que la
version demandée par `package.json` et le kit installé arrivent ensemble dans son dépôt. Aujourd'hui, `package.json` et le
fichier de verrou restent modifiés, sans commit possible hors d'un chantier.

## Constat (reproduit le 2026-12-27, paquet construit depuis ce dépôt)

Projet équipé, installation fusionnée, état SCOPING, barrière de périmètre bloquante (réglage d'une installation neuve) :

- après `npm install -D`, `package.json` et `package-lock.json` sont modifiés et `npx drwil init` refuse : « the working
  tree is not clean » ;
- les commiter d'abord, sur une branche, est refusé : « 2 file(s) outside briefs committed in SCOPING » ;
- le contournement documenté marche : `git stash`, `npx drwil init` (mise à jour commitée sur `workstream/kit-update`),
  `git stash pop`. Les deux fichiers reviennent, toujours refusés au commit : ils attendent un chantier dont le bloc
  `scope` les liste. D'ici là, le dépôt demande l'ancienne version du paquet et contient le kit de la nouvelle.

## Existant

- `packages/drwil/src/kit-update.ts` : `cutBranch` refuse un arbre sale, quel que soit le fichier modifié (QUA-237).
- `.githooks/scope-gate-kit.mjs` n'admet dans le commit de la mise à jour que les fichiers du manifeste du kit (QUA-238) ;
  `package.json` n'en est pas un.
- `README.md` et `packages/drwil/README.md` donnent le contournement.

## Questions à trancher

- [décision] La barrière doit-elle admettre `package.json` et le fichier de verrou quand seule la version de drwil y change,
  ou ces fichiers restent-ils toujours affaire de chantier ? C'est une règle de protection : oui du demandeur nécessaire.
- Le cas échéant, qui les commite : `init`, dans le commit de la mise à jour, ou l'adoptant, à part ?
- Quels fichiers de verrou compter (npm, pnpm, yarn), et que faire si une autre dépendance change en même temps ?
