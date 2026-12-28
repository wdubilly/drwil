# Projet : installer, relancer et mettre à jour drwil sans contournement

**Statut** : cadré le 2026-12-27.
**Risque** : HIGH
**Maturité** : prêt
**Intention** : `docs/intentions/montee-de-version-package-json.md`, `docs/intentions/init-avant-fusion-perd-les-reglages.md`

<!-- scope
files:
  - packages/drwil/src/kit-update.ts
  - packages/drwil/src/kit-update-package.ts
  - packages/drwil/src/kit-install.ts
  - packages/drwil/src/index.ts
  - packages/drwil/src/ci-zone.ts
  - packages/drwil/src/ci-zone-move.ts
  - packages/drwil/src/ci-zone-steps.ts
  - packages/drwil/src/manifest.ts
  - packages/drwil/src/cli-install.ts
  - packages/drwil/src/cli-texts.ts
  - packages/drwil/test/uninstall-ci.test.mjs
  - packages/drwil/test/ci-livres/v0.11.1.github.yml
  - packages/drwil/test/ci-livres/v0.11.1.gitlab.yml
  - packages/drwil/test/ci-livres/v0.11.2.github.yml
  - packages/drwil/test/ci-livres/v0.11.2.gitlab.yml
  - packages/drwil/test/ci-livres/v0.11.3.github.yml
  - packages/drwil/test/ci-livres/v0.11.3.gitlab.yml
  - packages/drwil/templates/common/base/.githooks/scope-gate-kit.mjs
  - packages/drwil/templates/common/base/.githooks/scope-gate-package.mjs
  - packages/drwil/templates/common/base/.githooks/check-architecture.mjs
  - packages/drwil/templates/common/base/docs/projects/kit-mechanics.md
  - packages/drwil/templates/common/base/docs/contracts.md
  - packages/drwil/templates/common/base/docs/ia-first/4-checks-in-git.md
  - docs/ia-first/4-checks-in-git.md
  - .githooks/scope-gate.test.mjs
  - .githooks/check-architecture.test.mjs
  - packages/drwil/test/kit-mise-a-jour.test.mjs
  - packages/drwil/test/kit-installation.test.mjs
  - packages/drwil/test/montee-de-version.test.mjs
  - README.md
  - INSTALL.md
  - packages/drwil/README.md
  - packages/drwil/CHANGELOG.md
  - docs/contracts.md
  - docs/architecture.md
  - docs/projects/kit-mechanics.md
  - docs/projects/pending.md
  - docs/projects/journal.md
  - .drwil/ia-first.json
-->

## 1. Besoin

Un lecteur neuf a suivi les documents d'accueil le 2026-12-27. Trois gestes ordinaires butent sur un refus, ou donnent
un résultat faux ; les documents en donnent le contournement. Le demandeur veut la correction, pas la marche à suivre.

1. `npm install -D <drwil>` modifie `package.json` et son verrou : `npx drwil init` refuse alors l'arbre sale. À une mise
   à jour, ces fichiers restent en plus impossibles à commiter en SCOPING.
2. `npx drwil init` relancé avant la fusion de l'installation repart de la branche principale : langue et outils choisis
   sont perdus, les cinq outils sont installés sur une branche concurrente.
3. Un projet installé avec la 0.11.3 ou avant ne peut pas ajouter une CI GitHub : le contrôle de la carte exige
   `.github/workflows/`, que sa carte ne cite pas et que `init` n'y écrit jamais. Même refus pour `.githooks/` quand le
   projet avait déjà sa propre carte.

## Critères d'acceptation

- Quand seuls `package.json` et `package-lock.json` sont modifiés, et que seuls drwil et ses propres dépendances y
  changent, `npx drwil init` les met dans son commit, à l'installation comme à la mise à jour ; tout autre changement,
  dans ces fichiers ou ailleurs, est refusé avant d'écrire, comme aujourd'hui — `QUA-237`
- Dans un commit de mise à jour ou d'installation du kit, et là seulement, la barrière de périmètre admet
  `package.json` et `package-lock.json` après avoir vérifié elle-même leur contenu ; un script, une autre dépendance,
  une autre clé ou une entrée de verrou étrangère à drwil les fait refuser, avec ou sans trailer — `QUA-238`
