# Projet : moins de 30 fichiers livrés dans `.githooks/`, au lieu de 147

**Statut** : cadré le 2026-12-31, sur essai.
**Risque** : HIGH
**Maturité** : prêt
**Intention** : `docs/intentions/menage-du-kit.md` (pistes 1 et 2)

<!-- scope
files:
  - outils/assembler-hooks.mjs
  - outils/assembler-hooks-lecture.mjs
  - outils/assembler-hooks.test.mjs
  - outils/verifier-hooks-assembles.mjs
  - outils/verifier-hooks-assembles.test.mjs
  - outils/installer-depot.mjs
  - outils/installer-depot.test.mjs
  - outils/tester-tarball.mjs
  - outils/tester-tarball.test.mjs
  - outils/miroirs.json
  - packages/drwil/package.json
  - packages/drwil/src/hook-files.ts
  - packages/drwil/src/kit-install.ts
  - packages/drwil/src/essentials-hooks.ts
  - packages/drwil/templates/common/base/.githooks/commit-msg
  - .githooks/commit-msg
  - packages/drwil/test/kit.test.mjs
  - packages/drwil/src/render.ts
  - packages/drwil/src/render-hooks.ts
  - packages/drwil/src/index.ts
  - packages/drwil/src/preview.ts
  - packages/drwil/src/manifest.ts
  - packages/drwil/src/drift.ts
  - packages/drwil/src/release-module.ts
  - packages/drwil/src/verify-project.ts
  - packages/drwil/src/cli-contracts.ts
  - packages/drwil/src/criteria.ts
  - packages/drwil/src/existing-code.ts
  - packages/drwil/src/doctor-checks.ts
  - packages/drwil/src/doctor-upgrade.ts
  - packages/drwil/src/doctor-texts.ts
  - packages/drwil/src/kit-update-package.ts
  - packages/drwil/src/guarantees-e2e-tools.ts
  - packages/drwil/src/guarantees-dependencies.ts
  - packages/drwil/src/verify-texts.ts
  - packages/drwil/templates/common/base/.githooks/check-dependencies.mjs
  - .githooks/check-dependencies.test.mjs
  - packages/drwil/templates/common/ci/github/.github/workflows/ia-first.yml
  - packages/drwil/templates/common/ci/gitlab/.gitlab-ci.yml
  - packages/drwil/templates/common/base/.githooks/assembled.mjs
  - .githooks/assembled.test.mjs
  - packages/drwil/templates/common/base/.githooks/scope-gate.mjs
  - packages/drwil/templates/common/base/.githooks/scope-gate-merge.mjs
  - packages/drwil/templates/common/base/.githooks/weakening-branch.mjs
  - packages/drwil/templates/common/base/.githooks/base-overlay.mjs
  - packages/drwil/templates/common/base/.githooks/fingerprints.mjs
  - packages/drwil/templates/common/base/.githooks/check-kit-size.mjs
  - packages/drwil/templates/common/base/.githooks/check-docs.mjs
  - packages/drwil/templates/common/base/.githooks/check-docs-paths.mjs
  - packages/drwil/templates/common/base/.githooks/format-staged.mjs
  - .githooks/release-attestations.test.mjs
  - .githooks/scope-gate.test.mjs
  - .githooks/weakening-branch.test.mjs
  - .githooks/run-checks-shards.test.mjs
  - .githooks/engine.test.mjs
  - .githooks/check-kit-size.test.mjs
  - .githooks/check-docs.test.mjs
  - .githooks/format-staged.test.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/governance.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/accept-poll.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/attest-batch.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/detour-poll.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/id-glossary.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/limit-poll.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/move-poll.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/prompt-hook.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/queue-poll.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/release-poll.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/reply-glossary.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/scope-reminder.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/start-all.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/verdict-poll.mjs
  - packages/drwil/templates/common/base/docs/contracts.md
  - packages/drwil/templates/common/base/docs/projects/kit-mechanics.md
  - packages/drwil/templates/common/base/docs/recipes/create-a-release.md
  - packages/drwil/templates/common/base/docs/recipes/refactor-without-breaking.md
  - packages/drwil/templates/common/base/docs/ia-first/4-checks-in-git.md
  - packages/drwil/templates/common/base/docs/ia-first/5-proving-the-work.md
  - packages/drwil/templates/common/base/docs/ia-first/7-governance-state.md
  - packages/drwil/templates/common/base/docs/ia-first/7-scope-barrier.md
  - packages/drwil/templates/common/base/docs/ia-first/7-scoping-reminder.md
  - packages/drwil/templates/common/base/docs/ia-first/8-conduct-rules.md
  - packages/drwil/src/install.ts
  - packages/drwil/src/doctor-test-names.ts
  - packages/drwil/README.md
  - packages/drwil/test/hooks-a-jour.mjs
  - packages/drwil/test/hooks-livres.test.mjs
  - packages/drwil/test/hooks-mise-a-jour.test.mjs
  - packages/drwil/test/hooks-lancements.test.mjs
  - packages/drwil/test/attest-guidance.test.mjs
  - packages/drwil/test/ci-shards.test.mjs
  - packages/drwil/test/config-write.test.mjs
  - packages/drwil/test/coverage-merge.test.mjs
  - packages/drwil/test/coverage-vitest.test.mjs
  - packages/drwil/test/cursor-acp.test.mjs
  - packages/drwil/test/doctor-fix.test.mjs
  - packages/drwil/test/existing-code.test.mjs
  - packages/drwil/test/guarantees.test.mjs
  - packages/drwil/test/migration.test.mjs
  - packages/drwil/test/own-checks.test.mjs
  - packages/drwil/test/portable-attest.test.mjs
  - packages/drwil/test/portable-polls.test.mjs
  - packages/drwil/test/protection.test.mjs
  - packages/drwil/test/serve.test.mjs
  - packages/drwil/test/uninstall-ci.test.mjs
  - outils/recette-adoptant.test.mjs
  - packages/drwil/test/hooks-assembles.test.mjs
  - packages/drwil/test/kit-*.test.mjs
  - packages/drwil/test/kit-commun.mjs
  - packages/drwil/test/commit-msg-retire.test.mjs
  - packages/drwil/test/audit-dependances-livre.test.mjs
  - packages/drwil/test/verify-une-passe.test.mjs
  - packages/drwil/test/cadrage-complet.test.mjs
  - packages/drwil/test/claude-hooks.test.mjs
  - packages/drwil/test/cycle.test.mjs
  - packages/drwil/test/doctor-checks.test.mjs
  - packages/drwil/test/format-avant-commit.test.mjs
  - packages/drwil/test/mise-a-jour-empreinte.test.mjs
  - packages/drwil/test/montee-de-version.test.mjs
  - packages/drwil/test/release-installation.test.mjs
  - .drwil/ia-first.json
  - docs/projects/kit-mechanics.md
  - docs/recipes/create-a-release.md
  - docs/contracts.md
  - docs/architecture.md
  - docs/features.md
  - docs/intentions/menage-du-kit.md
  - docs/projects/pending.md
  - docs/projects/journal.md
  - packages/drwil/CHANGELOG.md
