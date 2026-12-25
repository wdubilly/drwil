# Preuve de clôture — trailer-colle-git-ancien

**Clos le** : 2026-12-25
**Commit vérifié** : `1f57798d90` — verdict `drwil verify` : PASS
**Critères acceptés** : empreinte `sha256:41a566ca2ffae74a`, acceptés par l'humain au lancement le 2026-12-25

critères de ce chantier, et ce qui les prouve aujourd'hui encore (rejoués par `drwil verify` après la clôture) :

| Critère | Contrat | Contrôle | Empreinte des fichiers couverts |
|---|---|---|---|
| Un message sans saut de ligne final reçoit un trailer Drwil-Brief que git relit (%(trailers:key=Drwil-Brief)), quelle que soit la version de git ; de même pour Drwil-Lot | `QUA-349` | `tests-qua-349` | — |
| Un commit fait par git merge -m ou git merge --no-edit pendant un chantier porte un Drwil-Brief lisible | `QUA-349` | `tests-qua-349` | — |
| Le commit de clôture dont le message n'a pas de saut de ligne final garde un Drwil-Brief lisible | `QUA-349` | `tests-qua-349` | — |
| Un message qui finit déjà par un saut de ligne, ou qui porte déjà des trailers (Co-Authored-By), donne le même commit qu'aujourd'hui, sans ligne vide en trop | `QUA-349` | `tests-qua-349` | — |
| La reprise d'un détour par fusion passe avec git 2.43 | `QUA-050` | `tests-qua-050` | — |