- Quand la barrière déjà fusionnée dans la branche principale du projet ne connaît pas encore cette règle (projet en
  0.11.3 ou avant), `init` fait la mise à jour, laisse ces deux fichiers modifiés dans l'arbre et dit pourquoi et quoi en
  faire : la CI, qui rejoue cette ancienne barrière, ne refuse pas la mise à jour — `QUA-237`
- Avec un verrou pnpm ou yarn modifié, `init` refuse avant d'écrire et dit la marche à suivre — `QUA-237`
- `init` relancé sur une installation non fusionnée continue sur la branche en cours : langue, outils et réglages
  gardés, aucune seconde branche, le changement commité à la suite de l'installation — `QUA-206`
- Le contrôle de la carte n'exige pas un dossier dont tous les fichiers suivis sont ceux du manifeste du kit ; dès qu'un
  fichier du projet s'y trouve, le dossier est exigé comme avant — `QUA-040`
- Un projet installé avec la vraie 0.11.3 passe à cette version, puis y ajoute une CI GitHub, sans refus et sans toucher
  à sa carte — `QUA-040`
- `README.md`, `INSTALL.md` et `packages/drwil/README.md` ne donnent plus les contournements devenus inutiles — `QUA-041` [humain]

## Contrats modifiés

- `QUA-237` — ancien critère : « il refuse en disant quoi faire si l'arbre est sale » — raison : `package.json` et `package-lock.json` où seul drwil change ne sont plus un arbre sale ; `init` les commite, ou les laisse dans l'arbre si la barrière du projet ne les admet pas encore (validé par le demandeur le 2026-12-27)
- `QUA-237` — ancien critère : « Sans branche principale trouvée, ou `--no-git` : la mise à jour reste dans l'arbre, sans commit » — raison : dans un dépôt neuf que `init` a créé, encore sans branche principale, une installation relancée se commite à la suite, sur sa branche (validé par le demandeur le 2026-12-27, sondage `drwil-limite`)
- `QUA-238` — ancien critère : « Tout autre fichier du même commit reste jugé comme dans un commit ordinaire » — raison : exception étroite pour `package.json` et `package-lock.json`, contenu vérifié par la barrière, dans un commit du kit seulement (validé par le demandeur le 2026-12-27)
- `QUA-206` — ancien critère : « il refuse avant d'écrire […] arbre sale, […] branche d'installation déjà là » — raison : même règle pour `package.json`, et `init` relancé sur l'installation non fusionnée continue sur la branche en cours (validé par le demandeur le 2026-12-27)
- `QUA-040` — ancien critère : « cite chaque dossier de code (deux niveaux) » — raison : un dossier qui ne contient que des fichiers du manifeste du kit n'est pas exigé (validé par le demandeur le 2026-12-27)
- `.githooks/scope-gate-kit.mjs` — l'exception ci-dessus, contenu vérifié (validé par le demandeur le 2026-12-27)
- `.githooks/check-architecture.mjs` — les dossiers du seul kit ne sont pas exigés (validé par le demandeur le 2026-12-27)
- `.githooks/scope-gate.test.mjs` — cas ajoutés sur l'exception et ses refus ; aucun retiré (validé par le demandeur le 2026-12-27)
- `.githooks/check-architecture.test.mjs` — cas ajoutés sur les dossiers du kit ; aucun retiré (validé par le demandeur le 2026-12-27)
- `packages/drwil/test/kit-mise-a-jour.test.mjs` — cas ajoutés ; ceux qui attendaient un refus sur `package.json` modifié pour drwil seul sont adaptés (validé par le demandeur le 2026-12-27)
- `packages/drwil/test/kit-installation.test.mjs` — cas ajoutés ; ceux qui attendaient ce même refus sont adaptés (validé par le demandeur le 2026-12-27)
- `packages/drwil/test/kit-installation.test.mjs` — une assertion adaptée : dans un dépôt neuf sans branche principale, `init` relancé avec un autre réglage fait un second commit au lieu de n'en faire aucun (validé par le demandeur le 2026-12-27, sondage `drwil-limite`)
- `packages/drwil/test/montee-de-version.test.mjs` — cas ajoutés depuis la vraie 0.11.3 ; aucun retiré (validé par le demandeur le 2026-12-27)
- `QUA-283` — ancien critère : « Une ligne d'un élément du kit qui diffère du gabarit est réécrite et nommée » — raison : dans un fichier balisé, une étape que le projet a ajoutée au job `checks` ou à celui des tranches est replacée dans une zone, plus perdue (validé par le demandeur le 2026-12-27, sondage `drwil-limite`)