-->

(Un fichier du gabarit couvre sa copie installée.)

## 1. Besoin

Un projet neuf reçoit 257 fichiers, dont 147 dans `.githooks/` (132 en 0.11.4). Ce sont les morceaux de l'outil, pas des fichiers
utiles au développeur. Le demandeur veut une application propre avant le pilote, sans rien perdre. Les sources restent découpées et
testées dans ce dépôt.

**Forme retenue** : un fichier commun, `.githooks/drwil.mjs` (à créer), où chaque source est une section en clair (même texte, mêmes
commentaires, son nom en titre), et un lanceur de quelques lignes par commande. Restent entiers : `.githooks/base-checks.mjs`, que la
CI extrait seul de la branche principale, et `.githooks/check-code-rules.mjs`, où le projet écrit ses règles. Les hooks git restent des
fichiers. Essayé de bout en bout.

## Critères d'acceptation

- Un projet neuf reçoit moins de 30 fichiers dans `.githooks/`, en clair, et chacun dit en tête ce qu'il contient ; un fichier de trop
  est refusé dans ce dépôt — `QUA-398`
- Chaque commande citée par les consignes, les réglages, la CI livrée et la configuration garde son nom, son code de sortie et sa sortie
  — `QUA-399`
- Le code reste découpé et testé dans ce dépôt ; un fichier livré qui ne correspond pas à ses sources est refusé, et les tests des
  sources passent aussi sur le fichier commun — `QUA-400`
