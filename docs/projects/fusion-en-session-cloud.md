# Projet : drwil programme et suit la fusion en session cloud

**Statut** : cadré le 2026-12-25 — critères et contrats validés le même jour, lots 1 à 4 faits.
**Risque** : HIGH
**Maturité** : prêt

<!-- scope
files:
  - packages/drwil/templates/common/base/.githooks/forge-rest.mjs
  - packages/drwil/templates/common/base/.githooks/merge-auto-forge.mjs
  - packages/drwil/templates/common/base/.githooks/merge-auto.mjs
  - packages/drwil/templates/common/base/.githooks/pr-watch.mjs
  - packages/drwil/templates/common/base/.githooks/pr-watch-main.mjs
  - packages/drwil/templates/common/base/.githooks/state-reopen.mjs
  - packages/drwil/templates/common/base/.githooks/close-branches.mjs
  - packages/drwil/templates/common/base/.githooks/release-gesture-forge.mjs
  - packages/drwil/templates/common/base/.githooks/create-release-version.mjs
  - packages/drwil/templates/common/base/.githooks/release-gesture-plan.mjs
  - packages/drwil/templates/common/base/docs/projects/kit-mechanics.md
  - .githooks/forge-rest.mjs
  - .githooks/merge-auto-forge.mjs
  - .githooks/merge-auto.mjs
  - .githooks/pr-watch.mjs
  - .githooks/pr-watch-main.mjs
  - .githooks/state-reopen.mjs
  - .githooks/close-branches.mjs
  - .githooks/release-gesture-forge.mjs
  - .githooks/create-release-version.mjs
  - .githooks/release-gesture-plan.mjs
  - .githooks/forge-rest.test.mjs
  - .githooks/merge-auto-forge.test.mjs
  - .githooks/merge-auto.test.mjs
  - .githooks/pr-watch.test.mjs
  - .githooks/state.test.mjs
  - .githooks/close-branches.test.mjs
  - .githooks/release-gesture-forge.test.mjs
  - .githooks/create-release.test.mjs
  - .githooks/release-gesture.test.mjs
  - .githooks/release-gesture-plan.test.mjs
  - .githooks/release-gesture-agreement.test.mjs
  - .drwil/ia-first.json
  - docs/projects/kit-mechanics.md
  - docs/contracts.md
  - docs/architecture.md
  - docs/projects/pending.md
  - docs/projects/journal.md
  - packages/drwil/CHANGELOG.md
-->

## 1. Besoin

Dans une session cloud de Claude Code, `gh` ne joint GitHub que par son API REST : GraphQL est refusé (HTTP 403), donc
presque toutes les commandes `gh pr`. Sur la PR #495 (2026-12-25), `merge-auto` a répondu « non exécuté : gh
injoignable ou non connecté » et `pr-watch` « suivi non exécuté ». Le demandeur a dû fusionner à la main, et l'agent
lire la CI par des appels `gh api` hors des outils du kit. Une file de chantiers ne peut donc pas s'enchaîner en cloud.

C'est un défaut du **livrable** : tout projet adoptant ouvert en session cloud le rencontre.

Constaté le 2026-12-25, dans une session cloud :

- Refusés (GraphQL) : `gh pr view`, `gh issue list --json`, `gh release view --json`.
- Acceptés : `gh run list --json`, et par `gh api` : la PR, les PR d'une branche, les contrôles et les statuts d'un
  commit, les issues ouvertes, la dernière release, la création d'une PR.
- Le message du refus cite, pour la fusion automatique, `PUT` ou `DELETE`
  `/repos/{owner}/{repo}/pulls/{n}/ccr/auto_merge`. Cette route est propre à l'environnement :
  l'API REST publique de GitHub ne sait pas programmer une fusion automatique.

Essai réel de cette route, sur la PR #496 (2026-12-25, avec l'accord du demandeur) :

- `PUT` avec `merge_method=merge`, la PR ouverte et sa CI en cours : réponse 200, `{"enabled":true,"merge_method":"merge"}`.
- La programmation se relit par REST : champ `auto_merge` de la PR, rempli au nom du compte du demandeur. La fusion est
  donc vérifiable comme aujourd'hui (`QUA-162`).