## 2. Hors périmètre

- pnpm et yarn dans le commit de `init` : `docs/intentions/montee-de-version-pnpm-yarn.md`.
- `init` lance `npm install` lui-même.
- Réécrire ou compléter la carte d'un projet.
- `drwil verify` qui ne montre que les trois dernières lignes d'un contrôle en échec.

## 3. Contraintes

- La CI d'un projet rejoue la barrière de sa branche principale (QUA-113) : `init` lit la barrière de `HEAD` avant la mise
  à jour, comme `guardAdmits` le fait pour les `paths` (QUA-238), et n'annonce jamais une règle qu'elle n'a pas. Le premier
  passage complet est donc la mise à jour qui suit celle-ci.
- La barrière juge le contenu, jamais le seul trailer ni la seule variable (QUA-238). `package.json` illisible : refusé.
- Verrou : une entrée changée est admise si c'est drwil ou une dépendance que drwil seul amène ; au doute, refus.
- `packages/drwil/src/kit-update.ts` a 194 lignes sur 200 (QUA-001) : module à part, `kit-update-package.ts` (à créer) ; de même
  `scope-gate-package.mjs` (à créer) côté hooks, livré par le gabarit.
- On édite le gabarit, puis `npm run installer-depot` (QUA-018).

## 4. Décisions

- 2026-12-27 (demandeur) : corriger ces défauts avant la 0.11.4, dans un chantier à part, carte comprise.
- 2026-12-27 (demandeur) : D1, `init` commite `package.json` et son verrou avec la mise à jour ; pas d'exception générale
  de la barrière. D2, npm d'abord, pnpm et yarn en intention. D3, `init` relancé continue sur l'installation non
  fusionnée. D4, le contrôle de la carte ignore les dossiers qui ne contiennent que des fichiers du kit.
- 2026-12-27 (agent, QUA-214) : trois chemins ajoutés au bloc scope, documentation obligatoire du contrôle de la carte, dont
  la règle change : le contrat QUA-040 livré (`packages/drwil/templates/common/base/docs/contracts.md`) et la page
  `docs/ia-first/4-checks-in-git.md` (gabarit et copie installée) disent encore « chaque dossier de code ».
- 2026-12-27 (demandeur, sondage `drwil-limite`) : D5, dans un dépôt neuf créé par `init` et encore sans branche principale,
  `init` relancé commite aussi à la suite, sur la branche d'installation, `package.json` et verrou compris. Limite liée :
  même défaut que le critère « `init` relancé » (`QUA-206`, `QUA-237`).
- 2026-12-27 (agent) : critère de sûreté de D5. Sans branche principale trouvée, `init` ne commite que si la branche en cours
  s'appelle `workstream/kit-installation` et qu'aucune branche hors de `workstream/`, locale ou distante, ne porte déjà le kit.
  Sinon le projet a une branche principale d'un autre nom, où l'installation est peut-être fusionnée : le comportement et
  l'avertissement d'avant restent. De même quand l'arbre porte autre chose que `package.json` et verrou de drwil seul, ou sans
  identité git : `init` ne refuse pas, il dit pourquoi il ne commite pas. Un projet neuf a du code que la barrière lui
  interdit encore de commiter, et trois tests de `packages/drwil/test/kit-mise-a-jour.test.mjs` prouvent ce comportement.

- 2026-12-27 (demandeur, sondage `drwil-limite`) : D6, une mise à jour replace les étapes que le projet a ajoutées dans un job
  de CI du kit (limite liée, `QUA-283`). D7, `drwil uninstall` garde le fichier de CI qui porte des jobs ou des étapes du projet
  (limite périphérique, contrat à créer).