- Une mise à jour depuis le paquet public 0.11.4 retire les anciens fichiers du kit et aucun fichier du projet ; un ancien fichier
  modifié par le projet est gardé, et `init` puis `drwil doctor` disent qu'il ne sert plus — `QUA-401`
- Un module du kit qu'un contrôle, un script ou un hook du projet appelle par son nom marche encore après la mise à jour —
  `QUA-402`
- La PR de mise à jour passe la CI, hooks de l'ancienne version rejoués compris ; annuler son commit par git rend le projet d'avant,
  contrôles verts — `QUA-403`
- Après la mise à jour, un commit hors fiche, une règle affaiblie ou un fichier commun modifié est refusé au rejeu comme avant —
  `QUA-404`

- Une installation neuve ne livre plus .githooks/commit-msg et ne règle plus `advice.ignoredHook` ; une mise à jour retire ce fichier s'il
  n'a jamais été modifié, sinon elle le laisse et le dit ; aucune doc livrée ne le cite — `QUA-397`


## Contrats modifiés

- `QUA-157` — ancien critère : « compare chaque fichier installé à son plafond, en lignes : 200 pour le code et les hooks » — raison :
  le fichier commun fait environ 17 000 lignes ; il est exempté chez le projet, ses sources gardent le plafond ici
  (validé par le demandeur le 2026-12-31)
- `QUA-340` — ancien critère : « pose le module de release dans `.githooks/` […], l'inscrit au manifeste » — raison : ses commandes ont un
  lanceur, le reste est dans le fichier commun ; une version du projet reste intacte et n'est jamais mêlée
  (validé par le demandeur le 2026-12-31)
- `QUA-270` — ancien critère : « moteur de `run-checks` (quatre fichiers) identique à celui de ce dépôt » — raison : identique à
  l'assemblage des sources de ce dépôt ; `.githooks/base-checks.mjs` reste identique à l'octet (validé par le demandeur le 2026-12-31)
- `QUA-044` — ancien critère : « tout point d'entrée livré […] compare les chemins réels des deux côtés » dans son propre texte — raison :
  la même comparaison est faite une fois, dans le fichier commun, pour tous les lanceurs, lien symbolique compris
  (validé par le demandeur le 2026-12-31)
- `QUA-141` — ancien critère : l'empreinte prend les fichiers du moteur et le repère est lu dans `.githooks/fingerprints.mjs` — raison :
  elle prend les sections du moteur dans le fichier commun ; une mise à jour qui ne les change pas ne fait rien rejouer
  (validé par le demandeur le 2026-12-31)
- `QUA-026` — ancien critère : « `FINGERPRINT_SCHEME` de `.githooks/fingerprints.mjs` » — raison : lu dans le fichier ou dans sa section
  (validé par le demandeur le 2026-12-31)
- `QUA-238` — ancien critère : le garde d'avant la mise à jour est lu dans `.githooks/scope-gate-kit.mjs` de HEAD — raison : lu dans ce
  fichier ou dans sa section (validé par le demandeur le 2026-12-31)
- `.githooks/scope-gate.mjs` — un commit est jugé si son parent avait la barrière, en fichier ou en section ; sans ce changement, la
  barrière se tairait au rejeu (validé par le demandeur le 2026-12-31)
- `.githooks/weakening-branch.mjs` — les règles de la base se lisent dans leur fichier ou dans le fichier commun ; sans ce changement,
  « non exécuté » (validé par le demandeur le 2026-12-31)
- `.githooks/base-overlay.mjs` — le moteur de la base se charge dans les deux formes (validé par le demandeur le 2026-12-31)
- `.githooks/fingerprints.mjs` — empreinte du moteur calculée sur ses sections quand il est assemblé (validé par le demandeur le 2026-12-31)
- `.githooks/check-kit-size.mjs` — le fichier commun n'est pas mesuré chez le projet (validé par le demandeur le 2026-12-31)
- `.githooks/check-docs.mjs` — un hook cité par son chemin et présent en section n'est pas « introuvable »
  (validé par le demandeur le 2026-12-31)
