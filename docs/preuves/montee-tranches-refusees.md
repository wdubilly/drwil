# Preuve de clôture — montee-tranches-refusees

**Clos le** : 2026-12-07
**Commit vérifié** : `792d4e4e98` — verdict `drwil verify` : PASS
**Critères acceptés** : empreinte `sha256:dcc5e63b338ee94c`, acceptés par l'humain au lancement le 2026-12-07

critères de ce chantier, et ce qui les prouve aujourd'hui encore (rejoués par `drwil verify` après la clôture) :

| Critère | Contrat | Contrôle | Empreinte des fichiers couverts |
|---|---|---|---|
| Sur une PR qui change le moteur, des tranches jouées avec les hooks de la branche principale, version 0.11.1 publiée comprise, sont acceptées par la première agrégation | `QUA-288` | `tests-qua-288` | — |
| Une tranche d'un autre commit, jouée sur d'autres fichiers ou une autre déclaration, absente, doublée ou en échec reste refusée | `QUA-288` | `tests-qua-288` | — |
| Un hook affaibli ou supprimé par la PR fait toujours échouer le rejeu avec les hooks de la branche principale | `QUA-113` | `tests-qua-113` | — |
