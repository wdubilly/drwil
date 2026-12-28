# Intention : compléter un test de bout en bout existant plutôt qu'en écrire un presque identique

**Statut** : proposée le 2026-12-28 par le demandeur, visée en 0.11.6.

## Besoin

Avant d'ajouter un test de bout en bout, savoir si un autre test couvre déjà le parcours, en tout ou en partie, pour le compléter
au lieu de créer un doublon partiel. Ces tests sont lents : chaque doublon ralentit la CI.

## Existant

Relevé le 2026-12-28 : `catalogue:QUA-020` demande un test par parcours critique (`docs/contracts-catalog.md`) ; aucune recette
ni aucun contrôle ne cherche les recoupements entre tests.

## Piste

1. Une liste des parcours, lue dans les tests (départ, actions, résultat vérifié, règle prouvée) : l'agent la consulte avant
   d'écrire, et dit pourquoi il complète ou crée.
2. Seulement si des doublons apparaissent quand même : un signalement, jamais bloquant, de deux tests proches.

Pièges : passer par les mêmes pages (la connexion) n'est pas un doublon ; la couverture de code ne dit pas qu'une règle est
vérifiée ; un test qui vérifie tout cache ses erreurs ; aucune vérification ne se perd en fusionnant deux tests.

## Questions à trancher

- [décision] D'où vient la liste des parcours : du nom et des étapes des tests, ou d'un document tenu à la main ?
- [décision] L'étape 1 est-elle essayée d'abord sur le pilote (`docs/intentions/du-cadrage-a-l-appli.md`) ?
