# Intention : la montée de version de drwil se commite aussi avec pnpm et yarn

**Statut** : à cadrer — décidé le 2026-12-27 (demandeur) : npm d'abord, dans
`docs/projects/installer-et-mettre-a-jour-sans-contournement.md`, pnpm et yarn ensuite. Priorité proposée : P2.

## Besoin

`npx drwil init` commitera `package.json` et `package-lock.json` avec la mise à jour du kit, quand seul drwil y change. Un
projet qui utilise pnpm ou yarn garde le refus actuel, avec la marche à suivre.

## Existant

- `packages/drwil/src/kit-update.ts` (`cutBranch`) refuse tout arbre sale, quel que soit le gestionnaire de paquets (`QUA-237`).
- `.githooks/scope-gate-kit.mjs` n'admet dans ce commit que les fichiers du manifeste du kit (`QUA-238`).

## Questions à trancher

- [décision] La barrière de périmètre doit vérifier que seuls drwil et ses dépendances changent dans `pnpm-lock.yaml` ou
  `yarn.lock` : lire ces formats sans dépendance ajoutée aux hooks, ou se contenter de vérifier `package.json` ?
