# Projet : version 0.11.4, documents d'accueil justes et montée de version

**Statut** : cadré le 2026-12-28.
**Risque** : LOW
**Maturité** : prêt

<!-- scope
files:
  - package.json
  - package-lock.json
  - packages/drwil/package.json
  - packages/drwil/CHANGELOG.md
  - packages/drwil/README.md
  - packages/drwil/templates/common/base/docs/recipes/adopt-the-kit.md
  - packages/drwil/test/kit-verify.test.mjs
  - docs/recipes/adopt-the-kit.md
  - docs/features.md
  - docs/architecture.md
  - README.md
  - INSTALL.md
  - docs/projects/pending.md
  - docs/projects/journal.md
-->

## 1. Besoin

Publier la 0.11.4 : tout ce qui est fusionné depuis la `v0.11.3`. Un agent lecteur neuf a relu et essayé les documents
d'accueil le 2026-12-28 (demande du demandeur : un nouvel agent plutôt qu'un nouvel utilisateur). Les parcours principaux
fonctionnent, mais des passages sont faux :

1. `INSTALL.md` dit à un projet d'avant la 0.10.0 de désinstaller puis réinstaller : `init` refuse alors l'arbre modifié, et un
   simple `npx drwil init` depuis la 0.9.0 suffit.
2. Le README du paquet annonce `MANUAL REVIEW REQUIRED` pour un projet neuf ; sans gitleaks, c'est `VERIFY ERROR`.
3. La recette d'adoption dit que `init` ne commite pas dans un dépôt existant, et donne une liste fausse des fichiers ajoutés
   par outil.
4. Inexactitudes : audit des dépendances dit déjà branché, date de la 0.11.3, `npx` absent des exemples, version de Node,
   chemin d'un gabarit optionnel, reste laissé par la désinstallation.

## Critères d'acceptation

- `README.md`, `INSTALL.md`, `packages/drwil/README.md` et la recette d'adoption ne portent plus les passages faux listés
  au besoin — `QUA-041` [humain]
- Les trois `package.json` et verrou portent `0.11.4`, la section « Unreleased » du changelog devient `0.11.4` avec une
  « Unreleased » vide au-dessus, et l'examen des documents demandé avant le tag est fait — `QUA-098`

## Contrats modifiés

Aucun.

## 2. Hors périmètre

- Toute modification de code : les trois défauts du produit relevés par le lecteur sont notés dans
  `docs/intentions/notes.md`.
- La publication (tag, release) : geste du demandeur, depuis la page GitHub ; elle sert d'essai au paquet joint
  (`docs/intentions/essais-reels-en-attente.md`).
- La publication npm.

## 3. Contraintes

- Changelog, README et recettes en anglais (`docLang`) ; la recette se modifie dans le gabarit, puis `npm run installer-depot`.
- Versions par le geste de release ou `npm version`, pas à la main ; le verrou ne change que par ce numéro.
- Avant le tag : CI verte sur les trois systèmes (`release.requiredOs`), sur le commit de fusion.

## 4. Décisions

- 2026-12-27 (demandeur) : la 0.11.4 part sans les volets non cadrés du full IA, reportés en 0.11.5 et 0.11.7.
- 2026-12-27 (demandeur) : `QUA-041` est renouvelé avant la release, après la relecture par un agent neuf.

## 5. Points à trancher

Aucun.

## 6. Increments

- **Lot 1 — documents et version** [IA] : corrections, versions, changelog, `docs/features.md`. Critère de sortie :
  `GOVERNANCE: PASS`, puis `node .githooks/create-release.mjs --dry-run` calcule `v0.11.4`.

## 7. Reprise

- **Dernier état** (2026-12-28) : lancé ; documents corrigés, `0.11.4` posée par les fonctions du geste de release
  (`.githooks/release-gesture-files.mjs`) : `npm version`, lancé avec un npm d'une autre version, retirait des lignes `libc` du verrou.
- **Prochaine étape** : [humain] renouveler `QUA-041`, puis VERIFY.
