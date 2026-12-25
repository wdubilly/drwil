# Preuve de clôture — gitleaks-windows-sans-unzip

**Clos le** : 2026-12-25
**Commit vérifié** : `d20a94f24a` — verdict `drwil verify` : PASS
**Critères acceptés** : empreinte `sha256:2f4cc0a48ec950dc`, acceptés par l'humain au lancement le 2026-12-25

critères de ce chantier, et ce qui les prouve aujourd'hui encore (rejoués par `drwil verify` après la clôture) :

| Critère | Contrat | Contrôle | Empreinte des fichiers couverts |
|---|---|---|---|
| Le lancement manuel du workflow sur master fait tourner la suite du kit sous Windows, gitleaks installé | `QUA-045` | `tests-qua-045` | — |
