# Intention : prouver les OS exigés à la release sur GitLab

**Statut** : proposée le 2026-11-28 — limite du chantier « publier une release en un seul geste, livré dans le kit » (journal du 2026-11-28), répondue « Noter en intention » au sondage des limites.

## Besoin

Permettre à un projet GitLab de publier avec `release.requiredOs` renseigné, quand sa CI a réellement joué les tests sur chaque OS exigé.

## Existant

Relevé le 2026-11-28, dans le code : sur GitLab, `ciGate` (`.githooks/acceptance-sheet.mjs`) refuse tout `release.requiredOs` renseigné, sans lecture ni commande `gh`, et demande de le vider pour publier (QUA-268, avec des OS exigés la release attend leur CI verte sur le commit visé). La preuve GitHub écarte un job dont la plupart des étapes propres ont été sautées.

Constat repris du chantier, à confirmer sur un vrai GitLab : l'API des jobs ne donne pas de statut par étape. Aucun passage sur un vrai GitLab n'a été fait (`glab` simulé seulement).

## Questions à trancher

- [décision] Sans statut par étape, qu'est-ce qui prouve qu'un job GitLab réussi a réellement lancé les tests sur un OS (QUA-013, un contrôle non exécuté n'est jamais réussi) ?
- [décision] Comment relier un job GitLab à un OS exigé (tags du runner, autre déclaration du projet) ?
