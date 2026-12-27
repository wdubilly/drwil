# Projet : une relecture critique légère avant la clôture, sans frein au full auto

**Statut** : cadré le 2026-11-12.
**Risque** : HIGH
**Maturité** : prêt
**Intention** : `docs/intentions/retours-du-demandeur-0-11-2.md` (point 5)

<!-- scope
files:
  - packages/drwil/templates/common/tools/claude/.claude/skills/review-before-closing/SKILL.md
  - packages/drwil/templates/common/base/docs/recipes/review-before-closing.md
  - packages/drwil/templates/common/tools/claude/.claude/skills/start-a-workstream/SKILL.md
  - packages/drwil/templates/common/tools/claude/.claude/skills/drwil/SKILL.md
  - packages/drwil/templates/common/base/docs/ia-first/7-starting-and-closing.md
  - packages/drwil/templates/common/base/.githooks/state-messages-fr.mjs
  - packages/drwil/templates/common/base/.githooks/state-messages-en.mjs
  - .githooks/state.test.mjs
  - packages/drwil/test/review-before-closing.test.mjs
  - packages/drwil/templates/common/base/docs/architecture.md
  - packages/drwil/test/montee-de-version.test.mjs
  - packages/drwil/test/kit-verify.test.mjs
  - .drwil/ia-first.json
  - README.md
  - INSTALL.md
  - packages/drwil/README.md
  - docs/contracts.md
  - docs/projects/pending.md
  - docs/projects/journal.md
  - packages/drwil/CHANGELOG.md
-->

## 1. Besoin

Le demandeur veut un regard critique sur le code avant la clôture, sans alourdir le « full auto » : un skill de
relecture, éventuellement un test de qualité et fonctionnel.

Complété le 2026-11-13 (proposition « module REVIEW » triée par le demandeur, seul ce qui a de la valeur est
gardé) : `verify` dit si le travail est conforme aux contrats, pas s'il est juste. La journée du 2026-11-12 l'a
montré : trois chantiers en `GOVERNANCE: PASS`, puis un audit qui trouve un test validant un défaut de `pr-watch`.
La relecture pose donc aussi les questions que `verify` ne pose pas : un test peut-il réussir alors que le
comportement est faux ? l'agent a-t-il réduit le périmètre ou interprété un critère trop largement ?

## Critères d'acceptation

- Un skill `review-before-closing` relit le diff du chantier contre les critères de la fiche et rend une liste
  courte d'écarts (bug probable, critère non couvert, risque, optimisation, performance, sécurité, documentation),
  sans rien modifier pendant la relecture ; après des corrections, l'agent soumet de nouveau le diff corrigé à la
  relecture, jusqu'à une passe sans nouveau constat à corriger, trois passes au plus — `QUA-062`, `QUA-361`
- La relecture oblige l'agent sans rien bloquer : il corrige directement, sans demander, chaque constat établi qui
  tient dans le cadrage, quelle que soit sa sévérité, et n'en écarte un que s'il est faux ou si le corriger nuirait,
  avec une raison appuyée sur un fait ; elle ne bloque jamais la clôture ni la fusion ; un constat hors cadrage passe
  par le sondage `drwil-limite` — `QUA-062`, `QUA-361`
- La relecture pose aussi deux questions de preuve et de biais : un test du chantier peut-il réussir alors que le
  comportement attendu est faux ? un critère a-t-il été interprété trop largement, ou le périmètre réduit sans le
  dire ? — `QUA-062`, `QUA-361`
- Chaque constat a une sévérité (`BLOCKER`, `MAJOR`, `MINOR`, `OBSERVATION`) et cite un fichier ou une preuve réels ;
  sans élément concret, il est rendu comme une question, jamais comme un défaut établi ; les constats et leur suite
  (corrigé, noté en intention, écarté avec sa raison) sont résumés dans l'entrée du journal du chantier — `QUA-062`, `QUA-361`
- Un constat qui révèle une classe d'erreurs détectable de façon répétable devient une intention de contrat
  (`docs/intentions/`), jamais un contrat écrit d'office ; un défaut isolé ou une préférence ne le devient pas — `QUA-062`, `QUA-361`

## Contrats modifiés

- `.githooks/state-messages-fr.mjs` — une phrase de plus dans le rappel de BUILD, qui cite la relecture avant la clôture (validé par le demandeur le 2026-12-27)
- `.githooks/state-messages-en.mjs` — la même phrase, en anglais (validé par le demandeur le 2026-12-27)
- `.githooks/state.test.mjs` — un cas ajouté sur cette phrase ; aucun cas retiré (validé par le demandeur le 2026-12-27)
- `packages/drwil/test/montee-de-version.test.mjs` — un test ajouté : la CI choisie après l'installation se commite ; aucun test retiré (validé par le demandeur le 2026-12-27, sondage `drwil-limite`)
- `packages/drwil/test/kit-verify.test.mjs` — DRWIL-031 suit l'exemple tel qu'écrit et vérifie chaque verdict annoncé ; aucune vérification retirée (validé par le demandeur le 2026-12-27, sondage `drwil-limite`)

