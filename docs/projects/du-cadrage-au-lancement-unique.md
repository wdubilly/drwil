# Projet : une séance de cadrage, une suite de fiches prêtes, un seul lancement

**Statut** : cadré le 2026-12-30.
**Risque** : HIGH
**Maturité** : prêt
**Intention** : `docs/intentions/du-cadrage-a-l-appli.md`

<!-- scope
files:
  - packages/drwil/templates/common/tools/claude/.claude/hooks/start-all.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/prompt-hook.mjs
  - packages/drwil/templates/common/base/.githooks/briefs-order.mjs
  - packages/drwil/templates/common/base/.githooks/briefs.mjs
  - packages/drwil/templates/common/base/.githooks/engine.mjs
  - packages/drwil/templates/common/base/.githooks/repeated-failures.mjs
  - .githooks/repeated-failures.test.mjs
  - packages/drwil/templates/common/base/.githooks/state-texts.mjs
  - packages/drwil/templates/common/base/.githooks/state-context-texts.mjs
  - .githooks/state.test.mjs
  - packages/drwil/templates/common/tools/claude/.claude/skills/start-a-workstream/SKILL.md
  - packages/drwil/templates/common/tools/claude/.claude/skills/adopt-the-kit/SKILL.md
  - packages/drwil/test/claude-hooks.test.mjs
  - packages/drwil/test/cadrage-complet.test.mjs
  - .drwil/ia-first.json
  - packages/drwil/templates/common/base/docs/ia-first/7-scope-barrier.md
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
- `.githooks/state-texts.mjs` — le rappel d'état affiche l'arrêt après trois échecs sur le même contrôle, rien d'autre (validé par la
  preuve et le relecteur)
- `.githooks/state-context-texts.mjs` — rappel de la file : arrêt après trois échecs sur le même problème (validé par le
  demandeur le 2026-12-30)
- `.githooks/state.test.mjs` — cas ajouté sur ce lancement ; aucun retiré (validé par le demandeur le 2026-12-30). Les cas de l'arrêt
  sont dans `.githooks/repeated-failures.test.mjs`, neuf
- `.githooks/briefs.mjs` — la condition « peut entrer dans une file » se lit à un seul endroit, `.githooks/briefs-order.mjs`, inchangée
  (validé par la preuve et le relecteur)
- `.githooks/engine.mjs` — chaque verdict de contrôle est compté pour l'arrêt après trois échecs ; aucun verdict ne change (validé par
  la preuve et le relecteur)
- `.githooks/repeated-failures.mjs` — module neuf : compte les échecs de suite d'un même contrôle (validé par la preuve et le relecteur)
- `docs/ia-first/7-scope-barrier.md` — phrase fausse corrigée : une installation neuve écrit `scopeGate` en `blocking`, pas en `warning` ;
  la barrière ne change pas (validé par la preuve et le relecteur)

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

**Lot 2 réalisé, essai de sortie joué et ses retours traités** (2026-12-31).

- Recette neuve `docs/recipes/scope-a-new-project.md` (celle de l'adoption est à son plafond, son étape 0 y renvoie) et skill
  `adopt-the-kit` : questions et choix par défaut (`QUA-377`), suite de fiches prêtes (`QUA-378`). Tests dans
  `packages/drwil/test/cadrage-complet.test.mjs`, dont une suite de cinq fiches jouée dans un projet installé, hooks actifs.
- Trouvé en jouant l'ancienne étape 0 : `AGENTS.md`, le README et la carte ne se commitent pas en SCOPING (barrière), et
  `drwil guarantees` lancé pendant le cadrage écrit des fiches bloquantes qui retirent la suite du sondage. Les deux passent dans la
  première fiche.
- Chemins ajoutés au périmètre : la recette neuve (découpe au plafond), `docs/features.md` (décrit l'adoption d'un dossier vide).
- Relecture du diff de la branche, deux passes. Corrigé : `QUA-378` disait la première fiche seule à porter la carte et les contrôles ;
  la recette demandait l'accord sur la protection de branche après le dernier commit ; `docs/features.md` périmé. Écarté : un fichier
  de compte des échecs sans champ `checks` ferait échouer le compte, mais seul l'outil l'écrit, toujours avec ce champ.
- Retirés, la branche ne les change pas : puces et chemins des deux fichiers `state-messages-*.mjs`, chemins de
  `.claude/hooks/start-poll.mjs` et de `packages/drwil/test/kit-consignes.test.mjs`. Chemin ajouté :
  `docs/ia-first/7-scope-barrier.md`, dont une phrase contredit ce que `init` écrit.
- Aucun test ne prouve qu'un agent pose les questions ni écrit de bonnes fiches, d'où l'essai.

**Essai de sortie** (2026-12-31), joué par la session principale : agent neuf, dossier vierge, idée inventée (prêt d'outils entre
voisins), demandeur fictif joué par la session principale.

- Résultat : 16 questions en 4 groupes avec recommandation, avant tout écrit ; deux points laissés sans réponse ont reçu un choix par
  défaut écrit et montré ; 7 fiches prêtes et 5 intentions commitées, `check-docs` 0 erreur, sondage accepté par le hook avec
  « Toutes les fiches prêtes (7) ». Limite : questions posées en texte, pas par un vrai sondage.
- Corrigé dans la recette et la skill : limite d'un dépôt GitHub privé gratuit et voies possibles ; second tour (technologies, règles
  facultatives) et « d'accord d'avance » ; cas nouveaux qu'ouvre une réponse ; reprise d'une séance interrompue ; titres français lus par
  les outils ; forme de « contrat à créer » ; date d'un contrat modifié, après le oui du demandeur ; place des intentions ; première
  fiche réduite au plus court chemin réel, les garanties obligatoires y restant. L'essai n'a pas été rejoué sur la recette corrigée.
- Non prouvé : la protection de branche absente d'un dépôt privé gratuit est ce que disent déjà le README du paquet et la CI livrée ; la
  documentation de GitHub n'était pas joignable. La fusion automatique et l'offre de GitLab sont écrites « à vérifier selon l'abonnement ».
- Noté hors cadre, périphérique : `docs/intentions/suites-de-la-seance-de-cadrage.md`.
- Le commit 01dd1b0e contenait un test en échec, corrigé par 31671cb5. Voulu par `QUA-035` : un commit de documentation seule ne rejoue pas
  les contrôles du projet, le push et la CI les rejouent. Le changelog et la recette du gabarit sont du Markdown : jouer
  `packages/drwil/test/cadrage-complet.test.mjs` à la main après toute retouche de la recette.

**Avant la clôture** : le relecteur lit le diff final (quatre puces disent « validé par la preuve et le relecteur »), puis `lot next`, passe
complète, VERIFY.