- `.githooks/check-docs-paths.mjs` — la liste des sections, lue dans le fichier commun (validé par le demandeur le 2026-12-31)
- `.githooks/format-staged.mjs` — le lancement direct suit la règle commune des chemins réels, au lieu de la fin du nom
  (validé par le demandeur le 2026-12-31)
- `.githooks/scope-gate.test.mjs` — cas ajoutés pour les deux formes, aucun retiré (validé par le demandeur le 2026-12-31)
- `.githooks/weakening-branch.test.mjs` — cas ajoutés, aucun retiré (validé par le demandeur le 2026-12-31)
- `.githooks/run-checks-shards.test.mjs` — cas ajouté, aucun retiré (validé par le demandeur le 2026-12-31)
- `.githooks/engine.test.mjs` — cas ajouté sur l'empreinte, aucun retiré (validé par le demandeur le 2026-12-31)
- `.githooks/check-kit-size.test.mjs` — cas ajouté, aucun retiré (validé par le demandeur le 2026-12-31)
- `.githooks/check-docs.test.mjs` — cas ajouté, aucun retiré (validé par le demandeur le 2026-12-31)
- `.githooks/format-staged.test.mjs` — cas ajouté, aucun retiré (validé par le demandeur le 2026-12-31)
- `.claude/hooks/governance.mjs` (à créer) — neuf : charge un module de la gouvernance, en fichier ou en section
  (validé par le demandeur le 2026-12-31)
- `.claude/hooks/accept-poll.mjs` — passe par ce module neuf, rien d'autre (validé par le demandeur le 2026-12-31)
- `.claude/hooks/attest-batch.mjs` — même changement (validé par le demandeur le 2026-12-31)
- `.claude/hooks/detour-poll.mjs` — même changement (validé par le demandeur le 2026-12-31)
- `.claude/hooks/id-glossary.mjs` — même changement (validé par le demandeur le 2026-12-31)
- `.claude/hooks/limit-poll.mjs` — même changement (validé par le demandeur le 2026-12-31)
- `.claude/hooks/move-poll.mjs` — même changement (validé par le demandeur le 2026-12-31)
- `.claude/hooks/prompt-hook.mjs` — même changement (validé par le demandeur le 2026-12-31)
- `.claude/hooks/queue-poll.mjs` — même changement (validé par le demandeur le 2026-12-31)
- `.claude/hooks/release-poll.mjs` — même changement (validé par le demandeur le 2026-12-31)
- `.claude/hooks/reply-glossary.mjs` — même changement (validé par le demandeur le 2026-12-31)
- `.claude/hooks/scope-reminder.mjs` — même changement (validé par le demandeur le 2026-12-31)
- `.claude/hooks/start-all.mjs` — même changement (validé par le demandeur le 2026-12-31)
- `.claude/hooks/verdict-poll.mjs` — même changement (validé par le demandeur le 2026-12-31)
- `docs/ia-first/4-checks-in-git.md` — cite la section, plus un fichier absent ; aucune règle changée
  (validé par le demandeur le 2026-12-31)
- `docs/ia-first/5-proving-the-work.md` — même changement (validé par le demandeur le 2026-12-31)
- `docs/ia-first/7-governance-state.md` — même changement (validé par le demandeur le 2026-12-31)
- `docs/ia-first/7-scope-barrier.md` — même changement (validé par le demandeur le 2026-12-31)
- `docs/ia-first/7-scoping-reminder.md` — même changement (validé par le demandeur le 2026-12-31)
- `docs/ia-first/8-conduct-rules.md` — même changement (validé par le demandeur le 2026-12-31)
- `packages/drwil/package.json` — le script `build` assemble aussi les hooks ; `node .githooks/weakening.mjs` y voit un affaiblissement
  (script changé), le oui du demandeur est donc obligatoire (validé par le demandeur le 2026-12-31)

- `.githooks/commit-msg` (si présent) — supprimé du gabarit et du dépôt ; il est livré désactivé et ne sert à personne (validé par le demandeur le
  2026-11-06)
- `QUA-013` — seulement son test « couverture CI verte par défaut, pre-push et commit-msg livrés » : « commit-msg livré désactivé »
  devient « commit-msg non livré » ; la règle est inchangée (validé par le demandeur le 2026-11-06)

Ajouts du recompte du 2027-01-01 ; `.githooks/check-dependencies.mjs` et l'étape « liste des attestations » n'ont jamais été publiés :

