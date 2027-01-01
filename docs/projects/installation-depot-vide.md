# Projet : installer drwil dans un dépôt vide, dire quand rien ne teste le code, et auditer les dépendances d'un projet

**Statut** : cadré le 2026-12-31 — les deux défauts sont reproduits ; rien de réalisé.
**Risque** : HIGH
**Maturité** : prêt
**Intention** : `docs/intentions/premier-commit-du-kit-sous-barriere-bloquante.md` et `docs/intentions/controle-du-kit-masque-l-alerte-sans-controle.md`

<!-- scope
files:
  - packages/drwil/src/kit-install.ts
  - packages/drwil/src/kit-install-first.ts
  - packages/drwil/src/install.ts
  - packages/drwil/src/index.ts
  - packages/drwil/src/config-write.ts
  - packages/drwil/src/own-checks.ts
  - packages/drwil/src/doctor-checks.ts
  - packages/drwil/src/doctor-texts.ts
  - packages/drwil/src/guarantees-verify.ts
  - packages/drwil/src/guarantees-texts.ts
  - packages/drwil/templates/common/base/.githooks/run-checks.mjs
  - packages/drwil/templates/common/base/.githooks/run-checks-texts.mjs
  - .githooks/run-checks.test.mjs
  - packages/drwil/templates/common/base/.githooks/check-dependencies.mjs
  - packages/drwil/templates/common/base/.githooks/check-dependencies-texts.mjs
  - .githooks/check-dependencies.test.mjs
  - outils/audit-dependances.mjs
  - outils/audit-dependances.test.mjs
  - packages/drwil/src/guarantees.ts
  - packages/drwil/src/guarantees-tools.ts
  - packages/drwil/src/guarantees-dependencies.ts
  - packages/drwil/src/essentials-hooks.ts
  - packages/drwil/test/audit-dependances-livre.test.mjs
  - packages/drwil/test/cadrage-complet.test.mjs
  - packages/drwil/templates/common/base/docs/contracts.md
  - packages/drwil/templates/common/base/docs/recipes/scope-a-new-project.md
  - packages/drwil/templates/common/base/docs/projects/kit-mechanics.md
  - docs/projects/kit-mechanics.md
  - packages/drwil/test/kit-installation.test.mjs
  - packages/drwil/test/depot-vide.test.mjs
  - packages/drwil/test/own-checks.test.mjs
  - packages/drwil/test/kit-consignes.test.mjs
  - packages/drwil/templates/common/base/docs/recipes/adopt-the-kit.md
  - INSTALL.md
  - packages/drwil/README.md
  - packages/drwil/CHANGELOG.md
  - docs/architecture.md
  - docs/contracts.md
  - .drwil/ia-first.json
  - outils/tester-tarball.mjs
  - packages/drwil/test/identite.gitconfig
  - packages/drwil/test/kit-commun.mjs
  - packages/drwil/test/config-write.test.mjs
  - packages/drwil/test/cycle.test.mjs
  - packages/drwil/test/existing-code.test.mjs
  - packages/drwil/test/protection.test.mjs
  - packages/drwil/src/doctor.ts
  - packages/drwil/src/kit-update-branch.ts
  - docs/projects/journal.md
  - docs/intentions/qua-018-gain-non-reporte.md
-->

