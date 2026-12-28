# Intention : du cadrage complet à une application qui marche, d'un seul lancement

**Statut** : proposée le 2026-12-27 par le demandeur, avec un pilote réel ; mené avec le noyau allégé (`docs/intentions/menage-du-kit.md`),
pas avec la 0.11 (décidé le 2026-12-28).

## Besoin

Chez un adoptant : mener une séance de cadrage complète, puis dire « start » et obtenir une application de bout en
bout, testée, fiable, évolutive et sécurisée. Le pilote est une application que le demandeur garde et fait évoluer,
dans son propre dépôt privé (pas de fork de drwil), pour voir si drwil vaut son coût dans la durée.

## Existant

Relevé dans la doc le 2026-12-27 :

- Le cadrage d'un projet neuf, une décision à la fois, est décrit à l'étape 0 de `docs/recipes/adopt-the-kit.md` ; il
  ne produit pas de suite de fiches prêtes.
- La couverture à 100 % et le test de bout en bout sont exigés dès le départ (étape 3 bis de la même recette).
- Une file de fiches prêtes se lance d'un geste (QUA-037). Elle s'arrête au premier chantier qui demande un humain.
- L'apport de drwil n'est pas mesuré : la campagne du mini-banc reste à faire
  (`docs/intentions/campagne-mini-banc.md`).
- L'orchestration des agents relève de `docs/intentions/fabrique-autonome.md`, pas de cette fiche.

## Questions à trancher

- [décision] Quelles décisions la séance de cadrage doit-elle obtenir avant le lancement (comptes et droits, données
  personnelles, hébergement, budget, charge attendue) ?
- [décision] Le découpage en fiches prêtes est-il proposé par une recette ou par une commande, et validé comment ?
- [décision] Quels rendez-vous humains restent : cadrage, essai de la première version, mise en production ?
- [décision] Le pilote est-il comparé à une version construite sans drwil, avec les mêmes demandes et les mêmes
  évolutions, et sur quelles mesures (régressions, failles, temps, coût, interventions) ?
- [décision] Faut-il un mode plus léger pour les petits projets, que le kit exclut aujourd'hui ?
