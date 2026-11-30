# Preuve de clôture — release-en-un-geste

**Clos le** : 2026-11-30
**Commit vérifié** : `3227b9241f` — verdict `drwil verify` : PASS
**Critères acceptés** : empreinte `sha256:bb92e6edea75a19d`, acceptés par l'humain au lancement le 2026-11-30

critères de ce chantier, et ce qui les prouve aujourd'hui encore (rejoués par `drwil verify` après la clôture) :

| Critère | Contrat | Contrôle | Empreinte des fichiers couverts |
|---|---|---|---|
| Une seule réponse humaine au lancement de /drwil-release, donnée en voyant la version proposée et son contenu, mène à la release publiée : version, changelog, documents, PR, fusion, CI, tag et release, sans autre geste | `QUA-346` | `tests-qua-346` | — |
| Rien n'est publié sans cette réponse ; l'agent ne peut ni la donner ni la remplacer | `QUA-344` | `tests-qua-344` | — |
| Au moindre échec (contrôle, CI, OS exigé, essai déclaré par le projet, version différente de celle annoncée, correctif de code nécessaire), rien n'est publié, l'accord est annulé et la cause est dite | `QUA-341` | `tests-qua-341` | — |
| Une publication incomplète (tag posé sans release) n'est jamais annoncée comme réussie : code de sortie en échec et commande de rattrapage | `QUA-342` | `tests-qua-342` | — |
| L'accord est enregistré par l'outil, lu par une session qui reprend, et effacé après la publication ou l'échec | `QUA-345` | `tests-qua-345` | — |
| Le parcours est installé par défaut, à l'installation comme à la mise à jour, sans rien publier ni écraser un fichier modifié par le projet | `QUA-340` | `tests-qua-340` | — |
| Le parcours aboutit sur GitHub et sur GitLab, tag et release compris | `QUA-347` | `tests-qua-347` | — |
| La CI de la PR terminée, le suivi dit « verte » sans attendre le délai de grâce quand chaque contrôle sauté figure dans un run de la PR terminé ; dans tout autre cas, liste des runs illisible comprise, il attend comme avant | `QUA-100` | `tests-qua-100` | — |
| Un vrai passage sur un projet d'essai de chaque forge publie une release en un geste [humain] | `QUA-348` | — | `sha256:3d6a9142d38bd72d` (6 fichier(s)) |
