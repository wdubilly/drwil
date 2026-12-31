# Preuve de clôture — doctor-groupement-sans-perte

**Clos le** : 2026-12-31
**Commit vérifié** : `43e3059df4` — verdict `drwil verify` : MANUAL — à attester avant la release, pas encore prouvé : `QUA-041`, `QUA-236`, `QUA-326`, `QUA-339`, `QUA-348`, `QUA-374`
**Critères acceptés** : empreinte `sha256:2a366597272fd292`, acceptés par l'humain au lancement le 2026-12-30

critères de ce chantier, et ce qui les prouve aujourd'hui encore (rejoués par `drwil verify` après la clôture) :

| Critère | Contrat | Contrôle | Empreinte des fichiers couverts |
|---|---|---|---|
| Pour un contrôle non groupé dont la forme groupée perdrait une partie de la commande (commande enchaînée, option, variable, filtre ou argument non repris), drwil doctor le nomme, dit de le regrouper à la main en gardant le reste, et ne propose aucune ligne de remplacement ; une ligne n'est proposée que lorsqu'elle garde tout ce que fait la commande | `QUA-318` | `tests-qua-318` | — |
| Sans --fix, quand grouper un contrôle ferait tomber une attestation aujourd'hui valide, drwil doctor le dit avant toute réécriture et nomme les contrats concernés, y compris ceux dont l'ID diffère de celui que filtre le contrôle ; il n'écrit rien | `QUA-318` | `tests-qua-318` | — |
| drwil doctor --fix réécrit la forme sûre comme aujourd'hui, puis nomme les contrats dont l'attestation est tombée du fait de ses réécritures et qui sont à réattester ; il n'écrit aucune attestation | `QUA-318` | `tests-qua-318` | — |
| La règle qui fait tomber une attestation est inchangée : le passage à la forme groupée la rend toujours obsolète | `QUA-184` | `tests-qua-184` | — |
