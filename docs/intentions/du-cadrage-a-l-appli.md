# Intention : du cadrage complet à une application qui marche, d'un seul lancement

**Statut** : proposée le 2026-12-27 par le demandeur, avec un pilote réel ; mené avec drwil 0.12.0
(décidé le 2026-12-30). La séance de cadrage et le lancement unique sont livrés le 2026-12-31 (`QUA-375` à `QUA-378`,
`docs/projects/journal.md`) ; reste ici le pilote.

## Besoin

Chez un adoptant : mener une séance de cadrage complète, puis dire « start » et obtenir une application de bout en
bout, testée, fiable, évolutive et sécurisée. Le pilote est une application que le demandeur garde et fait évoluer,
dans son propre dépôt privé (pas de fork de drwil), pour voir si drwil vaut son coût dans la durée.

## Existant

Relevé dans la doc le 2026-12-27, revu le 2026-12-31 :

- Le cadrage d'un projet neuf suit `docs/recipes/scope-a-new-project.md` : toutes les questions d'abord, puis une suite de fiches
  prêtes, essayé une fois sur une idée inventée, jamais jusqu'à l'application construite.
- La couverture à 100 % et le test de bout en bout sont exigés dès le départ (étape 3 bis de `docs/recipes/adopt-the-kit.md`).
- Toutes les fiches prêtes se lancent d'une réponse (QUA-375, QUA-037). La file s'arrête au premier chantier qui demande un humain ;
  une attestation manquante ne l'arrête pas.
- L'apport de drwil n'est pas mesuré. Le pilote remplace le banc (2026-12-31) ; le protocole du mini-banc reste dans
  `docs/benchmark-protocole.md`.

### À observer pendant le pilote : une PR en retard, fusionnée dans l'ordre

Repris le 2027-01-01 des essais réels en attente, sans essai à part. `node .githooks/merge-auto.mjs` n'a été joué qu'avec un
`gh` simulé (relevé le 2026-10-28). À la première vraie PR en retard sur la branche principale, noter ici ce que `gh` répond :

- la mise à jour d'une PR `BEHIND` par `gh pr update-branch`, puis le délai du recalcul de `mergeStateStatus` (5 minutes d'attente
  par défaut, à ajuster si besoin) ;
- le refus « Auto merge is not allowed for this repository ».

## Questions à trancher

- [décision] Le pilote est-il comparé à une version construite sans drwil, avec les mêmes demandes et les mêmes
  évolutions, et sur quelles mesures (régressions, failles, temps, coût, interventions) ?
- [décision] Faut-il un mode plus léger pour les petits projets, que le kit exclut aujourd'hui ?
