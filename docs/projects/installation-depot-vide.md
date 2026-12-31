# Projet : installer drwil dans un dépôt vide sans commit refusé, et dire quand rien ne teste le code du projet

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
-->

(Un fichier du gabarit couvre sa copie installée. `packages/drwil/src/kit-install.ts` a 194 lignes et `.githooks/run-checks.mjs` 197, pour
un plafond de 200 : la première installation passe dans un module neuf, et le second ne reçoit qu'une condition.)

## 1. Besoin

Deux défauts touchent un projet neuf dès son premier quart d'heure. Le demandeur veut les corriger avant la 0.12.0 et le projet pilote.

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
  disent que rien ne teste son code et quoi faire, sans changer leur code de sortie ni leur verdict — contrat à créer
- Une passe de contrôles compte cet avertissement dans son résumé et l'écrit dans son détail, sans échouer, en CI non plus ; une liste
  de contrôles vide garde sa règle actuelle, échec en CI compris — contrat à créer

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

## 2. Hors périmètre

- La barrière de périmètre et son message, le contrôle de la branche principale, le réglage `scopeGate` : inchangés. Le conseil
  « `npx drwil init` » du message devient vrai.
- Un dépôt dont la branche en cours n'a pas de commit alors que d'autres branches en ont (`git checkout --orphan`) : comportement gardé.
- Dire, après la première installation, comment créer la branche principale : `init` ne le dit aujourd'hui qu'à la relance.
- Afficher l'avertissement dans `drwil verify --agent`, ou montrer tous les avertissements dans la sortie d'une passe (`QUA-126`).
- Les étapes de contrôle rejouées (`docs/projects/menage-des-etapes-et-de-l-index.md`), les attestations et le relecteur
  (`docs/projects/attestations-et-relecteur.md`), le regroupement des hooks (`docs/projects/hooks-livres-regroupes.md`).

## 3. Contraintes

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

## 7. Reprise

- **Dernier état** (2026-12-31) : cadré et reproduit, rien de codé.
- **Travail non commité** : aucun.
- **Prochaine étape** : [humain] lancer le chantier.
