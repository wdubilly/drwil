# Preuve de clôture — ci-concurrency-gardee

**Clos le** : 2026-12-08
**Commit vérifié** : `079c54b1b6` — verdict `drwil verify` : PASS
**Critères acceptés** : empreinte `sha256:624bead49c224bce`, acceptés par l'humain au lancement le 2026-12-08

critères de ce chantier, et ce qui les prouve aujourd'hui encore (rejoués par `drwil verify` après la clôture) :

| Critère | Contrat | Contrôle | Empreinte des fichiers couverts |
|---|---|---|---|
| Un workflow GitHub avec une clé concurrency de premier niveau, balisé ou non, est mis à jour : la clé est gardée à l'identique, et rejouer init ne change plus rien | `QUA-283` | `tests-qua-283` | — |
| Dans un fichier balisé, le remplacement d'un on: différent de celui du gabarit est annoncé par init | `QUA-283` | `tests-qua-283` | — |
| Une autre clé de premier niveau sans place laisse le fichier tel quel, et le message ne dit pas que le kit la définit | `QUA-283` | `tests-qua-283` | — |