- 2026-12-27 (agent, QUA-214) : chemins ajoutés au bloc scope pour D6 et D7 : les modules des zones de la CI (dont un à
  créer, pour les étapes), ceux de la désinstallation et de ses messages, le test de la désinstallation (à créer) et les copies figées des fichiers de CI livrés en 0.11.1, 0.11.2 et 0.11.3 (à créer), que la CI, sans étiquettes git, ne peut lire.

## 5. Points à trancher

Aucun.

## 6. Increments

- **Lot 1 — la carte et `init` relancé** [IA] : D4 puis D3, tests en échec d'abord. Critère de sortie : une installation
  0.11.3 réelle ajoute sa CI, une installation non fusionnée garde ses réglages.
- **Lot 2 — `package.json` avec la mise à jour** [IA] : D1 et D2, la barrière puis `init`, barrière ancienne comprise ;
  documents et changelog. Critère de sortie : parcours rejoués avec un paquet `npm pack` depuis la vraie 0.11.3.

## 7. Reprise

- **Dernier état** (2026-12-27) : lots 1 et 2 faits, limite « dépôt neuf sans branche principale » traitée (D5).
  - Lot 1 : le contrôle de la carte n'exige plus un dossier du seul kit ; `init` relancé avant la fusion de l'installation
    continue sur la branche en cours.
  - Lot 2 : la barrière juge le contenu de `package.json` et de `package-lock.json` dans le commit du kit
    (`.githooks/scope-gate-package.mjs`) ; `init` l'importe (`packages/drwil/src/kit-update-package.ts`) pour refuser avant
    d'écrire, commiter ces fichiers, ou les laisser dans l'arbre en disant pourquoi.
  - D5 : dans un dépôt neuf sans branche principale, `init` relancé commite à la suite (`packages/drwil/src/kit-install.ts`,
    `packages/drwil/src/kit-update-branch.ts`, `onlyInstall`) ; message de fin propre à ce cas (`git branch main`). Aucune principale à rejouer : le rejeu de la barrière
    y est « non exécuté », comme avant ; les tests la rejouent depuis le commit d'installation.
