# Preuve de clôture — relecture-critique-avant-cloture

**Clos le** : 2026-12-27
**Commit vérifié** : `63315e5f46` — verdict `drwil verify` : PASS
**Critères acceptés** : empreinte `sha256:7b160f5ec26af037`, acceptés par l'humain au lancement le 2026-12-27

critères de ce chantier, et ce qui les prouve aujourd'hui encore (rejoués par `drwil verify` après la clôture) :

| Critère | Contrat | Contrôle | Empreinte des fichiers couverts |
|---|---|---|---|
| Un skill review-before-closing relit le diff du chantier contre les critères de la fiche et rend une liste courte d'écarts (bug probable, critère non couvert, risque, optimisation, performance, sécurité, documentation), sans rien modifier pendant la relecture ; après des corrections, l'agent soumet de nouveau le diff corrigé à la relecture, jusqu'à une passe sans nouveau constat à corriger, trois passes au plus — QUA-062, | `QUA-361` | `tests-qua-361` | — |
| La relecture oblige l'agent sans rien bloquer : il corrige directement, sans demander, chaque constat établi qui tient dans le cadrage, quelle que soit sa sévérité, et n'en écarte un que s'il est faux ou si le corriger nuirait, avec une raison appuyée sur un fait ; elle ne bloque jamais la clôture ni la fusion ; un constat hors cadrage passe par le sondage drwil-limite — QUA-062, | `QUA-361` | `tests-qua-361` | — |
| La relecture pose aussi deux questions de preuve et de biais : un test du chantier peut-il réussir alors que le comportement attendu est faux ? un critère a-t-il été interprété trop largement, ou le périmètre réduit sans le dire ? — QUA-062, | `QUA-361` | `tests-qua-361` | — |
| Chaque constat a une sévérité (BLOCKER, MAJOR, MINOR, OBSERVATION) et cite un fichier ou une preuve réels ; sans élément concret, il est rendu comme une question, jamais comme un défaut établi ; les constats et leur suite (corrigé, noté en intention, écarté avec sa raison) sont résumés dans l'entrée du journal du chantier — QUA-062, | `QUA-361` | `tests-qua-361` | — |
| Un constat qui révèle une classe d'erreurs détectable de façon répétable devient une intention de contrat (docs/intentions/), jamais un contrat écrit d'office ; un défaut isolé ou une préférence ne le devient pas — QUA-062, | `QUA-361` | `tests-qua-361` | — |
