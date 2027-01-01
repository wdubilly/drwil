# Entretien courant

Fiche permanente pour les petites tâches qui ne justifient pas un chantier
séparé (faute corrigée, petit ajustement local signalé en passant…). Un
sujet qui grossit ou qui demande une décision devient un chantier normal,
listé dans `docs/projects/pending.md`.

Le contrôle au commit signale un fichier de code qu'aucune fiche ne couvre
(rappel de cadrage, sévérité réglable — `docs/ia-first/7-scoping-reminder.md`). Pour une
petite tâche, ajouter son chemin au bloc `cadrage` ci-dessous ; un motif trop
large (`**`, `scripts/*`) est refusé, il faut nommer le fichier ou un motif
précis.

<!-- scope
files:
  - docs/recipes/working-with-branches.md
  - outils/miroirs.json
  - packages/drwil/src/evidence.ts
  - packages/drwil/src/closure.ts
  - packages/drwil/test/kit.test.mjs
  - README.md
  - package.json
  - package-lock.json
  - packages/drwil/package.json
  - packages/drwil/CHANGELOG.md
  - packages/drwil/templates/common/base/.githooks/scope-gate.mjs
  - .githooks/scope-gate.test.mjs
  - packages/drwil/templates/common/base/docs/ia-first.md
  - docs/contracts.md
  - docs/features.md
  - outils/banc.test.mjs
  - outils/verifier-codeowners.mjs
  - docs/architecture.md
  - packages/drwil/test/guarantees.test.mjs
  - packages/drwil/test/shards-proposal.test.mjs
  - packages/drwil/src/guarantees-e2e-tools.ts
-->

## À faire

Petites tâches reprises de l'index le 2027-01-01 ; une ligne sort d'ici quand sa tâche entre au journal ci-dessous.

- Avant la 0.12.0, documenter `drwil serve` dans `packages/drwil/README.md`, qui décrit chaque autre commande : une section ou une ligne
  dans la liste des commandes.
- Dans `docs/recettes/README.md`, dire qu'en mode `solo` la note « sans verdict » d'une release directe est le corps de la release
  GitHub, sans branche ni PR (`QUA-079`) ; en `team`, elle arrive par la PR.
- Dans `.githooks/state-validate.mjs` (gabarit, puis copie), le commentaire de `merge_cancelled` dit encore « until a reopening succeeds
  or back in SCOPING » : la marque tombe aussi quand `node .githooks/merge-auto.mjs` voit la fusion programmée sur sa PR (`QUA-181`).
  Au même moment, décider si le contrôle `tests-qua-181` joue aussi `.githooks/merge-auto.test.mjs`, qui teste cette marque.

## Journal