- **Rejoué en réel** (paquets `npm pack` aux versions d'essai 0.11.90 et 0.11.91, archive de la release 0.11.3) : première
  installation, tout commité ; depuis la 0.11.3, kit commité, les deux fichiers laissés et expliqués, rejeu par les hooks de
  la branche principale vert ; mise à jour suivante, tout commité, arbre propre. Marches pnpm et yarn, `node_modules/` non
  ignoré et CI en deux passes suivies telles que les messages les donnent.
- **Choix du lot 2** :
  - une installation non fusionnée est jugée avec la barrière de `HEAD`, comme demandé ; la CI, elle, n'y rejoue rien
    (« non applicable » tant que la branche principale n'a pas de hooks) : c'est plus prudent que nécessaire ;
  - un commit du kit doit changer le manifeste ou la version enregistrée pour que ces fichiers soient admis : quand le kit ne
    change pas, `init` les laisse dans l'arbre ;
  - les nouveaux tests sont dans `packages/drwil/test/montee-de-version.test.mjs` : l'inventaire figé de QUA-315 refuse un test
    ajouté dans `packages/drwil/test/kit-mise-a-jour.test.mjs` ou `packages/drwil/test/kit-installation.test.mjs`. Aucun test existant
    adapté, retiré ni affaibli, sauf l'assertion de `packages/drwil/test/kit-installation.test.mjs` qui disait l'inverse de D5.
- **Relecture du diff du chantier** (recette `docs/recipes/review-before-closing.md`), deux passes :
  1. MAJOR — `package.json` créé par npm et laissé hors du commit comptait dans les chemins des contrôles que `init` réécrit, pas
     dans ceux que la barrière recalcule : commit refusé. Corrigé, test vu en échec sans le correctif.
  2. MINOR — l'avis « deux passes » ignorait `newRequirements` et `architectureMap.file`. Corrigé.
  3. MINOR — un fichier non suivi restait invisible avec `status.showUntrackedFiles=no`, puis partait dans le commit. Corrigé.
  4. MINOR — « les commiter à part » était impossible hors chantier dans un projet équipé. Message corrigé.
  5. MINOR — `INSTALL.md` disait différés les contrôles d'un commit « du manifeste » seul. Corrigé.
  6. OBSERVATION (seconde passe) — suite d'installation avec une barrière ancienne dans `HEAD` sans test. Test ajouté.
- **Relecture du diff de D5**, deux passes :
  1. MAJOR — trois mutants du critère de sûreté survivaient : le test ne supprimait pas vraiment la branche `trunk`, dont la
     présence suffisait à expliquer chaque refus. Test corrigé ; les quatre mutants (nom de branche, lecture du distant, kit dans
     l'autre branche, liste des branches) sont vus en échec.
  2. MAJOR — la première écriture refusait un arbre sale : un projet neuf avec son premier code ne pouvait plus déclarer ses
     couches. Le comportement d'avant est rendu dans ce cas, raison dite.
  3. MINOR — un commentaire disait que lire le distant ne changeait rien. Corrigé. Seconde passe : rien de nouveau.
- **Essais sur des copies de deux vrais projets** (2026-12-27, paquets 0.11.90 et 0.11.91 tirés de `4b61ed18`, rien de poussé ;
  matière des champs « Manuel » de `QUA-326` et `QUA-332`, qu'aucun agent n'atteste) :
  - mise à jour depuis la 0.11.3 et depuis la 0.11.1 : commit fait, aucune clé `format`, carte intacte, `package.json` et verrou
    laissés et expliqués, rejeu par les hooks de la branche principale vert ; mise à jour suivante : tout commité, arbre propre ;
  - première passe complète annoncée depuis la 0.11.1, pas depuis la 0.11.3 (même calcul d'empreinte) ; aucun `paths: ["**"]` à
    réécrire dans ces deux projets : cette réécriture n'a pas été vue en réel ;
  - petit document commité, passe suivante : contrôles non concernés repris, couverture comprise, dans les deux ;
  - installation à neuf, kit retiré : commitée et CI gardée, une fois retirés aussi les documents du kit qui citent ses contrats ;
  - non joué : l'e2e, et toute vraie CI de forge.
- **Limites vues pendant ces essais** :
  - étapes du projet perdues dans un job de CI du kit (`drwil_walk`), même résultat avec la vraie 0.11.3 : à traiter, D6 ;
  - fichier de CI supprimé par `drwil uninstall` avec le travail du projet : à traiter, D7 ;
  - un npm plus ancien que celui qui a écrit le verrou y change d'autres entrées : `init` refuse, à raison ; dans le cadre, le
    message nomme désormais cette cause et la marche à suivre.
- **D6 et D7 faits** (2026-12-27) : `packages/drwil/src/ci-zone-steps.ts` reconnaît les étapes du projet une à une ;
  `packages/drwil/src/manifest.ts` garde le fichier de CI du projet (`QUA-362`). Essai sur le vrai fichier de CI de `drwil_walk`
  (0.11.1, étape `setup-node` du kit retouchée) : les six étapes replacées avec leurs commentaires, dans le bon job, YAML valide,
  rejeu sans effet ; seul le réglage `cache: npm` ajouté à une étape du kit revient au gabarit, compté dans l'avertissement.
- **Rejeu de CI depuis la 0.11.3 refait** (2026-12-27, copie de marinade-poulet, Node 24, trace gardée) : première passe et passe
  avec les hooks de la branche principale vertes. Le journal du premier essai avait été écrasé.
- **Essais refaits avec D6 et D7** (2026-12-27, paquets 0.11.92 et 0.11.93, copies neuves) : mise à jour depuis la 0.11.3 et depuis
  la 0.11.1 commitées, première passe et passe avec les hooks de la branche principale vertes dans les deux, CI de l'un
  inchangée, les six étapes de l'autre replacées ; installation à neuf commitée. L'essai a montré un conseil faux (ajouter une condition
  que l'étape a déjà) : corrigé, message vérifié avec la 0.11.93.
- **Prochaine étape** : [Humain] attestations retombées, puis VERIFY.
