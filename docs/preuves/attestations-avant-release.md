# Preuve de clôture — attestations-avant-release

**Clos le** : 2026-12-31
**Commit vérifié** : `169e952ead` — verdict `drwil verify` : MANUAL — à attester avant la release, pas encore prouvé : `QUA-041`, `QUA-236`, `QUA-326`, `QUA-339`, `QUA-348`, `QUA-374`
**Critères acceptés** : empreinte `sha256:4ff4046503d53984`, acceptés par l'humain au lancement le 2026-12-30

critères de ce chantier, et ce qui les prouve aujourd'hui encore (rejoués par `drwil verify` après la clôture) :

| Critère | Contrat | Contrôle | Empreinte des fichiers couverts |
|---|---|---|---|
| Un chantier dont tous les contrôles passent se clôt même s'il lui manque une attestation ; verify dit alors « à attester avant la release », jamais « prouvé » | `QUA-369` | `tests-qua-369` | — |
| Un contrôle en échec ou non exécuté bloque toujours la clôture : jamais reporté comme une attestation | `QUA-013` | `ci-coverage`, `tests-qua-013` | — |
| La liste des attestations dues se lit d'une commande, calculée depuis le registre, sans fichier à tenir à jour | `QUA-370` | `tests-qua-370` | — |
| La release est refusée tant qu'une attestation est due ; la liste est proposée en sondages groupés, quatre par question au plus | `QUA-371` | `tests-qua-371` | — |
| Une attestation refusée ouvre une intention qui bloque la release jusqu'à sa correction | `QUA-372` | `tests-qua-372` | — |
| Chaque contrat à preuve humaine de ce dépôt est trié : devenu test, gardé pour la release, ou retiré avec sa raison [humain] | `QUA-374` — à attester avant la release | `tests-qua-374` | `sha256:79acc2dacf549a8a` (1 fichier(s)) |
