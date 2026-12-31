# Preuve de clôture — attestations-et-relecteur

**Clos le** : 2026-12-31
**Commit vérifié** : `4cd5371d0f` — verdict `drwil verify` : MANUAL — à attester avant la release, pas encore prouvé : `QUA-041`, `QUA-063`, `QUA-066`, `QUA-236`, `QUA-326`, `QUA-339`, `QUA-348`, `QUA-357`, `QUA-374`
**Critères acceptés** : empreinte `sha256:7c016dd19cbb28ed`, acceptés par l'humain au lancement le 2026-12-31

critères de ce chantier, et ce qui les prouve aujourd'hui encore (rejoués par `drwil verify` après la clôture) :

| Critère | Contrat | Contrôle | Empreinte des fichiers couverts |
|---|---|---|---|
| Une écriture de l'agent dans le dossier des attestations est refusée, par l'outil d'édition comme par une commande qui nomme ce dossier ; quand c'est le hook de drwil qui refuse, il dit la raison | `QUA-379` | `tests-qua-379` | — |
| Le sondage lu par le hook après la réponse humaine et drwil attest dans un terminal écrivent toujours une attestation ; lire, indexer et commiter les attestations restent permis | `QUA-380` | `tests-qua-380` | — |
| Pour chaque outil, la page de compatibilité dit si cette écriture est refusée, et dit que ce refus arrête l'erreur et le raccourci, pas un contournement délibéré | `QUA-381` | `tests-qua-381` | — |
| La CI d'une PR de version liste les attestations données, renouvelées ou retirées depuis la dernière version : contrat en clair, date, ce qui était à juger et ce qui a été essayé, sans droit d'écriture de plus | `QUA-382` | `tests-qua-382` | — |
| Le relecteur peut donner son accord sur une branche dont un affaiblissement a été accepté par une réponse de l'humain ; l'accord nomme ce qu'il ne couvre pas | `QUA-383` | `tests-qua-383` | — |
| Une puce d'acceptation écrite ou modifiée par l'agent, sans réponse de l'humain lue par l'outil, n'ouvre aucun accord | `QUA-384` | `tests-qua-384` | — |
| Quand un chantier change un parcours, la recette fait lister les tests de bout en bout touchés et décider pour chacun garder, adapter, compléter ou retirer, avec la raison ; un retrait est soumis à l'humain | `QUA-363` | `tests-qua-363` | — |
| Cette consigne est lue au cadrage, par le modèle de fiche, et avant la clôture, par la relecture | `QUA-385` | `tests-qua-385` | — |
| Une PR à la CI verte que la forge retient encore : pr-watch dit pourquoi dès qu'il peut le lire (fil de discussion non résolu, avec son fichier ; approbation manquante ; branche en retard ou en conflit ; contrôle exigé absent), sinon « retenue, cause non lue », jamais une cause supposée ; il cesse alors d'attendre et donne le geste suivant | `QUA-100` | `tests-qua-100` | — |
| Une fusion automatique non programmée, ou désactivée pendant l'attente, est dite avec la commande qui la relance ; pr-watch ne relance, ne résout et ne fusionne jamais rien lui-même | `QUA-100` | `tests-qua-100` | — |
| La release en un geste n'attend plus d'essai réel que sur GitHub ; sur GitLab, le code et ses tests restent, et les documents qui l'annoncent disent « non essayé en réel » [humain] | `QUA-348` — à attester avant la release | `tests-qua-348` | `sha256:0cf35ac0c1c84daa` (1 fichier(s)) |