- `QUA-389` — ancien critère : « un seul contrôle `audit-dependances`, qui joue `.githooks/check-dependencies.mjs` » — raison : chez un
  projet, la commande posée devient `node .githooks/drwil.mjs check-dependencies <cibles>` ; même audit, même code de sortie, même sortie
  (validé par la preuve et le relecteur le 2027-01-02)
- `QUA-390` — ancien critère : « quand il ne porte pas encore `.githooks/check-dependencies.mjs` » — raison : le hook est cherché en
  fichier ou en section (validé par la preuve et le relecteur le 2027-01-02)
- `.githooks/check-dependencies.mjs` — il se relance lui-même par son chemin pour lire les gravités : ce second lancement passe par sa
  section quand il est assemblé ; aucun jugement changé (validé par la preuve et le relecteur le 2027-01-02)
- `.githooks/check-dependencies.test.mjs` — cas ajouté, aucun retiré (validé par la preuve et le relecteur le 2027-01-02)
- `QUA-382` — l'étape de CI livrée teste la présence de `.githooks/release-attestations-list.mjs`, qui devient une section : elle se
  tairait ; elle teste `.githooks/release-attestations.mjs`, la commande qu'elle lance (validé par la preuve et le relecteur le 2027-01-02)
- `QUA-011` — ancien critère : « tout chemin du dépôt […] cité dans la doc […] existe » — raison : deux documents du kit posés en 0.11.4,
  que la mise à jour ne réécrit pas, citent .githooks/commit-msg ou .githooks/check-file-size.legacy.json, qui ne sont plus livrés ; la
  mise à jour de ces projets était refusée. Ces deux fichiers sont admis absents, et seulement dans ces deux documents ; partout ailleurs
  la règle reste entière (validé par le demandeur le 2027-01-02)

Ajouts du lot 2, le 2027-01-01 ; un module neuf, `.githooks/assembled.mjs` (à créer), dit seul sous quelle forme sont les hooks d'un
dossier, pour que tous les lecteurs répondent pareil :

- `.githooks/scope-gate-merge.mjs` — la barrière lit par Git des fichiers de plus de 1 Mio ; le fichier commun en est à 2 %, et au-delà sa
  mise à jour serait refusée, faute d'être lue ; aucun jugement changé (validé par la preuve et le relecteur le 2027-01-02)
- `.githooks/release-attestations.test.mjs` — attend l'étape de CI livrée telle que la puce de `QUA-382` la change ; rien d'autre
  (validé par la preuve et le relecteur le 2027-01-02)
- `.claude/hooks/scope-reminder.mjs` — en plus : quand le module qui juge ne se charge pas, l'écriture est soumise à l'humain (refusée sous
  Gemini CLI) au lieu de passer en silence (validé par la preuve et le relecteur le 2027-01-02)

Ajouts du lot 3, le 2027-01-01 ; les fichiers neufs du bloc scope sont les preuves de la livraison, et l'assemblage que chaque test du paquet
refait avant d'installer un projet (`npx tsc --build` seul ne l'écrit pas) :

- `QUA-400` — ancien critère : « Un projet ne reçoit pas encore l'assemblé » — raison : il le reçoit ; l'exception de `QUA-212` est retirée,
  et le paquet installé est comparé à ses propres sources (validé par la preuve et le relecteur le 2027-01-02)
- `QUA-318` — même jugement ; `packages/drwil/src/doctor-test-names.ts` ne lit plus le fichier commun du kit comme un fichier de tests : ses
  modules côte à côte empêchaient toute correction de `drwil doctor --fix` (validé par la preuve et le relecteur le 2027-01-02)

## 2. Hors périmètre

- Les clones existants qui gardent `git config advice.ignoredHook false` : l'outil ne défait pas un réglage git local ; le changelog donne la
  commande.

- Déplacer l'outil dans le paquet npm : la CI rejoue les hooks de la branche principale (`QUA-113`) sans rien installer.
- Regrouper `.claude/hooks/` (27 fichiers, 28 après ce chantier) et les documents livrés.
- Assembler les hooks de ce dépôt : il garde ses sources, seules à être testées une à une et couvertes.

## 3. Contraintes

