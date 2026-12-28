# Preuve de clôture — installer-et-mettre-a-jour-sans-contournement

**Clos le** : 2026-12-28
**Commit vérifié** : `862ca6077f` — verdict `drwil verify` : PASS
**Critères acceptés** : empreinte `sha256:cc6350ca7098681b`, acceptés par l'humain au lancement le 2026-12-27

critères de ce chantier, et ce qui les prouve aujourd'hui encore (rejoués par `drwil verify` après la clôture) :

| Critère | Contrat | Contrôle | Empreinte des fichiers couverts |
|---|---|---|---|
| Quand seuls package.json et package-lock.json sont modifiés, et que seuls drwil et ses propres dépendances y changent, npx drwil init les met dans son commit, à l'installation comme à la mise à jour ; tout autre changement, dans ces fichiers ou ailleurs, est refusé avant d'écrire, comme aujourd'hui | `QUA-237` | `tests-qua-237` | — |
| Dans un commit de mise à jour ou d'installation du kit, et là seulement, la barrière de périmètre admet package.json et package-lock.json après avoir vérifié elle-même leur contenu ; un script, une autre dépendance, une autre clé ou une entrée de verrou étrangère à drwil les fait refuser, avec ou sans trailer | `QUA-238` | `tests-qua-238` | — |
| Quand la barrière déjà fusionnée dans la branche principale du projet ne connaît pas encore cette règle (projet en 0.11.3 ou avant), init fait la mise à jour, laisse ces deux fichiers modifiés dans l'arbre et dit pourquoi et quoi en faire : la CI, qui rejoue cette ancienne barrière, ne refuse pas la mise à jour | `QUA-237` | `tests-qua-237` | — |
| Avec un verrou pnpm ou yarn modifié, init refuse avant d'écrire et dit la marche à suivre | `QUA-237` | `tests-qua-237` | — |
| init relancé sur une installation non fusionnée continue sur la branche en cours : langue, outils et réglages gardés, aucune seconde branche, le changement commité à la suite de l'installation | `QUA-206` | `tests-qua-206` | — |
| Le contrôle de la carte n'exige pas un dossier dont tous les fichiers suivis sont ceux du manifeste du kit ; dès qu'un fichier du projet s'y trouve, le dossier est exigé comme avant | `QUA-040` | `architecture-map`, `tests-qua-040` | — |
| Un projet installé avec la vraie 0.11.3 passe à cette version, puis y ajoute une CI GitHub, sans refus et sans toucher à sa carte | `QUA-040` | `architecture-map`, `tests-qua-040` | — |
| README.md, INSTALL.md et packages/drwil/README.md ne donnent plus les contournements devenus inutiles [humain] | `QUA-041` | `docs-references` | `sha256:155cfccf6b367b31` (2 fichier(s)) |