(Un fichier du gabarit couvre sa copie installée. `packages/drwil/src/kit-install.ts` a 194 lignes et `.githooks/run-checks.mjs` 197, pour
un plafond de 200 : la première installation passe dans un module neuf, et le second ne reçoit qu'une condition.)

## 1. Besoin

Deux défauts touchent un projet neuf dès son premier quart d'heure, et une règle livrée y reste sans contrôle. Le demandeur veut les corriger
avant la 0.12.0 et le projet pilote.

### Défaut 1 : le premier commit est refusé

Reproduit le 2026-12-31 avec le paquet construit depuis la branche principale et avec le paquet public v0.11.4 :

```
$ git init && npx drwil init --tools claude --lang fr
Hooks activés (core.hooksPath = .githooks).
Gouvernance IA-first installée dans …
$ git add -A && git commit -m "Premier commit"
[ia-first] ✗ échec : périmètre de l'attente : 1 problème(s) (barrière bloquante)
      ✗ 247 fichier(s) hors fiches commité(s) en SCOPING : seule l'activité BUILD l'autorise (…) ; une mise à jour du
        kit se commite par « npx drwil init », qui coupe sa branche
[ia-first] ✗ échec : travail direct sur la branche principale (master) : passer par une branche et une pull/merge request (…)
```

| Départ | Résultat aujourd'hui |
|---|---|
| dossier vide sans dépôt git, avec ou sans README | bon : kit commité sur `workstream/kit-installation`, arbre propre |
| dépôt avec un README ou du code déjà commité | bon : même branche, coupée depuis la principale |
| `git init` sans commit, branche `master` ou `main` | **refusé** |
| `git init`, README non commité | **refusé** |
| dépôt distant vide, cloné | **refusé** |
| `git init`, `npm init -y`, `npm install -D` de drwil, puis `npx drwil init` | **refusé** |
| `git init`, `init` interactif dans un terminal | même état : rien de commité, hooks actifs |
| `git init`, sans identité git | même état, et `init` ne dit rien de l'identité |
| dossier sans dépôt git, sans identité | commit non fait, dit ; **refusé** ensuite, même l'identité réglée |

Suivre les conseils affichés ne débloque pas : sur une autre branche, la barrière de périmètre refuse encore ; relancer
`npx drwil init` ne commite rien.

**Cause.** `init` ne sait commiter que dans deux cas : il crée le dépôt lui-même (`setupGit`, dans `packages/drwil/src/kit-install.ts`,
teste l'absence de `.git`), ou le dépôt a déjà un commit (`cutBranch`, dans `packages/drwil/src/kit-update-branch.ts`, rend `null` sans
`HEAD`). Un dépôt sans commit tombe entre les deux : rien n'est commité, puis `setupGit` active les hooks, et la barrière bloquante
refuse à raison des fichiers hors fiche en SCOPING. Un commit initial qui échoue mène au même état.

### Défaut 2 : rien ne dit que rien ne teste le code

Reproduit le même jour, sur un projet Node avec du code, sans test, installé avec `--ci github` :

```
$ node .githooks/run-checks.mjs          → contrôles exécutés : OK (0 avertissement(s)…)
$ CI=true node .githooks/run-checks.mjs  → contrôles exécutés : OK (0 avertissement(s)…), code 0
$ npx drwil verify                       → 7 PASS, 4 MANUAL, 0 ERROR — GOVERNANCE: MANUAL REVIEW REQUIRED
$ npx drwil doctor                       → Installation saine.
```

En retirant `taille-kit` des contrôles déclarés, l'alerte revient : « non exécuté : contrôles du projet (lint, tests…) (aucun déclaré…) ».

**Cause.** `withKitSize` (`packages/drwil/src/config-write.ts`) déclare le contrôle du kit `taille-kit` dans `checks`, et
`.githooks/run-checks.mjs` n'alerte que si `checks` est vide. `drwil doctor` et `drwil verify` n'ont aucune alerte de ce genre.

**Ce que disent déjà les garanties obligatoires.** `init` affiche une ligne générale qui renvoie à `npx drwil guarantees`. Avant cette
commande, `verify` ne juge ni couverture ni test de bout en bout. Après elle, il dit « pas encore applicable » sans code, et échoue avec
du code sans couverture ni test. Le trou est donc entre l'installation et `drwil guarantees` : l'avertissement ne vit que là.

### Manque : la règle des dépendances vulnérables n'a pas de contrôle chez un projet

Relevé le 2026-12-31 : `SEC-006` (pas de dépendance vulnérable connue) est livré à tout projet avec un champ « Manuel » qui lui dit de déclarer
un audit lui-même ; ni `init`, ni `drwil guarantees`, ni la recette de cadrage n'en posent. Ce dépôt, lui, joue
outils/audit-dependances.mjs, qui n'est pas livré.

## Critères d'acceptation

- Dans un dépôt git sans aucun commit (branche `master` ou `main`, dossier vide, avec un README, ou clone d'un dépôt distant vide),
  `drwil init` commite le kit sur `workstream/kit-installation` et laisse un arbre propre ; rien n'est commité sur la branche
  principale — `QUA-206`
- Sans identité git, ou avec du code pas encore commité dans un dépôt sans commit, `init` refuse avant d'écrire et donne la commande à
  lancer ; une fois celle-ci faite, relancer `init` aboutit — `QUA-206`
- Un dépôt déjà bloqué par une version précédente (kit installé, aucun commit, hooks actifs) se débloque en relançant `npx drwil init` :
  les fichiers du kit sont commités sous les hooks, les autres restent dans l'arbre et sont nommés — `QUA-206`
- Un commit ou un envoi direct sur la branche principale reste refusé, premier commit compris — `QUA-017`
- Tant qu'un projet n'a aucun contrôle à lui et que les garanties ne sont pas encore imposées, `init`, `drwil doctor` et `drwil verify`
  disent que rien ne teste son code et quoi faire, sans changer leur code de sortie ni leur verdict — `QUA-387`
- Une passe de contrôles compte cet avertissement dans son résumé et l'écrit dans son détail, sans échouer, en CI non plus ; une liste
  de contrôles vide garde sa règle actuelle, échec en CI compris — `QUA-388`
- Un projet Node ou Python reçoit un audit de ses dépendances quand `drwil guarantees` pose ses contrôles : une faille grave ou critique
  bloque, une faille moyenne ou faible est affichée ; `SEC-006` y cite alors ce contrôle au lieu de son champ « Manuel » — `QUA-389`
- Un audit qui ne peut pas tourner (outil absent, verrou absent, registre injoignable, sortie illisible) est dit « non exécuté », jamais
  réussi : il refuse en CI, et n'empêche pas un commit hors ligne — `QUA-013`
- Un projet déjà installé, ou d'une autre pile, reçoit une proposition de `drwil doctor`, jamais un contrôle ajouté en silence ; un audit déjà
  déclaré par le projet n'est ni doublé ni remplacé — `QUA-390`
- La recette de cadrage d'un projet neuf prévoit cet audit dans la première fiche et conseille les alertes Dependabot, qui voient une faille
  découverte après coup — `QUA-377`

## Contrats modifiés

- `QUA-206` — ancien critère : « Sur un dossier sans dépôt git, `drwil init` crée le dépôt sur la branche d'installation […] et y commite
  le kit » et « Sur un dépôt neuf sans identité git, `init` le dit et ne casse pas : le commit reste à faire à la main » — raison : un
  dépôt git sans aucun commit est traité comme un dossier neuf (correction demandée le 2026-12-31) ; ce commit à la main est refusé par
  la barrière, donc `init` refuse avant d'écrire, comme il le fait déjà dans un dépôt qui a des commits
  (validé par le demandeur le 2026-12-31)
- `.githooks/run-checks.mjs` — un avertissement ajouté quand les seuls contrôles déclarés sont ceux du kit ; aucun échec retiré
  (validé par le demandeur le 2026-12-31)
- `.githooks/run-checks-texts.mjs` — le texte de cet avertissement, en français et en anglais (validé par le demandeur le 2026-12-31)
- `.drwil/ia-first.json` — un contrôle par contrat créé ; aucun retiré ni réduit (validé par le demandeur le 2026-12-31)
- `.githooks/check-dependencies.mjs` (à créer) — l'audit livré, repris de outils/audit-dependances.mjs et étendu à Python (validé par le
  demandeur le 2026-12-31)
- `.githooks/check-dependencies.test.mjs` (à créer) — ses tests (validé par le demandeur le 2026-12-31)
- `QUA-377` — ancien critère : les questions du cadrage ne citent pas l'audit des dépendances — raison : la première fiche le prévoit ; aucune
  question retirée (validé par le demandeur le 2026-12-31)
- `outils/tester-tarball.mjs` — donne une identité git à l'`init` qu'il joue : la CI n'en a pas, et `init` refuse désormais sans elle ;
  aucune vérification retirée (validé par la preuve et le relecteur le 2026-12-31)
- `QUA-206` — ancien critère : la branche d'installation n'est coupée que de la branche principale trouvée (`origin/HEAD`, `master`,
  `main`) — raison : sous un autre nom, le kit restait non commité et tout commit était refusé ; elle part alors de la branche en
  cours, qui ne bouge pas ; aucun refus retiré (validé par la preuve et le relecteur le 2026-12-31)
- `SEC-006` — ancien critère : l'audit est l'outil propre à ce dépôt, et un audit non exécuté refuse toujours — raison : un seul outil,
  celui livré aux projets ; même seuil, même refus à l'envoi et en CI ; au commit, seul un registre injoignable (travail hors ligne)
  avertit au lieu de refuser ; outil ou verrou absent refuse toujours (validé par le demandeur le 2027-01-01)
- `QUA-013` — ancien critère : sa preuve ne couvre pas l'audit des dépendances — raison : les tests de l'audit « non exécuté » s'ajoutent à
  ceux du contrat ; aucune règle ni aucun test retiré (validé par la preuve et le relecteur le 2027-01-01)
- `audit-dependances` — le contrôle joue `.githooks/check-dependencies.mjs` au lieu de l'outil du dépôt, et ses chemins suivent ce
  fichier ; manifestes et verrou toujours couverts (validé par le demandeur le 2027-01-01)
- `outils/audit-dependances.mjs` (si présent) — retiré : ce dépôt joue l'outil livré, `.githooks/check-dependencies.mjs`, même seuil et
  même lecture de `npm audit` (validé par le demandeur le 2027-01-01)
- `outils/audit-dependances.test.mjs` (si présent) — retiré avec l'outil : ses cinq cas sont repris dans
  `.githooks/check-dependencies.test.mjs` (validé par le demandeur le 2027-01-01)

## 2. Hors périmètre

- La barrière de périmètre et son message, le contrôle de la branche principale, le réglage `scopeGate` : inchangés. Le conseil
  « `npx drwil init` » du message devient vrai.
- Un dépôt dont la branche en cours n'a pas de commit alors que d'autres branches en ont (`git checkout --orphan`) : comportement gardé.
- Dire, après la première installation, comment créer la branche principale : `init` ne le dit aujourd'hui qu'à la relance.
- Afficher l'avertissement dans `drwil verify --agent`, ou montrer tous les avertissements dans la sortie d'une passe (`QUA-126`).
- Les étapes de contrôle rejouées (`docs/projects/menage-des-etapes-et-de-l-index.md`), les attestations et le relecteur
  (`docs/projects/journal.md`), le regroupement des hooks (`docs/projects/hooks-livres-regroupes.md`).

## 3. Contraintes

- L'audit ajoute une commande dans `.githooks/` : le chantier `docs/projects/hooks-livres-regroupes.md`, qui suit, en tient compte (moins de 30
  fichiers) ; elle peut passer par le fichier commun.