- **Le compte est juste**, refait le 2027-01-01 sur un projet neuf (Claude, GitHub) : 158 fichiers dans `.githooks/` (132 en 0.11.4, 147 le
  2026-12-31) et 271 en tout. Prévu : 25 commandes, 3 hooks git et le fichier commun font 29. Avec `commit-msg`, 30 : l'objectif est
  manqué. Une commande nouvelle passe par `node .githooks/drwil.mjs <nom>` ou en remplace une.
- **L'audit des dépendances passe par le fichier commun** : seule commande neuve depuis l'essai, elle ferait 30. Elle n'a jamais été
  publiée : aucun projet ne la déclare encore sous une autre forme. Ce dépôt garde ses sources, donc sa propre déclaration.
- **`.githooks/check-file-size.legacy.json`** n'est pas compté ci-dessus : livré vide, il n'est plus livré (absent, il vaut « aucun
  plafond hérité »). Un fichier rempli par le projet reste et sert toujours : ne jamais dire de lui qu'il ne sert plus.
- Les 13 hooks d'agent qui chargent la gouvernance sont les mêmes qu'à l'essai ; les neufs, `.claude/hooks/push-guard.mjs` compris, n'en
  chargent rien, sauf `.claude/hooks/start-all.mjs`, déjà listé.
- Pas de minification, aucune dépendance nouvelle : l'assembleur se sert de TypeScript, déjà là. Rien d'assemblé n'est commité ici.
- Les sources qui s'importent en rond (33 dans le plus grand groupe) imposent de lier leurs noms après coup ; un simple collage échoue.
- Un lanceur attend son chargement (`await` de premier niveau). Sans danger tant que le fichier commun n'importe aucun lanceur : le test
  de correspondance le refuse, `QUA-248` le prouve dans un vrai processus.
