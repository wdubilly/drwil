# Preuve de clôture — installation-depot-vide

**Clos le** : 2027-01-01
**Commit vérifié** : `0bd7abe728` — verdict `drwil verify` : MANUAL — à attester avant la release, pas encore prouvé : `QUA-041`, `QUA-063`, `QUA-066`, `QUA-092`, `QUA-236`, `QUA-326`, `QUA-339`, `QUA-348`, `QUA-357`, `QUA-374`
**Critères acceptés** : empreinte `sha256:c656d8cbbcef8487`, acceptés par l'humain au lancement le 2027-01-01

critères de ce chantier, et ce qui les prouve aujourd'hui encore (rejoués par `drwil verify` après la clôture) :

| Critère | Contrat | Contrôle | Empreinte des fichiers couverts |
|---|---|---|---|
| Dans un dépôt git sans aucun commit (branche master ou main, dossier vide, avec un README, ou clone d'un dépôt distant vide), drwil init commite le kit sur workstream/kit-installation et laisse un arbre propre ; rien n'est commité sur la branche principale | `QUA-206` | `tests-qua-206` | — |
| Sans identité git, ou avec du code pas encore commité dans un dépôt sans commit, init refuse avant d'écrire et donne la commande à lancer ; une fois celle-ci faite, relancer init aboutit | `QUA-206` | `tests-qua-206` | — |
| Un dépôt déjà bloqué par une version précédente (kit installé, aucun commit, hooks actifs) se débloque en relançant npx drwil init : les fichiers du kit sont commités sous les hooks, les autres restent dans l'arbre et sont nommés | `QUA-206` | `tests-qua-206` | — |
| Un commit ou un envoi direct sur la branche principale reste refusé, premier commit compris | `QUA-017` | `main-branch`, `tests-qua-017` | — |
| Tant qu'un projet n'a aucun contrôle à lui et que les garanties ne sont pas encore imposées, init, drwil doctor et drwil verify disent que rien ne teste son code et quoi faire, sans changer leur code de sortie ni leur verdict | `QUA-387` | `tests-qua-387` | — |
| Une passe de contrôles compte cet avertissement dans son résumé et l'écrit dans son détail, sans échouer, en CI non plus ; une liste de contrôles vide garde sa règle actuelle, échec en CI compris | `QUA-388` | `tests-qua-388` | — |
| Un projet Node ou Python reçoit un audit de ses dépendances quand drwil guarantees pose ses contrôles : une faille grave ou critique bloque, une faille moyenne ou faible est affichée ; SEC-006 y cite alors ce contrôle au lieu de son champ « Manuel » | `QUA-389` | `tests-qua-389` | — |
| Un audit qui ne peut pas tourner (outil absent, verrou absent, registre injoignable, sortie illisible) est dit « non exécuté », jamais réussi : il refuse en CI, et n'empêche pas un commit hors ligne | `QUA-013` | `ci-coverage`, `tests-qua-013` | — |
| Un projet déjà installé, ou d'une autre pile, reçoit une proposition de drwil doctor, jamais un contrôle ajouté en silence ; un audit déjà déclaré par le projet n'est ni doublé ni remplacé | `QUA-390` | `tests-qua-390` | — |
| La recette de cadrage d'un projet neuf prévoit cet audit dans la première fiche et conseille les alertes Dependabot, qui voient une faille découverte après coup | `QUA-377` | `tests-qua-377` | — |