- L'audit a besoin du réseau et, en Python, de `pip-audit` dans la CI du projet : la recette le dit.
- Aucun hook désactivé ni sauté. Dans un dépôt sans commit et jamais équipé, l'ordre est celui d'un dossier neuf aujourd'hui : branche
  d'installation, commit, puis activation des hooks. Si les hooks drwil sont déjà actifs, le commit passe par eux, avec le trailer
  `Drwil-Kit-Update` que la barrière vérifie par le manifeste (`QUA-238`). Essayé à la main dans un dépôt jetable : kit seul accepté,
  README ajouté au même commit refusé. D'où les autres fichiers laissés dans l'arbre.
- « Sans aucun commit » veut dire : `HEAD` sans commit et aucune branche, locale ou distante.
- Le code du projet n'entre jamais dans le commit du kit : une pile détectée et non commitée fait refuser. Une fois ce code commité, le
  chemin existant le rattache (`QUA-110`), essai à l'appui.
- Le refus sans identité touche les tests qui installent dans un dossier neuf : leur donner une identité, jamais assouplir le refus.
- `--no-git` ne change pas.
- La liste des contrôles du kit n'a qu'une source dans le paquet. Le hook, qui ne peut pas la lire, garde sa copie ; un test les compare.
  La couverture et l'e2e posés par `drwil guarantees` comptent comme contrôles du projet.