## 2. Hors périmètre

- Un test fonctionnel automatique généré : les critères de la fiche, liés à des contrats rejoués, en tiennent lieu (QUA-049).
- Un blocage de la clôture sur la relecture.
- Un relecteur indépendant (autre modèle ou autre outil), une relecture obligatoire selon le risque, des statuts de
  relecture et des rapports immuables : notés dans `docs/intentions/fabrique-autonome.md` (rôles séparés), repris
  seulement si les constats notés au journal montrent des défauts que `verify` ne détecte pas.

## 3. Contraintes

- Décidé le 2026-11-12, le demandeur déléguant la décision : relecteur consultatif, un skill, lancé par l'agent
  avant la clôture, borné (diff du chantier seulement, 10 constats au plus). Le test fonctionnel vient des critères.
  « Consultatif » est remplacé le 2026-12-27 par « **contraignant pour l'agent, jamais bloquant** » (décision A) ;
  le reste tient, avec trois passes au plus.
- En-tête du skill en YAML strict (QUA-062).
- Le skill ne lance pas de sous-agent (voir `docs/projects/fin-des-sous-agents-de-chantier.md`).

## 4. Décisions

- 2026-11-12 : consultatif, un skill, pas de test généré.
- 2026-11-13 : de la proposition « module REVIEW », gardés les questions de preuve et de biais, la sévérité des
  constats, leur trace au journal et la règle « classe d'erreurs → intention de contrat » ; le reste est en attente
  dans `docs/intentions/fabrique-autonome.md`. La relecture reste consultative (remplacé le 2026-12-27).
- 2026-12-27, décision A, demande du demandeur, mot pour mot : « Il faudrait que cette analyse soit contraignante
  sans bloquer pour l agent ppur qu il corrige directement et pour nouvelle soumission si optimisation performance
  sécurité et doc sont révélé par l analyse ». Lecture retenue, à confirmer par lui en acceptant de nouveau les
  critères : l'agent corrige sans demander tout constat établi dans le cadrage, relit le diff corrigé (trois passes
  au plus, le reste dit au journal), cherche aussi optimisation, performance, sécurité et documentation ; rien ne
  bloque la clôture ni la fusion ; hors cadrage, le sondage `drwil-limite` reste la règle.
- 2026-12-27, sondage `drwil-limite`, trois réponses « Traiter maintenant » : un contrat propre à la relecture
  et son test ; une phrase dans le rappel de BUILD ; les skills de pilotage dans le tableau de `README.md`.
- 2026-12-27, critères acceptés de nouveau par le demandeur, puis second sondage `drwil-limite`, trois réponses
  « Traiter maintenant », toutes périphériques :
  - les documents d'accueil inexacts (`README.md`, `INSTALL.md`, `packages/drwil/README.md`) : le texte est corrigé,
    jamais le code ;
  - la relecture et `/drwil-note` au menu `/drwil`, `/drwil-note` et `/drwil-serve` au tableau de `README.md` ;
  - la relecture pour un projet installé avec Codex seul ou Cursor seul : son contenu devient une recette livrée à
    tous les outils, seule source ; le skill garde son en-tête et y renvoie, comme les autres skills (section 2 de
    `docs/ia-first.md`). Le code d'installation ne change pas.
- 2026-12-27, troisième sondage `drwil-limite`, quatre limites périphériques :
  - « Traiter maintenant » : la CI ajoutée après coup sur un dépôt sans code. Cause : le contrôle de la carte exige
    `.github/workflows/`, que la carte écrite sans CI ne cite pas, et `init` ne réécrit jamais une carte (QUA-040).
    Correctif : le gabarit de la carte cite toujours le fichier de CI du kit, « (if present) ». Ni le contrôle ni
    les contrats ne changent. Le rendu en code (`packages/drwil/src/render.ts`), cadré d'abord, a été écarté : même
    résultat, mais il faisait retomber l'attestation humaine de QUA-064 (Copilot CLI) ;
  - « Traiter maintenant » : le test DRWIL-031 suit l'exemple « Five-minute » et vérifie chaque verdict annoncé ;
  - « Noter en intention » : `init` relancé avant la fusion de l'installation, et la montée de version qui laisse
    `package.json` impossible à commiter en SCOPING. Les deux fiches s'écrivent au commit suivant.

