# Projet : une séance de cadrage, une suite de fiches prêtes, un seul lancement

**Statut** : cadré le 2026-12-30.
**Risque** : HIGH
**Maturité** : prêt
**Intention** : `docs/intentions/du-cadrage-a-l-appli.md`

<!-- scope
files:
  - packages/drwil/templates/common/tools/claude/.claude/hooks/start-poll.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/start-all.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/prompt-hook.mjs
  - packages/drwil/templates/common/base/.githooks/briefs-order.mjs
  - packages/drwil/templates/common/base/.githooks/briefs.mjs
  - packages/drwil/templates/common/base/.githooks/engine.mjs
  - packages/drwil/templates/common/base/.githooks/repeated-failures.mjs
  - .githooks/repeated-failures.test.mjs
  - packages/drwil/templates/common/base/.githooks/state-texts.mjs
  - packages/drwil/templates/common/base/.githooks/state-context-texts.mjs
  - packages/drwil/templates/common/base/.githooks/state-messages-fr.mjs
  - packages/drwil/templates/common/base/.githooks/state-messages-en.mjs
  - .githooks/state.test.mjs
  - packages/drwil/templates/common/tools/claude/.claude/skills/start-a-workstream/SKILL.md
  - packages/drwil/templates/common/tools/claude/.claude/skills/adopt-the-kit/SKILL.md
  - packages/drwil/test/claude-hooks.test.mjs
  - packages/drwil/test/kit-consignes.test.mjs
  - packages/drwil/test/cadrage-complet.test.mjs
  - .drwil/ia-first.json
  - packages/drwil/templates/common/base/docs/ia-first/7-starting-and-closing.md
  - packages/drwil/templates/common/base/docs/ia-first/8-conduct-rules.md
  - packages/drwil/templates/common/base/docs/recipes/adopt-the-kit.md
  - packages/drwil/templates/common/base/docs/recipes/scope-a-new-project.md
  - packages/drwil/templates/common/base/docs/projects/kit-mechanics.md
  - docs/contracts.md
  - docs/architecture.md
  - docs/features.md
  - packages/drwil/CHANGELOG.md
-->

(Un fichier du gabarit couvre sa copie installée. Les découpes au plafond de 200 lignes se listent au lot qui les crée.)

## 1. Besoin

Un développeur a une idée d'application. Il répond à une séance de cadrage, dit « start » une fois, puis l'IA construit tout.
Aujourd'hui, le cadrage d'un projet neuf ne produit pas de suite de fiches, et le sondage de lancement montre quatre fiches au plus :
une application en demande davantage.

## Critères d'acceptation

- La recette de cadrage d'un projet neuf pose toutes les questions avant de coder : utilisateurs, première version, règles métier,
  comptes et droits, données personnelles, hébergement, charge, budget ; un point sans réponse reçoit un choix par défaut écrit —
  `QUA-377`
- Elle finit par une suite ordonnée de fiches prêtes, chacune avec critères et périmètre, la première donnant une application qui
  démarre et son test de bout en bout — `QUA-378`
- Le sondage de lancement propose « Toutes les fiches prêtes (N) », dans l'ordre de l'index, au-delà de quatre ; une fiche non prête
  n'y entre jamais, et seul l'humain répond — `QUA-375`
- En file, trois échecs sur le même problème arrêtent l'agent, avec l'explication — `QUA-376`

## Contrats modifiés

- `QUA-037` — ancien critère : la file se compose en cochant les fiches une à une — raison : une réponse de l'humain peut désigner
  toutes les fiches prêtes (validé le 2026-12-30)
- `.githooks/briefs-order.mjs` — l'ordre de toutes les fiches prêtes, au-delà de quatre (validé par le demandeur le 2026-12-30)
- `.githooks/state-texts.mjs` — textes du lancement de toute la suite (validé par le demandeur le 2026-12-30)
- `.githooks/state-context-texts.mjs` — rappel de la file : arrêt après trois échecs sur le même problème (validé par le
  demandeur le 2026-12-30)
- `.githooks/state-messages-fr.mjs` — messages du lancement de toutes les fiches prêtes (validé par le demandeur le 2026-12-30)
- `.githooks/state-messages-en.mjs` — les mêmes messages, en anglais (validé par le demandeur le 2026-12-30)
- `.githooks/state.test.mjs` — cas ajoutés sur ce lancement et cet arrêt ; aucun retiré (validé par le demandeur le 2026-12-30)
- `.githooks/briefs.mjs` — la condition « peut entrer dans une file » se lit à un seul endroit, `.githooks/briefs-order.mjs`, inchangée
  (validé par la preuve et le relecteur)
- `.githooks/engine.mjs` — chaque verdict de contrôle est compté pour l'arrêt après trois échecs ; aucun verdict ne change (validé par
  la preuve et le relecteur)
- `.githooks/repeated-failures.mjs` — module neuf : compte les échecs de suite d'un même contrôle (validé par la preuve et le relecteur)

## 2. Hors périmètre

- Passer au chantier suivant quand l'un attend l'humain : à décider au vu du pilote.
- Un budget de tokens bloquant : le pilote mesure d'abord.
- L'application pilote elle-même, dans son propre dépôt privé.

## 3. Contraintes

- La mise en production reste un geste humain.
- Dépend des deux fiches précédentes : sans elles, la file s'arrête au premier accord.

## 4. Décisions

- 2026-12-28, demandeur : l'humain cadre, l'IA fait le reste sans l'interrompre, l'humain décide de la mise en production ; toutes les
  questions au cadrage ; un point oublié reçoit un choix par défaut noté.
- 2026-12-30, demandeur : le full IA se termine dans drwil, avant le pilote.

## 5. Points à trancher

Aucun.

## 6. Increments

- **Lot 1 — le lancement de toute la suite** [IA] : option du sondage, arrêt après trois échecs.
- **Lot 2 — la séance de cadrage** [IA] : recette et skill. Critère de sortie : un agent neuf, sur un dossier vide et une idée
  inventée, produit une suite de fiches que `check-docs` accepte et que le sondage propose en une fois.

## 7. Reprise

**Lot 1 fait** (2026-12-31).

- Option « Toutes les fiches prêtes (N) » : `QUA-375`, `QUA-037` modifié. La question doit lister les N fiches dans l'ordre ; le hook
  compare avant l'affichage et à la réponse. Essai joué dans un projet jetable : `packages/drwil/test/cadrage-complet.test.mjs`.
- Trois échecs de suite du même contrôle : `QUA-376`. Le compte et le message sont dans le moteur, l'arrêt reste une consigne.
- Chemins ajoutés au périmètre : lecture et refus du sondage (hook), condition d'entrée en file lue à un seul endroit, moteur et module
  du compte, registre, carte et mécanique du kit.

**Pour le lot 2** : écrire la recette et la skill de cadrage ; ses fiches doivent être `prêt`, sans [décision] ouverte, avec critères et
bloc scope commités, et citées dans « Fiches cadrées » de l'index : c'est cet ordre que l'option lance. Tests neufs dans
`packages/drwil/test/cadrage-complet.test.mjs`, jamais dans un fichier kit-<thème> (inventaire figé, `QUA-315`). Le critère de sortie
se vérifie avec l'option du lot 1. Changelog dans ce lot.

**Avant la clôture** : trois puces disent « validé par la preuve et le relecteur » ; le relecteur doit encore lire le diff final.
