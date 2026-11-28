# Intention : candidate, verdict et promotion de release sur GitLab (mode `team`)

**Statut** : proposée le 2026-11-28 — limite du chantier « publier une release en un seul geste, livré dans le kit » (journal du 2026-11-28), répondue « Noter en intention » au sondage des limites.

## Besoin

Porter sur GitLab les chemins de release restés propres à GitHub : la candidate, le verdict de recette et la promotion, donc le mode `team`.

## Existant

Relevé le 2026-11-28, dans le code : sur GitLab, `--candidate` (aperçu compris), le verdict, son sondage et la promotion se disent propres à GitHub et s'arrêtent avant tout appel `gh` ; le mode `team` n'y a pas de chemin et son refus le dit (QUA-347, le geste de release aboutit sur GitHub et sur GitLab ; QUA-201, en `team` la création directe est refusée).

Constats repris du chantier, à confirmer sur un vrai GitLab : GitLab n'a pas de paramètre de pré-release (lu dans la documentation publique, non essayé) ; sa release « latest » est celle au `released_at` le plus récent. Aucun passage sur un vrai GitLab n'a été fait (`glab` simulé seulement).

## Questions à trancher

- [décision] Sans pré-release, comment une candidate GitLab se distingue-t-elle d'une release définitive, et comment éviter qu'elle devienne la « latest » ?
- [décision] Faire d'abord les essais sur un vrai GitLab pour confirmer ces constats, avant de cadrer ?
