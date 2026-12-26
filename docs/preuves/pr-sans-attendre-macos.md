# Preuve de clôture — pr-sans-attendre-macos

**Clos le** : 2026-12-26
**Commit vérifié** : `b0ea5095ed` — verdict `drwil verify` : PASS
**Critères acceptés** : empreinte `sha256:aeef7de8cb80ef17`, acceptés par l'humain au lancement le 2026-12-25

critères de ce chantier, et ce qui les prouve aujourd'hui encore (rejoués par `drwil verify` après la clôture) :

| Critère | Contrat | Contrôle | Empreinte des fichiers couverts |
|---|---|---|---|
| Sur une PR, un système qui n'est pas testé est rapporté sous son nom exigé, kit-tests (<os>), depuis une machine Ubuntu, en disant toujours qu'il n'est pas testé et pourquoi | `QUA-045` | `tests-qua-045` | — |
| Au push d'un tag de release et à un lancement manuel, Windows et macOS sont testés sur leur vraie machine | `QUA-045` | `tests-qua-045` | — |
| Un système rapporté depuis Ubuntu ne compte jamais comme testé pour la barrière de release | `QUA-268` | `tests-qua-268` | — |
| Les noms exigés par la protection de master ne changent pas | `QUA-121` | `tests-qua-121` | — |