- `import.meta.url` désigne le lanceur pour une commande, le fichier commun pour le reste.
- Les documents livrés ne citent plus un module sans fichier par son chemin : la CI de la mise à jour rejoue l'ancien contrôle.
- Le registre et les recettes d'un projet, jamais réécrits, citent d'anciens chemins : le contrôle les accepte s'ils sont en section.
- `init` compare un fichier modifié ligne à ligne : sur le fichier commun, 2,5 Go de mémoire. Écarter d'abord le début et la fin communs.
- `npm run installer-depot` s'appuie sur `init` : sans adaptation, il remplacerait ici les sources par l'assemblé.
- Windows et macOS ne jouent la suite qu'au tag ou au lancement manuel (`QUA-045`) : le lancer sur la branche avant de fusionner.
- À faire seul, après les autres fiches de la suite : 19 fichiers de tests du paquet nomment des modules installés (15 à l'essai).

## 4. Décisions

- 2026-12-30, demandeur : les fichiers livrés sont nettoyés avant le pilote ; il a été prévenu que ce chantier est gros et le retarde.
- 2026-12-30, demandeur : moins de 30 fichiers, sans rien perdre ; les commandes documentées gardent leur nom.
- 2026-12-31, cadrage, sur mesures : un fichier commun et des lanceurs. Un fichier assemblé par commande est écarté : 39 fichiers,
  11,5 Mo au lieu de 0,9, et l'empreinte d'un contrôle y diffère entre `run-checks` et le moteur lu par `drwil verify`.
- 2026-12-31, cadrage : un module cité par le projet retrouve un lanceur à son nom ; le compte peut alors dépasser 29 chez lui.
- 2027-01-01, lot 0 : un `commit-msg` que le projet a rendu exécutable compte comme modifié, même à l'octet près : le retirer lui ôterait en
  silence un contrôle qu'il a activé.
- 2027-01-01, lot 0 : un contrat par critère. Le numéro 397 va au critère de `commit-msg`, prouvé d'abord ; 398 à 404 aux sept autres, dans
  l'ordre de la fiche. Chacun est écrit au registre avec sa preuve, dans son lot.

## 5. Points à trancher

Aucun.

## 6. Increments

- **Lot 0 — retirer `commit-msg`** [IA] : décision du demandeur du 2026-11-06. Les sources et les tests ont
  bougé depuis l'essai (chantiers précédents de la 0.12.0) : relire aussi le bloc scope et la liste des lecteurs avant de commencer.
  Critère de sortie : tests verts, 30 lignes de fichiers au plus prévues dans `.githooks/`.
- **Lot 1 — l'assembleur et sa preuve** [IA] : outil en deux fichiers, sortie dans le `dist/` du paquet, contrôle qui rejoue les tests des
  sources sur l'assemblé, confié à la CI. Rien ne change pour un projet. Critère de sortie : deux assemblages identiques à l'octet ; tous
  les tests des hooks verts sur l'assemblé, sauf ceux qui lisent le texte d'une source, nommés un à un (2 à l'essai, sur 1 041) ; une
  source changée sans réassembler, ou un octet changé dans l'assemblé, fait échouer le contrôle.
- **Lot 2 — les deux formes lues partout** [IA] : hooks, hooks d'agent, paquet. Rien ne change pour un projet. Critère de sortie : tests
  verts en fichiers comme en sections ; un commit hors fiche refusé au rejeu dans les deux formes.
- **Lot 3 — livrer l'assemblé** [IA] : installation, mise à jour, `doctor`, documents, tests du paquet, `installer-depot`. Critère de
  sortie : moins de 30 fichiers comptés dans un projet neuf ; les 55 lancements comparés à l'essai donnent le même code et la même
  sortie ; tests du paquet verts, aucun retiré.
- **Lot 4 — recette réelle** [IA] : paquet public 0.11.4 vers celui de la branche, sur un projet neuf qui a ses fichiers et sur une copie
  d'adoptant ; retour par `git revert` ; Windows et macOS. Critère de sortie : aucun fichier du projet perdu (comparaison au manifeste),
  commits et rejeu verts, `verify` et `doctor` corrects, un lancement manuel de la CI vert sur les trois systèmes. Mesurer `.githooks/state.mjs` et
  un commit ; au-delà de 25 % de plus qu'avant, essayer le cache de compilation de Node avant de clore.

## 7. Reprise

- **Dernier état** (2027-01-02) : lots 0 à 4 faits ; un projet reçoit l'assemblé. Projet neuf (Claude, GitHub) : 29 fichiers dans
  `.githooks/` au lieu de 158, 143 en tout au lieu de 272, 28 dans `.claude/hooks/` (QUA-398). 82 lancements comparés dans les deux
  formes : même code, même sortie, même état (QUA-399). Mise à jour, appels par le nom, rejeu et annulation : QUA-401 à QUA-403. Paquet :
  733 tests réussis, aucun retiré ; hooks : 1 141 réussis, 2 sautés sur les sources ; sur l'assemblé, 1 137 réussis, 2 sautés, 4 exceptions nommées ; tarball installé et comparé à
  ses sources.
- **Ordre de lecture**, écrit une fois dans `.githooks/assembled.mjs` : la forme se lit aux lanceurs (`run-checks`, `state` ou `glossary`),
  jamais à la seule présence du fichier commun ; assemblés, un module est sa section, même si un fichier porte son nom ; une commande est
  son fichier, donc la version du projet quand il en a une (le rejeu la signale). Le paquet passe par `packages/drwil/src/hook-files.ts`.
- **Assemblé** (QUA-400) : `npm run build` du paquet l'écrit dans `packages/drwil/dist/hooks/` ; `delivered/`, 29 fichiers dont le fichier
  commun (18 512 lignes, 1 027 017 octets, 152 sections) ; `named/`, un lanceur pour chacune des 129 autres sources. Le `build` d'une passe
  de contrôles (réglage `build` de `.drwil/ia-first.json`) ne l'écrit pas : un test l'assemble lui-même.
- **Ce que `init` livre** (lot 3) : `packages/drwil/src/render-hooks.ts` ; les modules appelés par leur nom y sont cherchés dans les
  fichiers du projet avant d'écrire, pour `init`, son aperçu et `doctor`. Tout test qui installe un projet importe
  `packages/drwil/test/hooks-a-jour.mjs`, qui assemble ; `enFichiers` y rend un projet tel qu'avant l'assemblage. Toute lecture Git du
  fichier commun fixe `maxBuffer` : il est à 2 % de la limite par défaut de Node.
- **Recette réelle** (lot 4, 2027-01-02), du paquet public 0.11.4 (sha256 `4482aa45…c260b`) au tarball de la branche, sous Linux :

  | Projet | Fichiers suivis | Retirés, tous intacts au manifeste | Du projet, perdus ou changés | Verdicts avant et après |
  |---|---|---|---|---|
  | neuf, ses fichiers | 246, puis 151 | 106 | 0 | mêmes 11 |
  | neuf, trois hooks modifiés, un fichier au nom d'un hook | 247, puis 153 | 105 | 0 | mêmes 11 |
  | copie d'un premier adoptant | 1 216, puis 1 124 | 103 | 0 | mêmes 95, 0 FAIL |
  | copie d'un second | 732, puis 636 | 107 | 0 | mêmes 36, 0 FAIL |

  Partout : commit de la mise à jour fait sous les hooks, `doctor` sain, `git revert` rend la branche principale à l'octet, une CLI 0.11.4
  répond `VERIFY ERROR`. Première passe et rejeu avec les hooks de 0.11.4 : verts sur les projets neufs ; chez les adoptants, seul l'e2e
  échoue, avant comme après, faute de navigateur sur cette machine. Un petit chantier lancé, commité, prouvé et clos après la mise à
  jour ; commit hors cadrage refusé. Vrai Claude Code devant une fausse API : rappel d'état au démarrage, envoi mélangé refusé, écriture
  hors cadrage refusée.
- **Temps** (médianes, hooks en fichiers puis assemblés) : `.githooks/state.mjs` 56 puis 63 ms (+13 %), commit vide 661 puis 803 ms (+21 %) :
  sous le seuil de 25 %, le cache de compilation de Node n'est donc pas posé. `.githooks/glossary.mjs` 27 puis 47 ms, 20 ms de chargement.
- **Relecture** : passe 1, un défaut trouvé par la recette et corrigé (un fichier du projet au nom d'un module du kit était dit « ancien
  fichier du kit, à supprimer », QUA-401) ; passe 2, une phrase fausse du changelog, corrigée ; passe 3, rien.
- **Lot 0** : .githooks/commit-msg n'est plus livré (QUA-397). Essai réel depuis le paquet public 0.11.4, hook intact, modifié ou activé : mise à jour commitée, première
  passe et rejeu des hooks de 0.11.4 verts. Mesures du regroupement : `docs/intentions/hooks-regroupes-essai.md`, code non gardé.
- **À savoir pour la suite** : au rejeu, les fichiers de la branche principale reviennent, donc ses citations aussi ; à la première passe,
  non. Chaque fichier retiré sans section doit être nommé dans `RETIRED` (`.githooks/check-docs-paths.mjs`), comme
  `.githooks/check-file-size.legacy.json`. Un `git revert` de la mise à jour fait sur une branche demande une fiche, comme tout commit :
  la barrière ne le reconnaît pas (déjà vrai avant). Les puces du 2027-01-02 ont pris leur forme définitive juste avant la
  relecture finale : sans l'accord du relecteur sur ce diff exact, elles ne valent rien et `drwil verify` les refuse.
- **CI lancée à la main** sur la branche, trois systèmes : Ubuntu et macOS verts dès le premier lancement. Windows, deux défauts corrigés :
  un test du 2026-12-31 qui n'y avait jamais tourné (QUA-378, chemin affiché avec des barres inversées, run 53277477041), et des tests qui
  assemblent ensemble, où Windows refuse de remplacer un fichier ouvert (QUA-400, run 53281699055). Le relancer après tout correctif.
- **Non essayé** : la mise à jour d'un projet sur une vraie forge, les autres outils que Claude Code hors tests du paquet.
- **Relecture finale** : premier passage du relecteur le 2027-01-02, en désaccord (`QUA-011` admettait un fichier retiré dans tout document).
  Exception resserrée à deux fichiers dans deux documents du kit, avec le oui du demandeur.
- **Travail non commité** : aucun.
- **Prochaine étape** : [IA] sondage d'acceptation du texte exact (`node .githooks/state.mjs poll accept`), relecteur sur le diff exact,
  lancement manuel de la CI sur les trois systèmes, puis l'ordre de fin (`docs/ia-first/7-starting-and-closing.md`), la PR et sa fusion
  programmée. Sur un autre clone : `node .githooks/state.mjs resume` d'abord ; les acceptations et l'accord du relecteur sont locaux, ils
  se redemandent.