- La PR a fusionné seule, par un commit de fusion, une fois son dernier contrôle vert.
- Pendant l'attente, GitHub a annulé `kit-tests (macos-latest)`, faute de machine : la fusion est restée programmée et
  a abouti après la relance du job par REST (`actions/runs/{id}/rerun-failed-jobs`).
- Annulation, essayée sur la PR #497 : `DELETE` répond 200, `{"enabled":false}`, et `auto_merge` se relit vide. La
  même réponse revient quand rien n'est programmé : seule la relecture dit l'état, avant comme après (`QUA-116`).
- **Pas essayé** : `PUT` sur une PR déjà verte.

Essai réel de la release v0.11.3 (2026-12-25) : l'environnement **interdit** les deux gestes qui publient.

- `git push` d'un tag : refusé, HTTP 403 ; `.githooks/create-release.mjs` a retiré le tag local, rien n'était publié.
- Création d'une release par REST, même en brouillon : « Creating, editing, or deleting releases is not permitted for
  this session type » (HTTP 403).
- Marchent : lancer le workflow, lire les trois OS exigés, `--dry-run`. Le demandeur a publié depuis la page GitHub.

Les appels à remplacer, lus dans le gabarit :

| Geste | Où | Aujourd'hui |
|---|---|---|
| Programmer, mettre à jour, relire | `.githooks/merge-auto-forge.mjs` (`forgeClient`) | `gh pr view`, `gh pr update-branch`, `gh pr merge --auto` |
| Suivre la CI de la PR | `.githooks/merge-auto-forge.mjs` (`look`) | `gh pr view --json statusCheckRollup` |
| Suivre la branche principale | `.githooks/pr-watch-main.mjs` | `gh pr view`, `gh issue list` |
| Rouvrir un chantier | `.githooks/state-reopen.mjs` | `gh pr view`, `gh pr merge --disable-auto` |
| Reconnaître une branche fusionnée | `.githooks/close-branches.mjs` | `gh pr list --state merged` |
| Publier une release | `.githooks/release-gesture-forge.mjs`, `.githooks/create-release-version.mjs` | `gh pr create`, `merge`, `view`, `close`, `gh issue list`, `gh workflow run`, `gh release view`, `create` |

## Critères d'acceptation

(Validés par le demandeur le 2026-12-25.)

- GraphQL refusé et REST accepté : `merge-auto` programme la fusion de la PR de la branche courante, la relit sur la
  forge et ne la dit programmée qu'après l'avoir vue ; aucune garantie n'est perdue (état inconnu, PR en retard, PR
  d'une autre branche : refus) — `QUA-162`
- GraphQL refusé et aucune route pour programmer : `merge-auto` dit que la fusion n'est pas programmée et que l'humain
  fusionne à la main, au lieu de « gh injoignable » ; il ne fusionne jamais directement à la place — `QUA-162`
- GraphQL refusé : `pr-watch` rend le même verdict que par `gh pr view` (verte, rouge avec le contrôle en échec,
  fusionnée), tous les contrôles lus même au-delà d'une page ; une lecture partielle n'est jamais « verte » — `QUA-100`
- GraphQL refusé, la PR fusionnée : la CI de la branche principale est suivie et sa preuve écrite, l'issue d'alerte
  ouverte est vue — `QUA-251`
- GraphQL refusé : la réouverture annule la fusion programmée et relit l'annulation avant de toucher à la branche ;
  sinon elle est refusée — `QUA-116`
- GraphQL refusé : une branche dont la PR est fusionnée par squash est reconnue fusionnée — `QUA-058`
- GraphQL refusé : le geste de release va jusqu'à la release publiée, ou refuse avant toute publication en disant ce qui
  manque — `QUA-341`
