# Preuve de clôture — menage-des-etapes-et-de-l-index

**Clos le** : 2027-01-01
**Commit vérifié** : `010fc28195` — verdict `drwil verify` : MANUAL — à attester avant la release, pas encore prouvé : `QUA-041`, `QUA-092`, `QUA-150`, `QUA-236`, `QUA-326`, `QUA-339`, `QUA-348`, `QUA-357`, `QUA-374`, `QUA-394`
**Critères acceptés** : empreinte `sha256:f5123cc4e012cdf0`, acceptés par l'humain au lancement le 2027-01-01

critères de ce chantier, et ce qui les prouve aujourd'hui encore (rejoués par `drwil verify` après la clôture) :

| Critère | Contrat | Contrôle | Empreinte des fichiers couverts |
|---|---|---|---|
| Un commit qui ne touche aucun fichier lu par les tests des hooks ne les joue pas, et les dit « non exécutés » ; le commit de clôture en fait partie | `QUA-391` | `tests-qua-391` | — |
| Quand un contrôle court déclaré « d'abord » échoue, les contrôles longs ne démarrent pas : la passe est refusée tout de suite, et ce qui n'a pas tourné est dit « non exécuté » ; s'il réussit, tout est joué comme avant | `QUA-392` | `tests-qua-392` | — |
| Avant la clôture, une seule passe complète, puis la preuve qui la reprend sur l'arbre identique : la consigne donne cet ordre, avant tout changement d'activité | `QUA-393` | `tests-qua-393` | — |
| La CI d'une PR joue les mêmes contrôles qu'avant, y compris ceux qui ne tournent qu'en CI | `QUA-013` | `ci-coverage`, `tests-qua-013` | — |
| L'agent envoie une branche de chantier ou de cadrage sans attendre une autorisation ; un envoi forcé, vers la branche principale, d'un tag ou d'une suppression la demande toujours | `QUA-204` | `tests-qua-204` | — |
| L'index ne garde que les sujets que le demandeur a gardés ; chaque sujet retiré a sa raison au journal [humain] | `QUA-394` — à attester avant la release | `tests-qua-394` | — |
| Les contrats sur Copilot CLI et Gemini CLI ne demandent plus d'essai réel à l'humain ; la matrice dit « non essayé en réel » de ce qui ne l'a pas été, et chaque essai fait garde sa date | `QUA-063` | `tests-qua-063` | — |
| La preuve de clôture et la feuille de recette montrent chaque critère en entier, noms de code compris ; une acceptation déjà donnée reste valable | `QUA-395` | `tests-qua-395` | — |
| Les règles qui demandent que rien ne soit affaibli nomment la même exception partout : l'affaiblissement dont l'humain a accepté la puce exacte | `QUA-383` | `tests-qua-383` | — |
| Deux passes de contrôles lancées en même temps dans le même dossier ne se font pas échouer : la seconde attend, ou s'arrête aussitôt en le disant, et ne détruit aucun fichier de la première | `QUA-396` | `tests-qua-396` | — |
