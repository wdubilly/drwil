# Intention : un détour peut être abandonné

**Statut** : proposée le 2026-11-12 — limite relevée par un projet adoptant.
Revu le 2027-01-01 : la part GitLab (attente du pipeline par `merge-auto`, repli quand `glab mr close` échoue) est sortie avec le
ménage de l'index, GitLab n'étant plus dans la base (2026-12-28) ; la raison est au journal.

## Besoin

Aucune commande n'abandonne un détour : s'il ne peut pas être fusionné, l'état reste coincé ; l'adoptant a dû faire
un `git switch`, un `git stash apply`, puis `state.mjs move SCOPING` à la main.

## Existant

Relevé le 2026-11-12 : `.githooks/detour.mjs` ouvre et reprend un détour, sans abandon.

## Questions à trancher

- [décision] Commande d'abandon d'un détour (`detour.mjs abandon` ?) et ce qu'elle fait de la branche et de l'état.