- `.githooks/run-checks.mjs` et ses textes sont aussi dans le bloc `scope` du ménage des étapes : les deux chantiers se suivent, jamais
  en parallèle.

## 4. Décisions

- 2026-12-31, demandeur : une petite fiche sur les deux défauts d'installation, à corriger avant la 0.12.0 et le projet pilote.
- 2026-12-31, demandeur : « oui, ajoute l'audit des dépendances » avant la 0.12.0. Choix de cadrage : `npm audit` et `pip-audit` d'abord, les
  autres piles par une proposition ; même seuil que ce dépôt (grave et critique) ; joué au commit quand le manifeste ou le verrou change,
  toujours à l'envoi et en CI. Ce dépôt passe à l'outil livré, pour ne pas garder deux versions.
- Choix de cadrage, acceptés par le demandeur le 2026-12-31 (« Oui, les deux ») :
  - l'avertissement ne bloque nulle part, même en CI : le bloquer ferait échouer tout projet neuf dès sa première pull request ;
  - il s'affiche à la fin d'`init`, dans `doctor` (point `⚠`) et dans `verify` (ligne d'information), et se tait dès que
    `guarantees.enforced` est vrai, car les garanties prennent le relais ;
  - `init` refuse sans identité git, au lieu d'installer puis de laisser un commit impossible.
- Écarté : passer la barrière en avertissement jusqu'au premier chantier (affaiblissement) ; documenter seulement le contournement (le
  premier geste resterait un refus).

