# Preuve de clôture — version-0-11-4

**Clos le** : 2026-12-28
**Commit vérifié** : `73885799dd` — verdict `drwil verify` : PASS
**Critères acceptés** : empreinte `sha256:ff789d977c2e6286`, acceptés par l'humain au lancement le 2026-12-28

critères de ce chantier, et ce qui les prouve aujourd'hui encore (rejoués par `drwil verify` après la clôture) :

| Critère | Contrat | Contrôle | Empreinte des fichiers couverts |
|---|---|---|---|
| README.md, INSTALL.md, packages/drwil/README.md et la recette d'adoption ne portent plus les passages faux listés au besoin [humain] | `QUA-041` | `docs-references` | `sha256:11c4631dfd1dc981` (2 fichier(s)) |
| Les trois package.json et verrou portent 0.11.4, la section « Unreleased » du changelog devient 0.11.4 avec une « Unreleased » vide au-dessus, et l'examen des documents demandé avant le tag est fait | `QUA-098` | `tests-qua-098` | — |
