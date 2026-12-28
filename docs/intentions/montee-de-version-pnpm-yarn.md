# Intention : la montée de version de drwil se commite aussi avec pnpm et yarn

**Statut** : à cadrer — décidé le 2026-12-27 (demandeur) : npm d'abord, fait le 2026-12-28
(journal, « installer, relancer et mettre à jour drwil sans contournement »), pnpm et yarn ensuite. Priorité proposée : P2.

## Besoin

`npx drwil init` commite `package.json` et `package-lock.json` avec la mise à jour du kit, quand seul drwil y change. Un
projet qui utilise pnpm ou yarn garde le refus actuel, avec la marche à suivre.

## Existant

- `packages/drwil/src/kit-update-package.ts` refuse un `pnpm-lock.yaml` ou un `yarn.lock` modifié, et donne la marche à suivre (`QUA-237`).
- `.githooks/scope-gate-package.mjs` ne juge que `package.json` et `package-lock.json` (`QUA-238`).

## Questions à trancher

- [décision] La barrière de périmètre doit vérifier que seuls drwil et ses dépendances changent dans `pnpm-lock.yaml` ou
  `yarn.lock` : lire ces formats sans dépendance ajoutée aux hooks, ou se contenter de vérifier `package.json` ?