## 5. Points à trancher

Aucun point ouvert pour réaliser.

## 6. Increments

- **Lot 1 — le dépôt sans commit** [IA] : un test en échec d'abord pour chaque ligne « refusé » du tableau, plus le dépôt déjà bloqué,
  un gestionnaire de hooks tiers et la branche orpheline inchangée ; puis le code, la recette d'adoption, `INSTALL.md` et le README du
  paquet. Critère de sortie : le paquet de la branche, installé dans des dépôts jetables réels (`git init` vide, avec README, clone d'un
  dépôt distant vide, sans identité, parcours npm du README), laisse un arbre propre sur `workstream/kit-installation` ; un premier
  chantier y démarre et commite ; un commit sur `main` y est refusé ; le dépôt bloqué par la v0.11.4 se débloque en relançant `init`.
- **Lot 2 — l'avertissement** [IA] : tests en échec d'abord (aucun contrôle à lui, avec et sans code ; un contrôle à lui ; garanties
  imposées ; liste vide ; CI ; français et anglais), puis le code. Critère de sortie : dans le projet jetable de la section 1, `init`,
  `doctor` et `verify` affichent l'avertissement, les codes de sortie sont ceux d'avant, et il disparaît une fois un test déclaré ; mise à
  jour rejouée sur une copie d'adoptant (`outils/recette-adoptant.mjs`).
- **Lot 3 — l'audit des dépendances** [IA] : tests en échec d'abord, sorties enregistrées de `npm audit` et de `pip-audit` (faille critique,
  moyenne, aucune ; registre injoignable, outil absent, verrou absent ; français et anglais), pose par `drwil guarantees`, projet déjà
  installé, audit déjà déclaré ; puis le code. Critère de sortie : dans un projet Node jetable avec une dépendance réellement vulnérable, le
  commit qui l'ajoute est refusé avec son nom, et accepté une fois la version corrigée ; un projet Python l'est si `pip-audit` s'installe
  ici, sinon c'est dit « non essayé en réel ».

## 7. Reprise