- `gh` complet (poste de l'humain, CI) et GitLab : mêmes commandes et mêmes verdicts qu'aujourd'hui — `QUA-161`
- Essai réel en session cloud, sur une PR : fusion programmée par `merge-auto`, puis vue fusionnée par `pr-watch`
  [humain] — `QUA-357`

## Contrats modifiés

Aucune garantie n'est retirée : le repli REST s'ajoute.

- `QUA-100` — ancien critère : « l'état de la PR et ses contrôles lus par `gh pr view` » — raison : lus par REST (PR, contrôles et statuts du commit, toutes les pages) quand GraphQL est refusé, avec les mêmes garanties (validé par le demandeur le 2026-12-25)
- `QUA-116` — ancien critère : « état de la PR lu par `gh pr view`, fusion annulée par `gh pr merge --disable-auto` » — raison : état lu par REST et annulation par la route de l'environnement quand GraphQL est refusé, toujours relue, avec les mêmes garanties (validé par le demandeur le 2026-12-25)
- `QUA-161` — ancien critère : « enchaînement par `gh pr view`, `gh pr update-branch` et `gh pr merge --auto --merge` » — raison : mêmes étapes, dans le même ordre, par REST et par la route de l'environnement quand GraphQL est refusé, avec les mêmes garanties (validé par le demandeur le 2026-12-25)
- `QUA-162` — ancien critère : « programmation vérifiée par `gh pr view --json autoMergeRequest` » — raison : vérifiée par le champ `auto_merge` de REST quand GraphQL est refusé ; sans route pour programmer, le dire et laisser l'humain fusionner, avec les mêmes garanties (validé par le demandeur le 2026-12-25)
- `QUA-251` — ancien critère : « issue d'alerte lue par `gh issue list` » — raison : lue par REST quand GraphQL est refusé, avec les mêmes garanties (validé par le demandeur le 2026-12-25)
- `QUA-058` — ancien critère : « PR fusionnées lues par `gh pr list` » — raison : lues par REST quand GraphQL est refusé, avec les mêmes garanties (validé par le demandeur le 2026-12-25)
- `QUA-341` — ancien critère : « PR et release de GitHub lues et créées par `gh pr` et `gh release` » — raison : par REST quand GraphQL est refusé, ou refus avant toute publication, avec les mêmes garanties (validé par le demandeur le 2026-12-25)
- `.githooks/merge-auto-forge.mjs` — programmation, mise à jour et lecture de la PR, avec le repli REST (validé par le demandeur le 2026-12-25)
- `.githooks/merge-auto.mjs` — message quand la fusion ne peut pas être programmée (validé par le demandeur le 2026-12-25)
- `.githooks/pr-watch.mjs` — suivi de la PR par le repli REST (validé par le demandeur le 2026-12-25)
- `.githooks/pr-watch-main.mjs` — suivi de la branche principale et de l'issue d'alerte par le repli REST (validé par le demandeur le 2026-12-25)
- `.githooks/state-reopen.mjs` — lecture de la PR et annulation de la fusion par le repli REST (validé par le demandeur le 2026-12-25)
- `.githooks/close-branches.mjs` — PR fusionnées lues par le repli REST (validé par le demandeur le 2026-12-25)
- `.githooks/release-gesture-forge.mjs` — gestes de la release par le repli REST (validé par le demandeur le 2026-12-25)
- `.githooks/create-release-version.mjs` — création de la release par le repli REST (validé par le demandeur le 2026-12-25)
- `.githooks/state.test.mjs` — cas ajoutés : réouverture quand GraphQL est refusé, fusion annulée puis relue par REST, sinon refus (validé par le demandeur le 2026-12-26)
- `.githooks/create-release.test.mjs` — cas ajoutés : release quand GraphQL est refusé, refus avant toute publication avec le lien GitHub prérempli (validé par le demandeur le 2026-12-26)
- `.githooks/release-gesture-plan.mjs` — refus dès l'annonce, avant toute question, quand GraphQL est refusé en session cloud (validé par le demandeur le 2026-12-26)
- `.githooks/release-gesture.test.mjs` — cas de refus ajoutés, variable de session cloud retirée de l'environnement des tests, aucun cas retiré ni affaibli (validé par le demandeur le 2026-12-26)
- `.githooks/release-gesture-plan.test.mjs` — cas de refus ajoutés, variable de session cloud retirée de l'environnement des tests, aucun cas retiré ni affaibli (validé par le demandeur le 2026-12-26)
- `.githooks/release-gesture-agreement.test.mjs` — cas de refus ajoutés, variable de session cloud retirée de l'environnement des tests, aucun cas retiré ni affaibli (validé par le demandeur le 2026-12-26)

## 2. Hors périmètre

- GitLab (`glab`) : non concerné.
- Les candidates et leur verdict (`.githooks/recette-note.mjs`, `.githooks/release-verdict.mjs`,
  `.githooks/promote-release.mjs`, `.githooks/create-release.mjs`) : elles utilisent aussi `gh pr` et `gh release`, mais
  servent le mode équipe ; à reprendre si le besoin se présente.
- Le message d'une fusion perdue : `docs/projects/fusion-auto-perdue-signalee.md`, qui touche les mêmes fichiers ; les
  deux chantiers se font l'un après l'autre.

## 3. Contraintes

- Le repli ne sert qu'au refus reconnu de GraphQL. Une autre erreur (réseau, authentification, délai) reste « non
  exécuté », jamais un succès (`QUA-013`, un contrôle non exécuté n'est pas passé).
- Une seule traduction REST vers la forme de GitHub déjà utilisée (`mergeStateStatus`, `autoMergeRequest`,
  `statusCheckRollup`), comme `normalizeMr` pour GitLab : la suite des gestes reste un seul code.
- REST ne donne pas `statusCheckRollup` : il faut réunir les contrôles (`check-runs`) et les statuts (`status`) du
  commit de tête, page par page (`--paginate` peut s'arrêter sans le dire dans cet environnement).
- Fichiers à 200 lignes au plus (`QUA-001`) : `.githooks/merge-auto-forge.mjs` et `.githooks/pr-watch.mjs` y sont déjà,
  d'où un module à part, `.githooks/forge-rest.mjs` (à créer).
- On édite le gabarit, puis `npm run installer-depot` (`QUA-018`).

## 4. Décisions

- 2026-12-25 (demandeur) : cadrer ce besoin dans le livrable, sans coder, avec un repli sur REST pour la fusion
  automatique, le suivi de PR, la réouverture et la release.
- 2026-12-25 (demandeur) : P1, la route `ccr/auto_merge`, propre aux sessions cloud de Claude Code, est utilisée dans
  le kit seulement après un refus de GraphQL, et une fois l'essai réel du lot 1 réussi ; sinon, `merge-auto` se borne à
  dire que l'humain fusionne à la main.
- 2026-12-25 (demandeur) : P2, l'agent ne fusionne jamais directement quand la programmation est impossible : ce serait
  un autre geste que celui prévu par `QUA-163` (programmer sans autorisation).
- 2026-12-25 (demandeur) : P3, la release est traitée dans ce chantier, en dernier lot de code ; si l'environnement
  interdit de pousser un tag ou de créer une release, elle est refusée clairement avant toute publication (constaté le
  même jour : il l'interdit ; le lot 4 se réduit donc à ce refus, avec le lien GitHub prérempli à donner à l'humain).
- 2026-12-25 (demandeur) : P4, priorité P1, en 0.11.4, dont l'objectif est d'enchaîner les chantiers sans humain.
- 2026-12-25 (demandeur) : critères d'acceptation et contrats modifiés validés.
- 2026-12-26 (demandeur) : périmètre du lot 4 élargi. Le refus de la release est une précondition de l'annonce, dans
  `.githooks/release-gesture-plan.mjs`, donc avant toute question ; ses trois fichiers de tests entrent dans le
  périmètre, sans cas retiré ni affaibli.
- 2026-12-26 (réalisation) : l'accord prévoyait aussi un module neuf (release-by-hand). Il n'est pas créé : tout
  fichier livré nommé `release-*` doit figurer dans `packages/drwil/src/release-module.ts` (`QUA-340`), hors
  périmètre. La fonction commune, `releaseBarred`, est dans `.githooks/release-gesture-plan.mjs` ;
  `.githooks/create-release-version.mjs`, que ce fichier importe déjà et qui n'a plus la place (`QUA-001`), l'appelle
  avant le tag. Les deux modules s'importent donc l'un l'autre, par des fonctions seulement.

## 5. Points à trancher

Aucun.

## 6. Increments

- **Lot 1 — essai de la route de fusion** [humain], fait le 2026-12-25 (PR #496 et #497) : en session cloud, sur une PR d'essai accordée par le demandeur,
  programmer, relire, puis annuler la fusion par la route citée ; noter la méthode de fusion acceptée et les réponses.
  Critère de sortie : la route est retenue ou écartée sur ce
  constat (P1), critères et contrats repris puis validés.
- **Lot 2 — lecture par REST** [IA] : `.githooks/forge-rest.mjs` (à créer), suivi de la PR, de la branche principale et des
  branches fusionnées ; tests avec un `gh` simulé qui refuse GraphQL, en échec d'abord.
- **Lot 3 — programmation et annulation** [IA] : `merge-auto` et la réouverture, selon P1 et P2.
- **Lot 4 — release** [IA] : selon P3.
- **Lot 5 — essai réel** [humain] : une PR programmée puis vue fusionnée en session cloud ; attestation.

## 7. Reprise

- **Dernier état** (2026-12-26) : lots 2, 3 et 4 faits. GraphQL refusé, `pr-watch`, la branche principale, l'issue
  d'alerte et les branches fusionnées se lisent par REST ; `merge-auto` met à jour, programme et relit la PR ; la
  réouverture annule puis relit ; la release est refusée dès l'annonce, et avant le tag si `create-release` est lancé
  seul, avec les étapes de l'humain et la page GitHub préremplie. Écritures éprouvées par un `gh` simulé seulement :
  l'essai réel est le lot 5 (`QUA-357`, à attester).
- **À rejuger** : `QUA-348` (release réussie en réel) couvre `.githooks/release-gesture-plan.mjs`. Hors session cloud,
  le chemin de la release ne gagne qu'une lecture de variable d'environnement : mêmes appels à `gh`, dans le même
  ordre. En session cloud sur GitHub, une lecture de plus (`gh pr list`) à chaque annonce, et un arrêt si elle est refusée.
- **Lot 5 fait** (2026-12-26) : PR #503 programmée par `merge-auto`, vue fusionnée par `pr-watch`, `QUA-357` attesté.
- **Prochaine étape** : clôture.
- **Le module `.githooks/forge-rest.mjs`** :
  - `withRest(run)` enveloppe un lanceur de la forme de `spawnSync` : `gh` est toujours appelé d'abord, seul le refus
    reconnu (`graphqlRefused`, deux libellés) passe par REST. Lectures (`READS`) : `pr view`, `pr list --state merged`,
    `issue list`, dans la forme de `gh … --json` ; une option ou un champ non traduit est un échec qui le nomme.
  - Écritures (`WRITES`) : `pr update-branch <n>`, `pr merge <n> --auto --merge`, `pr merge <n> --disable-auto`, ces
    arguments exacts. Le résultat porte `rest: true`, et `refused` en cas d'échec : vrai pour un refus (403, 404, 405,
    409, 410, 422), faux pour réseau, authentification, quota ou panne. Toute autre écriture garde le refus de GraphQL.
  - `ghRun` de `.githooks/merge-auto-forge.mjs`, celui de la release, n'est **pas** branché : la release est refusée, jamais
    traduite. `merge-auto` a son propre lanceur, `ghOrRest`.
  - REST garde `auto_merge` rempli sur une PR **fusionnée** (PR #496 et #497) : lire `state` avant `autoMergeRequest`.
  - `gh pr merge <n> --merge --match-head-commit` de la release n'a volontairement pas de traduction : une fusion
    directe n'est permise qu'au geste de release, sur la réponse de l'humain.
  - Limite : par REST, une PR venue d'un fork ne se retrouve pas par sa branche, seulement par son numéro.
