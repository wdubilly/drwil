# Preuve de clôture — du-cadrage-au-lancement-unique

**Clos le** : 2026-12-31
**Commit vérifié** : `fd1185af18` — verdict `drwil verify` : MANUAL — à attester avant la release, pas encore prouvé : `QUA-041`, `QUA-236`, `QUA-326`, `QUA-339`, `QUA-348`, `QUA-374`
**Critères acceptés** : empreinte `sha256:da50191cda333686`, acceptés par l'humain au lancement le 2026-12-30

critères de ce chantier, et ce qui les prouve aujourd'hui encore (rejoués par `drwil verify` après la clôture) :

| Critère | Contrat | Contrôle | Empreinte des fichiers couverts |
|---|---|---|---|
| La recette de cadrage d'un projet neuf pose toutes les questions avant de coder : utilisateurs, première version, règles métier, comptes et droits, données personnelles, hébergement, charge, budget ; un point sans réponse reçoit un choix par défaut écrit | `QUA-377` | `tests-qua-377` | — |
| Elle finit par une suite ordonnée de fiches prêtes, chacune avec critères et périmètre, la première donnant une application qui démarre et son test de bout en bout | `QUA-378` | `tests-qua-378` | — |
| Le sondage de lancement propose « Toutes les fiches prêtes (N) », dans l'ordre de l'index, au-delà de quatre ; une fiche non prête n'y entre jamais, et seul l'humain répond | `QUA-375` | `tests-qua-375` | — |
| En file, trois échecs sur le même problème arrêtent l'agent, avec l'explication | `QUA-376` | `tests-qua-376` | — |