## 5. Points à trancher

Aucun.

## 6. Increments

- **Lot 1 — skill et branchement** [IA] : le skill, sa mention dans le skill de lancement et la section 7 de la doc,
  contrat ; puis, le 2026-12-27, la décision A, le contrat propre à la relecture, le rappel de BUILD et `README.md`. Critère de sortie : `node .githooks/run-checks.mjs` sans échec, `drwil verify --agent` en `GOVERNANCE: PASS`.

## 7. Reprise

- **Dernier état** (2026-12-27) : lot 1 réalisé : skill `review-before-closing`, branché dans le skill de lancement
  et la section 7 (fin de BUILD, avant le sondage des limites et VERIFY), changelog. Aucun chemin ajouté au scope.
- **Relecture de ce chantier par le skill** (premier essai, 4 constats) :
  - `MAJOR` — les cinq critères citent `QUA-062`, qui ne teste que l'en-tête : ses contrôles acceptent le skill
    vidé de son corps. Hors cadre (test et `.drwil/ia-first.json`) : à soumettre, lié.
  - `MINOR` — la commande de diff du skill échouait sans dépôt distant : corrigé (branche principale locale).
  - `OBSERVATION` — le rappel d'état de BUILD ne cite pas la relecture : une session qui n'a pas chargé
    `/drwil-start` peut l'oublier. Hors cadre (`.githooks/state-messages-fr.mjs`, `.githooks/state-messages-en.mjs`) : à soumettre, lié.
  - `OBSERVATION` — le tableau des commandes de `README.md` ne cite pas le skill (ni `/drwil-start`, déjà absent).
    Hors cadre : à soumettre, périphérique.
- **Sondage `drwil-limite`** (2026-12-27) : les trois limites sont à traiter dans ce chantier.
- **Fait ensuite** (2026-12-27) : décision A dans le skill, le skill de lancement, la section 7 et le changelog ;
  QUA-361 et son test ; une phrase dans le rappel de BUILD ; trois skills au tableau de `README.md`. Risque passé de
  MEDIUM à HIGH : `.githooks/check-docs.mjs` l'exige dès que le cadrage touche un hook.
- **Relecture du diff entier par le skill réécrit** (trois passes, 5 constats, tous corrigés) :
  - Passe 1, `MINOR` — le rappel de BUILD disait « avant ce sondage » : sans limite à soumettre, la relecture
    semblait facultative. Corrigé (« même sans limite à soumettre »).
  - Passe 1, `MINOR` — le skill ne disait pas de commiter les corrections, alors que le verdict porte sur le commit
    courant. Corrigé (un seul commit, après la dernière passe et avant VERIFY).
  - Passe 1, `MINOR` — le test de la section 7 acceptait une relecture qui n'oblige pas l'agent. Corrigé.
  - Passe 1, `MINOR` — la raison de QUA-361 disait à tort que la version consultative laissait les constats sans
    suite. Corrigé.
  - Passe 2, `MINOR` — le test ne lisait ni la suite de chaque constat au journal (critère 4), ni « un défaut isolé
    n'est pas une classe d'erreurs » (critère 5). Trouvé en retirant une à une les lignes du skill. Corrigé.
  - Passe 3 : aucun nouveau constat. Non testés, sans critère qui les demande : la commande de diff du skill et ses
    conseils de lecture.
- **Second sondage `drwil-limite`** (2026-12-27) : documents d'accueil, menu et relecture hors Claude Code sont à
  traiter dans ce chantier ; critères acceptés de nouveau.
- **Fait ensuite** (2026-12-27) : la relecture est la recette `docs/recipes/review-before-closing.md`, livrée à tous
  les outils ; le skill y renvoie ; la section 7 et le rappel de BUILD la nomment ; QUA-361 et son test la lisent, un
  test par outil installé seul. Menu et tableau des commandes complétés. Documents d'accueil corrigés, chaque constat
  vérifié dans le code, puis les parcours rejoués dans des dossiers temporaires avec un paquet construit par
  `npm pack`. Aucun chemin ajouté au scope au-delà du second sondage.
