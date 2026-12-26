# Preuve de clôture — fusion-en-session-cloud

**Clos le** : 2026-12-26
**Commit vérifié** : `69aec0edc2` — verdict `drwil verify` : PASS
**Critères acceptés** : empreinte `sha256:b72ae6d71519975a`, acceptés par l'humain au lancement le 2026-12-26

critères de ce chantier, et ce qui les prouve aujourd'hui encore (rejoués par `drwil verify` après la clôture) :

| Critère | Contrat | Contrôle | Empreinte des fichiers couverts |
|---|---|---|---|
| GraphQL refusé et REST accepté : merge-auto programme la fusion de la PR de la branche courante, la relit sur la forge et ne la dit programmée qu'après l'avoir vue ; aucune garantie n'est perdue (état inconnu, PR en retard, PR d'une autre branche : refus) | `QUA-162` | `tests-qua-162` | — |
| GraphQL refusé et aucune route pour programmer : merge-auto dit que la fusion n'est pas programmée et que l'humain fusionne à la main, au lieu de « gh injoignable » ; il ne fusionne jamais directement à la place | `QUA-162` | `tests-qua-162` | — |
| GraphQL refusé : pr-watch rend le même verdict que par gh pr view (verte, rouge avec le contrôle en échec, fusionnée), tous les contrôles lus même au-delà d'une page ; une lecture partielle n'est jamais « verte » | `QUA-100` | `tests-qua-100` | — |
| GraphQL refusé, la PR fusionnée : la CI de la branche principale est suivie et sa preuve écrite, l'issue d'alerte ouverte est vue | `QUA-251` | `tests-qua-251` | — |
| GraphQL refusé : la réouverture annule la fusion programmée et relit l'annulation avant de toucher à la branche ; sinon elle est refusée | `QUA-116` | `tests-qua-116` | — |
| GraphQL refusé : une branche dont la PR est fusionnée par squash est reconnue fusionnée | `QUA-058` | `tests-qua-058` | — |
| GraphQL refusé : le geste de release va jusqu'à la release publiée, ou refuse avant toute publication en disant ce qui manque | `QUA-341` | `tests-qua-341` | — |
| gh complet (poste de l'humain, CI) et GitLab : mêmes commandes et mêmes verdicts qu'aujourd'hui | `QUA-161` | `tests-qua-161` | — |
| Essai réel en session cloud, sur une PR : fusion programmée par merge-auto, puis vue fusionnée par pr-watch [humain] | `QUA-357` | — | `sha256:adbc799726b0fa5d` (4 fichier(s)) |
