# Intention : ce que l'essai de la séance de cadrage a montré à côté du chantier

**Statut** : proposée le 2026-12-31 — limites périphériques du chantier « une séance de cadrage, une suite de fiches prêtes, un seul lancement ».

## Besoin

Un agent neuf a cadré une application inventée à partir d'un dossier vide. La suite de fiches est bonne, mais trois points
l'ont ralenti ou ont alourdi son travail, sans empêcher le résultat.

## Existant

Relevé le 2026-12-31 dans le gabarit :

- **Toutes les fiches d'un projet neuf sont HIGH.** `.githooks/risk.mjs` impose HIGH dès que le cadrage touche `.drwil/*`
  (`SENSITIVE_PATHS`) ; il avertit aussi une fiche dont un critère crée un contrat sans citer `.drwil/ia-first.json`
  (`scopeGaps`). Une fiche qui crée un contrat est donc toujours HIGH : le niveau ne distingue plus rien.
- **La recette d'adoption mêle les outils.** Dans `docs/recipes/adopt-the-kit.md`, la fin de la recette décrit l'attestation dans la
  conversation, avec de longs passages propres à Codex et au client dédié de Cursor, lus aussi par qui adopte avec un autre outil.
- **L'aperçu noie les ajouts.** Sur un projet qui vient d'être installé, `drwil init --layers app --ci github --dry-run` écrit
  277 lignes pour 4 fichiers ajoutés : les 232 fichiers rafraîchis sont listés un par un.

## Questions à trancher

- [décision] Déclarer un contrôle propre à un nouveau contrat doit-il suffire à imposer HIGH, ou seul un changement des réglages
  et des contrôles existants ? Baisser le niveau est un affaiblissement : décision du demandeur.
- [décision] Sortir les passages propres à Codex et à Cursor dans leur propre page, lue à la demande ?
- [décision] Dans l'aperçu, compter les fichiers rafraîchis par dossier, la liste complète restant sur option ?