- **Dernier état** (2027-01-01) : lots 1 et 2 faits ; lot 3 réalisé, commité et relu, pas encore passé (`lot next`).
  - Lot 1 : `packages/drwil/src/kit-install-first.ts` fait le premier commit d'un dépôt (`QUA-206`). Critère de sortie joué avec le
    paquet de la branche et le paquet public v0.11.4.
  - Lot 2 : `packages/drwil/src/own-checks.ts` porte la liste des contrôles du kit et l'avertissement d'`init`, `doctor` et `verify`
    (`QUA-387`) ; `.githooks/run-checks.mjs` le compte et l'écrit dans son détail (`QUA-388`). Critère de sortie joué avec le paquet de
    la branche, projet Node neuf avec du code : averti partout, codes 0 (`init`, `doctor`, passe, passe en CI) et 1 (`verify`, MANUAL,
    comme avant) ; muet une fois `npm test` déclaré, ou les garanties imposées. Copie de drwil_walk : mise à jour commitée, arbre
    propre, muette.
  - Limite liée du lot 1, reproduite puis corrigée : code déjà commité sur une branche d'un autre nom (`trunk`), sans `origin/HEAD` :
    le kit part de la branche en cours (`packages/drwil/src/kit-update-branch.ts`, `startingBranch`) ; un arbre sale y est désormais
    refusé, comme sur `main` : le test de `packages/drwil/test/existing-code.test.mjs` commite donc ses fichiers avant `init`.
  - Lot 3 : `.githooks/check-dependencies.mjs` est l'audit livré (`QUA-389`, `QUA-013`), `packages/drwil/src/guarantees-dependencies.ts`
    le pose, le fait citer par `SEC-006` et le propose dans `doctor` (`QUA-390`) ; ce dépôt le joue, l'ancien outil est retiré. Critère
    de sortie joué avec le paquet de la branche et les registres réels : minimist 0.0.8 (critique) refusé au commit et en CI avec son nom,
    1.2.8 accepté ; pip-audit absent, présent, jinja2 2.10 refusé, 3.1.6 accepté ; projet en v0.11.4 mis à jour : rien d'ajouté,
    `doctor` propose.
  - Lot 3, correction du 2027-01-01 (désaccord du relecteur) : tout audit non exécuté passait au commit ; seul un registre injoignable
    y passe désormais, avec un avertissement. Rejoué en réel avec l'outil du dépôt, réseau coupé (`unshare -rn`), codes de sortie :
    au commit, npm et pip-audit (fichiers requirements, pyproject et pylock) hors ligne 0, averti ; les mêmes en CI 1 ;
    au commit, npm absent, verrou absent (en ligne et hors ligne), pip-audit absent, dossier absent, requirements illisible, 403 d'un
    mandataire (npm et pip-audit) 1 ; ce dépôt, au commit et en CI, 0. Trouvé en passant et corrigé : npm réglé `offline=true` rendait
    « aucune faille » sans rien demander, l'audit force donc l'appel. Les messages passent dans un fichier à part,
    `.githooks/check-dependencies-texts.mjs`, ajouté au bloc `scope` : l'outil dépassait 200 lignes.
- **Relecture avant clôture** : trois passes, deux constats `MINOR` corrigés : le mot « audit » dans une commande de test passait pour un
  audit des dépendances ; `npm audit;` enchaîné n'était pas reconnu. En essai réel, un reste de npm dans le dossier temporaire,
  signalé à chaque passe, corrigé. Troisième passe : rien.
- **Limites restantes** :
  - la mise à jour d'un projet équipé dont la branche principale porte un autre nom, sans `origin/HEAD`, reste dans l'arbre, non
    commitée : reproduite, non corrigée. `QUA-237` et un de ses tests l'écrivent ainsi : dans un clone qui ne voit qu'une branche de
    travail, rien ne dit que la branche en cours est la principale, et la mise à jour partirait du travail en cours.
    `git remote set-head origin -a` la règle quand il y a un distant ;
  - la gravité d'une faille Python n'a pas pu être lue en réel : `api.osv.dev` est bloqué ici. Essayé : elle est alors comptée comme
    grave. Une faille Python moyenne n'est prouvée que par des sorties enregistrées ;
  - au commit, un registre mal réglé (nom inconnu, port fermé) ne se distingue pas d'un réseau coupé : il avertit ; l'envoi et la CI
    refusent. Une connexion coupée en route, dans le doute, refuse. Hors ligne, pip-audit peut aussi répondre depuis son cache récent ;
  - les commandes d'audit proposées aux autres piles ne sont pas jouées ;
  - le refus du travail direct sur la branche principale ne connaît que `main` et `master` (`QUA-017`) ;
  - un contrôle du projet qui ne teste rien (un lint seul) fait taire l'avertissement.
- **À faire avant la clôture** :
  - le demandeur a dit oui le 2027-01-01 au remplacement de l'ancien outil d'audit ; reste son accord au texte exact des puces, par le
    sondage `drwil-accept` ;
  - le relecteur `drwil-reviewer` n'a encore jugé aucune puce « validé par la preuve et le relecteur », ni les tests modifiés ;
  - la puce de `.githooks/check-dependencies.mjs`, acceptée au lancement, a perdu les accents graves autour du chemin de l'ancien
    outil, que le contrôle de la documentation refuse une fois le fichier retiré ; aucun mot changé.
- **Travail non commité** : aucun.
- **Prochaine étape** : le sondage d'acceptation et le relecteur, puis `node .githooks/state.mjs lot next`, vérifier et clore.