- **Relecture du diff depuis `eb59ab77`** (trois passes, 6 constats, tous corrigés) :
  - Passe 1, `MAJOR` — l'exemple « Five-minute » donnait `GOVERNANCE: FAIL` et non le verdict annoncé : l'ID
    donné à son contrat est déjà une ligne du catalogue livré. Corrigé : l'exemple fait retirer cette ligne.
  - Passe 1, `MAJOR` — la mise à jour décrite (`npm install -D` puis `init`) était refusée, arbre sale, et la barrière
    refuse de commiter `package.json` en SCOPING. Corrigé : `git stash`, `init`, `git stash pop`.
  - Passe 1, `MINOR` — « `npx drwil init --ci github` » juste après l'installation d'un dépôt existant repart de la
    branche principale et perd les réglages. Corrigé : fusionner d'abord, ou choisir la CI dès la première commande.
  - Passe 1, `MINOR` — un texte corrigé disait `--tools` exigé aussi par `--dry-run`, ce qui est faux. Corrigé.
  - Passe 1, `MINOR` — deux assertions du test de QUA-361 supposaient des fins de ligne Unix. Corrigé.
  - Passe 2, `MINOR` — le commentaire du démarrage rapide faisait aussi commiter `package.json` sur un projet déjà
    équipé, ce que la barrière refuse. Corrigé : « first install … only ».
  - Passe 3 : aucun nouveau constat. Preuve : une recette vidée manque toutes les exigences, et le test échouait avant
    la recette. Biais : le critère 1 demande un skill, il existe toujours et mène à la recette.
- **Limites hors cadre, soumises** (sondage `drwil-limite`), toutes périphériques : défauts du code livré, présents
  avant ce chantier, qu'aucun critère ne touche, contournés dans les documents :
  - `init` relancé avant la fusion de la branche d'installation repart de la branche principale et installe les cinq
    outils au lieu de ceux choisis (`packages/drwil/src/kit-update.ts`) ;
  - `init --ci github` après la fusion, sur un dépôt sans code : commit refusé, `.github/workflows/` manque à la carte ;
  - le test DRWIL-031 ne vérifie pas le verdict annoncé par l'exemple, d'où le premier constat
    (`packages/drwil/test/kit-verify.test.mjs`) ;
  - la montée de version laisse `package.json` impossible à commiter en SCOPING.
- **Troisième sondage `drwil-limite`** (2026-12-27) : la CI ajoutée après coup et le test DRWIL-031 sont à traiter
  ici ; les deux autres limites sont à noter en intention (section 4).
- **Fait ensuite** (2026-12-27) :
  - CI après coup : reproduite avec un paquet `npm pack`. Le contrôle de la carte exige `.github/workflows/`, que seule
    la carte écrite avec `--ci github` citait. Le gabarit de la carte cite maintenant toujours ce fichier : le commit
    passe, carte intacte ou complétée par le projet, sans réécrire la carte ni changer le contrôle. GitLab n'était pas
    touché (fichier à la racine) ; le passage de GitLab à GitHub l'était, il passe aussi. Trois tests sous QUA-237 ;
  - DRWIL-031 lit l'exemple dans le README du paquet, le joue et compare chaque verdict annoncé, avec son code de
    sortie. Il échoue sur l'ancien texte (`GOVERNANCE: FAIL` au lieu de `GOVERNANCE: MANUAL REVIEW REQUIRED`) ;
  - deux intentions notées : `docs/intentions/init-avant-fusion-perd-les-reglages.md` et
    `docs/intentions/montee-de-version-package-json.md`.
- **Relecture du diff depuis `e73114b3`** (trois passes, 5 constats) :
  - Passe 1, `MINOR` — `README.md` disait « now or later » sans dire que, sans branche principale (dossier vide),
    `init` laisse la CI non commitée. Corrigé : fusionner l'installation dans la branche principale d'abord.
  - Passe 1, `MINOR` — le README du paquet annonçait « the failing output » ; `verify` n'en montre que les trois
    dernières lignes. Corrigé.
  - Passe 1, `MINOR` — une fonction du test marquée `async` sans raison. Corrigé.
  - Passe 1, `OBSERVATION` — « (if present) » dispensait aussi du contrôle des chemins les autres fichiers cités sur la
    même ligne de la carte. Corrigé en passe 2 : une ligne à part.
  - Passe 2, `MINOR` — le correctif touchait `packages/drwil/src/render.ts`, couvert par l'attestation de QUA-064, et le
    code pour un texte fixe. Corrigé : une ligne du gabarit, aucun code.
  - Passe 3 : aucun nouveau constat. Preuve : les deux tests ont été vus en échec sur l'ancien état. Biais : le
    correctif ne vaut pas pour une carte écrite par une version antérieure, ni pour une carte du projet antérieure à
    l'installation ; le changelog le dit pour la première.
- **Limite restante** : carte écrite par la 0.11.3 ou avant. `init --ci github` y reste refusé tant que la carte ne cite
  pas `.github/workflows/`. Le lever demanderait de changer la règle de QUA-040 (carte ou contrôle) : choix du demandeur.
- **Prochaine étape** : [session principale] attestation de QUA-041, puis VERIFY, entrée du
  journal (constats et suite) et clôture.