| Date | Tâche | Statut |
|---|---|---|
| 2026-10-06 | Le `.gitignore` du gabarit était absent du paquet npm (npm retire tout `.gitignore`) : livré sous le nom `gitignore`, renommé à l'installation (`packages/drwil/src/index.ts`) ; test via `npm pack --dry-run`. | fait |
| 2026-10-14 | Renvois vers la fiche « Protéger master » supprimée, remplacés par le journal du 2026-10-13 (`docs/recipes/working-with-branches.md`, `outils/miroirs.json`). | fait |
| 2026-10-16 | Caviardage des clés privées en temps linéaire (`packages/drwil/src/evidence.ts`) : le motif paresseux « BEGIN … END » était quadratique sur une entrée qui répète BEGIN sans END (alerte CodeQL #1, `js/polynomial-redos`, réapparue en déplaçant le code et bloquant la PR #98, remplacée par ce correctif). Recherche BEGIN puis END suivant ; une clé chiffrée à l'ancienne (tirets dans l'en-tête) reste caviardée en bloc ; test : 1 927 ms avant, 16 ms après. | fait |
| 2026-10-21 | Lecture du commit vérifié d'une preuve de clôture en temps linéaire (`packages/drwil/src/closure.ts`) : `\s*:?\s*` était polynomial sur une ligne « **Commit vérifié** » suivie de nombreux espaces (alerte CodeQL `js/polynomial-redos`, bloquant la PR #197 par un fil de revue non résolu) ; quantificateurs bornés, les deux formats (français avec espace avant les deux-points, anglais sans) restent lus. | fait |
| 2026-10-17 | README racine en retard sur la clôture du chantier consommation : étape CLOSING sans la consommation enregistrée, ligne `/drwil-usage` d'avant la mesure automatique, « Current status » qui présentait la 0.6.0 comme sortie alors que la dernière release est la 0.5.1 (`README.md`). Ordre de réalisation de l'index : points 3 et 4 marqués faits, comme la vague 2. | fait |
| 2026-10-22 | Montée de version 0.6.10 (`package.json`, `package-lock.json`, `packages/drwil/package.json`) : « Unreleased » du `CHANGELOG` renommée, le chantier des critères durables et le correctif ReDoS partent en release directe. | fait |
| 2026-10-22 | La note de recette d'une version (`docs/recettes/`) échappe à la barrière de périmètre (`OUT_OF_SCOPE`, gabarit de `.githooks/scope-gate.mjs`) : commitée par plomberie par `.githooks/recette-note.mjs`, sans trailer `Drwil-Brief` ni fiche active, elle était refusée en CI (PR #199, note de la v0.6.10). Mené par un chantier dédié : voir le journal (`docs/projects/journal.md`, 2026-10-22, « La note de recette échappe à la barrière de périmètre »). | fait |
| 2026-10-22 | Montée de version 0.7.0 (`package.json`, `package-lock.json`, `packages/drwil/package.json`) : « Unreleased » du `CHANGELOG` renommée ; mineure parce que les garanties obligatoires peuvent faire passer en FAIL un projet qui passait. Examen avant le tag : `docs/features.md` rédigé (squelette jusqu'ici), `README.md` présente `drwil guarantees` ; release directe. | fait |
| 2026-10-23 | Motif du verdict d'erreur dans le test QUA-108 (copie du mini-banc préparée comme chez un utilisateur réel, `outils/banc.test.mjs`) : il attendait `GOVERNANCE: ERROR` alors que le libellé réel est `GOVERNANCE: VERIFY ERROR` (`packages/drwil/src/verdict.ts`), ce qui faisait échouer la CI de la PR #213 ; motif élargi au libellé réel. | fait |
| 2026-10-24 | Alerte CodeQL n°9 (`js/incomplete-sanitization`) bloquant la PR #218 : la fonction `echapper` du contrôle de CODEOWNERS (`outils/verifier-codeowners.mjs`) n'échappait pas l'antislash ; classe complétée (antislash et autres métacaractères). Inoffensif jusqu'ici, `compiler` refusant déjà tout motif contenant `\`. | fait |
| 2026-10-25 | Montée de version 0.8.0 (`package.json`, `package-lock.json`, `packages/drwil/package.json`) : « Unreleased » du `CHANGELOG` renommée ; mineure parce que de nouveaux refus (hook de lecture du registre/journal, garde shell élargie) peuvent bloquer ce qui passait. Examen avant le tag (QUA-098) : `README.md` (« Current status »), `docs/features.md` (garde-fous, contexte de l'agent, rattachement du code existant, réouverture) et `docs/architecture.md` (gardes et sous-agent de Claude Code, réouverture) mis à jour ; release directe. | fait |
| 2026-10-26 | Montée de version 0.9.0 (`package.json`, `package-lock.json`, `packages/drwil/package.json`) : « Unreleased » du `CHANGELOG` renommée ; mineure parce qu'elle ajoute des fonctionnalités (worktree par chantier, file parallèle, reprise des verdicts, `verify` en parallèle, durée des contrôles) et un nouveau refus (clôture refusée pour un hook modifié non déclaré) qui peut bloquer ce qui passait. Examen avant le tag (QUA-098) : `README.md` (« Current status ») et `docs/features.md` (reprise des verdicts, parallélisme, durées, worktree et file parallèle, hook non déclaré, fusion attendue) mis à jour ; `docs/architecture.md` déjà à jour (`.githooks/worktree.mjs`, `.githooks/close-branches.mjs`, `.githooks/fingerprints.mjs`) ; release directe. | fait |
| 2026-10-27 | Montée de version 0.10.0 (`package.json`, `package-lock.json`, `packages/drwil/package.json`) : « Unreleased » du `CHANGELOG` renommée ; mineure parce que les hooks d'agent installés changent de forme (deux hooks découpés, nouveaux fichiers à la mise à jour) et que l'`AGENTS.md` installé devient un aiguillage court ; release directe. | fait |
| 2026-11-05 | Montée de version 0.11.0 (`package.json`, `package-lock.json`, `packages/drwil/package.json`) : « Unreleased » du `CHANGELOG` renommée, une « Unreleased » vide gardée au-dessus ; mineure parce qu'elle ajoute des fonctionnalités (`drwil contracts add|adopt`, `drwil report`, `drwil attest-poll`, `verify --failed`, lots, `.githooks/merge-auto.mjs`, `release.mode`) et de nouveaux refus (barrière de périmètre bloquante à l'installation, `verify` en FAIL sous les garanties tant qu'elle ne l'est pas). Examen avant le tag (QUA-098) : `README.md` (« Current status ») et `docs/features.md` (installation commitée, `verify --failed`, `doctor`, `contracts add|adopt`, `report`, `attest-poll`, fusion automatique, lots, `release.mode`) mis à jour ; `docs/architecture.md` déjà modifié depuis la 0.10.0. | fait |
| 2026-11-24 | Montée de version 0.11.2 (`package.json`, `package-lock.json`, `packages/drwil/package.json`) : « Unreleased » du `CHANGELOG` renommée, une « Unreleased » vide gardée au-dessus, avec « Updating to 0.11.2 » (première passe complète des contrôles) et « Known limits » (gain de `parallel` non démontré, `stdin` de plus de 128 Ko) ; patch parce que la 0.11.2 ne change que ce qui est fusionné depuis la `v0.11.1` (gestes humains depuis le chat, cadrage en BUILD, contrôles de contrats groupés, tranches dès le départ, installation dans un dépôt existant, accélération des contrôles). Examen avant le tag (QUA-098) : `README.md` (une phrase sur la 0.11.2) et `docs/features.md` (section « Ce qu'apporte la 0.11.2 ») mis à jour ; release directe. Reste, gestes humains : la publication (CI sur les trois systèmes, `--dry-run`, `node .githooks/create-release.mjs`), puis la mise à jour de marinade-poulet par `npx drwil init` sur une branche dédiée, sans rien pousser sans l'accord du demandeur. | fait |
| 2026-11-25 | Les deux fichiers de tests `packages/drwil/test/guarantees.test.mjs` et `packages/drwil/test/shards-proposal.test.mjs` importaient des modules par un chemin absolu (`await import(join(MOTEUR, …))`) : sous Windows, `import()` exige une URL `file://` (`ERR_UNSUPPORTED_ESM_URL_SCHEME`, protocole `d:`). Le workflow de release lancé sur `master` (run 45563996311, commit `6a1975b`, `kit-tests (windows-latest)`) était rouge ; la CI d'une PR ne le voyait pas, car elle reprend des verdicts et saute ces tests. Défaut venu du chantier des contrôles lents découpés dès le départ (commit `5452366d`). Cinq `import()` enveloppés dans `pathToFileURL(…).href`, comme les autres tests du paquet ; aucune attente de test modifiée ; rejoué sous Linux seulement, la preuve Windows est le workflow relancé sur `master` après fusion. | fait |
| 2026-11-25 | Deux défauts Windows du workflow de release (run 45593760758, commit `8478753`, révélés une fois les tests chargés) : la fiche e2e écrite par `drwil guarantees` montrait un chemin imbriqué avec `\` (`join` devenu `posix.join`, `packages/drwil/src/guarantees-e2e-tools.ts`, défaut du produit, `QUA-320`) ; le test de comptage de la même table construisait sa commande avec `echo '…'`, que `cmd.exe` lit avec ses apostrophes (script Node, `packages/drwil/test/guarantees.test.mjs`, aucune attente changée). Rejoués sous Linux (36/36) et sous Windows (Node 22.15.1, les 3 tests `QUA-320`) avant la PR. `CHANGELOG` : les correctifs restés sous « Unreleased » (mise à jour de l'adoptant, bash 3.2) et celui-ci passent dans la section 0.11.2, datée du 2026-11-25. | fait |
