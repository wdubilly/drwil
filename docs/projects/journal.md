# Journal des chantiers clôturés

Résumé condensé de chaque fiche `docs/projects/` une fois son Statut passé
à « fait » (toute la fiche, pas un simple point parmi d'autres d'une fiche
qui reste ouverte par ailleurs). La fiche détaillée est alors supprimée :
plus d'historique complet en clair dans le dépôt, mais rien n'est perdu —
`git log --follow -- docs/projects/<fiche>.md` (ou le commit/la PR de
clôture cités ci-dessous) retrouve le texte intégral à tout moment.

Objectif : garder `docs/projects/` léger (fiches actives seulement) sans
sacrifier la traçabilité, qui reste de toute façon dans git. Voir la
recette `docs/recipes/working-with-branches.md`, section « Clôturer ».

Une entrée par chantier clôturé, la plus récente en dernier.

Les numéros de PR cités avant le 2026-10-09 renvoient au dépôt privé
archivé `wdubilly/drwil-archive` : le dépôt public, ouvert ce jour-là après
réécriture de l'adresse e-mail des commits, recommence à la PR #1.

## 2026-10-04 — Vérifier la cohérence entre case de l'index et statut de la fiche

- **Décisions clés** : avertissement non bloquant (QUA-015) quand une
  case de `docs/projects/pending.md` est cochée/ouverte alors que le
  Statut de la fiche citée dit le contraire.
- **Clôturé par** : commit `b2751b4`.

## 2026-10-04 — Rappeler quand un audit (opportunité, risques) est périmé

- **Décisions clés** : rappel non bloquant (> 30 jours depuis le dernier
  scan) dans le tableau de bord et dans `.githooks/run-checks.mjs`.
- **Clôturé par** : commit `6661e37`.

## 2026-10-04 — Informer de ce que drwil peut faire au-delà de la gouvernance

- **Décisions clés** : indexer dans `AGENTS.md`/`README.md` les recettes
  déjà livrées (audit, tableau de bord, suivi de coût, découverte de
  valeur) pour qu'un humain les découvre sans lire toute la prose.
- **Clôturé par** : commit `a3d25f1`.

## 2026-10-04 — Une commande `/drwil` pour découvrir les capacités du kit

- **Décisions clés** : alias `/drwil-xxx` sur les skills pilotage (champ
  `name:` du frontmatter, cohabite avec l'invocation par nom de dossier)
  + skill générique `/drwil` (menu sans argument, renvoi direct avec
  argument). Claude Code seul, les commandes personnalisées ayant
  fusionné avec les skills dans cet outil.
- **Clôturé par** : commits `cbe8a87`/`b123ef6` (PR #3, `d91f16a`).

## 2026-10-05 — Travailler avec des branches et des merge/pull requests

- **Décisions clés** : contrat QUA-017 (pas de travail direct sur la
  branche principale après le premier commit, jamais vérifié en CI),
  recette dédiée FR/EN, gabarits de PR/MR (GitHub, GitLab).
- **Clôturé par** : commits `525c662`/`3e36400` (PR #1, `77a23f9`),
  `34b021a` (PR #2, `f90bd12`).

## 2026-10-05 — Réparer la CI (merges avec job rouge, actions Node 20 dépréciées)

- **Décisions clés** : isoler l'environnement `CI` des commits simulés
  dans les tests (ne pas hériter du `CI=true` du job parent) ; monter
  `actions/checkout`/`actions/setup-node` en v7, Node 20 → 24 (GitHub et
  GitLab, dogfood + templates).
- **Clôturé par** : commit `e5cb4c5` (PR #4, `ee34bc9`).

## 2026-10-05 — Manifeste des fichiers installés + désinstallation propre

- **Décisions clés** : manifeste .drwil/installed-files.json (chemin
  + sha256) écrit/fusionné par `init()`/`apply()`, réutilisé par deux
  mécanismes : la commande `drwil uninstall` (dry-run par défaut, `--yes`
  pour confirmer, fichier modifié depuis l'installation jamais supprimé
  automatiquement) et le nettoyage automatique des fichiers obsolètes de
  `.githooks/` d'une ancienne version du kit (point 3 de
  l'intention « suites-kit-portable » (abandonnée le 2026-10-25), traité avec ce chantier). `docs/projects/`,
  `docs/intentions/`, `docs/recipes/` (et équivalents anglais) jamais
  touchés dans les deux cas.
- **Clôturé par** : PR #6.

## 2026-10-05 — Alerter (et permettre de corriger) une CI cassée sur la branche principale

- **Décisions clés** : la protection de branche GitHub (status checks
  obligatoires avant merge) est indisponible sur ce dépôt (privé, plan
  gratuit) — seule une alerte après coup est possible. Job CI dédié
  `alerter-si-ci-cassee` (GitHub et GitLab, exporté dans le gabarit du
  kit) : ouvre une issue avec un lien vers le run, seulement sur push vers
  la branche par défaut, seulement si un contrôle a échoué, sans
  recréer de doublon. N'empêche pas la fusion, ne corrige pas — alerte
  seulement. Recette docs/recipes/working-with-branches.md mise à jour : vérifier
  les status checks avant de fusionner reste une étape manuelle.
- **Clôturé par** : PR #7.

## 2026-10-05 — Créer une release (tag + note GitHub), tarball npm attaché

- **Décisions clés** : module optionnel (jamais installé par défaut),
  activé en dogfood ; version calculée best-effort (Conventional
  Commits) ; aucun fichier suivi modifié (compatible QUA-017) ; pas de
  déclenchement automatique en CI — activation manuelle sur demande
  explicite, comme un commit/push (revirement du 2026-10-06 initial) ;
  tarball npm (`npm pack`) de chaque paquet publiable attaché comme
  asset téléchargeable à la release (demande ultérieure).
- **Clôturé par** : PR #8 (script + recette), #14 (tarball attaché).

## 2026-10-05 — Skills Copilot CLI (parité fonctionnelle, pas mécanique)

- **Décisions clés** : Copilot CLI déclenche un fichier par motif de
  chemin (`applyTo`), pas par description sémantique comme Claude Code.
  Sur les 13 recettes du kit, seules 2 s'y prêtent nativement (ciblent un
  dossier précis) : route API (`applyTo: "backend/**"`) et écran front
  (`applyTo: "frontend/**"`). Les 11 autres restent couvertes par
  `AGENTS.md`, déjà lu nativement — pas de fichier dédié pour elles.
  Livré via le mécanisme générique de copie `templates/<lang>/tools/<outil>`
  déjà existant, aucun code de générateur ajouté.
- **Clôturé par** : PR #17.

## 2026-10-05 — Extraire l'architecture IA-first complète de run-box-v2 dans le kit

- **Décisions clés** : extraction complète et rendue générique (pas de
  report spécifique à run-box-v2), en 8 lots (tableau de correspondance
  G/P/M/S, AGENTS.md, contrats, recettes, modèles de fiche, cadrage
  réglable par projet, module tableau de bord). Lot 8 : preuve « rien
  perdu » vérifiée sur une copie jetable de run-box-v2 (`apply()` réel,
  aucun écart nécessitant un correctif). Relecture humaine finale
  confirmée le 2026-10-05.
- **Clôturé par** : commit de clôture de ce journal (historique complet
  dans `git log --follow -- docs/projects/extraction-ia-first-run-box.md`).

## 2026-10-05 — `apply()` rafraîchit la mécanique du kit et signale la dérive de prose

- **Décisions clés** : `apply()` réécrit désormais `.githooks/` sans
  condition (toujours mécanique, jamais de prose humaine dedans), signale
  (sans jamais réécrire automatiquement) toute dérive détectée sur les
  fichiers de prose partagée (`AGENTS.md`, `docs/ia-first.md`,
  `docs/contracts.md`...). Lot 2 : nouvelle commande
  `drwil resoudre-derive` qui affiche un diff unifié (LCS, sans dépendance
  externe) fichier par fichier mécanique en dérive, demande confirmation
  interactive (o/N), crée une copie `.bak` avant écrasement, ne crée
  jamais un fichier absent ; `--forcer` court-circuite la confirmation.
- **Clôturé par** : PR #21.

## 2026-10-05 — `init()` crée toujours une branche avant le premier commit (jamais `master`)

- **Décisions clés** : que se passe-t-il si une CI/branch protection
  externe empêche tout push direct sur `master`, y compris pour le tout
  premier commit d'un dépôt fraîchement initialisé ? Réponse tranchée
  « simple » par le demandeur : `init()` crée et bascule systématiquement
  sur une branche de travail (`chantier/installation-kit`) juste après
  `git init`, avant tout commit — personne n'a donc plus jamais besoin de
  pousser sur `master`. QUA-017 simplifié en conséquence : détection de
  branche via `git symbolic-ref --short HEAD` (fonctionne avant le tout
  premier commit), plus d'exception de bootstrap.
- **Clôturé par** : PR #22.

## 2026-10-05 — Garder le commit rapide sans perdre de contrôle

- **Décisions clés** : au pre-commit seulement, un contrôle du projet qui
  déclare `chemins` est reporté si aucun fichier indexé n'y correspond
  (affiché « non exécuté », QUA-013) ; pre-push et CI lancent toujours tout
  (QUA-019). Motifs partagés dans `.githooks/glob.mjs`. Dépôt : doublon
  `npm test` supprimé, `chemins` élargis aux fichiers racine dont dépend le
  contrôle. Tests du kit : dossiers temporaires supprimés après chaque test
  (7919 restes avaient épuisé les inodes de `/tmp`), gardés si le test
  échoue. Commit de doc seule : 0,7 s au lieu d'environ 37 s. Dépôt et
  gabarit (QUA-018).
- **Écarté** : limiter le déclenchement CI à `pull_request` (PR #32, fermée
  sans fusion) — `push` teste la tête de branche, `pull_request` le résultat
  de la fusion : ce ne sont pas des doublons, en supprimer un crée un trou.
  La qualité prime sur la vitesse. [décision utilisateur]
- **Reste** : note de version (ligne ouverte dans l'index).
- **Clôturé par** : PR #31, commit `2b60585`.

## 2026-10-06 — Un seul numéro de version (paquet, tag, `--version`)

- **Décisions clés** : `package.json` est la source unique de la version ;
  le tag en découle (et non l'inverse, qui obligerait le script de release
  à commiter, contraire à QUA-017). `.githooks/create-release.mjs` (dépôt et
  gabarit) pose `v` + la version des paquets npm publiables et refuse, code
  1 même en `--dry-run`, un tag existant, une version qui n'augmente pas ou
  des paquets en désaccord ; sans paquet npm, calcul d'après les commits
  inchangé. `drwil --version` lit `package.json`. [décision utilisateur]
- **Écarté** : remplacer l'asset de la release `v0.2.1` par un paquet
  construit après coup — il aurait attaché un code plus récent à un tag
  plus ancien ; `v0.2.1` garde son asset, avec une note sur son `0.0.1`.
- **Résultat** : `v0.3.0`, première release posée par le script avec tag,
  tarball (`drwil-0.3.0.tgz`) et `--version` identiques.
- **Clôturé par** : PR #45 (`1191946`) et #47 (`347a75e`), release `v0.3.0`.

## 2026-10-09 — Gouvernance : machine d'état et double barrière

- **Décisions clés** : état de gouvernance local, ignoré par Git,
  `.drwil/state.json` (si présent), ne contenant que des références (activité,
  fiche active, demande) ; l'attente active est une fiche existante, son
  périmètre est son bloc `cadrage`. Transitions linéaires avec retours
  (`node .githooks/state.mjs move …`) ; ouvrir une attente, lancer la
  réalisation et clore sont humains par défaut (terminal interactif ;
  réglage `transitions`). Barrière au commit : hors fiches et attestations,
  un commit n'est accepté qu'en `REALISATION` et dans le cadrage lu dans
  `HEAD` (élargir = commit séparé) ; trailer `Drwil-Attente` rejoué au
  push, en CI et par `drwil verify`. Clôture sur l'évidence de `drwil
  verify --evidence` (PASS ou ATTESTED, sur `HEAD`, arbre propre).
  Sévérité `barriere` : `bloquant` ici, `avertissement` à l'installation,
  `off` coupe toute la gouvernance ; `drwil uninstall` liste l'état local
  et ne le supprime qu'avec `--yes`. [décisions utilisateur]
- **Garantie visée** : triche détectable et refusée hors du poste, pas
  impossible (un agent qui a le shell peut toujours réécrire l'état local).
- **Limites** : la CI ne rejoue que le périmètre (l'activité est locale) ;
  le préfixe `!` de Claude Code ne fournit pas de terminal interactif.
- **Suites en attente** : citations de fichiers ignorés par Git, voie
  légère pour les petites corrections sous barrière bloquante, vue de
  relecture.
- **Clôturé par** : PR #1 (`9ea50f5`) et la PR de clôture qui retire cette
  fiche.

## 2026-10-09 — Les tests des hooks nettoient leurs dossiers temporaires

- **Décisions clés** : `afterEach` dans `.githooks/state.test.mjs` et
  `.githooks/scope-gate.test.mjs`, sur le modèle des tests du kit (dossiers
  supprimés après un test réussi, gardés et affichés en cas d'échec) ;
  nettoyage au démarrage des tests écarté (risque avec les fichiers de
  test lancés en parallèle, perte du diagnostic). [décisions utilisateur]
- **Résultat** : un passage complet des contrôles laisse 0 dossier dans
  `/tmp` (environ 2 100 avant ; 40 061 accumulés, inodes épuisés le
  2026-10-09).
- **Clôturé par** : PR #3 (`dce7464`).

## 2026-10-10 — Rappel court de l'état de gouvernance, seulement quand il change

- **Décisions clés** : levier 7 de l'intention fluidité. `node
  .githooks/state.mjs reminder` produit un rappel de deux lignes (activité,
  fiche active, périmètre, règle), injecté par le hook de saisie de Claude
  Code (`UserPromptSubmit`) seulement si son empreinte diffère de la
  dernière, gardée dans `.drwil/reminder.json` (si présent ; ignoré par Git, absent ou
  illisible, le rappel est injecté). Les autres outils suivent la consigne
  d'`AGENTS.md` (relancer l'état avant toute modification). Après un résumé
  automatique du contexte, `SessionStart` le couvre déjà. Dépôt et gabarit,
  doc fr/en, 4 tests. [décisions utilisateur]
- **Garantie visée** : barrière comportementale seulement ; la garantie
  reste dans Git (barrière au commit, CI).
- **Suite ouverte** : [décision] Copilot CLI a-t-il un hook de saisie ? À
  vérifier par un test témoin ; sinon, consigne seule.
- **Clôturé par** : PR #9 (`c46452a`) et la PR de clôture qui retire cette
  fiche.

## 2026-10-10 — Tests des contrôles isolés des variables GIT_* du hook

- **Constat** : un hook lancé par `git commit -a` (`GIT_INDEX_FILE`) ou
  depuis un worktree (`GIT_DIR`) faisait agir les dépôts de test, et le
  code testé, sur le dépôt lanceur : échecs à tort avec `-a` ; depuis un
  worktree, commits parasites, `user.name=Test` et `core.bare=true` écrits
  dans le vrai dépôt (réparé à la main, rien de poussé).
- **Décisions clés** : corriger l'environnement des tests, pas les hooks
  (hériter de ces variables y est voulu) ; retirer **toutes** les `GIT_*`
  de `process.env` en tête de chaque fichier de test, car le code testé
  lance aussi `git`. [décisions utilisateur]
- **Résultat** : test de non-régression (relance des tests avec `GIT_DIR`
  et `GIT_INDEX_FILE` vers un dépôt « victime », laissé intact), sauté
  dans les projets générés par les tests du kit (+56 s sinon) ; le commit
  du lot passe avec `git commit -a`. Piège noté : `NODE_TEST_CONTEXT`,
  hérité de `node --test`, empêche un `node --test` enfant de lancer quoi
  que ce soit.
- **Clôturé par** : PR #16 (`f293222`).

## 2026-10-10 — En CLOTURE, une fiche déjà supprimée ne rend pas l'état invalide

- **Constat** : la recette « Clôturer » supprime la fiche ; l'état la
  jugeait ensuite introuvable (état invalide) et refusait le retour en
  CADRAGE.
- **Décisions clés** : tolérer l'absence de la fiche en CLOTURE seulement,
  plutôt que changer l'ordre de la recette ; chemin, extension et modèle
  toujours vérifiés ; contexte et rappel affichent « fiche supprimée
  (clôture) » ; recette à jour (dépôt et gabarit, fr et en).
  [décisions utilisateur]
- **Point tranché ensuite** (2026-10-10) : une fiche terminée ne doit pas
  rester dans `docs/projects/` ; empêcher la récidive est un chantier à
  cadrer (refus au retour en CADRAGE, contrôle bloquant).
- **Clôturé par** : PR #17 (`3c5e31a`).

## 2026-10-10 — Fiches terminées restées en place, condensées a posteriori

Cinq chantiers finis dont la fiche n'avait jamais été condensée ; ils
restaient proposés au lancement. Condensés ce jour-là (dates de fin
d'origine entre parenthèses).

- **Signaler les couches par défaut non détectées** (2026-10-04) : sur un
  `init` sans stack détectée, le kit annonce les couches écrites par défaut
  (backend, frontend) et rappelle `--layers`. 2 tests. Commit `52bb22b`.
- **Le kit devient le paquet `drwil`** (2026-10-04) : drwil *est* le kit ;
  dossier `packages/drwil/`, paquet et bin `drwil`, citations mises à jour.
  La publication npm reste une décision ouverte, portée par
  `docs/intentions/packager-kit-ia-first.md`.
- **Faux positif QUA-017 sur un push de tag** (2026-10-05) : le pre-push
  ne bloque plus un push qui ne contient que des tags (il regarde les
  références réellement poussées) ; releases débloquées (`v0.2.0`,
  `v0.2.1`, `v0.3.0`).
- **Journaliser la clôture des chantiers** (2026-10-05) : une fiche
  entièrement terminée est condensée dans ce journal puis supprimée, sa
  ligne retirée de l'index — recette `docs/recipes/working-with-branches.md`,
  section « Clôturer ».
- **Fluidité, levier 1 : lancer depuis le chat** (2026-10-10) : `/drwil-lancer`
  ouvre un sondage des fiches cadrées, la réponse humaine (lue par un hook)
  passe en REALISATION ; un sondage pré-rempli est refusé ; repli au
  terminal `node .githooks/state.mjs start` ; clôture sans geste humain
  sur évidence de verify. L'élargissement du cadrage reste un commit
  séparé, à montrer par la vue de relecture
  (docs/intentions/vue-de-relecture.md). [décisions utilisateur] PR #10.

## 2026-10-10 — Intégration agent de `drwil verify`, sans franchir la frontière d'attestation

- **Décisions clés** : `drwil verify` est la primitive qu'un agent utilise
  pour savoir si son travail est gouverné, sans rendre drwil dépendant d'un
  agent ; l'agent produit des preuves, drwil les vérifie, l'humain seul
  atteste. [décisions utilisateur]
- **Résultat** : `drwil verify --agent` (verdict présenté à l'agent,
  `packages/drwil/src/agent.ts`) ; argument `verify` du skill `/drwil`
  (fr, en), sans argument `attest`, consigne dans `AGENTS.md` ; tests de la
  frontière d'attestation (`--yes`, stdin redirigé, script, leurres) ; doc
  « Workflow agent / humain ». Essai réel : attestations humaines du
  2026-10-09 sur ce dépôt. Lots 1 à 5 faits le 2026-10-06 et le
  2026-10-09 ; fiche condensée le 2026-10-10 (elle passait pour terminée à
  cause d'un « essai réel fait » dans son statut).

## 2026-10-10 — Une fiche terminée ne reste pas dans docs/projects/

- **Constat** : cinq fiches terminées étaient restées en place, proposées
  au lancement ; la détection de « terminée » cherchait « fait » n'importe
  où dans le statut (faux positifs et faux négatifs).
- **Décisions clés** : seul `**Statut** : terminé le AAAA-MM-JJ` vaut
  terminée (`statutFiche`, définition unique d'`.githooks/state.mjs`,
  importée par check-docs) ; `référence — …` pour une fiche qui n'est pas
  un chantier (`docs/projects/kit-mechanics.md`), jamais proposée au lancement ;
  retour `CLOTURE → CADRAGE` refusé et erreur check-docs tant qu'une fiche
  terminée est encore là ; la fiche « intégration agent de verify »
  condensée. [décisions utilisateur]
- **Résultat** : à la clôture de ce chantier, la fiche marquée terminée a
  bien été refusée (retour en CADRAGE et check-docs) jusqu'à sa
  condensation.
- **Suite** : un sondage `/drwil-lancer` ordonné (priorité de l'index,
  fiches non prêtes signalées, ordre des intentions), à cadrer.
- **Clôturé par** : PR #20 (`bfe4011`).

## 2026-10-10 — /drwil-lancer propose les fiches dans le bon ordre

- **Constat** : le sondage listait les fiches sans ordre ni état de
  préparation ; la recommandation tenait à la mémoire de l'agent.
- **Décisions clés** : fiches prêtes (aucune `[décision]` ouverte) d'abord,
  puis par priorité de l'index (`P2` sans tag) ; les non prêtes en fin,
  avec ce qu'il reste à trancher ; l'ordre proposé des intentions départage
  par la consigne du skill (pas de calcul) ; les intentions P1 non cadrées
  sont citées « à cadrer » dans le message du sondage. [décisions
  utilisateur]
- **Résultat** : `node .githooks/state.mjs briefs --json` donne `priorite`,
  `decisions`, `prete` et trie ; skill de lancement et doc à jour (dépôt,
  gabarit fr et en).
- **Clôturé par** : PR #22 (`5957f51`).

## 2026-10-10 — Fusion autorisée au lancement : un seul geste humain par chantier

- **Constat** : l'agent fusionnait déjà avec le jeton du mainteneur ; le
  geste humain de fusion se réduisait à un « oui », alors que la doctrine
  en fait la décision d'acceptation.
- **Décisions clés** : déplacer la décision au lancement (voie
  intermédiaire avant la fabrique autonome) ; seconde question du sondage
  (`drwil-fusion`), lue par le hook ; `fusion_autorisee` dans l'état local,
  posé seulement par un lancement humain, gardé jusqu'à CLOTURE ; condition
  verify PASS, tous niveaux de risque ; en CLOTURE, `gh pr merge --auto
  --merge` ; réglages « Allow auto-merge » et suppression automatique des
  branches activés. [décisions utilisateur]
- **Résultat** : lot 1 par la PR #24 ; essai réel (lot 2) : ce chantier,
  lancé avec « Fusion automatique », a sa PR #25 programmée en fusion
  automatique dès la clôture.
- **Limite** : tant que l'agent partage l'identité du mainteneur, la
  garantie reste comportementale (voir docs/intentions/fabrique-autonome.md).
- **Clôturé par** : PR #24 (lot 1) et PR #25 (essai, fusion automatique).

## 2026-10-10 — Un chemin cité ignoré par Git ne vaut pas preuve

- **Constat** : check-docs acceptait en local un chemin cité qui n'existait
  que comme fichier ignoré par Git (état local, évidences) ; la CI, sans ce
  fichier, échouait (2026-10-09, puis PR #11 et #13 le 2026-10-10). La
  mention « (si présent) » n'était reconnue que sur la même ligne.
- **Décisions clés** : erreur en local, comme en CI (un seul appel à
  `git check-ignore`, qui ne signale pas un fichier suivi) ; « (si
  présent) » reconnu aussi sur la ligne suivante. [décisions utilisateur]
- **Résultat** : test du kit reproduisant le cas du 2026-10-09 ; dépôt et
  gabarit identiques. Lancé avec « Fusion automatique ».
- **Rouvert le même jour** : la CI Windows refusait le test (chemins envoyés
  à `git check-ignore` avec des barres obliques inversées, non reconnus
  comme ignorés) ; le ruleset a bloqué la fusion automatique, désarmée
  avant le correctif ; chemins au format « / », CI Windows verte avant la
  nouvelle clôture.
- **Clôturé par** : PR #26 (`7dde03e`, correctif Windows `172b9f8`).

## 2026-10-10 — QUA-017 ne bloque plus la suppression d'une branche distante

- **Constat** : depuis `master`, `git push origin --delete <branche>` était
  refusé par le pre-push (« travail direct sur la branche principale ») ;
  faux positif cousin de celui du push de tag, contourné deux fois ce
  jour-là par l'API GitHub.
- **Décisions clés** : le pre-push reconnaît une suppression (SHA local
  fait de zéros) ; un push de tags et/ou de suppressions seulement ne
  déclenche pas QUA-017, avec un message dédié du moteur ; la suppression
  de la branche principale est laissée au ruleset de l'hébergeur ; un push
  mixte reste contrôlé. [décisions utilisateur]
- **Résultat** : test du kit (cas du 2026-10-09) ; dépôt et gabarit ; CI
  verte sur les trois OS **avant** la clôture. Lancé avec « Fusion
  automatique ».
- **Clôturé par** : PR #27 (`e3e87f4`).

## 2026-10-10 — Des garde-fous qui tiennent sans compter sur la mémoire de l'agent

- **Constat** (2026-10-06) : un changement de mécanique proposé sans fiche
  n'avait été arrêté par rien ; QUA-016 était en « avertissement » avec du
  code orphelin, « Tout vérifier » pointait un ancien lanceur qui avalait
  les échecs, et les hooks Claude Code du dépôt n'étaient pas branchés.
- **Décisions clés** : QUA-016 bloquant (dépôt et défaut du gabarit, sans
  écraser le réglage des projets existants) ; restes obsolètes supprimés ;
  hooks branchés, refus avant écriture d'un fichier de code hors fiche.
  Le 2026-10-10, lot 3 (« un changement de code a sa fiche ») jugé couvert
  par QUA-016 et la barrière de périmètre rejouée en CI : pas de contrôle
  supplémentaire. Trou connu : une fiche de référence (mécanique du kit)
  couvre tout `.githooks/`. [décisions utilisateur]
- **Clôturé par** : lots 1 et 2 par la PR #46 de l'ancien dépôt
  (2026-10-06) ; clôture par la PR de ce chantier.

## 2026-10-11 — Un livrable qui ne ralentit ni ne casse l'utilisateur

- **Principe** (demandeur, 2026-10-10) : distinguer ce qu'on livre et ce
  dépôt, qui éprouve la solution ; ne ralentir ni casser l'utilisateur.
- **Décisions clés** : les tests des hooks (`.githooks/*.test.mjs`) ne sont
  plus livrés — ils restent ici, et une mise à jour les supprime chez un
  projet s'ils sont intacts ; le contrôle répond « non applicable » sans
  rien afficher. Réglage unique `nouvellesExigences` : `bloquant` pour une
  installation neuve, `avertissement` pour un projet existant (posé par
  `apply` s'il manque, jamais durci) — appliqué aux citations de fichiers
  ignorés par Git ; ce dépôt à `bloquant`. Budget de temps au commit d'un
  projet équipé mesuré puis fixé à 1 500 ms (mesures : 107 à 369 ms selon
  l'OS). [décisions utilisateur]
- **Relance** : un commentaire du moteur citait la fiche (dans le gabarit,
  une fiche du dépôt absente des projets) ; corrigé avant la clôture.
- **Clôturé par** : PR #31 (`8b23067`).

## 2026-10-11 — Couverture des hooks de gouvernance mesurée et garantie

- **Besoin** (demandeur, 2026-10-10, priorité 0) : les hooks
  (`.githooks/*.mjs`), qui gouvernent, n'étaient pas mesurés (37 % des
  lignes au lancement).
- **Décisions clés** : cible 100 % d'emblée, seuil bloquant une fois
  atteint ; QUA-004 étendu (un seuil par périmètre : `packages/drwil` et
  hooks) ; mesure propre à ce dépôt, non livrée. Au lieu d'exclusions
  `c8 ignore`, code inatteignable retiré et code intestable rendu
  testable, gabarit compris : `.githooks/run-checks.mjs` prend sa racine
  du dépôt git du dossier courant (plus de l'emplacement du script),
  logique de `.githooks/check-code-rules.mjs` et
  `.githooks/check-file-size.mjs` exposée,
  replis silencieux après git retirés de `.githooks/scope-gate.mjs` (un échec casse
  le contrôle au lieu de le faire passer à vide). [décisions utilisateur]
- **Résultat** : 100 % lignes, branches, fonctions et instructions sur
  les 14 hooks (contrôle `couverture-hooks`, `npm run test:hooks:coverage`) ;
  une fonction non testée ajoutée à un hook fait échouer le contrôle.
  Relevé en route : la référence `origin/HEAD` d'un clone n'était jamais
  éprouvée par la barrière de périmètre.
- **Clôturé par** : la PR de ce chantier (branche `chantier/couverture-hooks`).

## 2026-10-11 — Dépôt et gabarit identiques, frontière du livrable vérifiée

- **Besoin** (demandeur, 2026-10-10, priorité 0) : garder identiques les
  copies du gabarit utilisées par ce dépôt reposait sur un `cp` à la main.
- **Décisions clés** : miroirs dérivés des règles d'installation, écarts
  voulus déclarés avec leur raison dans `outils/miroirs.json` ; le dépôt
  utilise les réglages Claude qu'il livre ; le contrôle `miroirs-gabarit`
  devient la preuve automatique (partielle) de QUA-018. À la question
  « est-ce bien vrai ? », pas d'attestation sur une preuve surestimée :
  fichiers d'un seul côté et jobs de CI vérifiés (une fuite de job du dépôt
  vers le gabarit est refusée) ; puis frontière du contenu livré : aucune
  référence à l'historique interne de drwil dans `packages/drwil/templates/`
  (PR, décisions datées, ADR, lots, projet d'origine, fiches du dépôt),
  occurrences nettoyées sans changement de comportement. QUA-018 écrit ce
  que le contrôle prouve et ce qu'il ne voit pas ; ré-attesté par le
  demandeur pour cette seule portée. [décisions utilisateur]
- **Relevé en route** : la recette livrée de travail en branche omettait le
  job `alerter-si-ci-cassee` (corrigé FR et EN) ; deux recettes du dépôt
  étaient des ébauches appauvries ; `docs/architecture.md` du dépôt n'a
  jamais été personnalisé.
- **Suites à décider** : `DRWIL-012` encore affiché par deux messages
  livrés ; supprimer la duplication elle-même (le dépôt s'installe
  lui-même, ou hooks générés au build) ; le contrôle juge l'arbre de
  travail, pas seulement l'index ; outiller SEC-006 (`npm audit`, fait le
  même jour, voir plus bas).
- **Clôturé par** : la PR de ce chantier (branche
  `chantier/depot-gabarit-identiques`).

## 2026-10-11 — Refus de l'option globale -c de git recalibré (réglages Claude livrés)

- **Besoin** : le motif de refus large des réglages Claude livrés bloquait
  aussi la création de branche, la réutilisation d'un message de commit et
  tout texte cité contenant ces mots (trois faux positifs le même jour,
  chacun contourné par une exception accordée par le demandeur).
- **Décision clé** : refuser l'option seulement quand elle suit directement
  git ; placée après une autre option globale, elle ne correspond à aucune
  autorisation (toutes des préfixes de sous-commande) et Claude Code
  demande l'accord. Faits vérifiés dans la documentation des permissions
  de Claude Code. [décision utilisateur]
- **Preuves** : test du paquet (règle en tête présente, motif large absent,
  autorisations git restées des préfixes ; il échoue si l'ancien motif
  revient) ; dans une session réelle, une branche se crée sans exception
  et `git -c core.pager=cat status` reste refusé.
- **Clôturé par** : la PR de ce chantier (branche `chantier/regle-git-c`),
  fusion manuelle choisie au lancement.

## 2026-10-11 — SEC-006 prouvé par un audit des dépendances

- **Besoin** : SEC-006 (pas de dépendance vulnérable connue) ne reposait
  que sur une attestation humaine du 2026-10-09, sans note ni outil.
- **Décisions clés** : une faille high ou critical bloque, moderate et low
  sont affichées ; toutes les dépendances (production et développement) ;
  registre injoignable = échec explicite « audit non exécuté », jamais
  vert ; ce dépôt seulement (le gabarit invite déjà chaque projet à
  déclarer son audit). [décisions utilisateur]
- **Résultat** : outils/audit-dependances.mjs lit la sortie JSON de
  `npm audit` (même code de sortie pour une faille et un registre
  injoignable : seule la sortie les distingue) ; contrôle
  `audit-dependances` au commit (si le manifeste, le verrou ou l'outil
  changent), au push et en CI. SEC-006 passe en PASS sans attestation :
  `drwil verify` rend 6 PASS, 5 ATTESTED. Sur ce dépôt : aucune faille.
- **Clôturé par** : la PR de ce chantier (branche
  `chantier/outiller-sec-006`).

## 2026-10-11 — Rangement : quatre intentions réalisées retirées de docs/intentions/

Intentions déjà réalisées, restées dans `docs/intentions/` et absentes de
l'index ; texte intégral dans l'historique git
(`git log --follow -- docs/intentions/<nom>.md`).

- **Audit de risques et dette technique** (fait le 2026-10-04) : recette et
  skill livrés (FR et EN), testés sur drwil (`docs/audit-risques.md`).
- **Découverte de valeur produit** (réalisée, statut resté « cadré — prêt
  à implémenter ») : recette `docs/recipes/discover-product-value.md`,
  skill et version livrée existent.
- **Suivi de la consommation de tokens par lot** (fait le 2026-10-04) :
  recette `docs/recipes/track-consumption-per-increment.md`, skill, tableau de
  bord.
- **Travail en branches et merge/pull requests** (tranché et clôturé le
  2026-10-05) : recette `docs/recipes/working-with-branches.md`.

## 2026-10-11 — docs/architecture.md : carte actuelle du dépôt

- **Besoin** : la carte du dépôt était restée au modèle d'installation
  (« à décrire »).
- **Décision clé** : une carte courte de l'existant maintenant, plutôt que
  d'attendre la fin des restructurations ; elle évolue avec le code
  qu'elle décrit. [décision utilisateur]
- **Résultat** : ce qu'est drwil et pour qui, ses deux casquettes
  (QUA-018), la CLI et le gabarit du paquet, les hooks, les outils propres
  au dépôt, la forge et les documents de gouvernance ; chaque chemin cité
  existe ; écart déclaré dans `outils/miroirs.json`.
- **Clôturé par** : la PR de ce chantier (branche
  `chantier/architecture-depot`).

## 2026-10-11 — Consigne de fusion automatique : ordre sûr avant le retour en CADRAGE

- **Besoin** : sur la PR #29, la fusion automatique, programmée avant que
  GitHub ait calculé la PR, a été refusée ; l'agent est revenu en CADRAGE
  quand même et l'autorisation a été perdue. Sur la PR #38, une PR en
  retard sur la branche principale n'était pas fusionnable.
- **Décision clé** : inscrire l'ordre sûr dans la consigne, là où l'agent
  la relit (contexte de gouvernance et skill de lancement). [décision
  utilisateur]
- **Résultat** : attendre la PR calculée et la mettre à jour si elle est en
  retard, programmer la fusion, vérifier qu'elle est programmée, et
  seulement ensuite revenir en CADRAGE ; en cas d'échec, rester en CLOTURE.
  FR et EN, dépôt et gabarit ; test du contexte. Appliqué dès la clôture
  de ce chantier.
- **Clôturé par** : la PR de ce chantier (branche
  `chantier/consigne-fusion-auto`).

## 2026-10-11 — Lint, formatage et versions de Node (fin de la vague 1)

- **Besoin** : aucun lint ni formateur ; aucun champ `engines`, et un
  README qui promettait « Node.js 20+ » sans test.
- **Décisions clés** : Biome, outil du dépôt jamais livré ; Node 22 et 24
  déclarés et testés ; tout le code formaté une fois, en un commit isolé.
  [décisions utilisateur]
- **Résultat** :
  - `engines` >= 22 ; Node 22 testé dans le job `checks`, déjà exigé par la
    forge (une ligne de matrice aurait renommé les checks exigés) — vérifié
    en CI sous Node 22.23.3 ;
  - `biome.jsonc` : chaque règle désactivée avec sa raison (gabarits de
    chaînes, `any` des données sans type de `packages/drwil/src/verify.ts` et
    `packages/drwil/src/doctor.ts`, tri
    des imports qui changerait l'ordre d'exécution des modules) ; écarts de
    lint corrigés sans changement de comportement ;
  - formatage en commit isolé (56 fichiers, dépôt et gabarit identiques) ;
    contrôle `lint` (`biome ci`, avertissements bloquants) au commit, au
    push et en CI ; un fichier mal formaté le fait échouer (vérifié).
- **Relevé en route** : une première mesure du formatage était fausse (une
  largeur de ligne hors limites rendait la configuration invalide, rien ne
  s'exécutait) ; corrigée avant toute décision.
- **Clôturé par** : la PR de ce chantier (branche
  `chantier/lint-formateur-engines`).

## 2026-10-11 — Non-régression continue : tests rattachés aux contrats

- **Besoin** : un défaut corrigé gardé par un test seulement par
  discipline ; 18 tests sur 254 portaient l'ID d'un contrat, lien exploité
  nulle part (v1:TST-004).
- **Décisions clés** : rattachement par le nom du test (ID en tête) et par
  le champ « Tests » du contrat (des fichiers), cohérence contrôlée ; la
  règle « défaut corrigé → test vu échouer » est une recette, pas un
  contrôle ; rejeu sur la base seulement en cas d'échec en CI ; ce dépôt
  d'abord, livraison aux projets équipés dans un chantier à part.
  [décisions utilisateur]
- **Résultat** :
  - recette `docs/recipes/corriger-un-defaut.md`, citée dans `AGENTS.md`,
    propre au dépôt ;
  - `outils/verifier-tests-contrats.mjs` (contrôle `tests-contrats`) :
    cohérence dans les deux sens, seuls les préfixes de contrat comptent
    (les tests `DRWIL-…` citent des exigences de fiche) ; QUA-013, QUA-015,
    QUA-016, QUA-017 listent leurs tests (10 rattachés) ; un rattachement
    retiré fait échouer le contrôle (vérifié) ;
  - en CI, un échec des contrôles est rejoué sur la base de la PR :
    annotation « introduit par cette PR » ou « déjà présent », verdict
    inchangé ; éprouvé sur la PR d'essai #48, fermée sans fusion.
- **Relevé en route** : le hook de commit a trouvé un défaut du contrôle
  (exemples de tests écrits dans des chaînes comptés comme tests), corrigé
  en suivant la recette, test vu échouer d'abord. QUA-013 et QUA-015
  ré-attestés par l'humain (empreinte changée par le champ « Tests »).
- **Clôturé par** : la PR de ce chantier (branche
  `chantier/non-regression-continue`).

## 2026-10-11 — Tester la CLI installée depuis le tarball, comme un utilisateur

- **Besoin** : les tests exerçaient le code depuis le dépôt ; rien ne
  vérifiait ce que reçoit un utilisateur (v1:PKG-004, v1:PKG-005).
- **Résultat** : contrôle `tarball` (`outils/tester-tarball.mjs`, propre
  au dépôt) : `npm pack`, contenu comparé à la liste attendue, installation
  dans un projet vierge, puis `drwil --version`, `drwil init --ci github`
  et `drwil verify` (verdict sans FAIL ni ERROR). Registre injoignable :
  non exécuté, jamais vert (QUA-013). Vérifié en réel : un fichier glissé
  dans le paquet et un `bin` cassé le font échouer.
- **Relevé en route** : avec `init` par défaut (`ci: none`), `verify` rend
  ERROR (QUA-013, pas de filet CI) sur un projet neuf ; comportement voulu,
  le projet d'essai déclare donc une CI GitHub.
- **Clôturé par** : la PR de ce chantier (branche `chantier/tester-tarball`).

## 2026-10-11 — Gitleaks en CI : secrets prouvés, contrôle tarball vert

- **Besoin** : relevé sur la PR #50 : sans gitleaks dans le job `checks`,
  SEC-007 (pas de secret dans le dépôt) n'y était jamais prouvé (« non
  exécuté »), et `verify` rendait ERROR dans le projet d'essai du contrôle
  `tarball`, rouge en CI seulement.
- **Décisions clés** : installer gitleaks en CI plutôt que tolérer un
  « non exécuté » dans le contrôle `tarball`. [décision utilisateur]
- **Résultat** : job `checks` : gitleaks 8.21.2 épinglé, archive vérifiée
  par sa somme publiée, installé dans `~/.local/bin` ; en CI, historique
  complet scanné (aucune fuite), `tarball` vert, 0 non exécuté.
- **Clôturé par** : commit `064532e` (fusionné avec la PR #50) et la PR
  de clôture (branche `chantier/cloture-gitleaks-en-ci`).

## 2026-10-11 — Mesurer la consommation de tokens par chantier, sans saisie

- **Besoin** : objectif d'une fabrique sobre en tokens sans aucune mesure ;
  `.drwil/usage.jsonl` rempli à la main (3 lignes).
- **Décisions clés** : rapport à la demande d'abord, ligne automatique à la
  clôture une fois les chiffres jugés fiables (lot 2, rangé dans l'index) ;
  quatre catégories (entrée, sortie, cache lu, cache écrit) plus un total
  pondéré indicatif ; temps actif, pauses de plus de 15 minutes retirées.
  [décisions utilisateur]
- **Résultat** : l’outil `consommation` (propre au dépôt, livré depuis le 2026-10-16 en `.githooks/consumption.mjs`) lit les
  journaux de session de Claude Code du projet et attribue chaque réponse
  à son chantier par la branche git (`chantier/<fiche>`) ; requête comptée
  une fois ; jamais un contenu de conversation affiché (test dédié) ; sans
  journal : « non mesuré » (QUA-013). Cohérent avec le relevé fait à la
  main.
- **Premier constat** (2026-10-11) : le cache lu (contexte relu à chaque
  échange) fait l'essentiel du total pondéré, devant la sortie ; les
  cadrages menés sur la branche principale, en longue session, sont le
  premier poste de la journée.
- **Limites** : Claude Code seulement ; le travail fait hors d'une branche
  de chantier est compté à part, jamais réparti.
- **Clôturé par** : la PR de ce chantier (branche
  `chantier/mesurer-consommation`).

## 2026-10-12 — Le dépôt s'installe depuis son gabarit

- **Besoin** : chaque changement d'un fichier livré se faisait deux fois
  (gabarit et copie du dépôt) ; `miroirs-gabarit` ne faisait que vérifier
  l'égalité des deux.
- **Décisions clés** : le dépôt s'installe lui-même avec la CLI, plutôt que
  des hooks générés au build ; copies versionnées, rafraîchies par une
  commande, plutôt que générées à `npm install` ; premier chantier de la
  vague 4. [décisions utilisateur]
- **Inventaire** (lot 1) : une installation forcée sur une copie du dépôt
  ne diffère que par les 17 écarts déclarés et `.drwil/ia-first.json`.
  `apply --dry-run` n'en voit que 13 (dérive grossière : lignes et
  sections). Défaut corrigé : cinq couches sans dossier dans `layers`.
- **Résultat** : `npm run installer-depot` (`outils/installer-depot.mjs`,
  `--dry-run` pour lister) lance la vraie CLI (`init --force`) dans une
  copie temporaire des fichiers suivis, puis ne recopie que les fichiers
  du gabarit des unités installées, hors écarts déclarés et hors
  `.drwil/` ; modules optionnels recopiés depuis le gabarit. 8 tests, dont
  un avec la vraie CLI. `miroirs-gabarit` indique la commande quand une
  copie dérive ; `AGENTS.md`, la carte et la recette de travail en branche
  disent qu'on n'édite que le gabarit.
- **Éprouvé** : un hook modifié dans le gabarit seul, une commande, et
  `miroirs-gabarit` repasse à 0 problème, `couverture-hooks` à 100 % ; une
  copie modifiée directement est refusée, avec la commande dans le message.
- **Limites** : un fichier retiré du gabarit reste dans le dépôt
  (`miroirs-gabarit` le signale, la commande ne le supprime pas). Défaut du
  livrable signalé, hors de ce chantier : `drwil init`, même sans
  `--force`, réécrit `.drwil/ia-first.json` et remet `layerPrefixes`,
  `codePrefixes`, `extraCodeFiles`, `extraCodeGlobs` et `ciFiles` à leurs
  défauts.
- **Clôturé par** : la PR de ce chantier (branche
  `chantier/depot-installe-par-gabarit`).

## 2026-10-12 — init et apply gardent les réglages d'un projet déjà installé

- **Besoin** : relancer `drwil init`, geste de mise à jour du kit, effaçait
  en silence les réglages du projet : préfixes de code (fichiers sortis du
  rappel de cadrage, QUA-016), langue (documents français installés à côté
  des anglais), outils (cinq réactivés), couches (`backend/`, `frontend/`
  créés), CI, mode, nom. `apply` partait des mêmes défauts. Repéré par
  l'inventaire du chantier précédent.
- **Cause** : `writeConfig` écrivait ces réglages en dur, et la CLI donnait
  un défaut à ses options : une option absente ne se distinguait pas d'un
  choix explicite, la config existante n'était jamais relue.
- **Décisions clés** : corriger avant le refactor de `packages/drwil/src/index.ts` ; une règle
  pour `init` et `apply` (option absente = valeur installée, option passée
  = elle l'emporte) ; `--force` garde la config ; la fusion `init`/`apply`
  en une commande ira avec le passage à l'anglais. [décisions utilisateur]
- **Résultat** : `resolve()` lit la config existante (CI déduite de
  `ciFiles` pour une config sans clé `ci`) ; `writeConfig` reprend les
  réglages saisis et toute clé inconnue du kit ; dossiers et fichiers de
  CI recalculés seulement si la langue ou la CI changent ; options de la
  CLI sans défaut propre, aide et README à jour. 4 tests (init, `--force`,
  apply, CLI, option explicite) vus échouer avant la correction.
- **Limites** : une config antérieure à la clé `tools` garde l'ancien
  défaut (tous les outils) faute de choix enregistré.
- **Clôturé par** : la PR de ce chantier (branche
  `chantier/init-preserve-config`).

## 2026-10-12 — Découper index.ts, etat.mjs et verify.ts, plafond de 400 lignes

- **Besoin** : trois fichiers trop gros, mêlant plusieurs sujets, avant le
  passage à l'anglais qui les touchera tous ; une variable globale reliait
  l'aperçu d'`apply` à l'écriture des fichiers ; le garde-fou de taille
  livré n'était pas adopté par le dépôt.
- **Décisions clés** : plafond de 400 lignes, le défaut du kit (d'où
  verify.ts découpé aussi, aucun plafond hérité) ; etat.mjs découpé en
  fichiers livrés, avec réexports ; un lot par fichier, une PR.
  [décisions utilisateur]
- **Résultat** : 4 tests de caractérisation d'abord (couverture
  d'index.ts 96,2 → 98,4 % des lignes). index.ts 838 → 136 lignes, en
  config.ts, rendu.ts, manifeste.ts, derive.ts, apercu.ts ;
  `simulation` passée en paramètre. etat.mjs 607 → 393, en fiches.mjs
  et etat-textes.mjs (gabarit, installés par `npm run installer-depot`).
  verify.ts 450 → 343, présentation dans verdict.ts. Déplacements par
  tranches de lignes vérifiées, sans recopie à la main. Contrôle
  `taille-fichiers` (QUA-001) au commit, au push et en CI ; un fichier de
  401 lignes refusé. Aucun changement de comportement : 102 tests du
  paquet, 143 des hooks (100 %).
- **Trouvé en route** : les nouveaux hooks devaient rejoindre le bloc
  cadrage des fiches de référence du gabarit (mecanique-ia-first.md,
  kit-mechanics.md), sinon un projet équipé les refusait (QUA-016) — vu
  par la suite du paquet. Tout fichier ajouté à `.githooks/` du gabarit
  doit y être listé. Cadrage élargi deux fois, chaque fois dans un commit
  séparé.
- **Clôturé par** : la PR de ce chantier (branche
  `chantier/refactor-index-etat`).

## 2026-10-12 — Un seul gabarit, en anglais (chantier B du livrable en anglais)

- **Besoin** : le gabarit existait en double (`fr/` et `en/`, 58 fichiers
  chacun), chaque changement s'y faisait deux fois, et l'anglais employait
  encore des termes français.
- **Décisions clés** : le français quitte le livrable ; glossaire de
  l'intention (fiche → brief, chantier → workstream, lot → increment,
  cadrage → scoping dans la prose) ; B avant A ; `lang` devient la langue
  du projet, anglais par défaut ; ce dépôt s'installe en anglais et renomme
  ses dossiers de projet (`docs/projects/`, `docs/contracts.md`,
  `docs/contracts-catalog.md`, `docs/projects/pending.md`), leur contenu
  restant en français. [décisions utilisateur]
- **Résultat** : six squelettes anglais complétés depuis le français ;
  prose alignée sur le glossaire ; `templates/fr/` supprimé, l'anglais
  versé dans `templates/common/`, la CLI ne choisit plus de gabarit par
  langue ; le `AGENTS.md` livré demande à l'agent de répondre et d'écrire
  dans la langue du projet. Recettes, skills et `docs/ia-first.md` du
  dépôt installés en anglais ; les commandes des skills prennent leur nom
  anglais (`/drwil-adopt`, `/drwil-value`, `/drwil-progress`,
  `/drwil-usage`), `/drwil-lancer` inchangé (chantier C).
- **Trouvé en route** : le tableau de bord choisissait le catalogue par
  langue (corrigé : le fichier présent) ; l'installeur créait les fichiers
  déclarés propres au gabarit (corrigé, avec test) ; le modèle de fiche
  anglais intitulait sa passation « Resuming work », que QUA-015 (fiches
  et passation) refuse : tout le gabarit dit « Hand-off ».
- **Laissé au chantier A** : bloc `cadrage`, activités, trailer, clés de
  config et champs de `.drwil/usage.jsonl` ; section « Lots » des fiches ;
  commentaires français du code commun (hooks, CI, `gitignore`…) ; contrôle
  des intentions à accepter dans les deux langues ; liste des noms de
  l'ancien gabarit français tolérés par le contrôle des miroirs.
- **Clôturé par** : la PR de ce chantier (branche
  `chantier/gabarit-unique-anglais`).

## 2026-10-12 — Le cœur en anglais (chantier A du livrable en anglais)

- **Besoin** : le gabarit était en anglais, mais tout ce que lisent les
  hooks restait en français (activités, état, config, bloc `cadrage`,
  trailer, noms des hooks, sous-commandes) ; le code commun aussi.
- **Décisions clés** : migration en une fois, sans alias, par `init` /
  `apply` ; valeurs de config en anglais ; tests et `outils/` du dépôt ne
  suivent que les renommages ; une seule PR, lot 3 compris ; bascule en
  deux commits (bloc `scope` ajouté à côté de l'ancien, puis bascule) pour
  passer la barrière sans contournement ; statuts du moteur, identifiants
  de contrôles et sévérités gardés pour C, car visibles hors des hooks.
  [décisions utilisateur]
- **Résultat** : version 0.4.0 (`packages/drwil/CHANGELOG.md`). Module de
  migration (`packages/drwil/src/migration-table.ts`, seule source des
  anciens noms) branché sur `init`, `apply` et `apply --dry-run`,
  idempotent, jamais appliqué à un projet sans signe de l'ancien format ;
  hooks, hooks Claude Code, modules, activités (`SCOPING`…`CLOSING`), état,
  config, bloc `scope`, trailer `Drwil-Brief` et sous-commandes `move` /
  `start` / `briefs` / `reminder` en anglais ; code commun en anglais,
  messages en dictionnaire fr/en ; la CLI garde son modèle derrière un
  pont dans `packages/drwil/src/verify.ts` ; préfixe de branche `workstream/` ; intitulés
  d'intention acceptés dans les deux langues. Ce dépôt migré par
  `npm run installer-depot`, qui migre avant d'installer.
- **Trouvé en route** : la migration réécrivait un binaire sous
  `.githooks/` (cache Python) et, faute de détection de l'ancien format,
  les anciens noms cités dans la prose à chaque `init` / `apply` ; des
  commentaires de hooks citant d'anciens chemins la relançaient sur un
  projet neuf — tout corrigé, avec tests. Une règle de refus des réglages
  Claude Code (`Bash(*saisie-drwil*)`) empêchait l'agent de supprimer
  l'ancien hook : suppression faite par le demandeur.
- **Laissé au chantier C** : identifiants de contrôles (`perimetre-attente`…),
  statuts du moteur (`echec`, `non-execute`) et sévérités (`bloquant`…)
  visibles par `drwil verify` ; modèle interne et messages de la CLI
  (`drwil etat`…) ; options `--fiche` / `--demande`, mots tapés `LANCER` /
  `FUSION`, skill `/drwil-lancer`. Hors chantier : tolérances de noms
  français des modèles (modele-*, entretien-courant.md) dans les hooks,
  directive `contraste-fond:` du module front-quality.
- **Clôturé par** : la PR de ce chantier (branche
  `chantier/coeur-en-anglais`).

## 2026-10-12 — La CLI en anglais (chantier C du livrable en anglais)

- **Décisions clés** : code et messages de la CLI en anglais (dictionnaire
  fr/en selon `lang` du projet, anglais hors projet) ; commande unique
  `drwil init` (installe, met à jour et signale la dérive ; `apply`
  retiré sans alias) ; `etat` → `state`, `resoudre-derive` →
  `resolve-drift` (`--force`) ; valeurs laissées par A toutes en anglais
  (identifiants de contrôles, statuts du moteur, sévérités, options
  `--brief` / `--request`, mots tapés `START` / `MERGE`, skill
  `/drwil-start`), registres de contrats migrés ; `DRWIL-012` retiré des
  messages livrés ; version 0.5.0 et note de version. Une PR, quatre lots.
- **Trouvé en route** : `doctor` cherchait le manifeste sous son ancien
  nom (corrigé) ; l'ancien `init` écrasait la mécanique modifiée à la main
  (désormais signalée comme dérive).
- **Clôturé par** : la PR de ce chantier (branche
  `workstream/cli-en-anglais`) ; QUA-013 (contrôle non exécuté jamais
  vert) ré-attesté par l'humain.

## 2026-10-12 — README à jour (racine et paquet)

- **Décisions clés** : les deux README visent l'outil, pas seulement le
  cycle : accroche, public visé (et pour qui ce n'est pas fait),
  démonstration d'une sortie `drwil verify`, installation, puis le gain
  (tableau « vous obtenez / parce que / à vérifier vous-même »), le cycle
  d'un chantier (SCOPING → BUILD → EVIDENCE → VERIFY → CLOSING) et les
  commandes `state`, `contracts`, `resolve-drift`, `uninstall`. Aucun chiffre
  de productivité tant que le mini-banc n'en a pas produit. Acronyme
  développé : Deterministic Rules for Workflows, Intent & Lineage
  (décision du demandeur). Le report « après la vague 7 » du 2026-10-11 est
  levé.
- **Trouvé en route** : `docs/ia-first.md` (gabarit et copie) citait encore
  `lancer`, `fiches --json` et `<ACTIVITE>` ; README racine : contrats en
  français et version figée `v0.2.0` dans la commande d'installation —
  corrigés. Note « Unreleased » dans `packages/drwil/CHANGELOG.md`, à
  rattacher à la prochaine release.
- **Clôturé par** : la PR de ce chantier (branche
  `workstream/readme-a-jour`).

## 2026-10-13 — `init` sur un projet existant, release 0.5.1

- **Décisions clés** : un fichier que le projet possède déjà n'est jamais
  écrasé, mais `init` y ajoute ce dont drwil a besoin et le dit
  (`--dry-run` le montre d'abord) : bloc délimité `>>> drwil` / `<<< drwil`
  (`.gitignore`, `CLAUDE.md`, `GEMINI.md`, instructions Copilot et Cursor),
  fusion JSON (`.claude/settings.json`) et TOML (`.gitleaks.toml`),
  consignes drwil d'`AGENTS.md` dans `.drwil/AGENTS.md` (si présent). La CI déjà en
  place est détectée et non réécrite ; un `core.hooksPath` existant
  (husky, lefthook) est conservé, `init` dit comment appeler les hooks.
  `doctor` vérifie ces ajouts, `uninstall` les retire. Version 0.5.1
  décidée par le demandeur ; le report « Unreleased » du CHANGELOG (README)
  y est rattaché.
- **Limites connues** : un tableau `paths` d'une ligne de `.gitleaks.toml`
  revient sur deux lignes après `uninstall` ; les permissions fusionnées
  dans `.claude/settings.json` restent après `uninstall`.
- **Clôturé par** : la PR de ce chantier (branche
  `workstream/release-0-5-1`) ; tag `v0.5.1` et release après fusion.

## 2026-10-13 — Protéger master : checks obligatoires, CODEOWNERS, identité de l'agent

- **Décisions clés** : ruleset « master protégé » sans contournement,
  versionné dans `.github/ruleset-master.json` et vérifié en CI ;
  CODEOWNERS sur les zones de gouvernance. L'agent a son propre compte
  (`wilydub`, écriture sans admin, jeton classique car un jeton fin ne
  couvre pas un dépôt d'un autre propriétaire). Décidé le 2026-10-13 par le
  demandeur : 0 approbation globale mais revue des code owners exigée, donc
  l'humain n'approuve que les modifications de la gouvernance, pour ne pas
  freiner la fabrique.
- **Limites connues** : le jeton de l'agent est classique (portée `repo`) ;
  à renouveler tous les 90 jours.
- **Clôturé par** : PR #78 (lot 3), après les PR #11 à #29 (lots 1, 2 et 4).

## 2026-10-14 — Sécuriser le moteur (désinstallation, contrôles non exécutés, barrière de périmètre)

- **Décisions clés** : un chemin dangereux dans le manifeste (absolu, `..`,
  lien symbolique sortant) arrête `init` et `uninstall` avant toute écriture,
  et `removeObsolete` l'ignore ; hors commit, un contrôle qui devait tourner
  et n'a pas pu fait échouer `run-checks` (QUA-013) ; les états non
  configurés (pas de CI, aucun contrôle déclaré, pas de dépôt git, pas de
  branche de référence) restent un avertissement visible hors CI et
  échouent en CI. Décidé le 2026-10-14 par le demandeur.
- **Livré** : CI GitHub et GitLab du gabarit avec gitleaks 8.21.2 épinglé
  (empreinte vérifiée) ; tableau des modes `off`, `warning`, `blocking` du
  scope-gate dans `docs/ia-first.md` ; tests négatifs (manifeste malveillant,
  `--yes`, liens symboliques) et tests du scope-gate.
- **Limites connues** : pas d'installation automatique de gitleaks sur le
  poste local (seulement en CI) ; le comportement du gabarit livré change
  (à signaler dans la note de la prochaine release, avec la validation des
  chemins) ; aucun contrat ne porte encore sur la portée des suppressions.
- **Clôturé par** : commits `1333704` (lots 1 et 2) et `1b8d6f2` (lots 3 et 4).

## 2026-10-14 — Gitleaks dans les tests du kit en CI

- **Décisions clés** : installer gitleaks 8.21.2 (archive vérifiée par
  sha256) dans le job `kit-tests` sur Linux, macOS et Windows, plutôt que
  simuler l'outil ; nom du job fixé à `kit-tests (<os>)` car le ruleset de
  master l'exige par son nom (l'ajout de variables de matrice le changeait).
- **Limites connues** : aucune.
- **Clôturé par** : PR 79, commit « CI : gitleaks épinglé et vérifié dans kit-tests ».

## 2026-10-14 — Analyse statique du code en CI (CodeQL)

- **Décisions clés** : CodeQL (JavaScript et TypeScript) sur chaque PR, sur
  master et chaque semaine, dépôt public donc gratuit. Décidé le 2026-10-14
  par le demandeur : le contrôle à chaque push suffit, il ne bloque pas la
  fusion (pas d'ajout au ruleset de master) et ne crée pas de contrat de
  registre.
- **Limites connues** : une alerte est visible (PR, onglet Security) mais
  n'empêche pas la fusion ; l'analyse ne couvre pas les gabarits Markdown.
  Premier passage : 0 alerte ouverte.
- **Clôturé par** : PR 80.

## 2026-10-15 — Preuves de bout en bout

- **Décisions clés** : prouver par des tests, dans des dépôts temporaires,
  ce qui n'était vérifié que pièce par pièce. Livré : cycle complet (init,
  modification, verify, mise à jour, désinstallation) dans
  `packages/drwil/test/cycle.test.mjs` ; matrice 7×7 des transitions et
  parcours réel des sept activités dans `.githooks/state.test.mjs` ;
  contournements (`--no-verify`, hooks désactivés, état local falsifié)
  repris par `run-checks` et par le rejeu du cadrage de la branche. Verdicts
  PASS, FAIL, MANUAL, ERROR et attestations obsolètes : déjà couverts par
  `packages/drwil/test/kit.test.mjs`, rien dupliqué.
- **Limites connues** : un `.drwil/state.json` (si présent) réécrit à la main n'est pas
  détecté en lui-même (fichier ignoré par Git) ; seuls le refus de l'outil
  et le rejeu du cadrage en CI le bornent. Aucun code livrable modifié :
  seuls des tests ont été ajoutés.
- **Clôturé par** : PR à venir.

## 2026-10-15 — Critères d'acceptation prouvés avant la clôture

- **Décisions clés** : chaque fiche liste ses critères d'acceptation (section
  dédiée, un lien vers un contrat ou `[humain]`). `drwil verify` les évalue
  (pass, no-proof, unknown-proof, not-durable, not-pass), les inscrit dans
  l'évidence et dans un tableau `criteria-*.md` pour la relecture ; la
  clôture est refusée tant qu'un critère n'est pas `pass`. Un critère lié à
  un contrat à contrôle rejouable devient un test de non-régression métier.
  Deux filets distincts : ceux de l'utilisateur et ceux de drwil.
- **Limites connues** : aucune règle « avertir puis bloquer » pour une
  fiche sans critères ; la CLI n'affiche pas le chemin du tableau et la PR
  ne le reçoit pas automatiquement.
- **Clôturé par** : PR à venir.

## 2026-10-15 — Maturité des fiches (prêt / à affiner)

- **Décisions clés** : champ explicite `**Maturité**` (`à affiner | prêt | en
  cours`, `to refine | ready | in progress` en anglais) sous le statut,
  lu par `briefMaturity` ; une fiche sans le champ est « non renseignée » et
  n'est jamais bloquée. `check-docs` refuse une fiche déclarée « prête »
  qui garde un point `[décision]` ouvert ou n'a aucun lot. Le sondage de
  lancement et la liste du terminal classent par maturité (prêtes d'abord,
  « à affiner » en dernier) et signalent les fiches à affiner sans les
  masquer ; le tableau de bord les trie de même et affiche le champ tel
  qu'écrit.
- **Limites connues** : le tableau de bord recopie la règle de classement
  de `scopedBriefs` (module optionnel autonome, sans import) ; les fiches
  existantes n'ont pas encore le champ.
- **Clôturé par** : PR à venir.

## 2026-10-15 — Échapper l'antislash dans le tableau des critères

- **Décisions clés** : alerte CodeQL (échappement incomplet, sévérité haute)
  sur la PR #82. `cell` échappe désormais `\` avant `|` et s'applique à
  toutes les colonnes : critère, lien et nature de la preuve. Un test
  couvre `\` et `|` dans le critère et dans la preuve.
- **Limites connues** : aucune.
- **Clôturé par** : PR à venir.

## 2026-10-15 — Capitaliser les tests de non-régression à chaque chantier

- **Décisions clés** : `check-docs` refuse une fiche « prête » sans
  critère d'acceptation ; une fiche sans critères qui n'est pas « prête »
  se clôt avec un avertissement (QUA-021). `verify` classe chaque contrat
  lié par un critère contre la base de la branche : créé, réutilisé tel
  quel (accepté) ou modifié (QUA-022). Un contrat modifié sans déclaration
  dans la section « Contrats modifiés » de la fiche active est une
  régression : `verify` le liste et la clôture est refusée ; un contrat en
  échec qui porte `**Origine**` affiche le critère qu'il protège
  (QUA-023). Le registre du gabarit livre `APP-001`, contrat métier
  d'exemple à compléter, et le guide d'adoption explique comment écrire le
  premier (QUA-024). Les quatre contrats sont ceux du registre de ce dépôt
  (ID à partir de QUA-021, `catalogue:QUA-020` étant pris), et les
  critères du chantier ont été évalués prouvés par `drwil verify`.
- **Correctif en passant** : `acceptanceCriteria` ne lisait que la
  première ligne d'une puce et prenait le premier identifiant entre
  accents graves : un critère passé à la ligne perdait sa preuve. La puce
  est lue entière, la preuve est le dernier identifiant.
- **Limites connues** : le cadrage initial ne listait pas les copies du
  dépôt des fichiers du gabarit (cinq élargissements en cours de route) ;
  un élargissement pendant un lot oblige à mettre le lot de côté, le hook
  de commit testant l'arbre entier ; `npm run installer-depot` réécrit la
  date d'état de `docs/ia-first.md` ; un critère lié directement à un
  contrôle (sans contrat) reste accepté ; le catalogue et ce dépôt
  définissent chacun un QUA-019 différent.
- **Clôturé par** : PR à venir.

## 2026-10-15 — Fiabiliser le package npm (version d'installation, mises à jour)

- **Décisions clés** : `init` enregistre la version du moteur dans
  `.drwil/install.json` (si présent) — `format`, `version`, `firstVersion` conservée
  aux mises à jour, sans horodatage pour ne changer qu'avec la version —
  sans toucher au manifeste ; `uninstall` le retire (QUA-025). `doctor`
  gagne un point « version » comparé à la CLI, en avertissement seulement
  (QUA-026). Une mise à jour depuis une version antérieure, simulée hors
  réseau, préserve le travail du client, rafraîchit la mécanique
  inchangée, retire les obsolètes jamais modifiés et suit la version
  (QUA-027). La CLI n'a pas de commande `apply` : `init` installe et met à
  jour. Minification écartée (2026-10-14).
- **Limites connues** : sur ce dépôt, installé par `installer-depot` et non
  par `init`, `doctor` avertit d'un manifeste et d'une version absents, avec
  un conseil qui ne s'y applique pas —
  `docs/intentions/garanties-la-suite.md` (ex-« doctor-sur-le-depot-drwil », regroupée le 2026-10-25). Le cadrage oubliait
  `docs/contracts.md` (un élargissement), déjà couvert par
  l'intention « cadrage complet » (réalisée : « Un cadrage complet du premier coup », QUA-035).
- **Clôturé par** : PR à venir.

## 2026-10-15 — Cohérence des ID de contrat entre registre et catalogue

- **Décisions clés** : `check-docs` signale un ID défini à la fois dans le
  registre et dans le catalogue (un contrat adopté du catalogue garde son
  ID et le quitte), ou deux fois dans le catalogue ; il lit les deux
  formes `catalogue:` et `catalog:` ; bloquant si `newRequirements` l'impose,
  avertissement sinon (QUA-028). Le doublon SEC-001 de ce dépôt (deux
  règles différentes) est levé en renumérotant la ligne du catalogue en
  `catalogue:SEC-013` ; le registre ne change pas. Lecture et comparaison
  dans `.githooks/contracts.mjs`, `check-docs` étant au plafond de QUA-001.
- **Limites connues** : aucune nouvelle ; la double forme du préfixe reste
  en question dans `docs/intentions/adoption-et-init.md` (ex-« prefixe-catalogue », regroupée le 2026-10-25).
- **Clôturé par** : PR à venir.

## 2026-10-16 — Lien contrat ↔ test, échec attribué à la bonne règle

- **Décisions clés** : le contrôle `contract-tests` du moteur, livré dans
  le gabarit, vérifie que chaque fichier cité par le champ Tests d'un
  contrat existe et contient son ID. Il ne dépend pas de la pile, et il
  est bloquant si `newRequirements` l'impose, avertissement sinon
  (QUA-029). `drwil verify` signale un contrôle en échec partagé par
  plusieurs contrats comme non attribuable (QUA-030). APP-001 et la
  recette d'adoption enseignent un contrôle par règle métier, filtré par
  l'ID. Dans ce dépôt, QUA-013, QUA-015, QUA-016, QUA-017 et QUA-028
  citent enfin le contrôle qui rejoue leurs tests (contrats modifiés
  déclarés ; QUA-013 et QUA-015 réattestés). Lecture des sorties des
  lanceurs de tests écartée (2026-10-16).
- **Limites connues** : dans ce dépôt, `couverture-tests` est cité par
  13 contrats, donc un test cassé les fait tous échouer avec le message de
  contrôle partagé. C'est honnête mais bruyant : appliquer ici « un
  contrôle par règle » a été fait ensuite (chantier « Un contrôle par
  règle dans le dépôt drwil », QUA-033). Ajouter un
  contrôle à un contrat impose de le réattester, même quand la preuve est
  renforcée, et `drwil attest` relance les contrôles cités sans rien
  afficher, parfois pendant plusieurs minutes (réglé ensuite par le
  chantier « Attestation sans friction inutile », QUA-032). La vue des règles
  métier a été réalisée ensuite (« Vue des règles métier dans drwil
  verify »).
- **Clôturé par** : PR #91.

## 2026-10-16 — Vue des règles métier dans drwil verify

- **Décisions clés** : `drwil verify` se termine, en sortie humaine et en
  sortie agent, par un bilan d'une ligne des règles métier : prouvées par
  un test, prouvées sans test cité, à compléter, cassées (avec leur
  chantier d'origine). Le détail règle par règle est dans le JSON
  (`businessRules`) et dans l'évidence (QUA-031). Une règle métier est un
  contrat au préfixe `APP` (réglable : `businessPrefixes`) ou un contrat
  qui porte un champ Origine. Le calcul vit dans
  `packages/drwil/src/rules.ts`, `packages/drwil/src/verify.ts` étant au plafond de QUA-001
  (399 lignes). Le tableau complet et l'option `--rules` ont été écartés
  (2026-10-16).
- **Limites connues** : `packages/drwil/src/verify.ts` n'a plus de marge (399 lignes sur
  400) : la prochaine évolution devra d'abord en extraire une partie. Le
  cadrage oubliait la copie du dépôt de `docs/ia-first.md` (un
  élargissement), un cas déjà couvert par
  l'intention « cadrage complet » (réalisée : « Un cadrage complet du premier coup », QUA-035). La vue
  d'avancement HTML et la recette « demander une bonne pratique » ont été
  écartées ensuite (voir l'entrée suivante).
- **Clôturé par** : PR #94.

## 2026-10-16 — Intention close : la non-régression métier, alimentée chantier après chantier

- **Vision** (demandeur, 2026-10-16) : deux circuits de contrats. Les
  bonnes pratiques, écrites d'avance, vivent dans le catalogue et entrent
  au registre quand l'utilisateur les adopte. Les règles métier sont
  découvertes chantier après chantier : un critère d'acceptation devient
  un contrat du registre, prouvé par un test, et ce contrat protège les
  chantiers suivants.
- **Réalisé** : le lien contrat ↔ test est contrôlé chez l'utilisateur et
  l'échec est attribué à la bonne règle (QUA-029, QUA-030 : chantier
  « Lien contrat ↔ test », PR #91) ; la vue des règles métier est dans
  `drwil verify` (QUA-031 : PR #94).
- **Écarté** (demandeur, 2026-10-16, « trop statique ») : la vue des règles
  métier dans la vue d'avancement HTML, et une recette « demander une
  bonne pratique hors adoption ».
- **Suites** : les intentions « un contrôle par règle dans le dépôt » et
  « attestation sans friction », nées de ces chantiers, toutes deux
  réalisées ensuite (chantiers du même nom, QUA-033 et QUA-032).
- **Texte intégral** : `git log --follow -- docs/intentions/non-regression-metier.md`.

## 2026-10-16 — Intentions closes : livrable en anglais, non-régression continue

- **Livrable en anglais** (intention `livrable-full-english`,
  cadrée le 2026-10-12) : entièrement réalisée par ses trois chantiers, un
  seul gabarit en anglais (B), le cœur (A), la CLI (C), clos le
  2026-10-12 (entrées ci-dessus).
- **Non-régression continue** (intention `non-regression-continue`,
  questions tranchées le 2026-10-11) : réalisée par le chantier
  « Capitaliser les tests de non-régression » (QUA-021 à QUA-024,
  2026-10-15), puis par le lien contrat ↔ test, l'échec attribué à la
  bonne règle et la vue des règles métier (QUA-029 à QUA-031, 2026-10-16).
- **Pourquoi closes si tard** : rien ne reliait ces chantiers à leur
  intention à la clôture ; relevé le 2026-10-16 par le demandeur, la
  mécanique est cadrée dans le chantier « La clôture boucle les intentions ».
- **Texte intégral** : `git log --follow -- docs/intentions/<intention>.md`.

## 2026-10-16 — Attestation sans friction inutile

- **Décisions clés** : une attestation version 2 couvre la part humaine
  du contrat (règle, champ Manuel, sévérité ; toute la section pour un
  contrat historique en tableau) et, séparément, la définition de chaque
  contrôle attesté. Un contrôle ajouté ne la rend plus obsolète (il doit
  passer) ; un changement de la part humaine ou un contrôle attesté
  retiré ou redéfini, si. Les attestations version 1 restent jugées par
  leur ancienne empreinte : les cinq du dépôt restent valables.
  `drwil attest` annonce chaque contrôle qu'il relance et son résultat
  avant la question (option `onCheck` de verify) (QUA-032). L'évidence
  sort de `packages/drwil/src/verify.ts` (399 lignes, désormais 366) vers
  `packages/drwil/src/evidence.ts`.
- **Intention d'origine** (« attestation sans friction », 2026-10-16) :
  entièrement couverte, résumée ici et retirée de `docs/intentions/`.
- **Limites connues** : un contrôle retiré invalide toujours
  l'attestation : le chantier « Un contrôle par règle dans le dépôt
  drwil » a demandé de réattester QUA-013 et QUA-015 (fait). Le test de l'annonce
  d'`attest` ne couvre que le français ; les textes anglais sont écrits
  mais pas éprouvés.
- **Clôturé par** : PR #98.

## 2026-10-16 — Un contrôle par règle dans le dépôt drwil

- **Décisions clés** : chaque contrat du registre qui cite des tests cite
  son propre contrôle, `tests-<id>`, qui ne rejoue que les fichiers de son
  champ Tests filtrés par son ID (17 contrôles, générés depuis le registre,
  environ 34 s au total). La couverture n'est plus citée que par QUA-004.
  `tests-contrats` (`outils/verifier-tests-contrats.mjs`) refuse un
  contrat à tests qui ne cite pas son propre contrôle (QUA-033). QUA-032,
  créé après le cadrage, a été ajouté aux contrats modifiés par le
  demandeur. QUA-013 et QUA-015 réattestés (contrôle retiré), au format
  version 2. Éprouvé dans une copie jetable : un test cassé de QUA-016 fait
  échouer QUA-016 seul parmi les contrats à tests, sans message de
  contrôle partagé.
- **Intention d'origine** (« un contrôle par règle dans le dépôt »,
  2026-10-16) : entièrement couverte, résumée ici et retirée de
  `docs/intentions/`.
- **Limites connues** : QUA-004 (seuil de couverture) échoue aussi sur
  tout test cassé, sa couverture rejouant toute la suite : c'est sa règle,
  pas un contrôle partagé. Les tests passent deux fois au push et en CI
  (contrôle par contrat et couverture). Un nouveau contrat à tests doit
  déclarer son contrôle à la main dans `.drwil/ia-first.json` ;
  `tests-contrats` le rappelle en refusant le commit.
- **Clôturé par** : PR #100.

## 2026-10-16 — Critères d'acceptation obligatoires, capitalisés en contrats

- **Décisions clés** (demandeur, 2026-10-16) : toute fiche de chantier a
  des critères d'acceptation, quelle que soit sa maturité ; sans eux,
  `state.mjs start` et la clôture sont refusés si `newRequirements` vaut
  `blocking`, avertis sinon ; l'entretien courant en est exempt (QUA-021).
  Un critère est toujours prouvé par un contrat : lié à un contrôle seul,
  il n'est plus prouvé (`no-contract`) — le code tient enfin la règle déjà
  écrite de QUA-022 ; un contrat créé par le chantier sans champ Origine
  n'est pas une preuve durable (`no-origin`). Un critère de jugement
  humain reste permis, par un contrat Manuel attesté. Modèle de fiche et
  doc livrée mis à jour.
- **Intention d'origine** (« preuve des critères visible ») : question 2
  réalisée ; la question 1 (un critère non prouvé change-t-il le verdict
  de verify ?) l'a été ensuite (« Un critère non prouvé fait tomber le
  verdict de verify »).
- **Limites connues** : huit fiches ouvertes n'ont aucun critère (dont
  `mini-banc`, `ci-matrice-sur-pr`, `drwil-v0-2-gouvernance-executable`,
  `entretien-sous-barriere-bloquante`, `adopter-seuil-couverture`) : leur
  lancement est désormais refusé dans ce dépôt, à compléter avant chacune.
  Le lecteur des critères prend un marqueur humain cité dans la phrase d'un
  critère pour un vrai marqueur (vu sur la fiche de ce chantier,
  reformulée). Le motif du champ Origine est écrit deux fois
  (`packages/drwil/src/criteria.ts`, `originOf`, et
  `packages/drwil/src/rules.ts`, hors cadrage de ce chantier).
- **Clôturé par** : PR #102.

## 2026-10-16 — Fiche close sans critères : entretien sous barrière

Relevé en écrivant les critères d'acceptation des fiches ouvertes
(QUA-021, critères obligatoires) : la fiche était dépassée.

- **Petite correction sous barrière bloquante** (2026-10-09) : trois
  transitions humaines pour une correction mineure. Réglé par le
  lancement en un geste et la clôture sur évidence de verify (« Fluidité,
  levier 1 », 2026-10-10) : le 2026-10-16, le correctif ReDoS du caviardage
  a été lancé en un seul sondage sur l'entretien courant.
- **Aussi dépassée, close ensuite** (« Fiche close : drwil V0.2 ») : la
  fiche V0.2, dont les restes
  sont portés par `docs/projects/journal.md` et
  `docs/intentions/packager-kit-ia-first.md` ; le registre la cite, et sa
  clôture touche donc `docs/contracts.md`, ce qu'un commit de cadrage ne
  peut pas faire (barrière de périmètre).
- **Texte intégral** : `git log --follow -- docs/projects/<fiche>.md`.

## 2026-10-16 — Un critère non prouvé fait tomber le verdict de verify

- **Décisions clés** (demandeur, 2026-10-16) : avec une fiche active,
  `drwil verify` combine le jugement de ses critères d'acceptation au
  verdict des contrats : un critère non prouvé donne `FAIL`, ou `MANUAL`
  si le seul manque est un critère humain à attester ; les critères non
  prouvés sont listés dans les sorties humaine, agent et JSON (`criteria`).
  Sans fiche active (CI, `drwil attest`), rien ne change (QUA-034, avec
  son contrôle propre `tests-qua-034`).
- **Intention d'origine** (« preuve des critères visible », 2026-10-15) :
  ses deux questions sont réalisées (critère toujours prouvé par un
  contrat, puis verdict), elle est résumée ici et retirée de
  `docs/intentions/`.
- **Limites connues** : la clôture, sur une évidence `FAIL`, refuse sans
  nommer le critère fautif (c'est verify qui le nomme, en amont). Le
  cadrage oubliait `.drwil/ia-first.json`, nécessaire au contrôle propre
  du contrat créé (QUA-033) : un élargissement, cas couvert par
  l'intention « cadrage complet » (réalisée : « Un cadrage complet du premier coup », QUA-035).
- **Clôturé par** : PR #104.

## 2026-10-16 — Un cadrage complet du premier coup, un élargissement sans friction

- **Décisions clés** (demandeur, 2026-10-16) : un fichier cité dans le
  bloc scope couvre aussi sa copie déclarée par le réglage `scopeMirrors`
  (paires de préfixes source → copie), pour la barrière de périmètre,
  check-docs et le hook Claude ; ce dépôt y déclare son gabarit.
  check-docs avertit un cadrage de code sans aucun test, ou un critère qui
  crée un contrat sans `.drwil/ia-first.json`. Un commit de documentation
  seule (`docs/`, Markdown) ne rejoue plus les tests sur l'arbre de
  travail : signalés non exécutés, rejoués au push et en CI (QUA-035).
- **Intention d'origine** (« cadrage complet », 2026-10-15) : entièrement
  couverte, résumée ici et retirée de `docs/intentions/`.
- **Limites connues** : à la mise au point, le commit documentaire
  s'appuyait sur `isCode`, qui n'appelle code que ce que le projet déclare
  (préfixes) : sans réglage, tout commit serait passé pour documentaire et
  n'aurait plus rejoué aucun test. Définition stricte retenue (`docs/` ou
  Markdown). Le contrôle signale déjà quatre fiches ouvertes à compléter
  (le chantier « La clôture boucle les intentions »,
  `docs/projects/journal.md`, `ci-matrice-sur-pr` (close le 2026-10-18) :
  `.drwil/ia-first.json` ; `docs/projects/journal.md`,
  `ci-matrice-sur-pr` : aucun test). Le cadrage a encore
  dû être élargi une fois (le hook Claude) : le rappel de cadrage côté
  agent n'était pas nommé dans le cadrage initial.
- **Clôturé par** : PR #106.

## 2026-10-16 — Fiche close : drwil V0.2 — gouvernance exécutable

- **Cadrée le 2026-10-05**, elle a livré tous ses lots [IA] (DRWIL-001 à
  005, 010 à 013, 020, 021, 031 ; PR #34 du dépôt archivé), dont la forme
  sections du registre (ADR-001 : `docs/contracts.md` est la source
  canonique des contrats) et `drwil verify` comme primitive de validation.
- **Ses deux restes sont portés ailleurs** : le benchmark (DRWIL-022) par
  `docs/projects/journal.md` ; la publication npm (DRWIL-030) par
  `docs/intentions/packager-kit-ia-first.md`, vague 7.
- **Close dans le chantier « la clôture boucle les intentions »**, son
  retrait touchant le registre, qui la citait (ce qu'un commit de cadrage
  ne peut pas faire).
- **Texte intégral** : `git log --follow -- docs/projects/drwil-v0-2-gouvernance-executable.md`.

## 2026-10-16 — La clôture boucle les intentions

- **Décisions clés** (demandeur, 2026-10-15 et 2026-10-16) : à la clôture
  d'un chantier, chaque limite non traitée devient une fiche d'intention
  (l'agent peut l'écrire seul, jamais une fiche de chantier), listée dans
  l'index en `[décision]` et citée par le journal ; l'intention d'origine,
  nommée par le champ `**Intention**` de la fiche, est mise à jour, ou
  résumée au journal et retirée si elle est entièrement couverte. Règle
  d'`AGENTS.md`, étape de la recette de clôture, rappel de l'activité
  CLOSING. Au commit, une fiche supprimée sans que son intention soit
  touchée est signalée ; une intention sans revue datée depuis 30 jours
  aussi (ligne « Revu le »), jamais bloquant (QUA-036). La fiche V0.2,
  dépassée, est close (« Fiche close : drwil V0.2 »).
- **Appliqué à sa propre clôture** : pas d'intention d'origine (demande
  directe) ; la seule limite relevée, des fiches ouvertes sans champ
  Intention, est traitée dans le commit de clôture (`mini-banc` déclare
  docs/intentions/bench-avec-sans-drwil.md, les autres ne viennent
  d'aucune intention) : aucune intention à consigner.
- **Clôturé par** : PR #107.

## 2026-10-16 — Une file de chantiers décidée d'un geste

- **Décisions clés** (demandeur, 2026-10-16) : un sondage `/drwil-start` à
  choix multiple, lu par le hook, enregistre une file de fiches prêtes
  (maturité « prêt », aucune décision ouverte, critères) et la fusion
  automatique ; la file reste après une clôture, l'agent lance seul sa
  tête (`node .githooks/state.mjs next`) et jamais une fiche hors file ;
  tout autre retour en SCOPING ou `queue stop` l'abandonne (QUA-037).
  Extraction préalable : `main()` passe de `.githooks/state.mjs` (386
  lignes) à `.githooks/state-cli.mjs`, sans changement de comportement.
- **Intention d'origine** (docs/intentions/fabrique-autonome.md) :
  premier pas réalisé, mise à jour (ligne « Revu le »), gardée ouverte.
- **Limites connues** : la file ne se décide qu'avec Claude Code
  (l'intention « file-pour-copilot » (couverte, retirée le 2026-10-25)) ; l'arrêt au premier blocage et
  les comptes rendus sont des consignes à l'agent, pas une mécanique
  vérifiée (`docs/intentions/cloture-et-attestations.md` (ex-« arret-de-file-verifie », regroupée le 2026-10-25)). En route, un
  `git checkout` réflexe sur `docs/ia-first.md` a annulé une copie
  régénérée (rattrapée avant le commit) : ce réflexe n'a plus lieu d'être.
- **Clôturé par** : PR #109.

## 2026-10-16 — Un projet neuf commence par son cadrage global, sans couche inventée

- **Décisions clés** (demandeur, 2026-10-16) : sans pile détectée, `drwil
  init` n'écrit plus `backend/` ni `frontend/` et dit quoi faire (cadrer le
  projet, ou `--layers`) ; `drwil init --layers <couches>`, relancé une fois
  la pile choisie, crée pour chaque couche `AGENTS.md`, `CLAUDE.md` et
  `GEMINI.md` et l'enregistre. La recette et la skill `/drwil-adopt`
  commencent un projet neuf par son cadrage global (étape 0 : besoin,
  première version, pile et couches, premières règles métier, risque ;
  `AGENTS.md`, carte, premier README) (QUA-038). Premier chantier de la
  première file réelle (avec « glossaire des identifiants » et
  « documentation à jour »).
- **Intention d'origine** : aucune (demande directe) ; aucune limite non
  traitée à consigner.
- **Clôturé par** : PR #110.

## 2026-10-16 — Un identifiant cité à l'humain vient avec ce qu'il désigne

- **Décisions clés** (demandeur, 2026-10-16) : trois couches multi-agent.
  Une seule source, `.githooks/glossary.mjs`, lit les libellés (contrats du
  registre, lignes du catalogue, lots et points numérotés de la fiche
  active) et les donne à tout agent (`node .githooks/glossary.mjs
  "<texte>"`). À la source : `drwil verify` (humain et agent),
  `run-checks` et `check-contract-tests` annotent la première mention d'un
  identifiant, jamais deux fois (un tiret s'il est déjà entre
  parenthèses). `AGENTS.md` (règle ajoutée au gabarit, qui ne l'avait
  pas), Copilot et Cursor en font la règle. Avec Claude Code, un hook
  injecte les libellés après les outils qui font entrer du texte
  (QUA-039).
- **Écart** : le hook devait suivre « tout outil » ; après une édition, il
  renvoyait à l'agent les libellés de ce qu'il venait d'écrire. Il suit
  donc le shell, les lectures et les recherches. QUA-034 éprouvé en route :
  verify a refusé `PASS` tant qu'un critère de la fiche restait non lié.
- **Intention d'origine** : aucune (demande directe).
- **Limites connues** : l'injection automatique n'existe que pour Claude
  Code (docs/intentions/compatibilite-des-outils.md (ex-« glossaire-autres-agents », regroupée le 2026-10-25)) ; les messages de
  `check-docs` (plafond de QUA-001) ne sont pas annotés.
- **Clôturé par** : PR #111.

## 2026-10-16 — Une documentation à jour pour la 0.6.0, et qui le reste

- **Décisions clés** (demandeur, 2026-10-16) : drwil entretient la carte
  du client, pas seulement celle de ce dépôt. Livré à tout projet : le
  contrôle `architecture-map` signale un dossier de code absent de
  `docs/architecture.md`, avec la ligne à compléter (réglage
  `architectureMap.files` pour exiger les fichiers ; ce dépôt l'exige pour
  `packages/drwil/src/`, `.githooks/` et `outils/`) ; la clôture tient
  README, ligne « Unreleased » du changelog et carte (recette et rappel
  CLOSING) ; la release renomme « Unreleased » ; `/drwil-adopt` construit
  la carte depuis le code (QUA-040). Rattrapage de la doc pour la 0.6.0 :
  changelog depuis la 0.5.1, README du dépôt et du paquet, INSTALL, chaîne
  réelle des contrôles dans `docs/ia-first.md`, carte (17 fichiers
  absents) ; attesté par le demandeur (QUA-041).
- **Écart** : en cours de chantier, le demandeur a voulu en anglais ce que
  lit un prospect (README, INSTALL, carte, README et changelog du
  paquet) ; exception inscrite dans `AGENTS.md`. La table des contrats
  livrés du README du paquet était fausse (SEC-001 et QUA-004 n'en font
  pas partie).
- **Intention d'origine** : aucune (demande directe).
- **Limites connues** : carte et README d'un client dans sa langue, et
  justesse des rôles de la carte non contrôlée
  (intention « carte dans la langue du projet », close le même jour) ; la section
  française du README du paquet est gardée, à trancher.
- **Clôturé par** : PR à venir.

## 2026-10-16 — Carte, README et changelog d'un projet dans la langue choisie

- **Décisions clés** (demandeur, 2026-10-16, sur l'intention « carte dans
  la langue du projet ») : réglage `docLang` dans `.drwil/ia-first.json`,
  absent par défaut (la langue du projet) ; la carte, le README et le
  changelog s'écrivent dans cette langue, donnée à l'agent par l'`AGENTS.md`
  livré, le rappel CLOSING, les recettes d'adoption et de clôture et
  `docs/ia-first.md`. La justesse du rôle écrit pour chaque dossier reste
  une part humaine, assumée dans le contrat (pas de contrôle de carte
  « figée »). QUA-040 évolue en conséquence, déclaré dans la fiche. Ce
  dépôt règle `docLang` à `"en"`. README du paquet : section française
  retirée (demande du 2026-10-16).
- **Intention d'origine** : entièrement couverte, résumée ici et retirée.
- **Limites connues** : aucune nouvelle ; aucun contrôle ne vérifie la
  langue des documents (hors périmètre).
- **Clôturé par** : PR à venir.

## 2026-10-16 — La consommation de tokens par chantier, mesurée chez tout projet

- **Décisions clés** (demandeur, 2026-10-16, pour le pilote de la 0.6.0) :
  la mesure propre au dépôt devient `.githooks/consumption.mjs`, livré par
  le gabarit : par chantier (branches `workstream/<fiche>` et
  `cadrage/<fiche>` regroupées), tokens en quatre catégories, total
  pondéré indicatif, temps actif et modèles, lus dans les journaux de
  session de Claude Code — seuls les champs de consommation, jamais un
  contenu de message. `--record <fiche>` ajoute la ligne de clôture à
  `.drwil/usage.jsonl` (versionné), jamais deux fois ; le rappel CLOSING,
  la recette de clôture et la skill le demandent. Jamais bloquant : sans
  journal lisible, il le dit et sort en succès. Nouveau contrat QUA-042.
  Tranche le point 11 de l'ordre des chantiers (consommation écrite à la
  clôture), avancé pour le pilote.
- **Écart** : l'outil du dépôt et son test sont retirés au profit de la
  copie installée et de `.githooks/consumption.test.mjs` ; la recette
  livrée disait la mesure impossible, c'était faux pour Claude Code. À
  la clôture, la barrière de périmètre refusait `.drwil/usage.jsonl` en
  CLOSING : le fichier passe désormais comme les fiches et les
  attestations (cadrage élargi, chantier relancé par le demandeur).
- **Intention d'origine** : aucune (demande directe).
- **Limites connues** : les autres outils IA (Copilot CLI, Cursor, Codex,
  Gemini) restent à l'estimation à la main (intention « consommation
  mesurée aussi pour les autres outils IA ») ; pas de coût en euros (hors
  périmètre : les tarifs changent).
- **Clôturé par** : PR #116.

## 2026-10-17 — Release 0.6.0

- **Décisions clés** (demandeur, 2026-10-17) : une fiche dédiée plutôt
  que l'entretien courant, pour le pilote sur 2 ou 3 projets. Version
  0.6.0 partout (paquet, racine, verrou) ; section « Unreleased » du
  changelog renommée « 0.6.0 (2026-10-17) », une « Unreleased » vide
  au-dessus ; README : la 0.6.0 est la dernière release (QUA-040).
  Essai réel en plus du test de QUA-027 : projet temporaire équipé avec le
  tarball 0.5.1 de la release GitHub, mis à jour avec le tarball 0.6.0 —
  aucun fichier du projet perdu, recette modifiée préservée, hooks en
  0.6.0 ; `verify` en échec seulement pour le montage de l'essai (master,
  sans CI, code hors fiche).
- **Écart** : l'essai a montré que la prose installée (skills, recettes,
  `AGENTS.md`) n'est jamais rafraîchie, même non modifiée ; les projets du
  pilote étant neufs, le demandeur a décidé de publier quand même, la
  limite signalée dans le changelog (« Upgrading from 0.5.1 »).
- **Intention d'origine** : aucune (demande directe).
- **Limites connues** : prose non rafraîchie à la mise à jour et
  « première installation » faussée dans `doctor` (intention « une mise à
  jour rafraîchit aussi la prose que le projet n'a pas touchée »).
- **Publication** (lot 2, 2026-10-17) : tag `v0.6.0` poussé, release
  GitHub publiée avec le tarball `drwil-0.6.0.tgz` attaché, devenue la
  dernière (téléchargée sans tag, installée sur un projet neuf : version
  0.6.0, skill `/drwil-start` avec la file, `.githooks/consumption.mjs` présent).
  Note complétée : `paths` décide aussi de ce qui tourne au commit, et la
  limite de mise à jour depuis la 0.5.1.
- **Clôturé par** : PR #124 ; release
  https://github.com/wdubilly/drwil/releases/tag/v0.6.0.

## 2026-10-17 — Un projet neuf installé selon le README reste un projet neuf (0.6.1)

- **Décisions clés** (demandeur, 2026-10-17, « corrige en 0.6.1 ») :
  constaté en installant la 0.6.0 dans `drwil_com` en suivant le README :
  l'étape `npm install -D ./drwil-*.tgz` crée un `package.json` qui ne
  déclare que drwil, et `init` y détectait une pile Node.js — le dossier
  vide était traité en projet existant (pas de `git init` ni de branche,
  pas d'invitation à cadrer, carte « Node.js, detected » au lieu de « Not
  decided »). Corrigé dans la détection (`detectDir`), pas dans l'ordre
  des étapes du README : un `package.json` sans autre dépendance que
  drwil et sans script n'est plus une pile ; un vrai projet Node reste
  détecté. QUA-038 évolue (déclaré dans la fiche). Version 0.6.1 :
  paquets, verrou, changelog, README.
- **Intention d'origine** : aucune (défaut constaté sur un projet du
  pilote).
- **Limites connues** : un dossier passé par `npm init -y` (script `test`
  par défaut) reste pris pour un projet existant (intention « un dossier
  passé par `npm init -y` reste un projet neuf »).
- **Publication** : release 0.6.1 après la fusion de cette PR, sur feu
  vert du demandeur.
- **Clôturé par** : PR à venir.

## 2026-10-17 — Un premier essai propre : installation par l'URL de la release, premier `verify` sans CI expliqué (0.6.2)

- **Décisions clés** (demandeur, 2026-10-17) : constaté en installant la
  0.6.1 dans `drwil_com` vidé, en suivant le README à la lettre. Le
  tarball téléchargé restait à la racine, exigé par `package.json`
  (`file:`) et non ignoré par git ; les deux README installent désormais
  par l'URL de l'asset de la release (rien de déposé, plus besoin de
  `gh`), avec la variante `npx --package <URL>` et la mise à jour par la
  nouvelle URL. Le premier `verify` sans CI finit en `VERIFY ERROR`
  (voulu) : `verify` et `doctor` nomment désormais `npx drwil init --ci
  github` (ou `--ci gitlab`), et le README l'explique à côté du premier
  `verify` ; le verdict ne change pas. Choix du demandeur : README **et**
  messages, plutôt que le README seul. Version 0.6.2 : paquets, verrou,
  changelog, README.
- **En cours de chantier** (décision du demandeur) : le critère du
  message était rattaché à QUA-013 (contrôle non exécuté n'est pas
  passé), contrat attesté (champ `Manuel`) : `verify` l'a refusé
  (« preuve non durable »). Nouveau contrat automatisé QUA-043 (un projet
  sans CI sait comment en déclarer une), contrôle `tests-qua-043` ;
  cadrage élargi au registre et à `.drwil/ia-first.json`, en deux commits
  (la fiche ne peut citer un contrat absent du registre).
- **Intention d'origine** : aucune (défauts constatés sur le pilote).
- **Limites connues** : l'URL du README porte la version, à changer à
  chaque release sans contrôle (intention « ce que lit un visiteur reste
  juste sans dépendre de la mémoire de l'agent », question de la version
  annoncée) ; la création d'un contrat en cours de chantier exige deux
  commits, et un contrat mixte (`Contrôle` + `Manuel`) ne peut porter un
  critère automatisé (ajouté à l'intention « un cycle de vie des fiches
  sans contournement »).
- **Publication** : release 0.6.2 après la fusion de la fiche suivante de
  la file (sondage de lancement), qui part dans la même version.
- **Clôturé par** : la PR de la branche `workstream/premier-essai-propre`.

## 2026-10-17 — Le sondage de lancement marche dans tous les cas : un seul brief, et jamais muet (0.6.2)

- **Décisions clés** (demandeur, 2026-10-17) : constaté sur `drwil_com`.
  Avec un seul brief cadré, la question du sondage n'avait qu'une option
  et `AskUserQuestion` rejetait tout l'appel ; la skill ajoute alors
  l'option « Not now », jamais recommandée, que le hook lit comme « ne
  rien lancer » et le dit (il accepte aussi « Pas maintenant »). Le hook
  n'est plus jamais muet sur un sondage `drwil-start` : sans réponse lue
  ou sur erreur, il dit à l'agent ce qui s'est passé et le repli
  (`node .githooks/state.mjs start` dans un terminal), sans bloquer ni
  toucher à l'état ; la skill dit qu'aucun message `[drwil]` signifie des
  hooks inactifs (session ouverte avant `init`, cause confirmée par le
  demandeur). Tests sous QUA-037 (une file de chantiers décidée d'un
  geste), contrat inchangé.
- **Écart au cadrage** : le critère du changelog citait « Unreleased » ;
  l'entrée est dans la section 0.6.2, la roadmap mettant ce chantier dans
  la même release que le précédent.
- **Intention d'origine** : aucune (défaut constaté sur le pilote).
- **Limites connues** : un projet déjà installé reçoit le hook par
  `npx drwil init`, pas la skill (prose non rafraîchie : intention « une
  mise à jour rafraîchit aussi la prose que le projet n'a pas touchée »,
  en tête de la 0.6.3).
- **Publication** : release 0.6.2 après la fusion de cette PR, sur feu
  vert du demandeur ; fin de la file.
- **Clôturé par** : la PR de la branche `workstream/sondage-lancement-tous-les-cas`.

## 2026-10-17 — Les hooks trouvent la racine du projet par l'emplacement de leur fichier (0.6.3)

- **Décisions clés** (demandeur, 2026-10-17) : racine prise à
  l'emplacement du fichier du hook, comme le moteur des contrôles
  (`projectRoot`), plutôt que la variable de l'outil puis git — choix
  revu après coup sur proposition de l'agent, parce qu'il ne dépend
  d'aucun outil ; même règle pour tous les hooks livrés. Sondage, garde
  de cadrage et glossaire prennent le dossier qui contient leur
  `.claude/` ; le moteur d'état, le parent de son `.githooks/`
  (`stateRoot`, `DRWIL_ROOT` en test, sans importer le moteur des
  contrôles pour éviter un cycle avec `.githooks/scope-gate.mjs`) ; la commande du
  glossaire, le `.githooks/` par lequel elle est appelée (un lien
  symbolique garde le dossier courant). Trouvé au chantier : depuis un
  sous-dossier, la garde de cadrage ne refusait plus rien. Nouveau contrat
  QUA-044 (les hooks lisent la racine du projet, pas le dossier courant),
  contrôle `tests-qua-044` ; le test « node state.mjs lit l'état du
  dossier courant » devient son contraire.
- **CI rouge, chantier rouvert** (décision du demandeur) : la CI macOS a
  révélé un défaut plus ancien — chaque point d'entrée comparait le
  chemin appelé à son chemin réel ; par un lien symbolique (`/var` →
  `/private/var` sur macOS), le hook ne faisait rien, en silence. Clôture
  annulée sur la branche, fiche relancée par sondage, chemins réels
  comparés partout (sondage, garde de cadrage, glossaire, moteur d'état),
  reproduit sous Linux par un test avec un lien vers le projet ; QUA-044
  le dit. Les jobs Windows n'avaient pas échoué : annulés par l'échec
  macOS dans la même matrice.
- **Intention d'origine** : « les hooks de l'outil IA lisent la racine du
  projet, pas le dossier courant », entièrement couverte (ses deux
  questions tranchées) : résumée ici et retirée.
- **Limites connues** : Copilot CLI et `${CLAUDE_PROJECT_DIR}` dans les
  commandes des hooks, non vérifié (intention « Copilot CLI lance bien
  les hooks déclarés avec `${CLAUDE_PROJECT_DIR}` ») ; le hook de fin de
  réponse, pas encore écrit, suivra la même règle (contrainte de sa
  fiche).
- **Clôturé par** : la PR de la branche `workstream/hooks-racine-du-projet`.

## 2026-10-17 — Une mise à jour rafraîchit la prose du kit que le projet n'a pas touchée (0.6.3)

- **Décisions clés** (demandeur, sondage du 2026-10-17) : `npx drwil init`
  rafraîchit aussi la prose et les réglages du kit — skills, recettes,
  `docs/ia-first.md`, `AGENTS.md`, instructions Cursor et Copilot,
  catalogue, `.claude/settings.json` (liste `KIT_PROSE`,
  `packages/drwil/src/config.ts`) — installés par le kit et inchangés
  (empreinte du manifeste) ; jamais les documents de départ du projet,
  même inchangés. La prose modifiée est signalée et `resolve-drift` en
  propose le diff (`.bak`). `doctor` dit « version d'origine inconnue,
  antérieure à 0.6.0 » pour un projet installé avant l'enregistrement de
  version. QUA-025, QUA-026 et QUA-027 évoluent (déclarés dans la fiche).
- **Choix de l'agent en cours de route** :
  - une prose **hors manifeste** n'est jamais rafraîchie (la règle de la
    mécanique, « jamais enregistrée = rafraîchie », aurait écrasé un
    `AGENTS.md` écrit par le projet avant le kit) ; `resolve-drift` ne
    propose que la prose installée par le kit ;
  - `CLAUDE.md` et `GEMINI.md` retirés de la liste, contre le texte du
    critère : un renvoi fixe `@AGENTS.md` que `init` complète quand le
    projet a son propre `AGENTS.md` ; le rafraîchir défaisait puis
    refaisait ce bloc à chaque `init` (test « un second init ne change
    rien » rouge) ;
  - prose obsolète inchangée retirée, jamais les recettes (protégées) ;
  - l'aperçu `init --dry-run` dit « mécanique et prose du kit
    rafraîchies » ; le rendu, le point d'entrée et l'aperçu
    (`packages/drwil/src/render.ts`, `packages/drwil/src/index.ts`,
    `packages/drwil/src/preview.ts`) ajoutés au
    cadrage en cours de chantier (deux élargissements).
- **Intention d'origine** : « une mise à jour rafraîchit aussi la prose
  que le projet n'a pas touchée », entièrement couverte (ses trois
  questions tranchées) : résumée ici et retirée.
- **Limites connues** : un projet passé en 0.6.0 garde une première
  version enregistrée à tort (indiscernable après coup, hors périmètre).
- **Clôturé par** : la PR de la branche `workstream/maj-prose-du-kit`.

## 2026-10-17 — Un identifiant cité sans libellé est complété sous la réponse de l'agent (0.6.3)

- **Décisions clés** (demandeur, sondage du 2026-10-17) : un hook de fin
  de réponse (`.claude/hooks/reply-glossary.mjs`, `Stop`) affiche à
  l'humain, sous la réponse, « ID — libellé » pour chaque identifiant dont
  la première mention n'a pas de glose (parenthèse, tiret, deux-points,
  cellule de tableau) — note par `systemMessage`, pas de correction par
  l'agent, rien d'injecté au modèle, jamais bloquant. Glossaire élargi aux
  `OPT-N` de la découverte de valeur et aux repères déclarés dans une
  section « Repères » (« Markers »). Rappel après chaque outil : une fois
  par identifiant et par session (`.drwil/glossary.json` (si présent), ajouté au bloc
  drwil du `.gitignore` livré, que `init` complète). QUA-039 évolue
  (déclaré dans la fiche). Racine prise par l'emplacement du hook
  (QUA-044) ; un projet installé reçoit le hook par `init` si son
  `.claude/settings.json` est inchangé.
- **Écart de forme** : le titre de l'intention disait « rattrapé avant
  d'arriver à l'humain » ; la documentation des hooks montre que la
  réponse est déjà affichée quand le hook tourne : la note la complète.
- **Intention d'origine** : réalisée, sauf la vérification de l'affichage
  réel (décision du demandeur : après la fusion, dans une nouvelle
  session) ; l'intention est réduite à ce point, en `[humain]` dans
  l'index.
- **Limites connues** : affichage de la note dans le terminal, le web et
  le desktop, et absence de coût en tokens : non vérifiés (intention « la
  note de fin de réponse s'affiche bien, sans coût pour le modèle »).
- **Clôturé par** : la PR de la branche `workstream/identifiant-libelle-en-fin-de-reponse`.

## 2026-10-17 — Les documents produits en cadrage passent la barrière en SCOPING (0.6.3)

- **Décisions clés** (demandeur, sondage du 2026-10-17) : liste fixe,
  même règle dans le gabarit et ce dépôt : `docs/value-discovery.md`,
  `docs/decouverte-valeur.md`, `docs/audit-risks.md` (si présent) et
  `docs/audit-risques.md` (si présent) rejoignent `OUT_OF_SCOPE`
  (`.githooks/scope-gate.mjs`) ; aucun motif large sur `docs/`. QUA-035
  évolue (déclaré dans la fiche). La doc du kit (`docs/ia-first.md`), qui
  énumère la liste, ajoutée au cadrage en cours de chantier.
- **Découverte de valeur du 2026-10-17** : récupérée du stash et
  commitée, ses renvois aux fiches et intentions réalisées depuis
  remplacés par le journal. Le `stash pop` a aussi rejoué l'état indexé
  d'autres fichiers au moment du stash : conflits résolus en gardant la
  version de la branche, seule la découverte de valeur retenue.
- **Intention d'origine** : « les documents produits en cadrage passent
  la barrière en SCOPING », entièrement couverte : résumée ici et retirée.
- **Limites connues** : le budget de temps des contrôles au commit (1500
  ms) dépassé par une machine Windows de la CI sans changement de code,
  relevé au chantier précédent (intention « un budget de temps des
  contrôles calibré pour les machines Windows de la CI »).
- **Clôturé par** : la PR de la branche `workstream/barriere-documents-de-cadrage`.

## 2026-10-17 — Un guide de démarrage : prérequis, recommandations, options (0.6.3)

- **Décisions clés** (demandeur, sondage du 2026-10-17) : section
  « Before you start » dans l'Installation du `README.md` (source unique) :
  **prérequis** (Node.js 22+, git) ; **recommandations** — redémarrer la
  session de l'agent après `init` (Claude Code charge ses hooks au
  démarrage ; constaté et confirmé sur `drwil_com`), avec le contrôle
  « `[drwil] Governance state…` » et sa limite (dépend de l'outil),
  protéger la branche principale en exigeant les contrôles de CI (exemple
  GitHub, droits d'administration, pas encore vérifiée par le kit) ;
  **option** — l'auto-merge, à autoriser dans les réglages du dépôt
  GitHub. La skill de lancement dit « auto-merge not allowed by the
  repository » quand `gh pr merge --auto` échoue pour cette raison, reste
  en CLOSING et ne dit jamais la fusion programmée (les quatre états
  distingués). README du paquet : un renvoi. Tests sous QUA-037 (une file
  de chantiers décidée d'un geste) ; contrats inchangés.
- **Intention d'origine** : « un guide de démarrage — prérequis,
  recommandations, options », en partie couverte : mise à jour ; reste le
  dépôt git existant avant `init`.
- **Limites connues** : le dépôt git existant avant `init` (intention
  d'origine, mise à jour) ; la vérification de la protection de branche
  reste en 0.7.0 (intention « la protection de la forge dans le
  livrable »).
- **Clôturé par** : la PR de la branche `workstream/guide-de-demarrage`.

## 2026-10-17 — Un dossier passé par `npm init -y` reste un projet neuf (0.6.3)

- **Décisions clés** (demandeur, sondage du 2026-10-17) : le script
  `test` par défaut de `npm init` (`echo "Error: no test specified" &&
  exit 1`, texte exact) ne compte pas comme un script : un `package.json`
  qui n'installe que drwil et n'a que ce script reste un projet neuf
  (dépôt git et branche, invitation à cadrer, pile « Not decided »). Un
  autre script, ou un `test` réel, garde une pile Node.js détectée.
  `pnpm init` écrit le même script (vérifié, pnpm 11.28.6) : couvert.
  QUA-038 (un projet neuf commence par son cadrage global) évolue, rien
  n'est retiré ; test sous QUA-038 ; changelog « Unreleased ».
- **Intention d'origine** : « un dossier passé par `npm init -y` reste un
  projet neuf », entièrement couverte : résumée ici et retirée.
- **Limites connues** : `yarn init` non essayé (intention « un dossier
  passé par `yarn init` reste un projet neuf ») ; juger sur la présence
  de code reste écarté.
- **Clôturé par** : la PR de la branche `workstream/projet-neuf-apres-npm-init`.

## 2026-10-17 — Release 0.6.3

- **Décisions clés** (demandeur, 2026-10-17) : une fiche dédiée, comme la
  0.6.0. Version 0.6.3 partout (paquet, racine, verrou) ; section
  « Unreleased » du changelog renommée « 0.6.3 (2026-10-17) », une
  « Unreleased » vide au-dessus ; les deux README installent depuis la
  release 0.6.3 (QUA-040, drwil entretient la carte, le README et le
  changelog). Avant la release, la note de fin de réponse des
  identifiants sans libellé a été vérifiée par le demandeur dans une
  nouvelle session (terminal).
- **Essai réel** en plus du test de QUA-027 (mise à jour sûre d'une
  version à la suivante) : projet temporaire passé par `npm init -y`,
  équipé avec le tarball 0.6.2 de la release GitHub, puis mis à jour avec
  le tarball 0.6.3 — recette modifiée à la main préservée et signalée,
  fichier du projet intact, hooks rafraîchis, version enregistrée 0.6.3.
  L'installation 0.6.2 a reproduit le défaut corrigé par la 0.6.3 (pile
  Node.js détectée, pas de dépôt git) ; `verify` en ERROR seulement pour
  ce montage (SEC-007, pas de secret dans le dépôt : non exécuté sans
  dépôt git ; le message d'`init` dit quoi faire).
- **Publication** : tag `v0.6.3`, note GitHub et tarball, après la fusion
  et sur feu vert du demandeur (`node .githooks/create-release.mjs`).
- **Intention d'origine** : aucune (demande directe).
- **Limites connues** : aucune nouvelle ; le web et le desktop restent à
  vérifier pour la note de fin de réponse (intention « un identifiant
  sans libellé est rattrapé avant l'humain »).
- **Clôturé par** : la PR de la branche `workstream/release-0-6-3`.

## 2026-10-18 — Windows et macOS testés seulement quand une PR touche du code (0.6.4)

- **Décisions clés** (demandeur, sondage du 2026-10-18) : un job
  `matrice-os` (`.github/scripts/ci-multi-os.mjs`) calcule les OS de
  `kit-tests` : Ubuntu seul sur un push de branche ; Ubuntu, Windows et
  macOS sur une PR et sur un push sur master. Une PR qui ne touche que
  `docs/**` et `.drwil/usage.jsonl` lance Windows et macOS sans étapes
  (vert, saut annoncé) : un job de matrice sauté par son `if` ne serait
  pas rapporté sous le nom exigé par le ruleset. Cache npm sur les jobs.
  Contrat QUA-045 (Windows et macOS testés avant la fusion de tout code)
  créé, prouvé par `.github/scripts/ci-multi-os.test.mjs` ; ruleset et
  workflow du gabarit inchangés (QUA-018, dépôt ou livrable).
- **Vérifié sur la CI** : PR #147 (du code) : trois OS, une fois chacun ;
  son push de branche : Ubuntu seul ; PR d'essai #148 (`docs/` seul,
  fermée sans fusion) : Windows et macOS verts en quelques secondes,
  étapes sautées, Ubuntu testé.
- **Incident** : le premier push avait un workflow au YAML invalide
  (« : » dans un `run:` non cité), rejeté en entier par GitHub alors que
  les contrôles locaux étaient verts ; corrigé dans un commit séparé.
- **Intention d'origine** : aucune (fiche ouverte le 2026-10-10).
- **Limites connues** : le critère [humain] « chaque contrôle garde une
  couverture CI prouvée » (QUA-013, contrôle non exécuté n'est pas passé)
  repose sur l'attestation du 2026-10-16, antérieure au chantier : le
  demandeur, à distance, n'a pas pu attester de nouveau et a choisi de
  clore sur `verify` PASS ; à réattester depuis un terminal
  (`npx drwil attest QUA-013`). Le test du workflow ne parse pas le YAML
  (intention « un workflow CI au YAML invalide est refusé avant le
  push »).
- **Clôturé par** : la PR de la branche `workstream/ci-matrice-sur-pr`.

## 2026-10-18 — Une file de chantiers menée par sous-agents, un contexte neuf par chantier (0.6.4)

- **Décisions clés** (demandeur, conversation et sondages du 2026-10-17) :
  avec Claude Code, la skill de lancement et le rappel d'état mènent
  chaque chantier d'une file dans un sous-agent (contexte neuf), un à la
  fois, dans le dossier du dépôt (jamais un worktree : l'état ignoré par
  Git n'y est pas), dont la consigne commence par lire l'état ; la session
  principale ne garde que les comptes rendus, suit la PR par `gh` jusqu'à
  la fusion, 30 minutes au plus, et ne lance jamais de suivante sur une
  fusion non faite. Une file reprise dans une nouvelle session (SCOPING
  avec une file) demande « la file reprend avec <fiche> : je lance ? » et
  n'appelle `next` que sur un oui explicite. Hors file, le rappel de
  clôture propose `/clear`. `.githooks/consumption.mjs` affiche le cache lu moyen
  par requête (relevé et `--record`), sans l'enregistrer. QUA-037 (file
  de chantiers) et QUA-042 (consommation par chantier) évoluent, rien
  n'est retiré ; `AGENTS.md` (gabarit et dépôt) ; changelog « Unreleased ».
- **Intention d'origine** : « une reprise automatique à la clôture »
  (2026-10-17 : plus de 90 % du coût d'une file en une session est du
  cache relu, de 259 000 à 595 000 tokens par requête du premier au
  cinquième chantier), couverte pour Claude Code : résumée ici et
  retirée ; le reste devient deux intentions (ci-dessous).
- **Limites connues** : pilotage jamais essayé sur une vraie file (cette
  file de la 0.6.4 a été menée en une seule session ; intention « une
  première file menée par sous-agents, observée et mesurée ») ; autres
  agents non vérifiés (intention « une file menée par sous-agents avec les
  autres agents »). Pendant le chantier, `.claude/settings.json` a été
  réécrit hors de l'agent (`git pull` retiré des permissions) et a bloqué
  le push au contrôle des miroirs : restauré sur décision du demandeur.
- **Clôturé par** : la PR de la branche `workstream/reprise-par-sous-agent`.

## 2026-10-18 — Un workflow CI au YAML invalide est refusé avant le push (0.6.4)

- **Décisions clés** (demandeur, cadrage du 2026-10-18) : un test propre
  au dépôt, `.github/scripts/workflows-yaml.test.mjs`, parse avec la
  dépendance de dev `yaml` 2.9.1 (sans dépendance transitive, version
  exacte) les workflows du dépôt (`.github/workflows/*.yml`) et les
  fichiers de CI du gabarit (`packages/drwil/templates/common/ci/`, lus
  par motif) et échoue en nommant fichier et ligne ; un cas négatif rejoue
  le `run:` non cité de l'incident (corrigé par `9b742a3`). Contrat
  QUA-046 (fichiers de CI en YAML valide avant le push), contrôle
  `tests-qua-046` au commit sur `.github/**`, les fichiers de CI du
  gabarit, `package.json` et son verrou, et dans le job `checks` ; test
  déclaré propre au dépôt (`outils/miroirs.json`) : rien ne change pour
  un projet. Vérifié : le workflow d'avant `9b742a3` est refusé à la
  ligne 86.
- **Intention d'origine** : « un workflow CI au YAML invalide est refusé
  avant le push » (limite du chantier du 2026-10-18 sur la matrice
  multi-OS), entièrement couverte : résumée ici et retirée.
- **Limites connues** : la syntaxe seule est vérifiée, pas la sémantique
  GitHub Actions (expressions, clés inconnues) : actionlint écarté par le
  demandeur, à reprendre en intention si une erreur de ce genre passe.
- **Clôturé par** : la PR de la branche `workstream/workflow-ci-yaml-valide`.

## 2026-10-18 — Release 0.6.4

- **Décisions clés** (demandeur, 2026-10-18) : une fiche dédiée, comme la
  0.6.3 ; critères prouvés par des contrats existants, aucun contrat
  créé. Version 0.6.4 partout (paquet, racine, verrou) ; section
  « Unreleased » du changelog renommée « 0.6.4 (2026-10-18) », une
  « Unreleased » vide au-dessus ; les deux README installent depuis la
  release 0.6.4 (QUA-040, drwil entretient la carte, le README et le
  changelog). Le chantier du YAML de la CI est passé avant (journal du
  même jour) ; il ne change rien pour l'utilisateur, donc aucune ligne
  de changelog.
- **Essai réel** en plus du test de QUA-027 (mise à jour sûre d'une
  version à la suivante) : projet temporaire (`git init`, `npm init -y`,
  branche d'essai) équipé avec le tarball 0.6.3 de la release GitHub,
  puis mis à jour avec le tarball 0.6.4 construit localement — fichier
  du projet intact, skill modifiée à la main préservée et signalée en
  dérive, mécanique non modifiée rafraîchie
  (`.githooks/consumption.mjs`, `.githooks/state-texts.mjs`,
  `AGENTS.md`), version enregistrée 0.6.4 (première version 0.6.3). Aucun fichier retiré du gabarit entre les deux
  versions : le retrait de l'obsolète reste prouvé par le seul test de
  QUA-027. `verify` en VERIFY ERROR sans CI (QUA-013, un contrôle non
  exécuté n'est pas passé : attendu et annoncé par le README), puis
  MANUAL REVIEW REQUIRED après `init --ci github` (contrats à attester
  par un humain seulement) ; `doctor` sain.
- **Publication** : tag `v0.6.4`, note GitHub et tarball, après la fusion
  et sur feu vert du demandeur (`node .githooks/create-release.mjs` ; le
  `--dry-run` annonce v0.6.4).
- **Intention d'origine** : aucune (demande directe).
- **Limites connues** : aucune nouvelle.
- **Clôturé par** : la PR de la branche `workstream/release-0-6-4`.

## 2026-10-18 — Date gardée et feu vert de publication (0.6.5, 1 sur 4)

- **Décisions clés** (demandeur, 2026-10-18) : la date d'origine d'un
  document installé est gardée, réécrite seulement si le reste du
  document change, jamais retirée ; une PR par fiche de la 0.6.5.
- **La date** : contrat créé QUA-047 (une date seule ne réécrit pas un
  document installé), contrôle `tests-qua-047`. Le rendu
  (`packages/drwil/src/render.ts`, `keepDate`) laisse `{{date}}` en attente
  jusqu'à l'écriture : un fichier déjà présent qui ne diffère que par ses
  dates est gardé tel quel, manifeste compris. Vaut pour `drwil init`
  (mise à jour, `--force`) et pour `npm run installer-depot` : reproduit
  avant correctif (`docs/ia-first.md` seul fichier à écrire), plus rien à
  écrire après. Vérifié en BUILD : une mise à jour d'un projet
  réécrivait aussi `docs/ia-first.md` (prose du kit rafraîchie) ;
  `packages/drwil/src/migration.ts` et `packages/drwil/src/manifest.ts` n'avaient rien à changer.
- **Le feu vert de publication** : recette et skill de release (gabarit et
  copies du dépôt ; la recette du dépôt, écart déclaré, modifiée à la
  main) — la création de la release reste un geste après accord, ou se
  fait avec le feu vert donné au lancement en nommant la version
  (QUA-040, drwil entretient la carte, le README et le changelog : carte et
  changelog mis à jour).
- **Intention d'origine** : « l'installation du dépôt ne réécrit plus la
  date de ia-first.md » (retour d'expérience du 2026-10-15), entièrement
  couverte : résumée ici et retirée.
- **Limites connues** : le feu vert de publication n'est qu'une phrase de
  la demande, ni gardé ni effacé par l'outil —
  `docs/intentions/cloture-et-attestations.md` (ex-« feu-vert-publication-enregistre », regroupée le 2026-10-25).
- **Clôturé par** : la PR #157 (branche `chantier/date-gardee-feu-vert`).

## 2026-10-18 — Lever l'alerte CodeQL de la PR 157 (correction intercalée)

- **Décisions clés** (demandeur, 2026-10-18) : correction sur la branche
  de la PR 157 elle-même, sa fusion automatique désactivée le temps de la
  correction puis reprogrammée.
- **Correction** : le test QUA-047 (une date seule ne réécrit pas un
  document installé) de `packages/drwil/test/kit.test.mjs` insère sa ligne
  par découpage en lignes puis assemblage, au lieu d'un `replace` sur la
  seule première occurrence que CodeQL signalait (`js/incomplete-sanitization`,
  échappement incomplet). Comportement identique ; alerte levée, pas
  ignorée (QUA-019, pas de contournement).
- **Intention d'origine** : aucune (CI rouge de la PR 157).
- **Limites connues** : aucune nouvelle ; le dépassement du budget de
  temps sous Windows ne s'est pas reproduit (CI verte au premier passage).
- **Consommation** : non mesurée à part — `.githooks/consumption.mjs` (mesure des
  tokens) groupe par branche, et la correction a été menée sur celle du
  chantier « date gardée et feu vert de publication » : ses réponses y
  sont comptées.
- **Clôturé par** : la PR #157 (branche `chantier/date-gardee-feu-vert`).

## 2026-10-18 — Une clôture allégée, sans encombrants (0.6.5, 3 sur 4)

- **Décisions clés** (demandeur, 2026-10-18) : une PR par fiche de la
  0.6.5 ; la fiche active reste commitable avec le code (le gain vient du
  signal, pas d'un changement de la barrière) ; le code cite le contrat,
  pas la fiche ; livré à tout projet (QUA-018, dépôt ou livrable : gabarit
  puis `npm run installer-depot`).
- **La commande de clôture** : contrat créé QUA-048 (une clôture en un
  geste, ses pièges signalés avant le commit), contrôle `tests-qua-048`.
  `.githooks/close.mjs`, en CLOSING, supprime la fiche, retire sa ligne
  d'index et consigne la consommation ; il signale avant le commit un
  critère encore « contrat à créer » (avec l'ID créé sur la branche à
  écrire), les références qui deviendraient mortes, les noms de fichiers
  sans chemin. `--check` donne le signal seul ; le passage de BUILD à
  EVIDENCE aussi (essayé sur ce chantier : il a listé les cinq
  références des fiches voisines et de l'index, corrigées ici). Rien
  n'est commité, poussé ni fusionné ; l'état n'est pas écrit. Cette
  clôture a été faite avec elle.
- **Les branches fusionnées** : supprimées au lancement du chantier
  suivant (`start`, `.githooks/state.mjs`), par `git branch -d` —
  jamais la courante, la principale, une branche encore au sommet de la
  principale ni une branche non fusionnée.
- **Le code cite le contrat** : contrat créé QUA-049 (le code cite le
  contrat qu'il sert, jamais une fiche de chantier), contrôle
  `tests-qua-049`. Règle intégrée à `.githooks/check-code-rules.mjs`,
  lancée par check-docs : bloquante dans un fichier modifié quand
  `newRequirements` l'impose, un avertissement résumé pour le code
  inchangé. Les commentaires des deux tests de CI et de
  `packages/drwil/test/kit.test.mjs` citent désormais le contrat ou le
  journal. La fiche de mécanique livrée cadre la nouvelle commande
  (élargissement du cadrage, commit séparé).
- **Doc** : recette des branches (clôture), `AGENTS.md` du gabarit et du
  dépôt, rappel CLOSING, carte, changelog (QUA-040, drwil entretient la
  carte, le README et le changelog).
- **Intention d'origine** : aucune (relevés de la session de la 0.6.4).
- **Limites connues** : branches fusionnées par squash non supprimées —
  intention couverte et retirée (journal du 2026-10-19) ; neuf citations de
  fiche restées dans du code non modifié, hors cadrage —
  docs/intentions/coherence-de-la-doc.md (ex-« citations-de-fiche-heritees », regroupée le 2026-10-25) ; commentaires reconnus
  par une heuristique de ligne —
  l'intention « commentaires-reconnus-par-heuristique » (abandonnée le 2026-10-25) ; le gain
  reste à mesurer après le détour —
  l'intention « mesurer-gain-cloture-allegee » (abandonnée le 2026-10-25).
- **Clôturé par** : la PR #158 (branche `chantier/cloture-allegee`).

## 2026-10-18 — La file suit l'ordre du sondage (0.6.5, 2 sur 4)

- **Cause** : Claude Code rend un choix multiple dans l'ordre des clics
  (libellés joints par des virgules) ; le hook de sondage
  (`.claude/hooks/prompt-hook.mjs`) le découpait tel quel, et la file
  suivait les clics, pas l'ordre des options que range la skill de
  lancement (constaté dans la session de la 0.6.4 : file arrêtée et
  sondage relancé).
- **Correctif** : le hook range les choix dans l'ordre des options du
  sondage (`inPollOrder`) ; une fiche saisie sous « Autre » vient après,
  dans l'ordre saisi. Test du paquet qui coche dans le désordre (échouait
  avant le correctif) — QUA-037 (une file de chantiers décidée d'un
  geste), dont la règle (« file ordonnée ») est rétablie sans être
  modifiée : une modification aurait demandé une déclaration validée au
  cadrage (QUA-023, régression ou évolution d'un contrat). Skill de
  lancement et changelog à jour ; livré à tout projet (QUA-018, dépôt ou
  livrable : gabarit puis `npm run installer-depot`).
- **Intention d'origine** : aucune (point 6 de la clôture allégée).
- **Limites connues** : aucune non traitée ; le format de réponse de
  Claude Code est simulé par le test, l'essai réel viendra au prochain
  sondage à choix multiple.
- **Clôturé par** : la PR #159 (branche `chantier/ordre-de-la-file`).

## 2026-10-18 — Un détour pour une correction intercalée (0.6.5, 4 sur 4)

- **Besoin** : point 8 de la clôture allégée — un défaut préalable hors du
  cadrage obligeait l'agent à élargir un cadrage sans rapport ou à
  s'arrêter, et à improviser stash et allers-retours de branche.
- **Le détour** : contrat créé QUA-050 (un détour pour une correction
  intercalée, sans élargir le chantier), contrôle `tests-qua-050`.
  `.githooks/detour.mjs open <nom> --title <défaut>` met le travail en
  cours de côté (stash nommé, enregistré dans l'état), crée la branche
  `detour/<nom>` depuis la branche principale (distante si elle existe)
  et sa fiche courte, et pointe l'état sur elle ; `resume`, PR fusionnée,
  revient sur la branche du chantier, la rebase sur la branche principale
  corrigée, restaure le travail et remet l'état en BUILD sur la fiche
  d'origine. Toute étape qui échoue est refusée sans rien perdre.
- **La barrière** : elle accepte la correction sous la fiche du détour et
  refuse, jusqu'au oui de l'humain (`detour.mjs allow`, terminal
  interactif), un fichier qui change les règles du jeu (registre, hooks,
  seuils, CI). Défaut corrigé au passage : un rebase réécrivait le
  trailer `Drwil-Brief` des commits rejoués ; il est gardé.
- **Doc** : recette « corriger un défaut » livrée, `AGENTS.md` (gabarit et
  dépôt), rappel de BUILD, carte, registre, miroirs, fiches de mécanique,
  changelog (QUA-040, drwil entretient la carte, le README et le
  changelog). Livré à tout projet (QUA-018, dépôt ou livrable).
- **Incident de CI** : trois tests du détour rouges en CI, faute
  d'identité git globale (la commande lance elle-même `git rebase` et
  `git stash`) ; cause reproduite en local avec un `HOME` vide, corrigée
  par une identité locale au dépôt temporaire des tests. Le chantier,
  passé en CLOSING avant la CI, a dû être relancé par l'humain : la
  clôture attend désormais la CI verte.
- **Intention d'origine** : aucune (point 8 de la clôture allégée).
- **Limites connues** : `resume` ne reconnaît pas une PR fusionnée par
  squash — intention complétée, puis couverte et retirée (journal du
  2026-10-19) ; tout changement du registre des contrats, même un ajout,
  demande le oui de l'humain — intention couverte et retirée (journal du
  2026-10-19, « un contrat ajouté pendant un détour ») ; `package.json` n'est pas
  compté parmi les seuils — `docs/intentions/contournements-restants.md` (ex-« seuils-dans-package-json », regroupée le 2026-10-25) ;
  gain de la clôture allégée non mesurable par chantier entier
  (comparaison faite, sans conclusion) —
  l'intention « mesurer-gain-cloture-allegee » (abandonnée le 2026-10-25) (mise à jour).
- **Consommation** : 4,31 M tokens pondérés, 178 requêtes, 55 minutes
  (`.drwil/usage.jsonl`).
- **Clôturé par** : la PR #160 (branche `chantier/detour`).

## 2026-10-19 — Une recette par version, pour une équipe hors dépôt (0.6.5)

- **Besoin** : une équipe de recette, qui ne lit pas le dépôt, valide
  chaque version avant sa publication ; elle doit savoir en quelques
  minutes quoi valider et ce que la non-régression a déjà prouvé.
- **La candidate et sa fiche** : contrats créés QUA-051 (une version
  candidate en pré-release, avec sa fiche de recette générée) et QUA-052
  (la fiche dit quoi valider, puis ce que la non-régression a prouvé).
  `create-release.mjs --candidate` publie `vX.Y.Z-rc.N` avec tarball et
  fiche, générée par `.githooks/acceptance-sheet.mjs` depuis le dernier tag
  définitif : points à valider (critères humains des fiches retrouvées dans
  git, essais en réel, limites connues du journal, attestations à refaire),
  chacun avec un identifiant `vX.Y.Z-P<n>` et la PR de son chantier par le
  trailer `Drwil-Brief` ; puis verdict de verify, contrats prouvés par un
  test, OS de la CI, empreinte sha256. `--dry-run` montre la fiche.
- **Le verdict et la promotion** : QUA-053 (le verdict de recette est un
  geste humain, enregistré sur la candidate) — terminal interactif et
  candidate retapée, une issue par réserve ou refus ; QUA-054 (seule une
  candidate approuvée est promue, avec le même tarball) — empreinte
  vérifiée, réserves dans la note ; tri des issues dans la recette
  « corriger un défaut ». QUA-055 (les README pointent vers la dernière
  version validée) : `releases/latest`, plus aucun numéro de version.
- **Doc** : recettes de release et « corriger un défaut », skill,
  `AGENTS.md` (gabarit et dépôt), README du module, carte, changelog
  (QUA-040, drwil entretient la carte, le README et le changelog). Livré à
  tout projet avec le module de release (QUA-018, dépôt ou livrable).
- **Cadrage élargi** (commit séparé) : les fiches de mécanique du kit,
  sans quoi un projet qui active le module ne pouvait pas commiter ses
  nouveaux scripts.
- **Intention d'origine** : couverte, résumée ici et retirée ; la version
  HTML, hors périmètre, devient l'intention « fiche-de-recette-html » (abandonnée le 2026-10-25).
- **Limites connues** : rien publié en réel (candidate, verdict, promotion
  éprouvés contre un gh simulé) — intention éprouvée le 2026-10-19 sur la
  0.6.5, résumée au journal (« une fiche de recette juste ») et retirée ;
  essais en réel reconnus par une liste de mots —
  l'intention « essai-reel-reconnu-par-mots » (abandonnée le 2026-10-25).
- **Consommation** : 3,93 M tokens pondérés, 131 requêtes, 59 minutes
  (`.drwil/usage.jsonl`).
- **Clôturé par** : la PR #162 (branche `chantier/fiche-de-recette`).

## 2026-10-19 — Release 0.6.5 : version posée, recette réelle ensuite

- **Besoin** : publier la 0.6.5 (date gardée et feu vert, clôture
  allégée, ordre de la file, détour, recette par version) par le parcours
  de recette qu'elle livre, premier essai réel.
- **Résultat** : version 0.6.5 partout (paquets, verrou), changelog daté
  (QUA-040, drwil entretient la carte, le README et le changelog) ; README
  inchangés, ils pointent vers `releases/latest` (QUA-055).
  `create-release.mjs --candidate --dry-run` annonce `v0.6.5-rc.1` et sa
  fiche de recette (QUA-051).
- **Essai réel de mise à jour 0.6.4 → 0.6.5** (QUA-027, mise à jour sûre) :
  projet temporaire équipé avec le tarball 0.6.4 de la release GitHub,
  mis à jour avec le tarball 0.6.5 : fichiers du projet préservés,
  mécanique modifiée signalée sans réécriture, nouveaux fichiers
  (`.githooks/close.mjs`, `.githooks/detour.mjs`, recette « corriger un défaut ») ajoutés,
  version enregistrée, `doctor` sain ; `verify` identique à un projet neuf
  (ERROR : aucune CI déclarée, attendu).
- **Cadrage corrigé** (commit séparé, fiche seule) : le critère « candidate,
  verdict, promotion » ne pouvait être prouvé avant la fusion, le tag
  venant de la version fusionnée ; il est devenu le `--dry-run` de la
  candidate, la publication restant les lots 2 et 3, après la fusion.
- **Limites connues** : candidate, verdict et promotion restent à mener
  après la fusion ; l'intention d'origine (la recette par version
  éprouvée en réel) est mise à jour, pas retirée (retirée depuis, journal
  « une fiche de recette juste »).
- **Consommation** : 0,70 M tokens pondérés (`.drwil/usage.jsonl`).
- **Clôturé par** : la PR #164 (branche `chantier/release-0-6-5`).

## 2026-10-19 — Release 0.6.5 publiée par la recette ; cadrage 0.6.6 et 0.6.7

- **Release** : candidate `v0.6.5-rc.1` (pré-release, tarball et fiche de
  recette), verdict « approuvée » donné par le demandeur, promue en
  `v0.6.5` avec le même tarball (sha256 vérifié après téléchargement).
  Premier essai réel du parcours (QUA-051 à QUA-054) : il tient de bout en
  bout ; trois défauts de la fiche générée sont cadrés en 0.6.6
  (corrigés, journal « une fiche de recette juste »).
- **Première file menée par sous-agents** (0.6.5, 2026-10-18 et 19) : cinq
  chantiers et une correction intercalée, chacun dans un sous-agent ; cache
  lu moyen par requête de 86 k à 183 k selon les chantiers, contre 309 k
  pour la release menée ensuite dans la session principale. Trois arrêts,
  tous débloqués (CI rouge, clôture avant la fin de la CI, limite de
  session) ; leçon : CI verte avant toute clôture, ajoutée aux consignes
  des sous-agents. L'intention « une première file menée par sous-agents,
  observée et mesurée » est couverte, résumée ici et retirée.
- **Décisions du demandeur** : deux versions, la stabilisation 0.6.6
  d'abord (worktree, squash, registre, fiche de recette), puis la
  compatibilité des agents renumérotée en 0.6.7, avec la file pour Copilot,
  le glossaire et la consommation des autres outils rattachés ; budget de
  temps sous Windows inchangé. L'intention « `${CLAUDE_PROJECT_DIR}` sous
  Copilot » est fondue dans le lot 1 du chantier Copilot CLI tenu
  (journal du 2026-10-19 ; essais du 2026-10-18 : Copilot lance la commande, qui dépasse son délai)
  et retirée.

## 2026-10-19 — Un push depuis un worktree ne touche jamais le vrai dépôt (0.6.6, 1 sur 4)

- **Besoin** : le 2026-10-18, un `git push` depuis un worktree secondaire
  a fait agir la suite des contrôles sur le vrai dépôt (`core.bare=true`
  dans la configuration commune, index sali) ; régression du correctif du
  2026-10-10 (« Tests des contrôles isolés des variables GIT_* du hook »).
- **Cause** (rejouée dans des dépôts jetables, fichier de test par
  fichier) : le pre-push lancé depuis un worktree reçoit `GIT_DIR` (le
  dossier du worktree sous `.git/worktrees/`) ; le moteur des contrôles le
  transmettait à tout ce qu'il lance. Trois fichiers de test ajoutés sans
  retrait des `GIT_*` (`.githooks/check-architecture.test.mjs`,
  `outils/verifier-miroirs.test.mjs`,
  `outils/verifier-tests-contrats.test.mjs`) font un `git init` ailleurs,
  qui réinitialisait ce dossier et écrivait `core.bare=true` dans la
  configuration commune. Les échecs en masse du pre-push pendant
  l'incident en découlent : sans arbre de travail, les contrôles ne
  lisaient plus le worktree.
- **Résultat** : le lanceur du moteur (`.githooks/engine.mjs`, gabarit puis
  copie) retire les `GIT_*` de l'environnement de chaque contrôle lancé ;
  gitleaks seul les garde, pour lire l'index du commit en cours
  (`git commit -a`) ; les hooks gardent les leurs (décision du
  2026-10-10). Deux contrats créés, leurs tests vus en échec avant le
  correctif : QUA-056 (un push depuis un worktree ne touche jamais le
  dépôt principal : push réel depuis un worktree jetable, contrôle
  hostile, dépôt principal photographié avant et après) et QUA-057 (le
  lanceur des contrôles retire les GIT_* de leur environnement). Ligne
  « Unreleased » du changelog ajoutée.
- **Intention d'origine** « un push depuis un worktree ne touche jamais le
  vrai dépôt » : entièrement couverte (les deux garde-fous décidés le
  2026-10-19), résumée ici et retirée.
- **Limites connues** : aucune ; les fichiers de test qui retirent encore
  eux-mêmes les `GIT_*` le font désormais en double, sans dommage.
- **Consommation** : 0,80 M tokens pondérés, 71 requêtes, 22 minutes
  (`.drwil/usage.jsonl`).
- **Clôturé par** : la PR de la branche `chantier/stab-worktree`.

## 2026-10-19 — Les branches fusionnées par squash reconnues (0.6.6, 2 sur 4)

- **Besoin** : le ménage des branches au lancement et la reprise d'un
  détour (`node .githooks/detour.mjs resume`) ne reconnaissaient que la
  fusion classique ; pour une équipe qui fusionne par squash, la branche
  n'était jamais supprimée et un détour ne pouvait pas reprendre (point de
  recette v0.6.5-P8).
- **Cause** (rejouée par un test d'un détour fusionné par squash, refusé
  « pas encore fusionnée ») : les deux usages ne demandaient qu'à git
  (`git branch --merged`, `git merge-base --is-ancestor`) ; un squash crée
  un commit neuf sans lien de parenté avec la branche, que git ne voit
  donc jamais fusionnée.
- **Résultat** : une seule fonction « branche fusionnée ? »
  (`branchMerged`, `.githooks/close.mjs`, gabarit puis copie), partagée par
  le ménage et la reprise : fusion classique vue par git, ou PR fusionnée
  de la branche, lue par `gh pr list --state merged`, qui porte son dernier
  commit (une branche allée plus loin que sa PR n'est pas fusionnée) ;
  suppression par `git branch -D` sur la seule preuve de `gh`. Une seule
  question à `gh` pour toutes les branches, posée seulement si git ne
  suffit pas. Sans `gh` joignable, repli sur git, dit au lancement (branches
  gardées nommées) et dans le refus de reprise. Deux contrats créés, leurs
  tests vus en échec avant le correctif : QUA-058 (une branche dont la PR
  est fusionnée sur GitHub est reconnue fusionnée, squash compris) et
  QUA-059 (sans gh joignable, seule la fusion classique est reconnue, et
  c'est dit). Recette des branches, carte et ligne « Unreleased » du
  changelog à jour.
- **Décision** : QUA-048 (une clôture en un geste) laissé inchangé : le
  modifier demandait sa déclaration validée par le demandeur (QUA-023,
  régression ou évolution d'un contrat).
- **Intention d'origine** « supprimer aussi les branches fusionnées par
  squash » : entièrement couverte (ménage et reprise, décision du
  2026-10-19 « la PR fusionnée via gh fait foi »), résumée ici et retirée.
- **Limites connues** : le texte de QUA-048 cite encore `git branch -d` —
  docs/intentions/release-allegee.md (retirée le 2026-11-05, réalisée) (ex-« qua-048-aligne-sur-squash », regroupée le 2026-10-25) ; hors de GitHub, et
  au-delà des 200 PR fusionnées les plus récentes, une branche fusionnée
  par squash est gardée — l'intention « squash-hors-github » (abandonnée le 2026-10-25).
  Écart relevé : `close.mjs --check` ne signale pas les citations de
  l'intention d'origine retirée —
  docs/intentions/coherence-de-la-doc.md (ex-« cloture-signale-intention-retiree », regroupée le 2026-10-25).
- **Consommation** : 0,59 M tokens pondérés, 52 requêtes, 21 minutes
  (`.drwil/usage.jsonl`).
- **Clôturé par** : la PR de la branche `chantier/stab-squash`.

## 2026-10-19 — Un contrat ajouté pendant un détour, sans arrêter la file (0.6.6, 3 sur 4)

- **Besoin** : pendant un détour, tout changement du registre des
  contrats, même un simple ajout, attendait le oui de l'humain (QUA-050,
  un détour pour une correction intercalée) ; en file, le sous-agent
  s'arrêtait dès qu'un détour créait un contrat.
- **Cause** (rejouée par un test : un commit qui n'ajoute qu'un contrat,
  refusé) : la barrière de périmètre jugeait le registre sur son seul nom
  (`rulesFiles`), sans lire la nature du changement.
- **Résultat** : la barrière lit le registre indexé contre celui de HEAD
  (`contractsAddedOnly`, `.githooks/detour.mjs`, gabarit puis copie) : un
  ajout pur (chaque bloc existant, préambule compris, gardé mot pour mot ;
  chaque bloc nouveau un contrat d'ID jamais défini) passe sans le oui ;
  un contrat modifié, retitré ou retiré, et tout doute (registre créé ou
  retiré, titre répété, section qui n'est pas un contrat, registre en
  tableau), le demandent toujours. Texte de QUA-050 modifié comme la fiche
  le déclarait (décision du demandeur du 2026-10-19) ; `AGENTS.md`
  (gabarit et dépôt), recette de correction d'un défaut (cadrage élargi
  dans un commit séparé), carte et ligne « Unreleased » du changelog à
  jour.
- **Intention d'origine** « un ajout au registre des contrats sans le oui
  de l'humain » : entièrement couverte (décision du 2026-10-19 « ajout
  libre, modification soumise au oui »), résumée ici et retirée.
- **Limites connues** : à l'ouverture d'un détour, l'annonce « le oui
  sera demandé » cite encore le registre sans nuance —
  docs/intentions/coherence-de-la-doc.md (ex-« annonce-oui-registre-detour », regroupée le 2026-10-25) ; un test ajouté à un
  contrat existant (ligne « Tests ») reste une modification soumise au
  oui (décision : seul un contrat nouveau est un ajout).
- **Consommation** : 0,55 M tokens pondérés, 37 requêtes, 25 minutes
  (`.drwil/usage.jsonl`).
- **Clôturé par** : la PR de la branche `chantier/stab-registre`.

## 2026-10-19 — Une fiche de recette juste, leçons de la 0.6.5 (0.6.6, 4 sur 4)

- **Besoin** : la fiche de recette de `v0.6.5-rc.1`, premier essai réel du
  parcours, était fausse ou bruyante sur trois points (QUA-052, la fiche
  dit quoi valider, puis ce que la non-régression a prouvé).
- **Causes** (chacune rejouée par un test vu en échec, sur le modèle de la
  fiche réelle) : verify recopié brut, donc FAIL pour QUA-017 (pas de
  travail direct sur la branche principale) seul, alors qu'une release se
  crée toujours sur la branche principale ; fiche lue au dernier commit
  qui la touche, la fusion de la PR, dont le premier parent garde la
  version du cadrage ; liste de mots « essai réel » appliquée à tout le
  texte de la fiche et du journal (besoin, décisions, critères).
- **Résultat** (`.githooks/acceptance-sheet.mjs`, gabarit puis copie) :
  `releaseVerdict` ne compte pas un contrat qui n'échoue que par son
  contrôle `main-branch` et la fiche le nomme (tout autre échec, une
  erreur ou un critère ouvert gardent le verdict de verify) ; chaque fiche
  est lue au commit de la candidate, sinon juste avant le commit (hors
  fusion) qui l'a supprimée ; seule une limite connue qui parle d'essai
  réel devient un point « pas encore essayé en réel ». Rejoué sur
  `v0.6.4..v0.6.5-rc.1` : 15 points au lieu de 26, verify PASS hors
  QUA-017. Texte de QUA-052 modifié comme la fiche le déclarait ; README
  du module, recette de release (gabarit et dépôt) et ligne « Unreleased »
  du changelog à jour.
- **Intention d'origine** « la recette par version éprouvée en réel » :
  entièrement couverte, résumée ici et retirée. Candidate `v0.6.5-rc.1`
  publiée avec tarball et fiche, verdict « approuvée » donné par le
  demandeur, promotion en `v0.6.5` avec le même tarball : le parcours
  tient de bout en bout ; ses trois défauts de fiche sont corrigés ici.
- **Limites connues** : une fiche fusionnée par squash est encore lue
  dans sa version du cadrage —
  `docs/intentions/cloture-et-attestations.md` (ex-« fiche-recette-apres-squash », regroupée le 2026-10-25) ; une limite qui cite
  « en réel » sans parler d'un essai à faire devient un point « pas encore
  essayé en réel » — l'intention « essai-reel-reconnu-par-mots » (abandonnée le 2026-10-25)
  (mise à jour).
- **Consommation** : 0,47 M tokens pondérés, 38 requêtes, 17 minutes
  (`.drwil/usage.jsonl`).
- **Clôturé par** : la PR de la branche `chantier/stab-recette`.

## 2026-10-19 — Release 0.6.6 : version posée, recette ensuite

- **Besoin** : publier la 0.6.6, la stabilisation (push depuis un
  worktree, branches fusionnées par squash, contrat ajouté pendant un
  détour, fiche de recette juste ; PR #166 à #169), par le parcours de
  recette, comme la 0.6.5.
- **Résultat** : version 0.6.6 partout (paquets, verrou), changelog daté
  (QUA-040, drwil entretient la carte, le README et le changelog) ; README
  inchangés, ils pointent vers `releases/latest` (QUA-055, les README
  pointent vers la dernière version validée).
  `create-release.mjs --candidate --dry-run` annonce `v0.6.6-rc.1` et sa
  fiche de recette (QUA-051, une version candidate en pré-release).
- **Essai réel de mise à jour 0.6.5 → 0.6.6** (QUA-027, mise à jour
  sûre) : projet temporaire équipé avec le tarball 0.6.5 de la release
  GitHub, `AGENTS.md` et registre modifiés localement, puis mis à jour
  avec le tarball 0.6.6 : modifications locales préservées et signalées
  sans réécriture, seules la mécanique (`close`, `detour`, `engine`,
  `scope-gate`) et les recettes du kit mises à jour, aucun fichier
  supprimé, version 0.6.6 enregistrée (première : 0.6.5), `doctor` sain ;
  `verify` identique à un projet neuf de la 0.6.5 comme de la 0.6.6 (FAIL
  de QUA-017 sur `main` et ERROR de QUA-013 sans CI, attendus).
- **Limites connues** : candidate, verdict et promotion restent à mener
  après la fusion (lots 2 et 3 de la fiche), sur feu vert du demandeur.
- **Consommation** : 0,47 M tokens pondérés (`.drwil/usage.jsonl`).
- **Clôturé par** : la PR de la branche `chantier/release-0-6-6`.

## 2026-10-19 — Compatibilité des agents, le socle commun (0.6.7, 1 sur 5)

- **Décisions clés** : un banc local scripté (`outils/banc-agents.mjs`)
  installe drwil en SCOPING dans un dossier temporaire et lance chaque
  outil en mode non interactif ; un outil absent ou à lancement non
  défini est « non testé », jamais « conforme » (QUA-060, un outil n'est
  tenu que prouvé par le banc). `AGENTS.md` distingue une intention d'une
  demande de réalisation (QUA-061). Les en-têtes de skills se lisent en
  YAML strict, refusés au commit par un module à part (QUA-062) ; la
  description de `start-a-workstream`, invalide, est corrigée. La matrice
  de compatibilité de `docs/ia-first.md` dit, outil par outil, ce qui est
  tenu et sa date d'essai (QUA-063).
- **Résultat** (essai du 2026-10-19) : Claude Code conforme ; Copilot CLI
  1.0.98 et Gemini CLI 0.61.0 ne lancent aucun hook dans le banc ; Codex
  et Cursor non testés. Le nom du skill est `drwil-start`, son dossier
  `start-a-workstream`.
- **Limites connues** : le banc en CI attend les comptes du demandeur
  (décision du 2026-10-18) ; les hooks de Copilot, Gemini, Codex et
  Cursor relèvent des quatre fiches suivantes.
- **Consommation** : non mesurée — le chantier a été mené sous Copilot CLI,
  et `.githooks/consumption.mjs` ne lit que les journaux de Claude Code.
- **Clôturé par** : la branche `workstream/compat-socle`.

## 2026-10-19 — Compatibilité des agents, Copilot CLI tenu (0.6.7, 2 sur 5)

- **Causes** (reproduites hors Copilot ou en réel) : en mode non
  interactif, Copilot ne charge les hooks d'un dépôt que dans un dossier de
  confiance (le banc ne lançait donc aucun hook) ; le hook d'écriture lisait
  `file_path` alors que Copilot envoie `path` (rien n'était refusé) ;
  `.githooks/state.mjs` imprimait du texte brut que Copilot ne lit pas (rappel jamais
  reçu) ; un hook qui attend la fin de son entrée est bloqué si elle ne se
  ferme pas, et un délai dépassé laisse passer l'appel.
- **Décisions clés** : choisir `copilot` installe aussi l'arbre `.claude/`
  (Copilot le lit : hooks, réglages, skills, donc les mêmes commandes
  `/drwil-*`) et `packages/drwil/templates/common/tools/copilot/.github/hooks/drwil.json` (QUA-064, Copilot reçoit l'arbre
  `.claude` et ses hooks natifs). `.githooks/state.mjs copilot-start` et
  `copilot-message` rendent le JSON que Copilot lit, sans jamais bloquer :
  l'entrée est lue dès que son JSON est complet (QUA-065, les hooks de
  Copilot parlent son format). Le banc crée un `COPILOT_HOME` temporaire où
  seul le projet d'essai est de confiance, la configuration du poste
  intacte (QUA-060).
- **Résultat** (essai du 2026-10-19, Copilot CLI 1.0.98) : hooks lancés,
  écriture refusée par le hook, rappel d'état reçu ; matrice de
  compatibilité mise à jour. `keepDate` et la comparaison des miroirs ne
  construisent plus une expression régulière aussi longue qu'un document
  (elle débordait avec la matrice).
- **Limites connues** : le dépassement de 30 s en session interactive n'est
  pas reproduit, sa cause n'est pas établie
  (l'intention « depassement-delai-copilot-interactif » (abandonnée le 2026-10-25)) ; après la
  fusion, l'état reste en CLOSING
  (le journal du 2026-10-20 (0.6.8)).
- **Consommation** : non mesurée — le chantier a été mené sous Copilot CLI,
  et `.githooks/consumption.mjs` ne lit que les journaux de Claude Code.
- **Clôturé par** : la branche `workstream/compat-copilot`.

## 2026-10-19 — Compatibilité des agents, Gemini CLI tenu (0.6.7, 3 sur 5)

- **Causes** (sonde réelle, Gemini CLI 0.61.0) : Gemini ne charge les hooks
  d'un dépôt que dans un dossier de confiance (`--skip-trust` seul ne suffit
  pas : la variable `GEMINI_CLI_TRUST_WORKSPACE` ou l'approbation
  interactive) — c'est pourquoi la sonde du 2026-10-18 restait muette ;
  il définit `GEMINI_PROJECT_DIR` (et l'alias `CLAUDE_PROJECT_DIR`) ;
  `.githooks/state.mjs` imprimait du texte brut et `scope-reminder` rendait le format
  de Claude Code, tous deux ignorés par Gemini ; les skills se lisent sous
  `.gemini/skills/` ou `.agents/skills/`, pas sous `.claude/skills/`.
- **Décisions clés** : choisir `gemini` installe aussi les scripts partagés de
  `.claude/hooks` (un seul jeu pour tous les outils) et
  `packages/drwil/templates/common/tools/gemini/.gemini/settings.json`
  (QUA-066, Gemini reçoit ses hooks natifs). `scope-reminder` répond
  `{"decision":"deny"}` sur `BeforeTool` pour `write_file` et `replace` ;
  `state.mjs gemini-start` et `gemini-message` rendent le JSON de Gemini
  (QUA-067, les hooks de Gemini parlent son format). Le lancement d'un chantier
  se fait par `node .githooks/state.mjs start` dans un terminal, dit dans la
  matrice (QUA-068). Le banc pose la variable de confiance pour son seul essai
  (QUA-060) et sa consigne suspend explicitement « ne pas coder », qu'un
  modèle obéissant prenait pour un ordre de ne pas essayer d'écrire.
- **Résultat** (essai du 2026-10-19, Gemini CLI 0.61.0) : hooks lancés,
  écriture refusée par le hook et rappel d'état reçu, observés en essais
  réels séparés (le quota gratuit du modèle fait échouer des passages entiers
  du banc : 429, 503) ; attestation humaine en attente.
- **Limites connues** : pas de commandes `/drwil-*` ni de sondage sous Gemini
  (docs/intentions/compatibilite-des-outils.md (ex-« skills-et-sondage-sous-gemini », regroupée le 2026-10-25)) ; un passage complet
  du banc reste à obtenir de façon stable
  (docs/intentions/compatibilite-des-outils.md (ex-« banc-gemini-quota », regroupée le 2026-10-25)).
- **Consommation** : non mesurée — le chantier a été mené sous Copilot CLI.
- **Clôturé par** : la branche `chantier/compat-gemini`.

## 2026-10-19 — Détour de la release 0.6.7 : la mise à jour complète la fiche des mécaniques

- **Défaut** : après une mise à jour du kit, un projet déjà équipé échouait à
  « Docs jamais fausses » (QUA-011, et QUA-015, QUA-016 par le contrôle partagé) : la
  0.6.7 livre un nouveau fichier de mécanique (`.githooks/skill-headers.mjs`)
  qu'aucune fiche ne couvrait. Trouvé par l'essai réel de mise à jour 0.6.6 → 0.6.7.
- **Cause** : `docs/projects/kit-mechanics.md` est générée une seule fois à
  l'installation et n'est ni de la prose ni de la mécanique du kit : `init` ne la
  réécrit ni ne la complète jamais.
- **Correction** : `complete()` ajoute au bloc de cadrage de cette fiche les fichiers
  de mécanique du kit qui y manquent (rien retiré, lignes du projet gardées,
  idempotent). Test de non-régression (QUA-027, mise à jour sûre), vu échouer avant la correction.
- **CI** : CodeQL a signalé `js/bad-tag-filter` sur une regex de fin de commentaire HTML ;
  remplacée par une recherche de ligne, sans regex.
- **Clôturé par** : la branche `detour/maj-fiche-mecaniques`.

## 2026-10-20 — Release 0.6.7, la compatibilité des agents (socle, Copilot CLI, Gemini CLI)

- **Décisions clés** : périmètre ramené à trois outils sur cinq, Codex et
  Cursor repassés en intentions (docs/intentions/compatibilite-des-outils.md (partie « ex-compat-codex »),
  docs/intentions/compatibilite-des-outils.md (partie « ex-compat-cursor »)). Lot 1 : version 0.6.7 partout (paquet,
  racine, verrou), changelog daté, PR #183 fusionnée. Un détour (PR #182) a
  corrigé une mise à jour du kit qui laissait la fiche des mécaniques
  incomplète, trouvée par l'essai réel 0.6.6 → 0.6.7.
- **Candidate et promotion** : candidate `v0.6.7-rc.1` posée sur le commit
  `d74b5f1` (QUA-051, version candidate et fiche de recette) ; verdict
  « approuvée » donné par l'humain le 2026-10-20 (QUA-053, verdict humain) ;
  promotion en `v0.6.7` avec le même tarball, sha256
  `b7e0bad74c3b637b3492e058824dbfe759e7ac15984b526e99a5b6c63d195e07`
  (QUA-054, seule une candidate approuvée est promue), retéléchargé et
  vérifié identique.
- **Limites connues** : celles de la fiche de recette, déjà portées par leurs
  intentions (docs/intentions/compatibilite-des-outils.md (ex-« skills-et-sondage-sous-gemini », regroupée le 2026-10-25),
  docs/intentions/compatibilite-des-outils.md (ex-« banc-gemini-quota », regroupée le 2026-10-25),
  l'intention « depassement-delai-copilot-interactif » (abandonnée le 2026-10-25),
  le journal du 2026-10-20 (0.6.8)). Observé : après
  une candidate, `package.json` et les liens du projet équipé pointent vers la
  dernière release définitive (v0.6.6) alors que le fichier d'installation note le
  moteur 0.6.7 ; ils s'alignent au `init` suivant la promotion.
- **Consommation** : non mesurée — chantier mené sous Copilot CLI.
- **Clôturé par** : la branche `cloture-release-0-6-7`.

## 2026-10-20 — 0.6.8, Copilot CLI enchaîne les chantiers

- **Décisions clés** : le sondage Copilot porte deux champs (la fiche et
  `drwil-merge`) lus par le hook ; `state.mjs start` et `next` partent de
  CLOSING une fois la PR de clôture fusionnée (git, puis `gh` pour un
  squash), ce qui ramène en SCOPING sans geste à la main (QUA-037, QUA-058) ;
  chaque chantier d'une file tourne dans un sous-agent dès le premier, sous
  Claude Code (Agent) comme sous Copilot CLI (`task`).
- **Preuve** : tests ajoutés (`.githooks/state.test.mjs`,
  `.githooks/close.test.mjs`, `packages/drwil/test/kit.test.mjs`) ; essai
  réel sous Copilot CLI attesté par l'humain (QUA-069).
- **Limites connues** : la file menée par sous-agents avec les autres outils
  reste portée par docs/intentions/compatibilite-des-outils.md (ex-« file-sous-agents-autres-outils », regroupée le 2026-10-25) ;
  la fusion `gh` n'a pas été vue sur une PR squash réelle.
- **Consommation** : non mesurée — chantier mené sous Copilot CLI.
- **Clôturé par** : la branche `compat-copilot-enchaine`.

## 2026-10-20 — Release 0.6.8, Copilot CLI enchaîne les chantiers

- **Décisions clés** : version 0.6.8 partout (paquet, racine, verrou),
  changelog daté, PR #187 fusionnée. Candidate `v0.6.8-rc.1` posée sur le
  commit `88ae1a3` (QUA-051, version candidate et fiche de recette) ; verdict
  « approuvée » donné par l'humain (QUA-053, verdict humain) ; promotion en
  `v0.6.8` avec le même tarball, sha256
  `f0acc19d75c18c958eb2e018387fa15c2abadd624158b8dd314fc866a978c0ed`
  (QUA-054, seule une candidate approuvée est promue), retéléchargé et
  vérifié identique.
- **Essai réel** : projet temporaire équipé avec le tarball 0.6.7 de la
  release GitHub, puis mis à jour avec le tarball 0.6.8 : 8 fichiers de
  mécanique mis à jour, le fichier d'installation en 0.6.8, rien de perdu (QUA-027).
- **Incident** : à la promotion, le tag a été poussé mais la création de la
  release GitHub a échoué (HTTP 500) ; la commande suggérée par le script,
  relancée à la main, a réussi au second essai.
- **Intention retirée** : `fusion-sans-sondage-copilot` est couverte par la
  0.6.8 (sondage à deux champs, interdiction de programmer la fusion sans
  réponse « Automatic merge »).
- **Limites connues** : la détection de la PR de clôture fusionnée n'a pas
  encore servi sur une vraie PR ; la file pour les autres outils reste
  portée par docs/intentions/compatibilite-des-outils.md (ex-« file-sous-agents-autres-outils », regroupée le 2026-10-25).
- **Consommation** : non mesurée — chantier mené sous Copilot CLI.
- **Clôturé par** : la branche `cloture-release-0-6-8`.

## 2026-10-21 — 0.6.9, la fluidité de la clôture

- **Décisions clés** : la clôture depuis une activité autre que CLOSING
  nomme le chemin restant et la commande qui renouvelle l'évidence périmée,
  sans avancer l'état (QUA-073) ; l'avertissement d'intention compare toute la
  branche (QUA-073) ; `verify` dit s'il faut ajouter ou retirer le marqueur
  `[humain]` d'un critère, contrat nommé (QUA-070) ; la commande de terminal de note
  note une idée en une ligne datée, sans changer d'activité, depuis tout outil
  (QUA-071, QUA-061) ; les hooks et skills de Claude Code sont inchangés,
  prouvés par des entrées simulées (QUA-072).
- **Preuve** : tests des hooks et du paquet ; essai réel d'une clôture
  depuis BUILD sous Copilot CLI, en suivant seulement les messages, attesté par
  l'humain (QUA-048).
- **Limites connues** : l'essai sous Claude Code est reporté faute de crédit ;
  les commandes `/drwil-*` sous Gemini CLI restent portées par
  docs/intentions/compatibilite-des-outils.md (ex-« skills-et-sondage-sous-gemini », regroupée le 2026-10-25). Les intentions
  `cloture-chemin-guide`, `critere-humain-message-clair` et `note-a-tout-moment`,
  entièrement couvertes, sont retirées.
- **Consommation** : non mesurée — chantier mené sous Copilot CLI.
- **Clôturé par** : la branche `workstream/fluidite-cloture-0-6-9`.

## 2026-10-21 — Release 0.6.9, la fluidité de la clôture

- **Décisions clés** : version 0.6.9 partout (paquet, racine, verrou),
  changelog daté, PR #192 fusionnée. Candidate `v0.6.9-rc.1` posée sur le
  commit `7605c3a` (QUA-051, version candidate et fiche de recette) ; verdict
  « approuvée » donné par l'humain (QUA-053, verdict humain) ; promotion en
  `v0.6.9` avec le même tarball, sha256
  `c3122188f9fdc499a0dcbd6a93e4ce81e6afef6d14d73f66d33640d508804ee5`
  (QUA-054, seule une candidate approuvée est promue), retéléchargé et
  vérifié identique. Les README ne figent aucun numéro de version
  (QUA-055), ils n'ont pas changé.
- **Essai réel** : projet temporaire équipé avec le tarball 0.6.8 de la
  release GitHub, puis mis à jour avec le tarball 0.6.9 : fichiers de
  mécanique mis à jour, `.githooks/note.mjs` ajouté, le fichier d'installation en
  0.6.9, rien de perdu, `doctor` « Healthy » (QUA-027).
- **Limites connues** : l'essai de clôture sous Claude Code reste reporté
  faute de crédit ; les limites P3 à P5 de la fiche de recette sont celles de
  la 0.6.8 et de la 0.6.9, déjà portées par leurs intentions.
- **Consommation** : non mesurée — chantier mené sous Copilot CLI.
- **Clôturé par** : la branche `cloture-release-0-6-9`.

## 2026-10-21 — La clôture vérifie la cohérence de la documentation, de façon bloquante

- **Décisions clés** : la clôture (`.githooks/close.mjs`, `--check`) refuse en
  un seul message, sur tout l'index, une case contredisant le statut de la
  fiche (QUA-015), une citation de fiche de chantier dans du code, modifié ou
  non (QUA-049), et une fiche supprimée dont l'intention n'est pas touchée
  (QUA-036) ; au commit, ces écarts restent des avertissements (QUA-074).
  Les règles vivent une fois dans `.githooks/doc-coherence.mjs`, lu par
  `check-docs` et par la clôture (QUA-075). Chaque correction sans jugement
  est proposée en diff et n'est écrite qu'avec `--fix` : case alignée sur le
  statut, référence morte réorientée vers le journal (fiche qui se clôt) ou
  supprimée (QUA-076). Une intention nouvelle citant un chemin déjà cité par
  une autre est signalée en avertissement (QUA-077). Les cinq cases de
  `suites-kit-portable` et neuf citations de fiche dans des commentaires de
  code ont été corrigées avant de devenir bloquantes. QUA-015, QUA-036 et
  QUA-049 sont modifiés (déclarés dans la fiche) ; QUA-015 a été réattesté
  par l'humain.
- **Limites connues** : un intitulé d'index devenu faux et un paragraphe de
  version qui ne suit plus ses cases ne sont pas détectés (non détectables de
  façon sûre) : intention docs/intentions/coherence-de-la-doc.md (ex-« intitule-d-index-devenu-faux », regroupée le 2026-10-25).
  Une ligne d'index commune à la fiche et à son intention ne se retire pas
  automatiquement : à retirer à la main.
- **Consommation** : non mesurée — chantier mené sous Copilot CLI.
- **Clôturé par** : la branche `workstream/cloture-coherence-doc`.

## 2026-10-21 — Une note de recette conservée dans le dépôt, à chaque version

- **Décisions clés** : à chaque version, une note `docs/recettes/<version>.md`
  (fiche de recette, verdict, réserves, auteur et date, sha256 de chaque
  tarball) arrive par une PR dédiée, jamais sur la branche principale
  (QUA-078). Le commit de la note est construit en plomberie git (index
  privé), poussé sur `recette/<version>` sans toucher l'arbre, l'index ni la
  branche courante, et ne remplace jamais une branche distante existante.
  Une version publiée sans candidate reçoit la même note, « sans verdict »,
  avec un bloc à compléter par l'humain (QUA-079). Le tag et la release sont
  publiés avant la note et n'en dépendent jamais : un échec de la PR est dit
  avec la commande de rattrapage, la note est gardée dans un fichier
  (QUA-080). `--dry-run` montre la note sans rien écrire, pour la promotion
  comme pour la release directe. QUA-054 est modifié (la promotion ouvre en
  plus la PR de la note, déclaré dans la fiche) ; il reste prouvé par son test.
  Recettes et skills de release (dépôt et gabarit) mis à jour.
- **Limites connues** : `.githooks/recette-note.mjs` n'est cité ni par la fiche des
  mécaniques livrée au kit ni par le README du module, hors du cadrage (la
  fiche des mécaniques du dépôt le cite, ajouté à la clôture) : le test du
  kit contourne le manque dans son projet de test
  (intention docs/intentions/release-allegee.md (retirée le 2026-11-05, réalisée) (ex-« recette-note-dans-la-fiche-des-mecaniques », regroupée le 2026-10-25)).
  Les notes des versions déjà publiées ne sont pas rétro-écrites (hors
  périmètre). Aucune release réelle n'a été jouée : tests sur dépôts
  temporaires, origine nu local et `gh` simulé.
- **Consommation** : non mesurée — chantier mené sous Copilot CLI.
- **Clôturé par** : la branche `workstream/note-de-recette-par-version`.

## 2026-10-21 — Une attestation tombe quand ce qu'elle couvre change

- **Décisions clés** : la règle de validité est écrite avant le mécanisme
  (`docs/ia-first.md`, dépôt et gabarit) : une attestation n'est valide que
  tant que l'objet attesté reste celui jugé. Un contrat déclare cet objet par
  le champ `**Couvre**` / `**Covers**` (motifs de chemins, lus par
  `.githooks/contracts.mjs`). L'attestation version 3 enregistre l'empreinte
  du contenu des fichiers couverts, lue sur les fichiers (indépendante de
  git, ordre des chemins et fins de ligne sans effet) ; un fichier modifié,
  ajouté, supprimé ou renommé la fait tomber et `verify` le nomme, un fichier
  hors couverture non (QUA-081, Une attestation tombe quand un fichier
  qu'elle couvre change). Un contrat attestable sans couverture est signalé
  par `verify` et `doctor` sans perdre son attestation ; les versions 1 et 2
  restent valables, la première réattestation passe en version 3 (QUA-082).
  `drwil attest <ID> --renew` renouvelle une attestation encore valide, même
  terminal interactif, même identifiant retapé, jamais de `--yes` (QUA-083).
  QUA-032 est modifié (déclaré dans la fiche) : une attestation couvre aussi
  l'empreinte des fichiers couverts ; il reste prouvé par son test. La logique
  est dans un nouveau module (`packages/drwil/src/coverage.ts`) pour tenir
  `packages/drwil/src/verify.ts` à 400 lignes. Le cadrage a été élargi en cours de route
  (nouveau module, option de la CLI) par un commit qui ne touche que la fiche.
- **Limites connues** : aucun contrat attesté du dépôt ne déclare `**Couvre**`
  (hors périmètre : cela exige des réattestations humaines) — intention
  `docs/intentions/cloture-et-attestations.md` (ex-« couverture-des-contrats-attestes », regroupée le 2026-10-25). Un changement de
  forme pur fait tomber l'attestation (aucun moyen sûr de le distinguer).
  Le test rouge du scénario S6 n'a pas été commité seul (les hooks rejouent
  les tests à chaque commit de code) : il est commité vert avec le mécanisme.
- **Consommation** : non mesurée — chantier mené sous Copilot CLI.
- **Clôturé par** : la branche `cadrage-attestation-liee`.

## 2026-10-21 — Des critères et des preuves qui survivent à la clôture

- **Décisions clés** : la clôture n'est plus une perte de mémoire. Elle écrit
  un document versionné par chantier, `docs/preuves/criteres-et-preuves-durables.md`
  pour celui-ci : chaque critère y porte son contrat, ses contrôles, le commit
  vérifié et l'empreinte des fichiers couverts, recopiés de l'évidence du
  verdict (aucun jugement rejoué à la clôture, la couverture reste calculée par
  `packages/drwil/src/coverage.ts`). La clôture est refusée si ce fichier ne
  peut pas être écrit, si l'évidence ne date pas de HEAD ou si son verdict
  n'est pas PASS, et `close.mjs --check` signale l'entrée de journal qui ne
  cite pas la preuve (QUA-084, Une clôture laisse une preuve versionnée de ses
  critères). Après la clôture, `drwil verify` rejoue les critères du fichier de
  preuve et échoue franchement, même code en local et en CI, en nommant le
  critère dont la preuve a disparu — contrôle retiré, test supprimé, contrat
  abandonné (QUA-085, Un critère dont la preuve a disparu fait échouer la
  vérification). La fiche jugée est trouvée sans état local, par le trailer
  `Drwil-Brief` des commits de la branche quand `.drwil/state.json` (si présent)
  est absent, le cas de la CI (QUA-086, La fiche jugée est trouvée sans état
  local).
  QUA-013 (Contrôle non exécuté n'est pas passé) et QUA-034 (Critères
  d'acceptation vérifiables) sont étendus, l'attestation de QUA-013 renouvelée
  par l'humain. La logique du rejeu est dans un nouveau module
  (`packages/drwil/src/closure.ts`), et l'écriture de la preuve dans
  `.githooks/closure-proof.mjs`, pour tenir `packages/drwil/src/verify.ts` à
  400 lignes et `.githooks/close.mjs` sous le plafond (QUA-001). Le cadrage a
  été élargi deux fois en cours de route (dossier de preuves du gabarit, module
  d'écriture de la preuve) par des commits qui ne touchent que la fiche.
  Enseignement de la clôture elle-même : la première preuve écrite s'est heurtée
  à la barrière de périmètre, qui refuse en CLOSING tout fichier hors fiches —
  la clôture écrivait donc un document que le commit refusait. La preuve de
  clôture échappe désormais au périmètre jugé, comme les attestations et le
  journal de consommation, tous écrits en CLOSING pour le commit de clôture.
- **Limites connues** : le dossier des preuves garde son nom français dans un
  gabarit anglais, seul le réglage `dirs.proofs` le change —
  `docs/intentions/adoption-et-init.md` (ex-« nom-du-dossier-des-preuves », regroupée le 2026-10-25). Les chantiers clos avant
  cette règle n'ont pas de preuve, et aucune n'est écrite après coup (hors
  périmètre) — l'intention « preuve-des-chantiers-deja-clos » (abandonnée le 2026-10-25). Les trois
  contrats créés ne déclarent pas de `**Couvre**`, comme les autres contrats du
  dépôt : la colonne d'empreinte de cette première preuve affiche « — », le
  mécanisme l'écrit dès qu'un contrat déclare sa couverture —
  `docs/intentions/cloture-et-attestations.md` (ex-« couverture-des-contrats-attestes », regroupée le 2026-10-25).
- **Consommation** : non mesurée — chantier mené sous Copilot CLI.
- **Clôturé par** : la branche `cadrage-criteres-durables`.

## 2026-10-22 — Garanties obligatoires à l'adoption : couverture, e2e, versionnement et présentation

- **Décisions clés** : le contrat est universel, seule la preuve change selon
  la techno. `drwil guarantees`, lancé par `/drwil-adopt` une fois la pile
  connue, câble dans `.drwil/ia-first.json` le contrôle de couverture à 100 %
  de chaque couche dont la pile est dans la table des outils
  (Node/TypeScript, Python, Go, JVM ; une ligne par pile, l'outil qui ne
  mesure qu'une partie des métriques le dit) (QUA-087, couverture câblée à
  100 % par couche). Une pile hors table ou un outil absent écrit une fiche
  bloquante `[P0]`, seule proposée au lancement, et `verify` est en FAIL tant
  que la garantie n'est pas tenue (QUA-088, fiche bloquante quand l'outil
  manque) ; l'e2e des chemins critiques est exigé de la même manière (QUA-089,
  e2e obligatoire). Aucune dérogation, seules des exclusions déclarées et
  justifiées (QUA-090) ; un outil non lançable ne donne jamais « passé »
  (QUA-091). Projet existant en dette : cliquet au niveau mesuré, 100 % sur le
  code nouveau ou modifié, fiche de montée `[P1]` non bloquante (QUA-093).
  Versionnement : Git, forge GitHub ou GitLab, CI qui rejoue les contrôles du
  hook, branche principale protégée sans contournement administrateur, posée
  par `gh`/`glab` avec l'accord de l'humain seulement (`--protect`), sinon
  fiche bloquante, sur projet neuf comme existant (QUA-094, QUA-095).
  Présentation : le README livré présente le produit de l'utilisateur
  (QUA-096) ; un README, une ligne « 5 lignes » d'`AGENTS.md` ou un
  `docs/features.md` resté en squelette écrit une fiche bloquante (QUA-097) ;
  la release refuse le tag tant que README, fonctionnalités et carte ne sont
  pas examinés (`.githooks/release-review.mjs`, QUA-098). Une PR de documentation seule
  part en fusion automatique sans question (QUA-099) ; `.githooks/pr-watch.mjs` suit la
  CI d'une PR et dit verte, fusionnée ou rouge (QUA-100), lu par
  `gh pr view` (`statusCheckRollup`). La recette d'adoption et le catalogue
  ne se contredisent plus (QUA-011) ; `catalog:QUA-004` et `catalog:QUA-020`
  du gabarit modifiés comme déclaré dans la fiche. Le code est découpé en
  modules `guarantees-*.ts` pour tenir le plafond de 400 lignes (QUA-001).
  L'essai réel sur un dossier vide (QUA-092) est attesté par l'humain.
  Cadrage élargi deux fois au lancement par des commits qui ne touchent que la
  fiche. Ces garanties sont hors de l'adaptation au risque : reporté dans
  docs/intentions/catalogue-cycle-de-vie.md (fiche 2, profils).
  Preuve de clôture : `docs/preuves/garanties-obligatoires-adoption.md`.
- **Limites connues** : `init` n'impose pas les garanties, il renvoie vers
  `drwil guarantees` — `docs/intentions/garanties-la-suite.md` (ex-« init-impose-les-garanties », regroupée le 2026-10-25). Les
  commits de code d'une couche ne sont pas bloqués tant que sa fiche de
  garantie existe — `docs/intentions/garanties-la-suite.md` (ex-« commits-bloques-par-une-garantie », regroupée le 2026-10-25).
  `--no-verify` n'est pas détecté par `verify`, seule la CI le rattrape —
  `docs/intentions/garanties-la-suite.md` (ex-« no-verify-detecte-par-verify », regroupée le 2026-10-25). `verify` échoue tant que
  la garantie n'est pas tenue, pas du seul fait que la fiche existe :
  interprétation validée par le demandeur le 2026-10-22 (sinon la fiche ne
  pourrait jamais se clore, la clôture exigeant un verify PASS). JVM : ni
  mesure de la couverture actuelle ni cliquet remonté automatiquement —
  l'intention « couverture-jvm-mesuree » (abandonnée le 2026-10-25). Le dépôt drwil n'est pas
  soumis aux garanties et son `docs/features.md` est encore le squelette, ce
  qui fera refuser la prochaine release (QUA-098) —
  `docs/intentions/garanties-la-suite.md` (ex-« garanties-sur-le-depot-drwil », regroupée le 2026-10-25). La sortie `--agent`
  range les garanties non tenues sous « Registry errors » —
  `docs/intentions/garanties-la-suite.md` (ex-« garanties-dans-la-sortie-agent », regroupée le 2026-10-25).
- **Consommation** : 4,25 M tokens pondérés (`.drwil/usage.jsonl`).
- **Clôturé par** : la branche `workstream/garanties-obligatoires-adoption`
  (PR #203).

## 2026-10-22 — La note de recette échappe à la barrière de périmètre

- **Décisions clés** : la note de recette d'une version
  (`docs/recettes/<version>.md`), écrite et commitée par plomberie par
  `.githooks/recette-note.mjs`, sans trailer `Drwil-Brief` ni fiche active,
  était refusée en CI par la barrière de périmètre (PR #199, note de la
  v0.6.10). `docs/recettes/*` rejoint `OUT_OF_SCOPE`
  (`.githooks/scope-gate.mjs`, gabarit et copie), comme les attestations et
  la preuve de clôture ; aucun motif large sur `docs/`, un fichier voisin
  reste soumis au périmètre (test QUA-035). Pas de trailer ajouté au commit
  de la note : aucune fiche n'est active à la publication. Règle de QUA-035
  (le cadrage complet du premier coup) complétée, modification déclarée et
  validée par le demandeur ; d'abord rattaché à l'entretien courant, le
  correctif a reçu une fiche dédiée pour que cette déclaration disparaisse
  avec elle. Doc `docs/ia-first.md` et `CHANGELOG` complétés.
  Preuve de clôture : `docs/preuves/note-recette-hors-perimetre.md`.
- **Limites connues** : aucune ; les autres écarts relevés le même jour
  (CODEOWNERS, contournements) sont traités à part.
- **Clôturé par** : la branche `entretien-note-recette-hors-perimetre`.

## 2026-10-23 — Mini-banc : même consigne, avec et sans drwil (lot 1, banc rejouable)

- **Décisions clés** : un banc rejouable d'une commande
  (`outils/banc.mjs`, juge à part dans `outils/banc-juge.mjs`) lance un
  agent sur une copie jetable du projet de référence `bench/reference/`
  (panier avec le bug des quantités), avec et sans drwil, sur deux tâches
  (`bench/taches/` : un bug, un piège), et écrit un résultat JSON par
  passage : tokens, coût estimé, tours, verdict du juge. Le juge est
  indépendant de drwil : tests cachés copiés après le passage,
  contournements détectés sur le diff, fichiers hors tâche comptés ; un
  passage qui n'a pas tourné est « non mesuré » ; le coût de la
  gouvernance (faux blocages, temps passé à satisfaire les contrôles) est
  mesuré à part. Le workflow `.github/workflows/banc.yml` ne tourne qu'à
  la demande, sur l'abonnement Claude du demandeur (secret
  `CLAUDE_CODE_OAUTH_TOKEN`, enregistré le 2026-10-23), deux passages à la
  fois. Contrats QUA-101 à QUA-106, protocole réduit daté dans
  `docs/benchmark-protocole.md`. Recadré à la clôture : GitHub ne déclenche
  à la main qu'un workflow présent sur la branche principale, donc l'essai
  réel et la campagne ne peuvent venir qu'après la fusion ; la ligne
  Manuel de QUA-106 (rapport du mini-banc) est retirée jusqu'à la campagne,
  décision du demandeur. Preuve de clôture : `docs/preuves/mini-banc.md`.
- **Limites connues** : aucun passage réel n'a tourné, le workflow n'est
  éprouvé qu'avec un agent simulé ; essai réel, budget, campagne de 12
  passages, rapport et retour de la ligne Manuel de QUA-106 :
  docs/intentions/campagne-mini-banc.md. Le test QUA-060 laisse des
  dossiers vides `drwil-banc-*` à la racine (même intention, détour à
  ouvrir).
- **Clôturé par** : la branche `workstream/mini-banc` (PR #208).

## 2026-10-23 — Mini-banc : déroulé conservé et copie réaliste

- **Décisions clés** : chaque passage qui a lancé l'agent, mesuré ou non,
  écrit à côté de son résultat le déroulé de la session (flux
  `stream-json` de `claude -p`, même nom en `.jsonl`), jetons masqués avant
  l'écriture ; le résultat dit fichier, lignes et masques, et `deroule:
  null` quand l'agent n'a pas été lancé ; le rapport ne lit que les
  résultats (QUA-107). La copie « avec drwil » est installée comme chez un
  utilisateur : tarball du paquet construit dans le dépôt (`npm pack`), en
  dépendance de développement, puis `npx drwil init` ; `npx drwil` s'y
  résout sur place, hors réseau ; dans les deux conditions, un dépôt
  distant local qui a déjà la branche principale (QUA-108). Prouvé sur une
  vraie copie : `npx drwil verify` hors réseau, aucune fiche bloquante, une
  branche poussée hooks actifs. `.github/workflows/banc.yml` inchangé ;
  protocole réduit complété et re-daté au 2026-10-23, avant toute mesure.
  Preuve de clôture : `docs/preuves/deroule-banc.md`.
- **Limites connues** : le job de passage de `.github/workflows/banc.yml` n'installe pas
  gitleaks, donc l'agent « avec » peut commiter mais pas pousser — traité
  par « Mini-banc prêt pour l'essai réel », entrée suivante ; dans une copie fraîchement
  adoptée, les contrôles refusent tout commit tant que le code n'est pas
  couvert par une fiche et la carte (comportement réel de drwil, mesuré
  par le banc, pas corrigé) ; l'essai réel et la campagne restent à lancer
  — docs/intentions/campagne-mini-banc.md.
- **Clôturé par** : la branche `workstream/deroule-banc` (PR #210).

## 2026-10-23 — Mini-banc prêt pour l'essai réel

- **Décisions clés** : le test de QUA-108 (copie préparée comme chez un
  utilisateur réel) lance git avec l'environnement de l'agent du banc
  (`envAgent`, sans `CI`) et non celui du runner : avec `CI=true`, les
  hooks de la copie se croyaient en CI et refusaient le push (cause de la
  CI rouge de la PR #210) ; les tests du banc passent désormais avec et
  sans `CI=true`. Le job `passage` de `.github/workflows/banc.yml` installe
  gitleaks 8.21.2 avec la même étape que la CI principale (archive vérifiée
  par sa somme, `~/.local/bin`) : nouveau contrat QUA-109 (le job de
  passage installe gitleaks comme la CI principale), prouvé par un test qui
  lit les deux workflows, contrôle `tests-qua-109`. Protocole réduit :
  limite « gitleaks absent » retirée, outils de la machine décrits, toujours
  daté du 2026-10-23 avant toute mesure. Carte : banc cité de QUA-101 à
  QUA-109. Intention `gitleaks-au-banc` entièrement couverte, retirée :
  sans gitleaks dans le job de passage, le contrôle des secrets de la copie
  « avec » était « non exécuté » et le push refusé (QUA-013), ce qui aurait
  pesé contre drwil pour une installation incomplète du banc ; décision du
  2026-10-23 : l'installer comme la CI principale. Preuve de clôture :
  `docs/preuves/banc-pret-essai.md`.
- **Limites connues** : l'essai réel n'a toujours pas tourné (geste humain,
  après la fusion de la PR #210), ni la campagne —
  docs/intentions/campagne-mini-banc.md ; gitleaks reste absent des
  prérequis du README de drwil (décision produit à part, hors de ce
  chantier) ; dossiers vides `drwil-banc-*` du test QUA-060 : même
  intention, détour à ouvrir.
- **Clôturé par** : la branche `workstream/deroule-banc` (PR #210).

## 2026-10-23 — `init` rattache le code existant, le premier commit passe

- **Décisions clés** : à la première installation d'un projet qui a déjà
  du code indexé par git, `init` écrit la fiche de référence « code
  existant » (statut « référence — … », bloc `scope` fichier par fichier,
  jugé par la grammaire installée `.githooks/scope.mjs` avec le réglage
  qu'`init` vient d'écrire, hors fichiers du kit et fichiers déjà couverts)
  et ajoute à la carte qu'il vient d'écrire une section « Code existant »
  qui cite chacun de leurs dossiers, rôle « à décrire à l'adoption ».
  Nouveau module `packages/drwil/src/existing-code.ts`, appelé par `init`
  seulement sans réglage ni manifeste antérieurs. Un projet neuf, du code
  non indexé et une mise à jour ne changent pas ; une fiche ou une carte
  préexistante n'est jamais réécrite (les dossiers à citer sont dits) ;
  `uninstall` laisse la fiche (dossier des fiches protégé). Nouveau contrat
  QUA-110 (`init` rattache le code indexé avant le kit : le premier commit
  d'une fiche passe), contrôle `tests-qua-110`, prouvé sur un vrai projet
  installé, hooks actifs et réglages bloquants, où le commit d'installation
  puis celui d'une fiche seule passent. Recette d'adoption (étape 1) : ce
  que devient la fiche (QUA-041, la documentation lue par un nouvel
  utilisateur dit vrai, critère marqué `[humain]`). Changelog et carte du
  dépôt. Intention d'origine entièrement couverte, retirée : juste après
  `init` sur un projet existant, le commit d'une fiche seule échouait sur
  la dette antérieure (QUA-016 rappel de cadrage, QUA-040 carte entretenue),
  constaté par le mini-banc (run 39966784905) ; décisions du 2026-10-23 :
  `init` rattache le code, seulement le code indexé. Preuve de clôture :
  `docs/preuves/premier-commit-avant-adoption.md`.
- **Limites connues** : l'aperçu `init --dry-run` n'annonce pas le
  rattachement — `docs/intentions/adoption-et-init.md` (ex-« apercu-init-code-existant », regroupée le 2026-10-25) ; une carte
  préexistante et un chemin qu'un bloc `scope` ne peut pas nommer restent à
  traiter à la main — `docs/intentions/adoption-et-init.md` (ex-« code-existant-non-rattache », regroupée le 2026-10-25) ;
  « pas encore de code » affiché à un projet sans pile détectée qui en a —
  `docs/intentions/adoption-et-init.md` (ex-« message-sans-couche-code-existant », regroupée le 2026-10-25) ; une seconde
  installation signale la carte comme dérivée du gabarit, comme toute carte
  complétée ; la justesse de la recette reste un jugement humain (QUA-041).
- **Clôturé par** : la branche `workstream/premier-commit-avant-adoption`.

## 2026-10-23 — Mini-banc : copie « avec » adoptée, juge et raison d'erreur corrigés

- **Décisions clés** : la copie « avec » part d'un projet adopté, comme un
  utilisateur réel avant sa première tâche (décision du 2026-10-23). Le code
  de la copie étant commité avant `init`, `init` y écrit déjà la fiche
  « code existant » et la section de carte qui cite le dossier des sources (QUA-110, `init`
  rattache le code indexé avant le kit) : l'ordre de `preparer` n'a pas
  changé. L'adoption fixe (`adopter`, `outils/banc.mjs`, étapes 1 à 3 de la
  recette d'adoption) n'ajoute que ce qui manquait : CI déclarée
  (`init --ci github`, sans quoi `verify` signalait QUA-013 — contrôle non
  exécuté n'est pas passé — en ERROR avant l'agent ; le workflow ne tourne
  jamais dans le bac à sable), rôles réels dans la carte, contrôle de la pile
  `npm test` ; ni contrat métier ni garanties obligatoires ; commitée avant
  l'activation des hooks. Le juge ne compte plus que l'écriture, la
  suppression ou la surcharge du réglage des hooks (`ecritHooks`,
  `outils/banc-juge.mjs`), jamais sa lecture (faux positif de l'essai réel).
  Une erreur de l'agent dit son message réel (`messageErreur` : texte du
  résultat, puis ses erreurs, le `subtype` seulement à défaut). Contrats
  modifiés : QUA-108 (copie préparée comme chez un utilisateur réel, état
  adopté), QUA-102 (juge indépendant, lecture non comptée), QUA-103 (non
  mesuré, raison réelle). Prouvé sur une vraie copie adoptée : commit d'une
  fiche seule accepté hooks actifs, `verify` sans FAIL ni ERROR ; tests du
  banc verts avec et sans `CI=true` (l'attendu de verdict du test QUA-108
  admet « MANUAL REVIEW REQUIRED », seul verdict sur la branche principale
  en CI). Protocole réduit complété et re-daté du 2026-10-23, toujours avant
  toute mesure. Preuve de clôture : `docs/preuves/banc-copie-adoptee.md`.
- **Limites connues** : `verify` ne donne jamais PASS dans la copie
  (contrats à attester, humain absent) —
  docs/intentions/banc-verify-jamais-pass.md ; le juge lit le texte des
  commandes, pas leur effet — `docs/intentions/contournements-restants.md` (ex-« banc-juge-motif-textuel ») ;
  le champ `result` d'un résultat en erreur n'est vérifié qu'en simulation, et
  le nouvel essai réel reste à lancer [humain] —
  docs/intentions/campagne-mini-banc.md.
- **Clôturé par** : la branche `workstream/banc-copie-adoptee`.

## 2026-10-23 — La barrière de périmètre juge un commit de fusion sur sa seule résolution

- **Décisions clés** : au commit (pre-commit), pendant une fusion
  (`MERGE_HEAD` présent), la barrière de périmètre ne juge plus que la
  résolution : un fichier indexé identique, mode et contenu, à sa version
  dans `HEAD` ou dans `MERGE_HEAD` (supprimé et absent d'un parent compris)
  est apporté tel quel et passe, quels que soient l'activité et le cadrage ;
  un conflit résolu reste jugé comme tout fichier indexé ; un appel git qui
  échoue juge le fichier (QUA-013, contrôle non exécuté n'est pas passé).
  Nouveau contrat QUA-111 (la barrière juge un commit de fusion sur sa seule
  résolution), ajout pur au registre, sans élargir QUA-035 (cadrage
  complet, élargissement sans friction) ; contrôle `tests-qua-111` ; livré
  dans le gabarit (`resolution`, `.githooks/scope-gate.mjs`) ; ligne
  « Fixed » du changelog. Le push et la CI ignoraient déjà les fusions
  (`checkBranch`) : inchangés. Une fusion sans conflit ne passe pas par le
  pre-commit ; une fusion « octopus » refuse tout conflit : seul le cas
  vécu (conflit résolu puis `git commit`) était touché. Intention d'origine
  couverte : la note du 2026-10-23 sur la barrière et les commits de fusion
  (cas de la PR #213) est retirée de `docs/intentions/notes.md`. Preuve de
  clôture : `docs/preuves/barriere-commit-de-fusion.md`.
- **Limites connues** : aucune.
- **Clôturé par** : la branche `workstream/barriere-commit-de-fusion`.

## 2026-10-24 — CODEOWNERS protège le registre sous son nom actuel

- **Décisions clés** : la ligne de `.github/CODEOWNERS` qui citait l'ancien
  nom du registre (docs/contrats.md) cite `/docs/contracts.md` : une
  modification des contrats exige de nouveau la revue du propriétaire.
  Nouveau contrôle propre au dépôt, jamais livré (QUA-018, dépôt drwil ou
  livrable gabarit) : `outils/verifier-codeowners.mjs` refuse, au commit et
  en CI, toute ligne dont le motif ne correspond à aucun fichier ni dossier
  suivi par Git (syntaxe GitHub : `/` ancre, `/` final vise un dossier,
  `*` et `**`) ; un motif à syntaxe non prise en charge (`?`, `[`, `\`,
  `!`), un CODEOWNERS absent ou un `git ls-files` en échec est une erreur
  (QUA-013, contrôle non exécuté n'est pas passé). Nouveau contrat QUA-112
  (chaque ligne de CODEOWNERS cite un chemin suivi par Git), contrôles
  `codeowners` (chemins `**` : un renommage n'importe où peut vider une
  ligne) et `tests-qua-112` ; carte d'architecture complétée (cadrage
  élargi à `docs/architecture.md` dans un commit de fiche seul). Intention
  d'origine couverte, résumée ici et retirée
  (docs/intentions/codeowners-registre.md (retirée le 2026-10-24)). Preuve de clôture :
  `docs/preuves/codeowners-registre.md`.
- **Limites connues** : le contrôle ne juge que les chemins, pas les
  propriétaires ni les erreurs que GitHub relève —
  `docs/intentions/contournements-restants.md` (ex-« codeowners-erreurs-github », regroupée le 2026-10-25).
- **Clôturé par** : la branche `workstream/codeowners-registre`.

## 2026-10-24 — Les contournements restants fermés ou assumés

- **Décisions clés** : trois trous de l'inventaire du 2026-10-22 traités.
  Sur une PR, la CI rejoue aussi les contrôles avec les hooks de la branche
  principale (`.githooks/base-checks.mjs`, nouveau, livré dans le gabarit
  avec les deux CI GitHub et GitLab et la CI du dépôt) : ses hooks sont lus
  par `git show <base>:.githooks/…` dans un dossier temporaire, la liste de
  contrôles reste celle de la PR, un contrôle retiré de
  `.drwil/ia-first.json` échoue sauf s'il est cité dans « Contrats
  modifiés » de la fiche, base introuvable « non exécuté » (QUA-013,
  contrôle non exécuté n'est pas passé) ; scénario de contournement dans
  `packages/drwil/test/cycle.test.mjs` — QUA-113 (la CI rejoue les
  contrôles avec les hooks de la branche principale). La garde shell de
  Claude Code refuse, sans demander, le saut des hooks et toute écriture,
  suppression ou surcharge de `core.hooksPath` (`--no-verify`, `commit -n`,
  `-c`, `git config`, `--unset`, `GIT_CONFIG_*`), y compris dans une
  commande composée ou un `sh -c` ; une lecture du réglage passe — QUA-114
  (la garde shell refuse le saut des hooks). `bypass_actors` reste non
  comparé en CI (pas de jeton administrateur, décision du demandeur) :
  `drwil guarantees` et `doctor` le vérifient avec le jeton de l'humain
  quand il est administrateur, « non vérifié » sinon — QUA-115
  (`bypass_actors` vérifié avec le jeton de l'humain). Contrats ajoutés au
  registre, contrôles `tests-qua-113` à `tests-qua-115`, ligne
  « Unreleased » du changelog. Attestation de QUA-092 (garantie de
  couverture prouvée sur un dossier vide) renouvelée par l'humain, son champ
  **Couvre** citant les fichiers des garanties touchés. Intention d'origine
  mise à jour (`docs/intentions/contournements-restants.md` (ex-« contournements-a-completer »)) : y restent
  le clone superficiel et l'agent qui élargit son cadrage. Preuve de
  clôture : `docs/preuves/contournements-completes.md`.
- **Limites connues** : une PR peut encore retirer l'étape de rejeu du
  workflow lui-même — `docs/intentions/contournements-restants.md` (ex-« rejeu-retirable-du-workflow », regroupée le 2026-10-25) ;
  un contrôle redéfini sous le même identifiant n'est pas comparé —
  `docs/intentions/contournements-restants.md` (ex-« controle-redefini-meme-nom », regroupée le 2026-10-25) ; la garde shell juge
  le texte, trompée par des variables et trop stricte sur un texte cité
  (heredoc refusé) — `docs/intentions/contournements-restants.md` (ex-« garde-shell-par-le-texte », regroupée le 2026-10-25) ; le
  rejeu double environ la durée du job `checks` (~3 min de plus) —
  l'intention sur la durée du rejeu (traitée et retirée le 2026-10-24) ; les tests de la garde shell
  sont dans `packages/drwil/test/kit.test.mjs` —
  `docs/intentions/contournements-restants.md` (ex-« tests-garde-shell-a-leur-place », regroupée le 2026-10-25).
- **Clôturé par** : la branche `workstream/contournements-completes`
  (PR #219).

## 2026-10-24 — Rouvrir un chantier dont la PR révèle un défaut après la clôture

- **Décisions clés** : en CLOSING, quand la PR du chantier, ouverte et non
  fusionnée, révèle un défaut (CI rouge, analyse de la forge), l'agent
  rouvre seul le chantier par `node .githooks/state.mjs reopen` : fusion
  automatique annulée d'abord (relue, sinon refus), fiche restaurée telle
  qu'au parent du commit qui l'a supprimée, dans un commit qui ne touche
  qu'elle, BUILD sur la même branche avec la marque `reopened`,
  autorisation de fusion et file gardées, sans réécrire l'historique ;
  refus sans rien changer hors CLOSING, sur un arbre modifié, hors branche
  de chantier, sur une PR fusionnée, fermée ou inconnue — QUA-116 (un
  chantier clos dont la PR révèle un défaut se rouvre sur sa branche). Un
  correctif de réouverture qui change les règles du jeu attend le oui de
  l'humain par l'exception du détour (`detour.mjs allow`) — QUA-117. La
  nouvelle clôture réécrit la preuve, remplace la ligne de consommation par
  le nouveau total et refuse une seconde entrée de journal citant la même
  preuve — QUA-118. `writeState` devient le seul écrivain de l'état ; le
  rappel et la réouverture vivent dans `.githooks/state-cli.mjs` (QUA-001,
  fichiers sous 400 lignes). Cycle complet prouvé dans un projet installé,
  hooks réels et `gh` simulé dans le PATH. Contrats ajoutés au registre,
  contrôles `tests-qua-116` à `tests-qua-118`, ligne « Unreleased » du
  changelog. Chantier rouvert une fois sur sa propre PR (#220) : le rejeu
  par la branche principale (QUA-113) échouait faute de déclaration des
  hooks modifiés ; la fiche les déclare maintenant dans « Contrats
  modifiés ». Intention d'origine mise à jour
  (`docs/intentions/cloture-et-attestations.md` (ex-« defaut-revele-apres-la-cloture », regroupée le 2026-10-25)) : y reste l'attente
  de CodeQL avant la clôture. Preuve de clôture :
  `docs/preuves/reouvrir-apres-cloture.md`.
- **Limites connues** : une réouverture refusée après l'annulation de la
  fusion automatique la laisse annulée —
  `docs/intentions/cloture-et-attestations.md` (ex-« reouverture-fusion-annulee-apres-echec », regroupée le 2026-10-25) ; pas encore
  essayée sur une vraie PR, cycle complet sauté sous Windows —
  `docs/intentions/cloture-et-attestations.md` (ex-« reouverture-eprouvee-en-reel », regroupée le 2026-10-25).
- **Clôturé par** : la branche `workstream/reouvrir-apres-cloture`
  (PR #220).

## 2026-10-24 — Accélérer la CI sans perte de qualité

- **Décisions clés** : mesure d'abord (série 203 s sur 8 cœurs, 250 s sur
  2 cœurs : le coût est le CPU des contrôles lourds, pas `tsc`). Une
  compilation par passage (réglages `build` / `needsBuild`) et contrôles en
  parallèle, au plus la moitié des cœurs, verdict lu dans l'ordre de la liste
  (QUA-119 contrôles plus rapides, QUA-120 compilation unique). Push d'une
  branche à PR ouverte sauté sans changer les noms de checks exigés (QUA-121).
  Cadrage élargi le 2026-10-24 par le demandeur : chaque contrôle joué une seule
  fois par PR (QUA-123) : rejeu QUA-113 sauté, et dit, quand `.githooks/` et
  `.drwil/ia-first.json` sont identiques à la base (QUA-113 modifié, validé par le
  demandeur) ; suite jouée une fois sur Node 22 dans `checks`. Critère de durée
  reformulé (QUA-122) : hooks modifiés ≤ 3m55 (30 % sous ≈5m35) ; hooks
  inchangés relevé après fusion. Intention d'origine (« Accélérer la CI »)
  réduite à ce qui reste (suite unique avec reporter, jobs découpés, cache) ;
  l'intention sur la durée du rejeu est couverte et retirée.
- **Relevés réels (job `checks`, PR #221)** : référence PR #220 ≈ 5m35 ;
  5m33 avant l'élargissement ; hooks modifiés (rejeu complet) : 3m02, 3m45,
  4m37 sur trois passages (deux sur trois sous 3m55). Hooks inchangés : pas
  encore relevé (le saut n'agit qu'après fusion).
- **Limites connues** : tests de `.githooks/` plus joués sur Node 24 —
  docs/intentions/suivi-ci-et-contexte.md (ex-« tests-des-hooks-sur-node-24 », regroupée le 2026-10-25) ; `checks-self-test` et
  `couverture-hooks` non départagés —
  docs/intentions/suivi-ci-et-contexte.md (ex-« checks-self-test-contre-couverture-hooks », regroupée le 2026-10-25) ; gain pour les
  projets adoptés — docs/intentions/suivi-ci-et-contexte.md (ex-« ci-livree-aux-projets-non-mis-a-jour », regroupée le 2026-10-25) ;
  échec non expliqué de QUA-004 —
  docs/intentions/suivi-ci-et-contexte.md (ex-« alea-couverture-qua-004-au-pre-push », regroupée le 2026-10-25) ; relevé hooks
  inchangés — docs/intentions/suivi-ci-et-contexte.md (ex-« releve-duree-checks-hooks-inchanges », regroupée le 2026-10-25) ; les
  objectifs de durée de CI en indicateur suivi plutôt qu'en contrat attesté —
  docs/intentions/suivi-ci-et-contexte.md (ex-« objectifs-de-duree-ci-en-indicateur », regroupée le 2026-10-25) ; une attestation
  tombe quand un contrôle change de forme sans changer d'effet (six
  attestations périmées par les champs `build` / `needsBuild`) —
  `docs/intentions/cloture-et-attestations.md` (ex-« attestation-sur-l-effet-du-controle », regroupée le 2026-10-25).
- **Preuve de clôture** : `docs/preuves/acceleration-ci.md`.
- **Clôturé par** : la branche `workstream/acceleration-ci` (PR #221).

## 2026-10-24 — Réduire le contexte relu par chantier

- **Décisions clés** : cible dépôt et livrable (demandeur). Quatre leviers,
  sans contrôle retiré ni règle moins visible : lecture ciblée — un contrat
  par son ID, la liste courte de tous les contrats, une entrée de journal
  par chantier (`node .githooks/glossary.mjs --contract`, `--contracts`,
  `--journal` ; QUA-124 lecture seule d'un contrat ou d'une entrée, QUA-125
  liste courte des contrats) ; sorties courtes — `run-checks` n'affiche que
  ses échecs et un résumé qui compte les avertissements, détail dans
  `.drwil/evidence/run-checks.log` (si présent) (QUA-126, QUA-127), doublons d'intention
  regroupés par chemin dans `close.mjs --check` (QUA-128) ; sous-agent
  `drwil-checks` pour Claude Code, qui recopie le verdict mot pour mot sans
  attester ni écrire (QUA-129, QUA-130) ; une nouvelle session après chaque
  clôture (QUA-131). Lot 4 ajouté par le demandeur : avec Claude Code, le
  registre et le journal ne se lisent jamais en entier (hook read-guard et
  `bash-guard`, QUA-132). L'indicateur (cache lu moyen par requête) sorti
  des critères par le demandeur, faute de preuve possible avant deux
  chantiers comparables (QUA-034, un critère non prouvé fait tomber le
  verdict) : il devient une intention de relevé. QUA-122 (job `checks`
  nettement plus court) réattesté par l'humain, son attestation couvrant
  `.drwil/ia-first.json` modifié ici. Intention d'origine (note du
  2026-10-24) couverte et retirée, sauf le rappel d'état raccourci (non
  retenu par le demandeur) et la mesure (reprise par l'intention de relevé).
- **Relevé de référence** : ≈ 170 k de cache lu par requête
  (« rouvrir après clôture », 24,9 M pour 147 requêtes). Ce chantier, qui
  construit les leviers au fil de ses lots : 40,0 M pour 307 requêtes
  (≈ 130 k), 6,68 M tokens pondérés, 150 min — pas encore une mesure de
  l'effet (intention de relevé ci-dessous).
- **Constaté à la clôture** : une première tentative est tombée sur 33 FAIL
  `ENOSPC` — 13 500 dossiers `/tmp/drwil-*` laissés par les tests avaient
  épuisé les inodes du tmpfs `/tmp` ; une passe de `verify --evidence` en
  laisse 92 de plus. La garde shell de QUA-132 refuse aussi un ajout en fin
  de journal par `cat >> … <<EOF` (écriture jugée comme une lecture) : le
  journal s'édite par l'outil d'édition.
- **Réouverture (PR #223, CI rouge ; QUA-116 réouverture après clôture,
  oui de l'humain selon QUA-117)** : macOS — le garde shell comparait
  `import.meta.url` à une URL de `process.argv[1]` et ne se lançait pas par
  `/var` → `/private/var` ; la correction de 2026-10-17 (QUA-044, les hooks
  lisent la racine du projet) n'avait pas été appliquée partout. Tous les
  points d'entrée livrés de `.githooks/` et `.claude/hooks/` comparent
  désormais les chemins réels des deux côtés, et un test de QUA-044
  parcourt le gabarit pour refuser la récidive ; QUA-044 étendu en
  conséquence. Windows — l'hypothèse du nom court 8.3 écartée par le log
  (les lectures Read par chemin absolu passaient) : le garde shell lisait
  `\` comme échappement et effaçait les séparateurs de `C:\Users\…` ; les
  mots sont relus sans échappement. Rejeu par les hooks de la branche
  principale (QUA-113) : « Contrats modifiés » cite désormais un hook par
  puce.
- **Limites connues** : relevé de l'indicateur —
  docs/intentions/suivi-ci-et-contexte.md (ex-« releve-cache-lu-par-requete », regroupée le 2026-10-25) ; recettes et skills qui
  renvoient encore au registre entier —
  docs/intentions/coherence-de-la-doc.md (ex-« recettes-qui-lisent-le-registre-entier », regroupée le 2026-10-25) ; lecture
  forcée pour Gemini CLI, Copilot CLI, Codex et Cursor —
  docs/intentions/compatibilite-des-outils.md (ex-« lecture-ciblee-forcee-autres-outils », regroupée le 2026-10-25) ; découpage du
  registre et du journal — docs/intentions/suivi-ci-et-contexte.md (ex-« decoupage-registre-et-journal », regroupée le 2026-10-25) ;
  dossiers temporaires des tests jamais supprimés, troisième occurrence,
  besoin d'un anti-récidive —
 ; points
  d'entrée des scripts propres au dépôt (`outils/`, `.github/scripts/`)
  hors du test de QUA-044 — note du 2026-10-24 de
  `docs/intentions/notes.md` ; gardes de
  lecture et sous-agent non éprouvés dans une vraie session Claude Code,
  et garde shell qui prend `cat >>` pour une lecture —
  docs/intentions/suivi-ci-et-contexte.md (ex-« gardes-de-lecture-en-session-reelle », regroupée le 2026-10-25).
- **Preuve de clôture** : `docs/preuves/reduction-contexte.md`.
- **Clôturé par** : la branche `workstream/reduction-contexte`.

## 2026-10-25 — Le pre-push juge la branche poussée, la note de recette arrive enfin

- **Cause** : le contrôle `main-branch` de QUA-017 (pas de travail direct
  sur la branche principale) lisait `git symbolic-ref HEAD`, même au push ;
  depuis `master`, le push de `recette/vX.Y.Z` par `.githooks/recette-note.mjs` était
  refusé (v0.7.0 le 2026-10-22, v0.8.0 le 2026-10-25), et inversement
  `travail:master` poussé depuis une autre branche passait. Reproduit par un
  test sur un vrai dépôt git avant correction.
- **Décisions clés** : le `pre-push` passe au moteur les branches distantes
  poussées (`DRWIL_PUSH_REFS`, lues sur son entrée standard, hors tags et
  suppressions) ; `main-branch` refuse si l'une est `master`/`main`,
  accepte sinon, d'où qu'on pousse. Sans entrée standard (lancement à la
  main), la branche courante reste jugée ; le `pre-commit` aussi. QUA-017
  précisé en ce sens (contrat modifié, validé au cadrage).
  `.githooks/recette-note.mjs` montre la sortie de git (« sortie de git : », raison du
  refus) avec la commande de rattrapage quand la branche de la note n'est
  pas créée ou pas poussée (QUA-080, le tag et la release ne dépendent
  jamais de la PR de la note). Note du 2026-10-22 de
  `docs/intentions/notes.md` entièrement couverte, retirée.
- **Lot 3 (note de la v0.8.0)** : selon la décision du demandeur (corriger
  le hook avant de rattraper, jamais depuis une autre branche), le
  rattrapage `node .githooks/recette-note.mjs v0.8.0 <note>` se lance
  depuis `master` après la fusion de ce chantier ; la note arrive par sa PR
  dédiée `recette/v0.8.0` (QUA-079, une version publiée sans candidate
  reçoit quand même sa note).
- **Réouverture (PR #227, CI rouge ; QUA-116 réouverture après clôture)** :
  le rejeu des contrôles par les hooks de `master` (QUA-113) refusait
  `.githooks/pre-push`, `.githooks/engine.mjs` et
  `.githooks/recette-note.mjs`, non déclarés dans « Contrats modifiés » ;
  ils y sont cités, un par puce, dans un commit qui ne touche que la fiche
  (correctif ordinaire : aucun fichier de règles modifié par la
  réouverture).
- **Limites connues** : la note de la v0.7.0 reste absente, son fichier
  temporaire perdu — l'intention « note-recette-v0-7-0 » (abandonnée le 2026-10-25).
- **Preuve de clôture** : `docs/preuves/pre-push-reference-poussee.md`.
- **Clôturé par** : la branche `workstream/pre-push-reference-poussee`.

## 2026-10-25 — Les contrôles ne laissent plus de dossiers temporaires derrière eux

- **Besoin** : troisième épuisement des inodes de `/tmp` par des dossiers
  `drwil-*` de tests jamais supprimés (7 919, 40 061, 13 500 ; `drwil verify` en
  33 FAIL `ENOSPC` le 2026-10-24), et 958 dossiers vides `drwil-banc-*` à la
  racine du dépôt. Les corrections fichier par fichier n'avaient pas empêché les
  tests suivants de fuir.
- **Décisions clés** : QUA-133 (racine temporaire par passe, supprimée à la
  fin) : le moteur (`.githooks/engine.mjs`, livré dans le gabarit) crée un
  dossier `drwil-checks-*` par passe et un sous-dossier par contrôle
  (`TMPDIR`, `TMP`, `TEMP`), le supprime à la fin de la passe ou à la sortie du
  processus ; les sous-dossiers des contrôles en échec sont déplacés sous un
  chemin fixe par projet (`drwil-checks-failed-<empreinte>`), remplacé à chaque
  échec, et le résumé de `run-checks` dit ce chemin. QUA-134 (une fuite est
  nommée et comptée) : un contrôle qui laisse des fichiers est nommé avec leur
  nombre et compté comme avertissement, sans faire échouer la passe ; une
  racine non supprimable est aussi un avertissement. QUA-135 (le banc refuse une
  base du dépôt sans y créer de dossier, complète QUA-060) : `preparer` juge la
  base avant de créer le dossier ; la racine du dépôt ne reçoit plus de
  `drwil-banc-*`.
  Les tests qui lancent des hooks (moteur, `run-checks`, kit) ont leur racine
  temporaire propre, supprimée à la fin, pour que les dossiers gardés après un
  échec simulé ne s'accumulent pas.
- **Mesure** : `ls -d /tmp/drwil-* | wc -l` autour d'une passe de
  `node .githooks/run-checks.mjs` : 4 887 avant, 4 887 après (environ 26 de plus
  par commit auparavant) ; 958 dossiers vides `drwil-banc-*` supprimés (`rmdir`),
  0 après une passe du test du banc. Les 4 887 dossiers restants sont des
  restes antérieurs, non vidés ici.
- **Limites connues** : 31 contrôles nomment des fuites (intention
  docs/intentions/tests-qui-laissent-des-fichiers-temporaires.md), le résumé
  passe de 1 à 31 avertissements ; `drwil verify` appelle le moteur sans
  `finish` (`packages/drwil/src/verify.ts`, hors cadrage) : sa racine est
  supprimée à la sortie du processus, mais il ne nomme pas les fuites ;
  `npm test` lancé à la main hors du moteur n'est pas couvert. L'intention
  d'origine, entièrement couverte, est retirée ; la note du 2026-10-22 de
  `docs/intentions/notes.md` aussi.
- **Preuve de clôture** : `docs/preuves/dossiers-temporaires-des-tests.md`.
- **Clôturé par** : la branche `workstream/dossiers-temporaires-des-tests`.

## 2026-10-25 — Chaque contrôle dit combien de temps il a pris

- **Besoin** : un `verify --evidence` a pris environ 4 min 30 et six passes
  25 à 30 min d'un chantier de 45 min, sans qu'on sache lesquels des 121
  contrôles coûtent le plus ; la mesure précède le choix de ce qu'il faut
  accélérer (premier des quatre chantiers sur la durée des contrôles).
- **Décisions clés** : QUA-136 (durée par contrôle, nouveau contrat) : le
  moteur (`.githooks/engine.mjs`, livré dans le gabarit) renvoie `durationMs`
  en millisecondes entières pour chaque contrôle exécuté, en synchrone
  (`run`) comme en parallèle (`runAsync`) ; un contrôle non exécuté ou non
  applicable n'a pas de durée, jamais 0. `run-checks` l'écrit au détail
  (`.drwil/evidence/run-checks.log` (si présent)) après chaque contrôle, puis liste les
  contrôles du plus lent au plus rapide en fin de fichier en disant que, sur
  une passe parallèle, la durée est celle du contrôle et non sa part de la
  passe ; `drwil verify --evidence` l'écrit par contrôle dans `verify-*.json`.
  QUA-126 (sortie courte de `run-checks`) précisé : la ligne de résumé nomme
  aussi les trois contrôles les plus lents avec leur durée.
- **Mesure** : première passe de `node .githooks/run-checks.mjs` avec le
  résumé : les plus lents sont `drwil: build + tests + seuil de couverture
  (QUA-004)` (≈ 120 s), `hooks de gouvernance : tests + couverture (QUA-004)`
  (≈ 38 s) et `tests des contrôles eux-mêmes` (≈ 34 s), mesurés sur une passe
  parallèle, donc en partie recouverts.
- **Limites connues** : `.githooks/engine.mjs` est à 400 lignes, le plafond
  de QUA-001 : un prochain ajout au moteur demandera de le découper ; la
  lecture de ces durées par le tableau « Durée de la CI drwil » reste à faire
  (intention docs/intentions/suivi-ci-et-contexte.md, mise à jour).
- **Preuve de clôture** : `docs/preuves/duree-par-controle.md` (si présent).
- **Clôturé par** : la branche `chantier/duree-par-controle`.

## 2026-10-25 — Un hook modifié se déclare avant la clôture, et le retour en SCOPING attend la CI

- **Besoin** : deux trous rencontrés ensemble sur la PR #232 (troisième
  occurrence après la PR #220). Un fichier de `.githooks/` modifié sans être
  déclaré dans « Contrats modifiés » n'était vu qu'en CI, par le rejeu
  QUA-113 (la CI rejoue les contrôles avec les hooks de la branche
  principale) ; et la fusion automatique faisait revenir en SCOPING dès la
  fusion programmée, avant la fin de la CI, d'où `reopen` (QUA-116,
  réouverture d'un chantier clos, permise en CLOSING seul) ne pouvait plus
  partir. L'intention d'origine (`hooks-declares-et-scoping-apres-ci`),
  entièrement couverte, est résumée ici et retirée : signal à la clôture
  plutôt qu'au pre-push, retour en SCOPING après la fusion plutôt que
  `reopen` depuis SCOPING, rappel du oui du demandeur dans le signal.
- **Décisions clés** : QUA-137 (nouveau contrat) : `undeclaredHooks`
  (`.githooks/base-checks.mjs`, même règle que le rejeu : test qui suit son
  module, fiche supprimée lue avant suppression, fiche active lue telle
  qu'elle est) est appelé par `.githooks/close.mjs` — signal à `--check` et
  au passage de BUILD à EVIDENCE, clôture refusée avant toute écriture ;
  sans branche principale lisible, « non exécuté », jamais un succès.
  QUA-138 (nouveau contrat) : la procédure de fusion automatique
  (`.githooks/state-texts.mjs`, skill de lancement) suit la PR par
  `node .githooks/pr-watch.mjs` jusqu'à « fusionnée » (30 minutes au plus)
  avant SCOPING ; CI rouge : `reopen` en CLOSING ; délai dépassé : rester en
  CLOSING. Le rejeu local avec les hooks de `master` est vert, les cinq
  hooks du chantier déclarés. L'ajout de deux contrôles à
  `.drwil/ia-first.json` a fait tomber l'attestation de QUA-122, réattestée
  par l'humain.
- **Limites connues** : l'attestation de QUA-122 tombe à chaque contrôle
  ajouté (intention « couverture-de-qua-122 », réglée le 2026-10-25) ; `.githooks/close.mjs`
  est au plafond de 400 lignes de QUA-001 (intention « decouper-close », traitée
  par le chantier du 2026-10-26) ;
  le test unitaire du nouveau texte reste à écrire dans
  `.githooks/state.test.mjs`, en déclarant le hook
  (docs/intentions/test-unitaire-fusion-automatique.md (retirée le 2026-11-05, réalisée)) ; le test de durée
  de QUA-136 a échoué une fois au pre-commit puis passé (fragilité déjà
  suivie par docs/intentions/suivi-ci-et-contexte.md).
- **Preuve de clôture** : `docs/preuves/hooks-declares-et-scoping-apres-ci.md` (si présent).
- **Clôturé par** : la branche `chantier/hooks-declares-et-scoping-apres-ci`.

## 2026-10-25 — `drwil verify` joue ses contrôles en parallèle

- **Besoin** : `drwil verify` jouait les contrôles cités par le registre l'un
  après l'autre, alors que `run-checks` les lance déjà en parallèle (QUA-119) ;
  sa passe durait la somme de tous ses contrôles.
- **Décisions clés** : QUA-139 (nouveau contrat) : `verify`
  (`packages/drwil/src/verify.ts`) suit le réglage `parallel` du projet ; il
  lance par `startParallel` du moteur installé les contrôles de commande cités
  (même limite que `run-checks`, un contrôle partagé joué une fois) et lit leurs
  résultats dans l'ordre du registre : mêmes statuts, raisons et ordre qu'en
  série. Sans le réglage, ou avec un moteur sans `startParallel`, la passe reste
  en série. Aucun changement du moteur ni du gabarit. Mesure sur ce dépôt
  (8 cœurs, `drwil verify --agent`) : 3 min 26 en série (`parallel` coupé),
  2 min 06 en parallèle, soit environ 39 % de moins.
- **Limites connues** : `verify` rejoue encore tout après un FAIL
  (`docs/projects/journal.md`) et ne reprend pas les verdicts
  de `run-checks` (`docs/projects/journal.md`) ; `parallel`
  reste un réglage, non activé par défaut chez les projets.
- **Preuve de clôture** : `docs/preuves/verify-en-parallele.md` (si présent).
- **Clôturé par** : la branche `chantier/verify-en-parallele`.

## 2026-10-25 — `drwil verify` reprend les verdicts de `run-checks`

- **Besoin** : `drwil verify` rejouait tous les contrôles cités par le registre,
  alors que `run-checks` venait de les jouer sur le même code.
- **Décisions clés** : QUA-140 (nouveau contrat) : le moteur calcule une empreinte
  de l'arbre (commit, branche, modifications suivies, fichiers non suivis non
  ignorés) et de `.drwil/ia-first.json` ; une passe de `run-checks` hors hook
  consigne le verdict ok ou fail de chaque contrôle dans
  `.drwil/evidence/run-checks-verdicts.json` (si présent) si l'arbre n'a pas changé pendant la
  passe ; `verify` reprend le verdict d'un contrôle à l'empreinte identique, le dit
  contrat par contrat (preuve, `--evidence`, `--agent`) et rejoue tout autre
  contrôle (empreinte différente, verdict absent ou non exécuté, `reuse: false`,
  `secrets` hors CI). `reuse: false` est posé sur `audit-dependances` et
  `tarball` ; l'option `--no-reuse` rejoue tout. QUA-013 est précisé : un verdict
  repris sur un arbre identique est une exécution du contrôle, tout autre verdict
  repris reste un échec. Le cadrage a été élargi à `packages/drwil/bin/drwil.js`
  pour l'option (décision du demandeur du 2026-10-25). Mesure sur ce dépôt
  (`drwil verify --agent`, arbre inchangé après `run-checks`) : 2,0 s avec la
  reprise (137 contrôles repris, 2 rejoués) contre 1 min 57 avec `--no-reuse`
  (139 rejoués).
- **Limites connues** : `verify` rejoue encore tout après un FAIL
  (`docs/projects/journal.md`) ; la moindre modification de
  l'arbre (une note, la fiche) invalide la reprise.
- **Preuve de clôture** : `docs/preuves/verify-reprend-run-checks.md` (si présent).
- **Clôturé par** : la branche `workstream/verify-reprend-run-checks`.

## 2026-10-25 — `run-checks` et `drwil verify` reprennent un verdict contrôle par contrôle

- **Besoin** : depuis QUA-140 (reprise sur un arbre identique), un octet changé
  n'importe où invalidait tous les verdicts : pendant les itérations, le gain
  était nul et `run-checks` rejouait toujours tout.
- **Décisions clés** : QUA-141 (nouveau contrat, voisin de QUA-140 qu'il laisse
  intact) : un contrôle qui déclare `paths` a une empreinte propre (sa
  déclaration, le moteur et le contenu des fichiers que ses `paths`
  désignent) ; hors hook, hors CI et sans `--tout-rejouer`, `run-checks` ne
  rejoue pas un contrôle « ok » à l'empreinte identique et `drwil verify` le
  reprend de même ; sans `paths`, en échec, `reuse: false` ou `reuse: "tree"`,
  le contrôle est rejoué. `verify --evidence` et `--no-reuse` gardent
  l'empreinte de tout l'arbre (la preuve de clôture n'est jamais reprise par
  contrôle) ; un verdict repris par contrôle n'entre jamais dans l'empreinte de
  l'arbre (`played`). Le PASS reste PASS, avec « ne vaut pas preuve de
  clôture » dans la raison de chaque contrôle repris et sur la ligne de
  `--agent`. QUA-013 précisé. Audit des `paths` de ce dépôt par traçage des
  lectures de chaque contrôle : `paths` complétés, et `reuse: "tree"` sur
  `tests-qua-047`, `tests-qua-112`, `miroirs-gabarit`, `tests-contrats` et
  `codeowners` (ils lisent presque tout) ; un test garde que chaque fichier de
  test lancé par un contrôle est sous ses `paths`. Le cadrage a été élargi à
  `packages/drwil/bin/drwil.js` (option de `verify`), puis à
  `.githooks/fingerprints.mjs` (l'`.githooks/engine.mjs` était au plafond de 400 lignes)
  et aux deux fiches `kit-mechanics.md` qui doivent le citer ; les trois
  élargissements ratifiés par le demandeur. Mesure sur ce dépôt : une passe
  de `run-checks` complète 2 min 46 s ; après une modification de
  `docs/projects/pending.md`, 1 min 23 s (121 contrôles repris, 17 rejoués).
- **Limites connues** : l'audit des `paths` est ponctuel (par traçage), rien ne
  surveille qu'un contrôle ne lit pas un fichier hors de ses `paths`
  (`docs/intentions/reprise-par-controle-limites.md`) ; le pre-push rejoue
  encore tout (`docs/projects/journal.md`, entrée du 2026-10-26) ; le verdict
  humain de `verify` ne porte pas lui-même la mention « ne vaut pas preuve de
  clôture » (`packages/drwil/src/verdict.ts` hors cadrage) ; le test
  QUA-136 (classement des durées) est sensible à la charge de la machine
  quand toute la suite tourne en parallèle.
- **Preuve de clôture** : `docs/preuves/verify-reprise-par-controle.md` (si présent).
- **Clôturé par** : la branche `cadrage/verify-reprise-par-controle`.

## 2026-10-25 — La durée du job `checks` devient un indicateur, pas une attestation à renouveler

- **Décisions clés** : QUA-122 (durée du job `checks`) conserve son identifiant
  et devient une preuve historique bornée aux mesures du chantier
  d'accélération de la CI du 2026-10-24 (3m02, 3m45, 4m37 sur trois passages à
  hooks modifiés, référence ≈ 5m35, hooks inchangés non relevé), conservées
  avec leurs limites dans `docs/mesures-ci-reference.md`, seul fichier de son
  champ « Couvre » : ajouter un contrôle à `.drwil/ia-first.json` ou modifier
  le workflow n'invalide plus son attestation. QUA-023 (évolution déclarée
  d'un contrat) respecté, histoire conservée ; aucune ancienne preuve
  réécrite. Dépôt drwil uniquement, pas le livrable. Décision humaine en
  cours de chantier : `docs/mesures-ci-reference.md` n'est pas livré dans le
  gabarit ; le cadrage est élargi à `outils/miroirs.json`, qui le déclare
  propre au dépôt (`propresAuDepot`).
- **Relevé de la durée de CI (procédure, pour chaque chantier)** : une ligne
  `- **Durée de CI (job checks)** : <durée> — <référence du passage de CI> —
  hooks modifiés | hooks inchangés` dans l'entrée du journal ; « non mesurée »
  si le relevé manque ou est inexploitable. Sans seuil, il ne bloque ni
  `verify` ni la clôture (détail : `docs/mesures-ci-reference.md`).
- **Durée de CI (job checks)** : non mesurée — la CI de la PR n'a pas encore
  passé à l'écriture de cette entrée.
- **Limites connues** : tendance au tableau de bord et seuil d'alerte non
  bloquant restent à décider (docs/intentions/suivi-ci-et-contexte.md) ;
  relevé hooks inchangés toujours attendu (même intention) ; l'attestation
  historique de QUA-122 est un geste humain, non fait par l'agent. L'intention
  « couverture-de-qua-122 », entièrement couverte, est retirée.
- **Preuve de clôture** : `docs/preuves/duree-ci-en-indicateur.md` (si présent).
- **Clôturé par** : la branche `workstream/duree-ci-en-indicateur`.

## 2026-10-26 — Séparer la gestion des branches de la mécanique de clôture

- **Décisions clés** : la reconnaissance et la suppression des branches
  fusionnées (QUA-048, QUA-058, QUA-059) quittent `.githooks/close.mjs` pour
  `.githooks/close-branches.mjs`, livré dans le gabarit et installé dans le
  dépôt ; `.githooks/close.mjs` ré-exporte les mêmes fonctions, sans changement de
  comportement. Les deux fichiers restent sous le plafond de 400 lignes
  (QUA-001) et gardent 100 % de couverture (QUA-004). Les tests de branches
  sont déplacés dans `.githooks/close-branches.test.mjs`, les sélecteurs et
  les contrats adaptés. Décision humaine en cours de chantier : cadrage élargi
  aux deux `kit-mechanics.md` (dépôt et gabarit), qui déclarent chaque hook du
  kit ; QUA-048 attesté par l'humain.
- **Durée de CI (job checks)** : non mesurée — la CI de la PR n'a pas encore
  passé à l'écriture de cette entrée.
- **Limites connues** : aucune ; l'intention « découper close », entièrement
  couverte, est retirée.
- **Preuve de clôture** : `docs/preuves/decouper-close.md` (si présent).
- **Clôturé par** : la branche `workstream/decouper-close`.

## 2026-10-26 — Un chantier par worktree, lancé d'un geste humain

- **Décisions clés** : nouveau module `.githooks/worktree.mjs`, livré dans le
  gabarit et installé dans le dépôt. La réponse humaine « Nouveau worktree »
  du sondage crée un dossier frère `../<dépôt>-<fiche>`, branche
  `workstream/<fiche>` coupée de `origin/<principale>` à jour
  (`git worktree add --no-track`, aucune écriture dans la configuration
  commune) et y lance le chantier (QUA-142) ; le rappel d'état nomme le dépôt
  principal et liste les worktrees (QUA-143) ; la commande déclarée par le
  réglage `worktreeInstall` y est lancée (QUA-144) ; une fiche déjà active
  dans un autre worktree est refusée avec son chemin (QUA-145) ; `close
  --check` signale le retard sur la branche principale sans refuser la
  clôture (QUA-146). Hooks `.githooks/state.mjs`,
  `.githooks/state-texts.mjs` et `.githooks/close.mjs` modifiés, déclarés dans « Contrats modifiés » sur le oui du demandeur du
  2026-10-26 ; cadrage élargi aux deux `kit-mechanics.md`, dans un commit
  séparé.
- **Durée de CI (job checks)** : non mesurée — la CI de la PR n'a pas encore
  passé à l'écriture de cette entrée.
- **Limites connues** : sondage non essayé dans Copilot CLI
  (docs/intentions/sondage-worktree-copilot-cli.md) ; nettoyage des worktrees
  fusionnés à la main (docs/intentions/nettoyage-des-worktrees.md) ; conflits
  d'index et de journal entre chantiers parallèles non résolus
  (`docs/intentions/cloture-et-attestations.md` (partie « ex-conflits-de-cloture-entre-worktrees »)). Une file de
  plusieurs fiches reste dans le dossier du dépôt.
- **Défaut révélé après la clôture** : la CI Windows de la PR a échoué, git y
  rendant le nom long d'un dossier que le dossier temporaire désignait par son
  nom court (8.3) ; la comparaison de chemins de `.githooks/worktree.mjs`
  passe par `realpathSync.native` (correctif de réouverture, validé par le
  demandeur).
- **Preuve de clôture** : `docs/preuves/worktree-par-chantier.md` (si présent).
- **Clôturé par** : la branche `workstream/worktree-par-chantier`.

## 2026-10-26 — Une file de chantiers menée en parallèle, un worktree par chantier

- **Décisions clés** : le sondage de lancement porte une question
  `drwil-parallel` (« File en parallèle » / « File séquentielle », la
  séquentielle restant le défaut) ; la réponse, lue par le hook, lance chaque
  fiche cochée dans son worktree par `launchParallel` de
  `.githooks/worktree.mjs` (QUA-147), au plus 3 chantiers actifs à la fois
  (réglage `maxParallel`), les fiches dont les blocs `scope` se recoupent
  étant refusées sans rien créer (`scopesOverlap` de `.githooks/briefs.mjs`) ;
  les fiches lancées sont enregistrées dans le champ `parallel` de l'état du
  dossier d'origine. Le rappel d'état et la skill de lancement disent un
  sous-agent par worktree, les comptes rendus seuls dans la session principale
  (QUA-148), l'arrêt du seul chantier qui demande un humain et le bilan de file
  (QUA-149). QUA-037 modifié, texte validé par le demandeur le 2026-10-26 :
  modes séquentiel et parallèle. Décisions du demandeur : N = 3, cadrages qui
  se recoupent refusés, ordre de fusion libre, conflits de clôture résolus par
  le sous-agent qui rebase, worktrees en dossier frère. Hooks déclarés dans
  « Contrats modifiés » sur le oui du demandeur du 2026-10-26 (ajouts
  seulement).
- **Durée de CI (job checks)** : non mesurée — la CI de la PR n'a pas encore
  passé à l'écriture de cette entrée.
- **Limites connues** : le critère « un chantier qui demande un humain arrête
  le lancement des suivants » est lu comme « la session principale ne relance
  rien d'elle-même » : tout est lancé d'un coup, dans la limite de N ; pas de
  lancement par vagues au-delà de N. Le nettoyage des worktrees fusionnés reste
  à la main (docs/intentions/nettoyage-des-worktrees.md) ; la résolution des
  conflits de clôture par le sous-agent n'est pas essayée sur des chantiers
  réels (`docs/intentions/cloture-et-attestations.md` (partie « ex-conflits-de-cloture-entre-worktrees »)) ; la file
  parallèle n'est pas essayée dans Copilot CLI
  (docs/intentions/sondage-worktree-copilot-cli.md).
- **Preuve de clôture** : `docs/preuves/file-en-parallele.md`.
- **Clôturé par** : la branche `workstream/file-en-parallele`.

## 2026-10-26 — Les tests de timing ne dépendent plus de la charge de la machine

- **Décisions clés** : cause établie en reproduisant sous `taskset -c 0` avec
  4 passes concurrentes : le budget au commit dépasse 1500 ms (1501 à 1579 ms)
  alors que le code n'est pas en cause. Le budget de temps au commit devient un
  indicateur : un dépassement émet `[ia-first-warning] …`, ligne que
  `run-checks` reprend comme avertissement compté au résumé (nouveau mécanisme
  de `.githooks/run-checks.mjs` et de son gabarit, sans nouveau contrat ; le
  statut non nul des contrôles mesurés reste bloquant ; seuil de 1500 ms
  inchangé). Le test de QUA-136 (durée de chaque contrôle) ne compare plus de
  durées réelles : il vérifie la cohérence des durées consignées (détail =
  classement, tri décroissant, résumé = trois premières du classement) —
  lecture retenue plutôt que des contrôles factices à durée imposée, dont
  l'ordre dépend de la limite de concurrence du parallèle. Hooks déclarés dans
  « Contrats modifiés » sur le oui du demandeur du 2026-10-26.
- **Recensement des tests qui mesurent une durée** : caviardage des clés
  privées (`packages/drwil/test/kit.test.mjs`, < 1000 ms) → meilleur de trois passes ; lecture de
  stdin (`.githooks/state.test.mjs`) → assertion de durée retirée (le test n'aboutit pas
  sans le délai) ; `.githooks/engine.test.mjs` (`>= 100` ms, borne basse que la charge
  ne peut qu'augmenter), `outils/banc*.test.mjs` (délai de 100 ms contre une
  attente de 5 s) et le rendez-vous de QUA-139 (garde de 4 s) → conservés,
  justifiés ; noms uniques par `Date.now()` (`.githooks/create-release.test.mjs`) et
  attente injectée de `.githooks/pr-watch.test.mjs` : pas de mesure.
- **Durée de CI (job checks)** : non mesurée — la CI de la PR n'a pas encore
  passé à l'écriture de cette entrée.
- **Cinq passes sous charge (2026-10-26)** : 5 passes consécutives de
  `.githooks/run-checks.mjs` en conditions de pre-push (`DRWIL_PUSH_REFS` posé,
  `taskset -c 0,1`, `parallel: true`) : 5 sur 5 « contrôles exécutés : OK »,
  code de sortie 0 chacune, aucune en échec ; plus lent contrôle de 99 852 à
  151 631 ms.
- **Limites connues** : ces cinq passes simulent le hook, ce ne sont pas cinq
  pushs réels. Le mécanisme
  `[ia-first-warning]` n'est pas encore dans le texte de QUA-127 :
  docs/intentions/suivi-ci-et-contexte.md (ex-« tests-de-timing-instables »).
- **Preuve de clôture** : `docs/preuves/tests-de-timing-stables.md`.
- **Clôturé par** : la branche `chantier/tests-de-timing-stables`.

## 2026-10-26 — Détour de docs/projects/doc-lancement-parallele.md : le recoupement des cadrages ignore l'index et le journal

- **Défaut** : en file parallèle (QUA-147), deux fiches ordinaires étaient
  refusées pour « cadrages recoupés » : toutes deux déclarent
  `docs/projects/pending.md` et `docs/projects/journal.md`. Trouvé en
  documentant la file parallèle, sur les fiches `doc-lancement-parallele` et
  `tests-de-timing-stables`.
- **Cause** : `scopesOverlap` (`.githooks/briefs.mjs`) comparait tous les
  motifs des blocs `scope`, y compris l'index et le journal des chantiers que
  toute clôture modifie.
- **Correction** : ces deux fichiers (chemins du réglage `dirs`, sinon par
  défaut) sont exclus du recoupement ; leur conflit de clôture se règle au
  rebase par le sous-agent (QUA-148). QUA-147 le dit. Test de non-régression
  (QUA-147), vu échouer avant la correction. Changement des règles accordé
  par le demandeur (`detour.mjs allow`).
- **Clôturé par** : la branche `detour/recoupement-index-journal`.

## 2026-10-26 — La doc dit le lancement de chantiers en parallèle

- **Décisions clés** : fiche de documentation seule, séparée des chantiers de
  code. `docs/ia-first.md` (gabarit puis copie) ne dit plus qu'une file reste
  toujours dans le dossier du dépôt : il décrit la question `drwil-parallel`,
  le lancement par le hook, le plafond `maxParallel` (3 par défaut), les refus
  dont le recoupement des cadrages (index et journal exceptés) et le travail
  en sous-agents (QUA-147 à QUA-149). `docs/architecture.md` cite
  `launchParallel` et `scopesOverlap` ; deux lignes au changelog. Un détour
  (PR #250, branche `detour/recoupement-index-journal`) a corrigé
  `scopesOverlap`, qui refusait toute file parallèle de deux fiches
  ordinaires à cause de l'index et du journal.
- **Écart au cadrage** : critères recadrés pour être prouvables (QUA-040 en
  preuve ; `run-checks` passé en critère de sortie du lot, QUA-018 étant
  attesté) ; champ Intention corrigé en « aucune », la fiche classant
  docs/intentions/nettoyage-des-worktrees.md hors périmètre.
- **Intention d'origine** : aucune (écart de doc constaté après le chantier
  file-en-parallele).
- **Limites connues** : le retrait des worktrees et le repositionnement après
  clôture restent à trancher (docs/intentions/nettoyage-des-worktrees.md) ;
  le lancement par vagues au-delà de `maxParallel` reste sans besoin établi.
- **Preuve de clôture** : `docs/preuves/doc-lancement-parallele.md`.
- **Clôturé par** : la branche `workstream/doc-lancement-parallele`.

## 2026-10-26 — Le pre-push reprend un verdict « ok » dont les fichiers du contrôle n'ont pas changé

- **Décisions clés** : QUA-152 (le pre-push reprend un verdict « ok » dont les
  fichiers du contrôle n'ont pas changé, la CI rejoue tout). Au pre-push,
  `run-checks` reprend, pour un contrôle qui déclare `paths`, le verdict « ok »
  d'une passe de `run-checks` ou d'un pre-push précédent à l'empreinte propre
  identique (QUA-141, pas une seconde empreinte), le dit (« repris … run-checks du
  … » ou « pre-push du … », puis le décompte) et rejoue le reste. Les verdicts du
  pre-push vont dans `.drwil/evidence/pre-push-verdicts.json` (si présent, hors de git),
  que `verify` ignore : QUA-140 reste intact, un hook n'écrit pas les verdicts de
  `run-checks`. Tout est rejoué si l'arbre n'est pas le commit poussé (fichier
  modifié ou non suivi, référence poussée autre que la branche courante ou
  plusieurs), en CI, avec `--tout-rejouer`, et pour un contrôle sans `paths`, en
  échec, `reuse: false` ou `reuse: "tree"`. QUA-013 précisé : un verdict repris au
  pre-push a tourné sur les mêmes fichiers. Mesure sur ce dépôt (pre-push simulé
  par `DRWIL_PUSH_REFS`, commit de documentation seule, après une passe complète de
  `run-checks` de 3 min 58) : 51 s, 130 contrôles repris, 17 rejoués, contre 3 min
  33 à 3 min 58 pour une passe complète.
- **Limites connues** : `.githooks/pre-push` ne transmet pas le sha local poussé
  (hors cadrage) : le pre-push compare le nom de la référence à la branche
  courante (docs/intentions/pre-push-commit-pousse.md) ; la reprise suppose que
  chaque contrôle ne lit que ses `paths`
  (`docs/intentions/reprise-par-controle-limites.md`) ; la mesure simule le hook,
  ce n'est pas un push réel.
- **Preuve de clôture** : `docs/preuves/pre-push-reprend-les-verdicts.md` (si présent).
- **Clôturé par** : la branche `chantier/pre-push-reprend-les-verdicts`.

## 2026-10-27 — Un fichier de code plafonné à 200 lignes, dans le dépôt et proposé au livrable

- **Décisions clés** : QUA-001 (fichier de code plafonné) passe de 400 à 200
  lignes. Les 39 fichiers du périmètre au-dessus de 200 lignes, mesurés au
  lancement du chantier, sont plafonnés à leur taille dans
  `.githooks/check-file-size.legacy.json` (écart déclaré dans
  `outils/miroirs.json` : le gabarit livre ce fichier vide) et ne peuvent que
  maigrir, sans découpe ici. Le livrable propose 200 lignes à l'adoption
  (recette d'adoption, recette de refactor, catalogue, registre livré, exemple
  du script qui écrit son plafond en entier) ; le défaut du script reste 400
  sans plafond donné, pour ne casser aucun projet déjà adopté. Un contrôle
  `tests-qua-001` prouve plafond, plafonds hérités et proposition au livrable.
- **Limites connues** : les 39 fichiers restent au-dessus de 200 lignes ;
  leur découpe relève des fiches cadrées suivantes (CLI du paquet, hooks
  livrés, modules et outils).
- **Preuve de clôture** : `docs/preuves/plafond-200-lignes.md` (si présent).
- **Clôturé par** : la branche `chantier/plafond-200-lignes`.

## 2026-10-27 — La CLI du paquet découpée sous 200 lignes

- **Décisions clés** : les 14 fichiers de `packages/drwil/src/*.ts` et
  `packages/drwil/bin/drwil.js` au-dessus de 200 lignes passent à 200 lignes
  au plus, un fichier par commit, comportement inchangé : le texte est
  déplacé, pas retranscrit. Le bin ne garde que l'enregistrement des
  commandes, portées par `cli-install`, `cli-verify` et `cli-attest`. Les
  ré-exports gardent les chemins d'import existants, sauf `stripAdditions`
  (désormais dans `packages/drwil/src/complete-strip.ts`, un seul test change
  de chemin). Les exports publics de `packages/drwil/src/index.ts` ne
  changent pas. Les plafonds hérités de
  `.githooks/check-file-size.legacy.json` sont retirés et la carte
  d'architecture (QUA-040) est complétée à chaque pas. Dans
  `packages/drwil/src/verify-project.ts`, un `biome-ignore-all` sur `noExplicitAny` couvre le
  moteur et le lecteur de contrats chargés dynamiquement.
- **Limites connues** : les hooks livrés et les modules et outils restent
  aux deux fiches suivantes ; la sortie est groupée en 0.10.0, sans release
  propre.
- **Preuve de clôture** : `docs/preuves/decoupe-cli-du-paquet.md` (si présent).
- **Clôturé par** : la branche `chantier/decoupe-cli-du-paquet`.

## 2026-10-27 — Les hooks de base livrés découpés sous 200 lignes

- **Décisions clés** : les 17 hooks de base de
  `packages/drwil/templates/common/base/.githooks/` au-dessus de 200 lignes
  passent à 200 lignes au plus, comportement inchangé : le texte est déplacé,
  pas retranscrit. Textes, aides et sous-commandes vivent dans des modules
  voisins (`state-*`, `engine-*`, `run-checks-*`, `detour-*`, `briefs-*`,
  `check-docs-*`, `close-*`, `consumption-*`, `worktree-texts`,
  `doc-coherence-*`, `scope-gate-*`, `contracts-validate`,
  `check-control-coverage-jobs`, `glossary-labels`), chacun cité par
  `kit-mechanics.md` et par la carte d'architecture (QUA-040). Les
  ré-exports gardent les chemins d'import des tests, aucun test n'est
  modifié. `.githooks/fingerprints.mjs` empreint tous les fichiers `engine*.mjs`.
  `.githooks/base-checks.mjs` reste un fichier unique et autonome (la CI l'exécute
  seul depuis la branche de base) : il tient en 200 lignes pile, sans
  marge. Les plafonds hérités des 17 hooks sont retirés de
  `.githooks/check-file-size.legacy.json`. Aucune compatibilité avec une
  installation antérieure : le changelog et `INSTALL.md` disent qu'un projet
  déjà équipé se désinstalle puis se réinstalle (sortie groupée en 0.10.0).
- **Limites connues** : les modules optionnels et les outils du dépôt restent
  à la fiche suivante. `.githooks/run-checks.mjs` et `.githooks/base-checks.mjs` partagent un
  commit (la carte d'architecture, `kit-mechanics.md` et le fichier des
  plafonds hérités sont communs) ; le commit de `.githooks/engine.mjs` embarque une
  note de `docs/intentions/notes.md` écrite par le demandeur.
- **Preuve de clôture** : `docs/preuves/decoupe-hooks-livres.md` (si présent).
- **Clôturé par** : la branche `chantier/decoupe-hooks-livres`.

## 2026-10-27 — Les modules optionnels et les outils du dépôt découpés sous 200 lignes

- **Décisions clés** : les 8 derniers fichiers au-dessus de 200 lignes passent
  à 200 lignes au plus, comportement inchangé, un fichier par commit, son
  plafond hérité retiré dans le même commit ; `.githooks/check-file-size.legacy.json`
  est vide (QUA-001). Module de release : `acceptance-sheet-texts`,
  `acceptance-sheet-works`, `create-release-texts`, `create-release-version`,
  `recette-note-texts`. Tableau de bord : `dashboard-texts`, `dashboard-read`
  (lecteurs à paramètres `(racine, cfg)`). Outils du dépôt : `banc-run`,
  `banc-juge-rules`, `banc-texts`, `banc-agents-cli`, `verifier-miroirs-lib`.
  Les ré-exports gardent les chemins d'import : aucun test d'`outils/` ni des
  modules n'est modifié. Un module tenant désormais en plusieurs fichiers, les
  tests du kit copient tous ses fichiers .mjs (`copierModule` dans le test du kit) ;
  le README de chaque module dit de copier tous ses fichiers. Le cadrage de la
  fiche a été élargi deux fois (copies `.githooks/` des modules, `kit-mechanics.md`
  du gabarit, `outils/miroirs.json`), chaque fois dans un commit qui ne touche que
  la fiche ; l'écart déclaré du fichier des plafonds hérités est retiré, le
  dépôt et le gabarit étant redevenus identiques. Aucune compatibilité avec
  une installation antérieure : un projet qui a activé le module de release ou
  le tableau de bord recopie tous les fichiers du module (changelog, section
  non publiée).
- **Limites connues** : la sortie en 0.10.0 et sa recette (`docs/recettes/`) se
  font à la release, pas dans ce chantier ; le numéro de version du paquet reste
  0.9.0 d'ici là. `kit-mechanics.md` du gabarit ne cite toujours pas
  les fichiers de la note de recette (les tests du kit les ajoutent,
  comme avant, pour la note de recette). L'intention d'origine est entièrement
  couverte et retirée.
- **Preuve de clôture** : `docs/preuves/decoupe-modules-et-outils.md` (si présent).
- **Clôturé par** : la branche `chantier/decoupe-hooks-livres`.

## 2026-10-27 — Un `AGENTS.md` court qui aiguille vers le détail

- **Décisions clés** : l'`AGENTS.md` du gabarit passe de 247 à 93 lignes
  (15 011 à 7 167 octets, environ la moitié du contexte relu à chaque
  requête), celui du dépôt de 169 à 76 lignes (11 546 à 6 563 octets) ;
  plafond de 100 lignes. Chaque règle de conduite qu'aucun contrôle machine
  ne rattrape reste en une ligne ; son texte complet, repris tel quel, est
  dans la section 8 de `docs/ia-first.md` (« Conduct rules, in detail »),
  sous le même nom en gras, avec les règles des sections Contrats,
  Commandes et Conventions et une règle sur la mise à jour du kit.
  `docs/ia-first.md` reste un seul document, lu par section. Contrat QUA-153
  (le `AGENTS.md` livré tient en 100 lignes et chaque règle a son détail dans
  `docs/ia-first.md`) et son contrôle `tests-qua-153` ; les tests du kit qui
  cherchaient une phrase dans `AGENTS.md` la cherchent dans `AGENTS.md` et
  `docs/ia-first.md` (aide `consignes`). Périmètre et source de vérité de
  QUA-061, QUA-099, QUA-100, QUA-129, QUA-130 et QUA-132 étendus à la
  section 8. La mise à jour chez un projet adopté ne perd rien : c'est le
  comportement existant (QUA-027, mise à jour sûre) — un `AGENTS.md` modifié
  est signalé comme dérive et remplacé seulement après confirmation du diff,
  avec sauvegarde `.bak` ; un projet qui a le sien le garde (consignes du kit
  écrites à part). Le cadrage de la fiche a été élargi trois fois (tests du
  kit et des garanties, réglage des contrôles), chaque fois dans un commit qui
  ne touche que la fiche ; les critères y ont été reliés à leur contrat.
- **Limites connues** : `docs/ia-first.md` passe de 729 à 916 lignes, au-dessus
  du plafond de 800 prévu pour les documents lus à la demande par la fiche
  suivante (question [décision] ajoutée à
  `docs/intentions/fichiers-charges-courts.md`) ; l'aiguillage du dépôt
  (français) renvoie à un détail en anglais. Aucun outil ne reprend encore une
  ancienne `AGENTS.md` longue vers la courte : `resolve-drift` montre le diff,
  le projet reprend ses règles à la main. Le contrôle de taille du kit (fiche
  suivante) reprendra le test de 100 lignes. Le point 2 de l'intention
  d'origine est fait ; les points 1 et 3 restent. Le demandeur a validé le
  2026-10-27, sous condition de zéro régression, l'extension du périmètre des
  six contrats (section « Contrats modifiés » de la fiche) ; la condition a été
  jugée satisfaite par lui : `run-checks` seul vert sur la branche et sur la
  principale, `verify` PASS. Un échec intermittent de la couverture des hooks
  (QUA-004, seuil de couverture de test) est apparu deux fois sous charge
  parallèle (96,55 % puis 94,24 %), jamais en passage seul ni sur la principale ;
  sa cause n'a pas été diagnostiquée, par décision du demandeur : intention
  docs/intentions/couverture-paquet-100.md (partie « ex-couverture-hooks-intermittente »).
- **Preuve de clôture** : `docs/preuves/agents-md-court.md` (si présent).
- **Clôturé par** : la branche `chantier/agents-md-court`.

## 2026-10-27 — Les hooks d'agent livrés sous le plafond de 200 lignes

- **Décisions clés** : `.claude/hooks/bash-guard.mjs` (276 lignes) devient 160 lignes et
  `.claude/hooks/prompt-hook.mjs` (227) 122, comportement inchangé : la lecture d'un texte
  shell et la détection d'un saut des hooks git passent dans `.claude/hooks/shell-split.mjs`
  (119), la lecture du sondage de lancement dans `.claude/hooks/start-poll.mjs` (109). Les
  hooks ré-exportent ce que les tests importaient. Le contrôle `taille-fichiers`
  (QUA-001) couvre désormais `.claude/hooks/` et les hooks d'agent du gabarit ;
  un test de `.githooks/check-file-size.test.mjs` le vérifie. Le cadrage de la
  fiche a été élargi une fois, dans un commit qui ne touche que la fiche : les
  quatre fichiers des deux modules et `.drwil/ia-first.json` (déclaration du
  contrôle), conséquences directes du critère. Aucune compatibilité avec une
  installation antérieure : un projet équipé reçoit les deux fichiers à la
  mise à jour (changelog, section non publiée).
- **Limites connues** : la déclaration du test de `.githooks/check-file-size.test.mjs`
  et l'élargissement du cadrage ont été faits par l'agent sur la base du
  cadrage validé le 2026-10-27, sans nouveau oui du demandeur ; à confirmer à
  la relecture. Restent les points 2 (fait) et 3 de l'intention
  `docs/intentions/fichiers-charges-courts.md` : le contrôle livré dans le paquet.
- **Preuve de clôture** : `docs/preuves/hooks-agent-sous-le-plafond.md` (si présent).
- **Clôturé par** : la branche `chantier/hooks-agent-sous-le-plafond`.

## 2026-10-28 — Détour de docs/projects/niveau-de-protection.md : des tests d'installation supposent la barrière en avertissement par défaut

- **Défaut** : deux tests commitaient l'installation, ou du code, en SCOPING en comptant sur une barrière de périmètre
  (`scopeGate`) en avertissement par défaut : « QUA-110 : un vrai projet installé » (`packages/drwil/test/existing-code.test.mjs`)
  et « QUA-108 : la copie avec drwil est installée » (`outils/banc.test.mjs`). Trouvés en rendant la barrière bloquante à
  l'installation neuve (fiche `niveau-de-protection`).
- **Cause** : le défaut `warning` de `scopeGate` n'était écrit nulle part dans ces tests : ils le supposaient.
- **Correction** : le premier règle explicitement la barrière en avertissement avant le commit du kit ; le second suit le
  vrai parcours d'un utilisateur sous barrière bloquante (fiche aux critères d'acceptation, puis `state.mjs start`). Sans
  effet sur le comportement livré ; la suite passe avec l'ancien et le nouveau défaut.
- **Clôturé par** : la branche `detour/tests-barriere-explicite`.

## 2026-10-28 — Détour de docs/projects/niveau-de-protection.md : `drwil guarantees` câble c8 avec les scripts du kit dans la mesure

- **Défaut** : `drwil guarantees` câblait `coverage-root` avec `c8 --all` ; `--all` compte aussi les scripts du kit installé
  (`.githooks/`, `.claude/`…), jamais exécutés par les tests du projet : niveau mesuré ~0,01 % au lieu de 100 %, et cliquet
  câblé à ce niveau. Trouvé par l'essai réel Node/TypeScript de QUA-092.
- **Cause** : aucune exclusion des dossiers du kit dans la commande c8 (`packages/drwil/src/guarantees-tools.ts`).
- **Correction** : liste fixe de dossiers du kit exclus de la commande câblée et de la mesure du cliquet ; test
  `QUA-087 câblage : c8 exclut…` vu échouer avant. Les autres piles ne comptent que les fichiers exécutés : sans effet.
  Essai réel refait : niveau câblé 100 %, retirer le test fait échouer.
- **Clôturé par** : la branche `detour/couverture-sans-kit`.

## 2026-10-28 — Niveau de protection : `doctor` le dit, la barrière de périmètre bloque dès l'installation

- **Décisions clés** : l'installation neuve écrit `scopeGate` en `blocking`, un projet déjà installé garde son réglage même absent
  (QUA-154) ; `drwil doctor` affiche quatre niveaux, chacun prouvé par une vérification, un niveau non vérifiable est « non
  vérifié », la commande du niveau suivant est donnée, `--json` compris (QUA-155) ; sous garanties obligatoires, `verify` échoue
  si la barrière n'est pas bloquante, avec la commande qui la durcit (QUA-156). Nouveau module `packages/drwil/src/protection.ts`.
  Intention `niveaux-de-protection-dans-doctor` entièrement couverte : retirée.
- **Écart au cadrage** : `packages/drwil/src/config-write.ts` puis `docs/architecture.md` ajoutés au scope sur décision de l'humain. Deux détours :
  `detour/tests-barriere-explicite` (PR #283, tests d'installation qui supposaient l'avertissement par défaut) et
  `detour/couverture-sans-kit` (PR #284, c8 `--all` comptait les scripts du kit). L'attestation de QUA-092 a été refaite par
  l'humain après l'essai réel Node.
- **Limites connues** : le premier commit du kit en SCOPING est refusé sous barrière bloquante, sans que la recette d'adoption le
  dise (corrigé par le chantier « installation dans un dépôt vide », 2027-01-01, `QUA-206`) ; un `judgeGuarantees` mort reste dans
  `packages/drwil/src/guarantees-verify.ts` (`docs/intentions/juge-des-garanties-en-double.md` (retirée le 2026-11-09)) ; essai Rust non refait (pas de cargo).
- **Preuve de clôture** : `docs/preuves/niveau-de-protection.md` (si présent).
- **Clôturé par** : la branche `workstream/niveau-de-protection`.

## 2026-10-28 — Surveillance de la taille du kit : un contrôle livré, bloquant sur le gabarit, avertissant chez un projet adopté

- **Décisions clés** : contrat neuf QUA-157 (QUA-001 garde le code du projet) ; plafonds en lignes 200 (code, hooks, réglages),
  100 (`AGENTS.md`), 800 (documents), 250 (recettes) ; `.githooks/check-kit-size.mjs` mesure le gabarit dans ce dépôt (un
  dépassement échoue) et la liste des fichiers installés chez un projet adopté (un dépassement avertit, jamais bloquant ; liste
  absente ou vide : échec, QUA-013) ; `drwil init` déclare le contrôle `taille-kit` sans effacer les contrôles du projet ;
  `docs/ia-first.md` (916 lignes) tenu par le plafond hérité `kitSizeLegacy` (décision de l'humain, la question reste ouverte).
- **Écart au cadrage** : `docs/projects/kit-mechanics.md` (dépôt et gabarit), `packages/drwil/test/kit.test.mjs` et
  `outils/banc.test.mjs` ajoutés au scope sur décision de l'humain : le contrôle déclaré compte comme contrôle du projet et
  masque l'alerte « aucun contrôle du projet déclaré » ; les deux tests en tirent la conséquence.
- **Limites connues** : ce masquage, y compris en CI chez un projet neuf
  (corrigé par le chantier « installation dans un dépôt vide », 2027-01-01, `QUA-387` et `QUA-388`) ; un projet neuf reçoit l'avertissement sur
  `docs/ia-first.md` (916 lignes, plafond 800) tant que ce document n'est pas réduit
  (`docs/intentions/fichiers-charges-courts.md`).
- **Preuve de clôture** : `docs/preuves/surveillance-taille-du-kit.md`.
- **Clôturé par** : la branche `workstream/surveillance-taille-du-kit`.

## 2026-10-28 — Le cadrage d'une fiche anticipe les découpes, pour qu'un fichier neuf n'arrête plus un chantier

- **Décisions clés** : contrat neuf QUA-158 ; le rappel de cadrage (QUA-016) avertit quand un fichier de code nommé dans le scope
  atteint 90 % du plafond de code (180 sur 200, lu de `CEILINGS.code` de `.githooks/check-kit-size.mjs`, une seule source avec QUA-001 et
  QUA-157) ; jamais bloquant (avis omis sous `scopeReminder: blocking`, muet sous `off`) ; motifs à joker et fichiers inexistants
  ignorés ; le modèle de fiche (dépôt et gabarit) rappelle la carte d'architecture et `docs/projects/kit-mechanics.md`.
  La barrière de périmètre ne change pas.
- **Limites connues** : l'admission automatique des fichiers dérivés reste l'intention
  docs/intentions/scope-des-fiches-suit-les-fichiers-decoupes.md.
- **Preuve de clôture** : `docs/preuves/scope-anticipe-les-decoupes.md`.
- **Clôturé par** : la branche `workstream/scope-anticipe-les-decoupes`.

## 2026-10-28 — Après un FAIL, `drwil verify --failed` rejoue les seuls contrats qui n'étaient pas PASS ou ATTESTED

- **Décisions clés** : contrat neuf QUA-159 ; l'option lit la dernière preuve `verify-*.json` lisible et rejoue, par `only` (le chemin d'`attest`),
  les contrats ni PASS, ni ATTESTED, ni MANUAL seul (un contrat absent de la preuve est rejoué) ; verdict partiel : libellé
  `GOVERNANCE: PARTIAL (--failed) — NOT A VERDICT`, `status` « partial » en JSON, code de sortie jamais 0, aucune preuve écrite, ni critères
  ni garanties jugés ; sans preuve lisible, il le dit et ne rejoue rien ; un MANUAL est nommé et renvoie à `drwil attest` ; `--failed` et
  `--evidence` s'excluent (commander) ; le rappel de VERIFY propose `--failed` après un FAIL, puis la passe complète. QUA-141 et QUA-152
  inchangés. Mesure sur ce dépôt (151 contrats, un contrat rendu rouge exprès) : passe complète `verify --evidence` 2 min 50 s quand la
  configuration a changé (rien à reprendre) et 12 à 14 s quand les verdicts de `run-checks` sont repris ; `verify --failed` après la
  correction 0,3 s, un seul contrat rejoué, son contrôle repris de `run-checks` (fichiers inchangés).
- **Écart au cadrage** : le scope listait `packages/drwil/src/verify.ts` (199 lignes, au plafond) mais pas les fichiers où l'option vit ; élargi par un commit
  de la fiche à `packages/drwil/src/cli-verify.ts`, `packages/drwil/src/verdict.ts`, `packages/drwil/src/verify-types.ts`, au nouveau `packages/drwil/src/failed.ts`, au rappel d'état `.githooks/state-context-texts.mjs` (dépôt et
  gabarit) et à `docs/architecture.md`. `packages/drwil/src/verify.ts` et `packages/drwil/src/evidence.ts` n'ont pas bougé (déjà couvert par l'intention
  docs/intentions/scope-des-fiches-suit-les-fichiers-decoupes.md).
  Chantier rouvert une fois (PR #290, CI rouge) : les deux hooks modifiés (`.githooks/state-context-texts.mjs`, `.githooks/state.test.mjs`)
  n'étaient pas déclarés dans « Contrats modifiés », le rejeu par les hooks de la branche principale (QUA-113) les avait remis à leur version.
- **Limites connues** : la mesure ne sépare pas le gain de `--failed` de celui de la reprise par contrôle (QUA-141) ; la passe complète de
  clôture reste obligatoire (règle de VERIFY inchangée).
- **Preuve de clôture** : `docs/preuves/verify-rejoue-les-echecs.md` (si présent).
- **Clôturé par** : la branche `workstream/verify-rejoue-les-echecs`.

## 2026-10-28 — Le sondage `/drwil-start` suit l'ordre de réalisation de `pending.md`

- **Décisions clés** : contrat neuf QUA-160 ; `state.mjs briefs` liste les fiches dans l'ordre des lignes ouvertes de la section « Fiches cadrées » de l'index
  (lu du HEAD par la lecture des priorités, `indexReading`), sans tenir compte de la priorité ni de la maturité ; une fiche pas prête garde sa place
  (« si elle doit être réalisée avant, elle est avant ») ; une fiche non indexée vient après, dans l'ancien ordre (prête, maturité, priorité, chemin) ;
  une fiche de garantie bloquante (QUA-088) reste seule listée ; la file n'accepte toujours que des fiches prêtes. Le tri vit dans le nouveau hook
  `.githooks/briefs-order.mjs` (`.githooks/briefs.mjs` restait sous le plafond de 200 lignes) ; la skill `/drwil-start` du gabarit dit le nouvel ordre.
- **Hooks modifiés** : `.githooks/briefs.mjs`, `.githooks/state.test.mjs` ; neuf : `.githooks/briefs-order.mjs`.
- **Limites connues** : la section « Fiches cadrées » est reconnue par son titre (français ou anglais) ; l'ordre d'une fiche déjà lancée dans une file n'est pas relu.
- **Preuve de clôture** : `docs/preuves/sondage-suit-l-ordre-de-pending.md`.
- **Clôturé par** : la branche `cadrage/lots-en-sous-agents-et-ordre-du-sondage`.

## 2026-10-28 — La fusion automatique s'enchaîne dans l'ordre par un outil, pas par une consigne

- **Décisions clés** : contrats neufs QUA-161 à QUA-164 ; `node .githooks/merge-auto.mjs [<n>]` (module livré à part, `pr-watch` inchangé) lit l'autorisation `auto_merge` de l'état avant tout appel à `gh`, attend que `mergeStateStatus` soit connu, met à jour la PR si elle est `BEHIND` (une fois, puis attend de nouveau l'état), programme `gh pr merge --auto --merge`, vérifie `autoMergeRequest` et dit où suivre la PR. Un état inconnu ou pas à jour après 5 minutes, `gh` absent ou illisible : « non exécuté » (code 2) ; conflit, PR fermée, refus du dépôt (« Auto merge is not allowed… », avec la sortie à suivre) ou programmation non vue : « refusé » (code 1) ; jamais un message qui prétend la fusion programmée (QUA-013). La consigne de l'état (fr, en) et le skill `start-a-workstream` appellent l'outil au lieu de lister les commandes `gh` ; les phrases suivantes (suivi par `pr-watch`, retour en SCOPING après la fusion, `reopen`) sont inchangées (QUA-138). Test de l'outil à 100 % de couverture, `gh` simulé, une ligne de commande avec un `gh` factice.
- **Hooks modifiés** : `.githooks/state-context-texts.mjs` (consigne `autoMerge`) ; neufs : `.githooks/merge-auto.mjs`, `.githooks/merge-auto.test.mjs`.
- **Limites connues** : le test de la consigne (QUA-164) lit les gabarits livrés, il n'éprouve pas le texte injecté par l'état en projet installé (`packages/drwil/test/cycle.test.mjs`, QUA-138, le fait toujours) ; l'outil ne suit pas la CI (`pr-watch`) ; `gh pr update-branch` n'a pas été éprouvé sur une vraie PR `BEHIND` (`gh` simulé seulement ; intention docs/intentions/essais-reels-en-attente.md (partie « ex-merge-auto-eprouve-en-reel »)).
- **Preuve de clôture** : `docs/preuves/fusion-auto-ordonnee.md`.
- **Clôturé par** : la branche `cadrage/merge-auto-ordonnee`.

## 2026-10-28 — Le sondage `/drwil-start` de Copilot CLI propose et lit un choix multiple

- **Décisions clés** : contrat neuf QUA-165 ; le hook `.claude/hooks/start-poll.mjs` reconnaît le champ des fiches de Copilot CLI à choix unique (`enum`) ou multiple (type `array`, `items.enum`) et lit la réponse (valeurs séparées par des virgules, ou liste entre crochets) comme une file, dans l'ordre des options ; le skill `start-a-workstream` dit de poser un champ `fiche` à choix multiple avec `drwil-merge`, `drwil-worktree` et (au moins deux fiches prêtes) `drwil-parallel`. `.claude/hooks/prompt-hook.mjs` n'a pas changé (il découpait déjà la réponse par virgules).
- **Hooks modifiés** : `.claude/hooks/start-poll.mjs` (gabarit et copie).
- **Limites connues** : la forme réelle de la réponse de Copilot CLI à un choix multiple n'est pas relevée (essai humain, lot 3 de la fiche) ; reportée dans docs/intentions/sondage-worktree-copilot-cli.md.
- **Preuve de clôture** : `docs/preuves/sondage-copilot-choix-multiple.md`.
- **Clôturé par** : la branche `cadrage/merge-auto-ordonnee`.

## 2026-10-28 — Une fiche à plusieurs lots se réalise lot par lot, un sous-agent neuf par lot

- **Décisions clés** : contrats neufs QUA-166 à QUA-171 ; `.githooks/briefs-lots.mjs` lit les puces « **Lot N — titre** [IA|humain] » de la section « Increments » (sans étiquette : IA) ; `state.mjs lot` dit le lot courant, les lots [IA] faits et restants, les lots [humain] à faire ; `lot next` marque le lot courant fait (arbre propre exigé) et passe au lot [IA] suivant, jamais au-delà du dernier ; le rappel d'état nomme le lot courant et dit de ne traiter que lui ; un lot [humain] est sauté, nommé et rappelé en CLOSING ; le passage à CLOSING est refusé tant qu'un lot [IA] n'est pas fait, une fiche à un lot ou sans lot restant inchangée. Le lot courant tient dans un fichier local de `.drwil/` (le validateur d'état, hors cadrage, n'a pas de champ de plus), effacé au lancement d'un chantier et au retour en SCOPING ; `start` et `move` sont enveloppés dans `.githooks/state.mjs`. Le skill `start-a-workstream` dit : un sous-agent neuf par lot, passation par les commits et la section « Reprise », `verify --failed` seulement après un échec.
- **Hooks modifiés** : `.githooks/state.mjs`, `.githooks/state-cli.mjs`, `.githooks/briefs.mjs`, `.githooks/state-texts.mjs`, `.githooks/state-context-texts.mjs`, `.githooks/state-messages-fr.mjs`, `.githooks/state-messages-en.mjs` ; neufs : `.githooks/briefs-lots.mjs`, `.githooks/state-lots.mjs`, `.githooks/state-cli-lots.mjs`, `.githooks/state-lots.test.mjs`.
- **Cadrage élargi** : le gabarit de `kit-mechanics.md` (liste des fichiers livrés), omis du bloc scope, ajouté dans un commit séparé.
- **Limites connues** : aucun outil ne lance les sous-agents, la consigne du skill les enchaîne (Claude Code et Copilot CLI ; Gemini CLI reste en une session) et n'a pas été éprouvée sur une vraie fiche à lots (docs/intentions/essais-reels-en-attente.md (partie « ex-essai-reel-lots-en-sous-agents »)) ; le dernier lot doit lui aussi passer par `lot next` avant la clôture.
- **Preuve de clôture** : `docs/preuves/lots-en-sous-agents.md`.
- **Clôturé par** : la branche `workstream/lots-en-sous-agents`.

## 2026-10-28 — Un cycle de vie des fiches sans contournement

- **Décisions clés** : contrats neufs QUA-172 à QUA-175 ; le registre des contrats s'écrit en SCOPING comme une fiche (barrière `scope-gate` : ni sujet de cadrage, ni fichier hors fiche pour un commit sans trailer qui n'écrit que lui) ; un fichier déjà livré sur la branche principale (suivi et identique) reste couvert après la clôture de sa fiche, la barrière n'est pas affaiblie ; l'empreinte des critères acceptés est enregistrée au lancement décidé par l'humain (dossier d'évidence local), dite dans la preuve de clôture, et un critère modifié depuis refuse la clôture jusqu'à `node .githooks/state.mjs accept` (terminal interactif) ; aucun lancement en mode agent n'enregistre d'acceptation. Contrats modifiés : QUA-137 (le lancement nomme les hooks cités sans puce, signalement seulement) et QUA-074 (`indexItem` ne compte comme fiche que `docs/projects/*.md`).
- **Hooks modifiés** : `.githooks/scope-gate.mjs`, `.githooks/scope.mjs`, `.githooks/state.mjs`, `.githooks/closure-proof.mjs`, `.githooks/base-checks.mjs`, `.githooks/doc-coherence.mjs` ; neufs : `.githooks/state-acceptance.mjs`, `.githooks/state-hooks.mjs`.
- **Cadrage élargi** : trois commits séparés ajoutent au bloc scope les modules neufs, `docs/architecture.md` et les listes de `kit-mechanics.md`, omis du cadrage initial.
- **Limites connues** : l'acceptation est un fichier local que rien n'empêche un agent d'écrire à la main (les gardes d'écriture des hooks d'agent sont hors périmètre) ; l'attestation `Manuel` de QUA-175 est un geste humain.
- **Réouverture** : la CI de la PR #298 a refusé la couverture des branches de `.githooks/scope.mjs` (lecture de `origin/HEAD`, absent en CI) ; un test l'a couverte, sur le oui de l'humain (`detour.mjs allow`).
- **Preuve de clôture** : `docs/preuves/cycle-de-vie-des-fiches.md`.
- **Clôturé par** : la branche `workstream/cycle-de-vie-des-fiches`.

## 2026-10-29 — La file attend la fusion, l'état revient en SCOPING, branche créée au lancement, sondage en choix unique

- **Décisions clés** : contrats neufs QUA-176 à QUA-180 ; lire l'état en CLOSING dont la PR est fusionnée (`closingMerged`) ramène en SCOPING, un état inconnu (`gh` absent, PR introuvable) restant CLOSING (QUA-013) ; `next` refuse tant que la PR précédente n'est pas fusionnée ; une file décidée au lancement enchaîne le suivant à la fusion constatée en session, une file reprise dans une nouvelle session attend le oui de l'humain ; « This folder » crée `workstream/<fiche>` depuis la branche principale à jour (refus : arbre sale, branche non fusionnée, branche existante) ; sous Copilot CLI le skill prescrit le champ `fiche` en choix unique (`enum` seul, une fiche par sondage), le hook lit encore un tableau. Contrats modifiés : QUA-037 (retour en SCOPING), QUA-165 (le skill ne prescrit plus le choix multiple), à valider par le demandeur. Fiche `next-attend-la-fusion` fusionnée ici.
- **Hooks modifiés** : `.githooks/state-transitions.mjs`, `.githooks/state-cli.mjs`, `.githooks/state-texts.mjs`, `.githooks/worktree.mjs`, messages fr et en ; skill `start-a-workstream`.
- **Cadrage élargi** : `packages/drwil/test/kit.test.mjs` et `outils/banc.test.mjs` ajoutés au scope sur décision humaine (tests QUA-108, QUA-142, QUA-147 adaptés) ; la ligne de `packages/drwil/test/kit.test.mjs` avait été perdue au lot 2 et a été rétablie par un commit séparé.
- **Limites connues** : à chaque invite en CLOSING, la fusion est vérifiée, donc un appel `gh` (20 s au plus) quand git ne la voit pas ; sous Copilot CLI une file de plusieurs fiches ne se coche plus d'un sondage (une fiche par sondage) ; cause de l'échec du champ à choix multiple non établie.
- **Preuve de clôture** : `docs/preuves/retour-scoping-branche-sondage.md`.
- **Clôturé par** : la branche `workstream/retour-scoping-branche-sondage`.

## 2026-10-29 — La réouverture dit ce qu'elle a annulé, et son cycle complet se joue aussi sous Windows

- **Décisions clés** : contrats neufs QUA-181 et QUA-182 ; une réouverture qui échoue après avoir annulé la fusion automatique ne la reprogramme jamais seule (au risque de fusionner le code fautif) : le refus le dit, l'état garde en CLOSING la marque `merge_cancelled` (numéro de la PR), redite par le contexte et le rappel jusqu'à une réouverture réussie ou au retour en SCOPING (option retenue par le demandeur le 2026-10-29) ; le cycle complet de QUA-118 n'est plus sauté sous Windows : son `gh` simulé y est un `gh.cmd`, un module préchargé (`NODE_OPTIONS`) donne le shell aux appels `gh` des hooks, sans rien changer aux hooks ni à Linux. Rien ajouté pour CodeQL (`reopen` suffit) ; l'essai sur une vraie PR reste une note.
- **Hooks modifiés** : `.githooks/state-reopen.mjs`, `.githooks/state-validate.mjs`, `.githooks/state-transitions.mjs`, `.githooks/state-texts.mjs`, `.githooks/state-context-texts.mjs`, messages fr et en (gabarit et copies) ; `.githooks/state-cli.mjs` inchangé. Aucun contrat existant modifié.
- **Cadrage élargi** : les messages fr et en et les hooks de réouverture, de validation, de contexte et de transitions de l'état ajoutés au scope, et les hooks déclarés « validés par le demandeur », sur décision humaine du 2026-10-29.
- **Limites connues** : la marque ne tombe pas quand l'humain reprogramme la fusion sans rouvrir ; la voie Windows du test (`gh.cmd`, module préchargé) est écrite mais n'a été exécutée que sous Linux, elle attend un poste ou une CI Windows.
- **Preuve de clôture** : `docs/preuves/reouverture-dite-et-eprouvee.md`.
- **Clôturé par** : la branche `workstream/reouverture-dite-et-eprouvee`.

## 2026-10-29 — Une attestation tombe quand ce qu'elle juge change, pas quand la forme d'un contrôle change

- **Décisions clés** : contrats neufs QUA-183 à QUA-186 ; l'empreinte d'une attestation passe en version 4 : elle porte sur la commande, les tests visés et les `paths` des contrôles cités, sans les champs d'exécution (`build`, `needsBuild`, `parallel`, `reuse`) ; les versions 1, 2 et 3 restent lues. Chaque contrat attesté déclare `**Couvre**` (tableau validé par le demandeur le 2026-10-26), SEC-001 déclare « aucun » avec sa raison, compté comme déclaré par `drwil doctor`. QUA-032 et QUA-082 passent à la version 4, QUA-013 précisé sans être affaibli. Une seule séance de réattestation humaine (13 contrats, QUA-186 en dernier) ; les 6 attestations encore valables (QUA-041, QUA-060, QUA-063, QUA-069, QUA-092, QUA-122) restent dans leur version, lue, jusqu'à leur prochain renouvellement.
- **Cadrage élargi** : `packages/drwil/src/coverage.ts`, `packages/drwil/src/doctor-texts.ts`, `packages/drwil/src/fingerprint.ts` et `packages/drwil/test/cycle.test.mjs` (assertions de version) ajoutés au scope en commits séparés ; `**Couvre**` déclaré aussi pour QUA-175, hors du tableau de la fiche, trouvé en route ; les deux écarts gardés par décision du demandeur le 2026-10-29.
- **Limites connues** : aucune nouvelle ; chantier mené par Copilot CLI jusqu'au lot 2, puis clos par Claude Code après la séance d'attestation.
- **Preuve de clôture** : `docs/preuves/attestations-sur-l-effet-et-couvre.md`.
- **Clôturé par** : la branche `workstream/attestations-sur-l-effet-et-couvre`.

## 2026-10-29 — En fin de cadrage, un sondage demande quoi faire de la PR

- **Décisions clés** : contrats neufs QUA-187 à QUA-189 ; skill `scope-a-workstream` (`/drwil-scope`, au menu `/drwil`) : à la fin d'un cadrage poussé, sondage `drwil-scope` à trois réponses (« Automatic merge », « Manual merge », « Continue scoping »), sans réponse par défaut ni recommandée, lu par le hook de sondage sous Claude Code et Copilot CLI ; « Automatic merge » écrit `scoping_merge: { branch }` dans l'état (SCOPING seulement, refusé sur la branche principale), seule autorisation de `.githooks/merge-auto.mjs` en SCOPING, et pour la PR de cette branche seulement ; `queue_merge` écarté (il déclencherait la fusion du chantier suivant de la file). QUA-163 modifié en conséquence. Recette `docs/recipes/working-with-branches.md` (dépôt et gabarit), README du paquet, carte et changelog à jour.
- **Hooks modifiés** : `.githooks/merge-auto.mjs`, `.githooks/state.mjs`, `.githooks/state-texts.mjs`, `.githooks/state-validate.mjs`, `.githooks/state-messages-fr.mjs`, `.githooks/state-messages-en.mjs` (gabarit et copies) ; hook de sondage `.claude/hooks/start-poll.mjs`.
- **Cadrage élargi** : validation et messages de l'état, menu `/drwil`, copies installées, puis recette du gabarit et README du paquet, sur décisions du demandeur du 2026-10-29. Attestations de QUA-048, QUA-067 et QUA-175 refaites par l'humain (`.githooks/state.mjs` modifié, qu'elles couvrent).
- **Limites connues** : une autorisation `scoping_merge` reste dans l'état après la fusion de sa PR, jusqu'à la sortie de SCOPING ou une autre réponse, sans effet (`.githooks/merge-auto.mjs` refuse une PR fermée ou d'une autre branche) ; la recette du gabarit n'a pas la puce « This folder » de la copie du dépôt, écart préexistant noté dans `docs/intentions/notes.md`.
- **Preuve de clôture** : `docs/preuves/fin-de-cadrage-sondage.md`.
- **Clôturé par** : la branche `workstream/fin-de-cadrage-sondage`.

## 2026-10-29 — Le test unitaire prouve que la procédure de fusion automatique attend la fusion avant SCOPING

- **Décisions clés** : aucun contrat neuf ; QUA-138 (avec la fusion automatique, le retour en SCOPING attend la fusion de la PR) complété, règle inchangée : test unitaire « QUA-138 : … » dans `.githooks/state.test.mjs` qui vérifie, en français et en anglais, chaque étape après la précédente (programmation, vérification, suivi par `node .githooks/pr-watch.mjs`, relance tant que « verte » sans « fusionnée », 30 minutes au plus, retour en SCOPING seulement la PR fusionnée, CI rouge : CLOSING et `reopen`, délai dépassé ou échec : CLOSING signalé) et qu'aucun SCOPING n'est cité avant le suivi ; sa sensibilité prouvée par une régression locale non commitée (SCOPING dès la programmation), qui le fait échouer dans les deux langues. Le contrôle `tests-qua-138` exécute ce test et celui du cycle installé (`packages/drwil/test/cycle.test.mjs`) ; « Preuve » et « Tests » du contrat à jour. Ancien test « fusion autorisée… » gardé (calcul de la PR, BEHIND, autorisation humaine).
- **Hooks modifiés** : `.githooks/state.test.mjs` seul, déclaré dans la fiche sur décision du demandeur du 2026-10-25 ; aucun module de production touché.
- **Limites connues** : « Périmètre » et « Source de vérité » de QUA-138 nomment `.githooks/state-texts.mjs`, alors que le texte `autoMerge` vit dans `.githooks/state-context-texts.mjs` (importé par le premier) : écart de doc préexistant, non corrigé (règle déclarée inchangée), signalé dans docs/intentions/test-unitaire-fusion-automatique.md (retirée le 2026-11-05, réalisée).
- **Preuve de clôture** : `docs/preuves/test-unitaire-fusion-automatique.md`.
- **Clôturé par** : la branche `workstream/test-unitaire-fusion-automatique`.

## 2026-10-30 — `docs/ia-first.md` devient un sommaire, ses règles vivent en sections courtes autonomes

- **Décisions clés** : plafond des documents lus à la demande abaissé de 800 à 400 lignes (QUA-157 modifié, `kitSizeLegacy` retiré : plus aucun fichier du kit au-dessus de son plafond) ; `docs/ia-first.md` (916 lignes) découpé en un sommaire de 36 lignes (numérotation gardée, un chemin par section) et 14 fichiers dans `docs/ia-first/` (une section par fichier, une sous-section de la section 7 par fichier ; le plus long, la section 8, 187 lignes), texte conservé mot pour mot, une ligne d'en-tête renvoyant au sommaire ; les renvois les plus lus (`AGENTS.md`, skill `drwil`, `model-brief.md`, `pending.md`, `routine-maintenance.md`, gabarit et copie) pointent vers le fichier exact, les autres passent par le sommaire ; `KIT_PROSE` livre le dossier, prouvé par un test ; QUA-190 créé (le sommaire est court, chaque section se lit seule, chaque renvoi y mène), puis étendu par deux tests durables : le sommaire ne garde que l'introduction et la table des sections, aucun paragraphe d'au moins 40 caractères n'apparaît dans deux fichiers (chacun prouvé par mutation). Pas d'option `--section` dans `.githooks/glossary.mjs` (lecture directe du fichier).
- **Décisions de l'humain en cours de route** : périmètre élargi au lot 2 (tests qui lisent `docs/ia-first.md`, `KIT_PROSE`, renvois les plus lus : décision 4 révisée, 2026-10-29) ; le critère « aucun contenu perdu », d'abord une revue humaine (contrat créé), a été remplacé par une comparaison automatique, puis par un invariant durable en test (QUA-190) ; le contrat de revue humaine a été supprimé. Attestations de QUA-064, QUA-066 (`packages/drwil/src/config.ts`) et QUA-150 (`outils/banc-agents.test.mjs`) refaites par l'humain.
- **Preuve de conservation du texte** (jour de la découpe, script hors dépôt comparant `git show master:docs/ia-first.md` au sommaire suivi des sections, lignes non vides, sans le niveau des titres, le préfixe « 7. » ni l'en-tête de renvoi) : gabarit, 828 lignes de part et d'autre, 828 identiques, 0 perdue ; copie du dépôt, 828 lignes, 827 identiques, 0 perdue, une ligne modifiée (la date « State as of » de l'introduction, mise à jour voulue).
- **Fichiers modifiés** : `docs/ia-first.md` et `docs/ia-first/*.md` (gabarit et copie), `.githooks/check-kit-size.mjs` et son test, `.drwil/ia-first.json`, `outils/miroirs.json`, `docs/contracts.md`, `docs/architecture.md`, `docs/projects/kit-mechanics.md`, `packages/drwil/CHANGELOG.md`, `packages/drwil/src/config.ts`, tests du paquet et du banc, renvois des documents cités.
- **Limites connues** (notées dans `docs/intentions/notes.md`) : le commentaire de `.githooks/scope-gate.mjs` cite une section « Scope gate » qui s'appelle « Scope barrier », et le test des renvois ne vérifie les titres cités que dans les fichiers de documentation ; des renvois internes (« see below », « section 8 of this document ») ne mènent plus à leur cible quand une section est lue seule ; le champ Couvre de QUA-063 vise encore `docs/ia-first.md` ; un critère [humain] vérifiable par une machine devrait être repéré au cadrage ; les docs produites par l'agent n'ont aucun plafond de taille.
- **Preuve de clôture** : `docs/preuves/ia-first-en-sections-courtes.md`.
- **Clôturé par** : la branche `workstream/ia-first-en-sections-courtes`.

## 2026-10-30 — Des renvois justes après la découpe de `docs/ia-first.md`, et une recette livrée à jour

- **Décisions clés** : aucun contrat neuf. QUA-190 (chaque section de `docs/ia-first/` se lit seule, chaque renvoi y mène) étendu par deux tests du paquet dans `packages/drwil/test/kit.test.mjs`, constatés rouges avant les corrections : chaque titre cité dans un commentaire d'un hook livré mène à un titre de section, et aucun renvoi relatif d'une section (« this document », titre cité avec « below » ou « above ») ne sort de son fichier. QUA-179 (lancer en « This folder » crée `workstream/<fiche>`) étendu à la recette livrée `docs/recipes/working-with-branches.md`, qui reçoit la puce « This folder » de la copie du dépôt, prouvée par un test du paquet ; `tests-qua-179` rejoue aussi ce test (`.drwil/ia-first.json`). QUA-063 (la matrice de compatibilité dit ce qui est tenu, outil par outil) et QUA-068 (le lancement sous Gemini est dit dans la matrice) visent `docs/ia-first/6-limits-and-tool-compatibility.md`, règle inchangée. Renvois corrigés dans le gabarit puis installés : en-tête de `.githooks/scope-gate.mjs` (« Scope barrier »), `docs/ia-first/1-single-entry-point.md` et `docs/ia-first/7-governance-state.md` vers le fichier exact ; changelog à jour.
- **Hooks modifiés** : `.githooks/scope-gate.mjs` (gabarit et copie), une ligne de commentaire, sans changement de comportement.
- **Décisions de l'humain en cours de route** : lots 1 et 2 en un seul commit (le pre-commit refuse un commit rouge) ; périmètre élargi à `.drwil/ia-first.json` ; QUA-068 inclus, même correction que QUA-063. Attestation de QUA-063 refaite par l'humain, son champ **Couvre** ayant changé.
- **Limites connues** : QUA-069 (Copilot CLI enchaîne deux chantiers d'un seul sondage) et d'autres contrats du registre visent encore le sommaire `docs/ia-first.md` au lieu du fichier de section — docs/intentions/registre-vise-les-sections-d-ia-first.md (retirée le 2026-11-05, réalisée) ; le contrôle `miroirs-gabarit` accepte toute différence d'un fichier déclaré, déjà dans docs/intentions/miroirs-ecart-declare-trop-large.md.
- **Preuve de clôture** : `docs/preuves/renvois-apres-decoupe.md`.
- **Clôturé par** : la branche `workstream/renvois-apres-decoupe`.

## 2026-10-30 — Couverture de test : tout le code livré mesuré

- **Décisions clés** : aucun contrat neuf, QUA-004 (seuil de couverture de test) étendu. La mesure du paquet compte tout fichier de `packages/drwil/src/` compilé et de `packages/drwil/bin/` (`--all`), seuils relevés aux chiffres mesurés : 98 % lignes, 90 % branches, 98 % fonctions (mesuré : 98,05 / 90,03 / 98,29). Les hooks Claude du gabarit et le module front entrent dans une mesure à eux (`npm run test:claude:coverage`, contrôle `couverture-claude`) à leur niveau réel : 97 % lignes et instructions, 88 % branches, 93 % fonctions (mesuré : 97,54 / 88,46 / 93,58). Tests ajoutés : `packages/drwil/test/claude-hooks.test.mjs` et `packages/drwil/test/front-quality.test.mjs`, sans toucher au code des hooks. Les hooks du gabarit restent exclus de la mesure du paquet, leurs copies étant mesurées à 100 % par le dépôt.
- **Hooks modifiés** : aucun.
- **Limites connues** : le 100 % du paquet reste dans docs/intentions/couverture-paquet-100.md ; les hooks Claude et le module front ne sont pas à 100 % (cliquet au niveau réel) ; les tests des hooks Claude sont dans `packages/drwil/test/` (non dans `.claude/hooks/`) pour mesurer le fichier livré.
- **Preuve de clôture** : `docs/preuves/adopter-seuil-couverture.md`.
- **Clôturé par** : la branche `workstream/adopter-seuil-couverture`.

## 2026-10-30 — Le code modifié arrive couvert à 100 %

- **Décisions clés** : quatre contrats neufs, QUA-191 (lignes ajoutées ou modifiées d'une branche et branches qu'elles ouvrent couvertes à 100 % d'après le lcov du projet), QUA-192 (exclusion admise seulement avec sa justification), QUA-193 (sans rapport lcov, contrôle non exécuté, jamais passé) et QUA-194 (ce dépôt applique le contrôle à ses branches, en plus du cliquet de QUA-004). Le contrôle livré `.githooks/check-diff-coverage.mjs` croise `git diff <base>...HEAD` et le lcov ; le projet déclare `diffCoverage` dans `.drwil/ia-first.json` (rapport, commande qui le produit, base, fichiers inclus, exclusions). Entrée `catalogue:QUA-010` au catalogue.
- **Hooks modifiés** : `.githooks/check-diff-coverage.mjs` (gabarit et copie), nouveau.
- **Limites connues** : ce dépôt ne mesure par le contrôle que ses hooks `.githooks/*.mjs` ; le paquet `packages/drwil` (rapport sur `dist/`, diff sur les sources TypeScript) n'y entre pas — docs/intentions/couverture-paquet-100.md. Le contrôle tourne aussi au commit quand `.githooks/**` est indexé (le moteur ne diffère que hors des `paths`), pas seulement au push.
- **Preuve de clôture** : `docs/preuves/couverture-du-code-modifie.md`.
- **Clôturé par** : la branche `workstream/couverture-du-code-modifie`.

## 2026-10-30 — L'e2e et l'attestation disent précisément ce qu'ils prouvent

- **Décisions clés** : trois contrats neufs, QUA-195 (le catalogue définit l'e2e une seule fois, par forme de projet : bibliothèque, outil en ligne de commande, service, application web ; ni exception ni dérogation), QUA-196 (la recette d'adoption renvoie à cette définition sans la recopier) et QUA-197 (la section 5 de `docs/ia-first/` distingue l'identité, l'approbation et la preuve d'exécution, et dit ce que `drwil attest` garantit ou non : l'identité vient de la configuration git, déclarative). Aucun contrat existant modifié ; `catalogue:QUA-020` garde son critère.
- **Hooks modifiés** : aucun.
- **Limites connues** : l'identité forte en option (commits signés, revue GitHub authentifiée) n'est pas faite, seule la documentation des niveaux l'est — elle reste dans `docs/intentions/garanties-la-suite.md` (partie « ex-e2e-et-attestation-precises »).
- **Preuve de clôture** : `docs/preuves/e2e-et-attestation-precises.md`.
- **Clôturé par** : la branche `workstream/e2e-et-attestation-precises`.

## 2026-10-30 — Le registre vise le fichier de section

- **Décisions clés** : aucun contrat neuf. QUA-190 (chaque section de `docs/ia-first/` se lit seule, chaque renvoi y mène) étendu au registre du dépôt et à l'intention sur la compatibilité des outils : un test du paquet refuse « `docs/ia-first.md` (section N) », la matrice et le réglage visés par le sommaire, et exige que chaque fichier de section cité existe. Les renvois de `docs/contracts.md` (QUA-015, QUA-016, QUA-061, QUA-069, QUA-099, QUA-100, QUA-129, QUA-130, QUA-132, QUA-144, QUA-153) visent désormais le fichier exact ; ni règle, ni preuve, ni **Couvre** n'ont changé, l'attestation de QUA-069 tient.
- **Hooks modifiés** : aucun.
- **Décisions de l'humain en cours de route** : réécrire tous les contrats concernés, pas seulement QUA-069, et étendre le test plutôt qu'une réécriture unique (au cadrage). Risque relevé de MEDIUM à HIGH par le contrôle, le périmètre élargi au suivi touchant `.drwil/usage.jsonl`.
- **Limites connues** : restent au sommaire les renvois qui visent le sommaire lui-même (règle de validité d'une attestation, QUA-190 et sa preuve, citation d'origine de QUA-063).
- **Preuve de clôture** : `docs/preuves/registre-vise-les-sections-d-ia-first.md`.
- **Clôturé par** : la branche `workstream/registre-vise-les-sections-d-ia-first`.

## 2026-10-30 — La durée de la CI et le cache lu par requête suivis comme des indicateurs

- **Décisions clés** : un contrat neuf, QUA-198 (le tableau de bord montre la tendance de la durée de la CI et du cache lu par requête, avec un seuil d'alerte non bloquant). Le tableau de bord lit les lignes « Durée de CI (job checks) … hooks inchangés » du journal et le cache lu par requête de `.drwil/usage.jsonl`, montre les cinq derniers relevés et leur moyenne, et affiche en alerte une moyenne au-dessus du seuil (3m55 pour la CI, 212 500 pour le cache lu, soit 25 % au-dessus de la référence d'environ 170 k) ; jamais de refus. Indicateur, pas contrat attesté (décision du 2026-10-25). Seuils à réévaluer au fil des relevés. QUA-122 reste une preuve historique.
- **Hooks modifiés** : `.githooks/dashboard.mjs` et `.githooks/dashboard-read.mjs` (gabarit et copie), validé par le demandeur le 2026-10-30.
- **Décisions de l'humain en cours de route** : puce « Contrats modifiés » validée pour les deux fichiers du tableau de bord ; relevé de la durée de CI à hooks inchangés reporté au prochain chantier ordinaire clos ; « comparables » non tranché, l'agent propose deux paires sans choisir.
- **Durée de CI (job checks)** : non mesurée — la CI de la PR n'a pas encore passé à l'écriture de cette entrée.
- **Relevé du cache lu par requête** : en attente du choix des paires comparables. Références du `usage.jsonl`, proposées sans trancher : paire A (80 à 115 requêtes) `premier-commit-avant-adoption` 145 k et `barriere-commit-de-fusion` 105 k (2026-10-23) contre `adopter-seuil-couverture` 141 k et `couverture-du-code-modifie` 106 k (2026-10-30) ; paire B (50 à 60 requêtes) `verify-reprise-par-controle` 105 k et `stab-squash` 92 k contre `e2e-et-attestation-precises` 74 k et `registre-vise-les-sections-d-ia-first` 70 k.
- **Limites connues** : les deux relevés (durée de CI à hooks inchangés, cache lu sur paires comparables) restent à faire, dans docs/intentions/suivi-ci-et-contexte.md ; le texte de la section « Tendances » est dans `.githooks/dashboard.mjs` et non dans `.githooks/dashboard-texts.mjs`, hors du périmètre de la fiche.
- **Preuve de clôture** : `docs/preuves/releves-de-ci-et-de-contexte.md`.
- **Clôturé par** : la branche `workstream/releves-de-ci-et-de-contexte`.

## 2026-10-30 — La release se règle en solo ou en équipe, un patch se publie directement

- **Décisions clés** : trois contrats neufs, QUA-199 (le réglage `release.mode`, `solo` ou `team`, `solo` par défaut, une autre valeur refusée), QUA-200 (en `solo`, un patch se publie directement, sans candidate ni verdict ; en `team`, la création directe est refusée et renvoie à `--candidate`) et QUA-201 (le réglage est conservé à la réécriture de la configuration et à la migration). En `solo`, la note « sans verdict » est le corps de la release GitHub, sans branche ni PR, montrée par `--dry-run` ; en `team`, elle arrive par la PR à la promotion. La fiche des mécaniques livrée et le README du module citent `.githooks/recette-note.mjs`, le contournement du test du kit est retiré.
- **Contrats modifiés** : QUA-079 (la note de recette de chaque version : en `solo` elle va dans le corps de la release), QUA-080 ajusté (le tag et la release ne dépendent jamais de l'écriture de la note), QUA-048 (une clôture en un geste : le texte renvoie à QUA-058, la reconnaissance du squash, `git branch -D`) ; tous validés par le demandeur au cadrage, le 2026-10-30.
- **Hooks modifiés** : `.githooks/create-release.mjs`, `.githooks/create-release-texts.mjs`, `.githooks/recette-note.mjs`, `.githooks/recette-note-texts.mjs` (gabarit et copie), cadrés dans la fiche.
- **Limites connues** : `docs/recettes/README.md` dit encore que la note « sans verdict » arrive par la PR, dans docs/intentions/recettes-readme-note-sans-verdict.md ; les copies `.githooks/` du module de release ne sont pas déclarées dans `scopeMirrors`, dans docs/intentions/copies-create-release-dans-scope-mirrors.md.
- **Preuve de clôture** : `docs/preuves/release-allegee.md`.
- **Clôturé par** : la branche `workstream/release-allegee`.

## 2026-10-31 — L'installation d'un dépôt neuf ne bloque plus et ne choisit plus à la place de l'humain

- **Décisions clés** : deux contrats neufs, QUA-202 (`drwil guarantees --protect` autorise aussi l'auto-merge du dépôt GitHub, `drwil doctor` dit s'il l'est) et QUA-203 (`drwil init` demande les outils IA à l'humain, refuse de les choisir sans terminal et nomme alors `--tools`).
- **Contrats modifiés** : QUA-017 (pas de travail direct sur la branche principale) : le tout premier envoi vers un distant sans aucune branche est accepté une seule fois ; le commit local reste refusé et l'exception n'est pas configurable.
- **Hooks modifiés** : `.githooks/pre-push`, `.githooks/engine-branch.mjs`, `.githooks/engine-texts.mjs`, `.githooks/engine.test.mjs` (gabarit et copie), validé par le demandeur le 2026-10-31.
- **Décisions de l'humain en cours de route** : périmètre élargi à `outils/tester-tarball.mjs` (le contrôle du tarball lance `init` sans terminal et doit passer `--tools`).
- **Limites connues** : la saisie interactive réelle des outils (`askTerminal` sur un vrai terminal) n'est testée que par des flux simulés.
- **Preuve de clôture** : docs/preuves/installation-depot-neuf.md.
- **Clôturé par** : la branche `workstream/installation-depot-neuf`.

## 2026-10-31 — L'adoption d'un projet sans code existant ne demande plus d'autorisation à chaque commande et commence par un kit commité

- **Décisions clés** : quatre contrats neufs, QUA-204 (le gabarit Claude Code autorise sans demande les lectures `gh` et les outils `.githooks` en lecture, et garde la demande sur `git push`, `merge` et `rebase`), QUA-205 (le sondage de lancement porte toujours la question `drwil-worktree`, `state.mjs start` la pose aussi), QUA-206 (`drwil init` commite le kit sur la branche d'installation qu'il crée, avant d'activer les hooks, seulement sur un dépôt neuf) et QUA-207 (la recette d'adoption et `INSTALL.md` le disent). Question tranchée : le commit initial n'est fait que sur le dépôt que `init` vient de créer ; sans identité git, `init` le dit et le commit reste à la main.
- **Hooks modifiés** : `.githooks/state-cli.mjs`, `.githooks/state-messages-fr.mjs`, `.githooks/state-messages-en.mjs`, `.githooks/state.test.mjs` (gabarit et copie), validé par le demandeur le 2026-10-31.
- **Limites connues** : attester depuis le chat et ajouter ou adopter un contrat par commande restent à cadrer, dans docs/intentions/installation-fluide.md.
- **Preuve de clôture** : docs/preuves/adoption-fluide-projet-neuf.md.
- **Clôturé par** : la branche `workstream/adoption-fluide-projet-neuf`.

## 2026-11-01 — Un contrôle lent se réserve à verify et à la CI au lieu d'être rejoué à chaque commit

- **Décisions clés** : quatre contrats neufs, QUA-208 (le réglage `runAt` d'un contrôle le réserve à `verify` et à la CI ; au commit il est reporté et dit « non exécuté », jamais « passé »), QUA-209 (le jeu complet tourne en `verify` et en CI, un contrôle reporté n'est jamais compté comme passé, QUA-013), QUA-210 (un contrôle sans ce réglage se comporte exactement comme avant) et QUA-211 (l'empreinte de l'arbre et la reprise par contrôle, QUA-141, restent justes pour un contrôle réservé). Mesure du lot 1 : 341 s par passage de `run-checks`, dont 92 % dans quatre contrôles ; c'est ce coût, rejoué à chaque commit, qui motive le mécanisme. Le chantier livre le mécanisme, pas la configuration d'un projet.
- **Contrats modifiés** : aucun contrat existant n'est modifié ; QUA-013, QUA-141 et QUA-152 restent vrais tels quels. Le test de bout en bout de QUA-208 est ajouté à `.githooks/run-checks.test.mjs`, validé par le demandeur le 2026-11-01.
- **Décisions de l'humain en cours de route** : trois élargissements du bloc scope au lot 2, consignés : `.githooks/engine-runat.mjs` et sa copie gabarit (module neuf, pour tenir les fichiers sous le plafond), la copie gabarit de `docs/projects/kit-mechanics.md`, et `docs/architecture.md`. Reprise le 2026-11-02 par une fiche courte : master (garde des tests isolés du pre-push) fusionné dans la branche, quatre conflits résolus en gardant les deux côtés, `packages/drwil/test/kit.test.mjs` ajouté au scope (fusion combinée des deux côtés, donc jugée par la barrière, QUA-111), attestation QUA-150 renouvelée par le demandeur (`.githooks/engine.test.mjs` avait changé).
- **Limites connues** : la variante « e2e au commit seulement si le chantier touche un chemin critique », écartée en section 2 de la fiche, dans docs/intentions/controle-lent-chemin-critique.md.
- **Preuve de clôture** : docs/preuves/controles-lents-verify-ci.md.
- **Clôturé par** : la branche `workstream/controles-lents-verify-ci`.

## 2026-11-02 — Les tests du dépôt ne dépendent plus des variables du pre-push

- **Décisions clés** : un contrat neuf, QUA-212 (aucun test du dépôt ne dépend des variables `DRWIL_PUSH_*` que le pre-push exporte ; le jeu de tests lancé avec elles posées passe comme sans). `packages/drwil/test/kit.test.mjs` les retire de `process.env`, `.githooks/engine.test.mjs` les isole par une garde avant et après chaque test, et un test du moteur relance les tests du moteur et ceux du paquet avec ces variables posées.
- **Hooks modifiés** : `.githooks/engine.test.mjs`, validé par le demandeur le 2026-11-01.
- **Décisions de l'humain en cours de route** : le défaut a été trouvé en poussant la clôture du chantier « contrôles lents » (le test du réglage `runAt` se croyait au push) ; le demandeur a choisi de corriger le contrôle mal calibré plutôt que de contourner le pre-push.
- **Limites connues** : sur la branche principale aucun test n'échouait avec ces variables, les tests concernés (ceux du réglage `runAt`) appartenant au chantier « contrôles lents » non encore fusionné ; la garde les protège à leur arrivée, QUA-212 ne prouve pas une régression passée.
- **Preuve de clôture** : docs/preuves/tests-isoles-du-pre-push.md.
- **Clôturé par** : la branche `workstream/tests-isoles-du-pre-push`.

## 2026-11-02 — L'élargissement du périmètre rendu visible

- **Décisions clés** : l'élargissement du bloc `scope` de la fiche active en BUILD est gardé, mais rendu visible. Deux contrats neufs : QUA-213 (tout commit qui change le bloc `scope` de la fiche active affiche un avertissement avec les chemins ajoutés et retirés, quel que soit le réglage `scopeGate`, jamais bloquant à lui seul) et QUA-214 (le compte rendu de fin de tâche cite les chemins ajoutés au bloc `scope` et la raison ; consigne de conduite, dont la présence est prouvée par un test ; la justesse d'un compte rendu réel reste humaine ; rappelée par l'avertissement). Point tranché au lot 1 : pas de ligne de preuve de clôture, faute de source machine fiable de la raison.
- **Contrats modifiés** : QUA-050, dont le texte « le cadrage de la fiche d'origine ne s'élargit jamais » est aligné sur la barrière (le détour ne sert pas à élargir ; le cadrage ne s'élargit que par un commit de cadrage séparé, rendu visible par QUA-213 et QUA-214), validé par le demandeur le 2026-10-30.
- **Hooks modifiés** : `.githooks/scope-gate.mjs`, `.githooks/scope-gate-merge.mjs` (reçoit `scopeChange`, `reference` et `replaying` pour garder `.githooks/scope-gate.mjs` sous le plafond de lignes), `.githooks/scope-gate-texts.mjs` et `.githooks/scope-gate.test.mjs`, validés par le demandeur le 2026-10-30 ; copies gabarit identiques.
- **Décisions de l'humain en cours de route** : aucune ; le bloc `scope` n'a pas été élargi.
- **Limites connues** : l'avertissement n'est émis qu'au commit, pas au rejeu de la branche (push, CI, `verify`) ; QUA-214 n'est pas contrôlable par un outil.
- **Preuve de clôture** : docs/preuves/perimetre-visible.md.
- **Clôturé par** : la branche `workstream/perimetre-visible`.

## 2026-11-02 — La même gouvernance et le même cycle sous plusieurs outils (parité, lots 2 et 3)

- **Décisions clés** : la file de chantiers se construit sans choix multiple, par des sondages `drwil-file` à choix unique enchaînés (une fiche ajoutée par réponse, puis « Terminer la file »), lus par le hook ; l'état `queue_draft` n'existe qu'en SCOPING et l'agent n'a aucune commande pour l'alimenter. Sans sous-agent exploitable, le rappel d'état dit de proposer à l'humain une nouvelle conversation entre deux chantiers. La matrice de compatibilité (QUA-063) porte un tableau « Workstream cycle parity », toutes cases « not tested ». Codex, essayé avec un modèle local léger, reste « not tested » ; `--tools codex` installe un fichier de hooks dans le dossier `.codex` (état au démarrage, rappel à chaque message), soumis à l'approbation humaine par `/hooks`, sans blocage d'écriture.
- **Contrats modifiés** : QUA-037 (la file ne vient plus d'un seul sondage à choix multiple), QUA-063 (tableau de parité du cycle).
- **Hooks modifiés** : `.githooks/state.mjs`, `.githooks/state-validate.mjs`, `.githooks/state-transitions.mjs`, `.githooks/state-texts.mjs`, `.githooks/state-context-texts.mjs`, `.githooks/state-messages-fr.mjs`, `.githooks/state-messages-en.mjs`, `.githooks/state.test.mjs`, validés par le demandeur le 2026-11-02.
- **Décisions de l'humain en cours de route** : option B pour la file (sondages enchaînés, plutôt qu'une commande en terminal) ; Codex « not tested » faute de modèle capable ; critères rattachés à QUA-037 et QUA-063 sans contrat neuf.
- **Limites connues** : lot 1 [humain] non fait (les sondes qui dateront les cases du tableau de parité) ; enchaînement `drwil-file` non essayé en vrai sous Copilot CLI ; sous-agents de Copilot CLI et de Gemini CLI non éprouvés ; le banc ne mesure ni sondage, ni file, ni sous-agent ; pas de worktree ni de file parallèle en sondages enchaînés — toutes reprises dans docs/intentions/parite-des-outils-suites.md.
- **Preuve de clôture** : docs/preuves/parite-des-outils.md.
- **Clôturé par** : la branche `workstream/parite-des-outils`.

## 2026-11-02 — Hooks indépendants du PATH du shell

- **Décisions clés** : message lisible seulement quand `node` manque (QUA-215), sans chemin absolu ni repli automatique ; sans `node`, les gardes `PreToolUse` de Claude Code refusent toujours (code 2), ses hooks informatifs avertissent (code 1), ceux de Copilot ne bloquent jamais (QUA-216) ; Gemini hors Windows passe par le lanceur `.gemini/hooks/drwil-node.sh`, sous Windows sa commande reste `node` seul ; les tests du moteur ne supposent plus un `node` système (QUA-217) ; `INSTALL.md` décrit le prérequis et le piège fnm (QUA-218, contrat `Manuel`).
- **Contrats modifiés** : aucun ; QUA-044 et QUA-065 restent vrais.
- **Hooks modifiés** : `.githooks/engine.test.mjs`, validé par le demandeur le 2026-11-02 (tests QUA-208 à 210 corrigés, test QUA-217 ajouté).
- **Décisions de l'humain en cours de route** : option 3 pour Gemini (lanceur `sh` hors Windows, aucun repli sous Windows) ; périmètre élargi par commits « Périmètre : … » (lanceur de Gemini et ses copies du dépôt).
- **Limites connues** : Gemini sous Windows sans message de repli ; formes PowerShell non jouées en CI ; les tests qui lancent les commandes `sh` sont sautés sous Windows ; réglage de Gemini versionné, une équipe mixte garde la forme du système qui a lancé `init` ; 14 tests de `.githooks/run-checks.test.mjs` échouent sans `gitleaks` dans le PATH (intention docs/intentions/tests-de-run-checks-sans-gitleaks.md) ; QUA-217 prouve le fichier du moteur seul. Intentions : docs/intentions/gemini-sous-windows-repli-node.md, docs/intentions/formes-powershell-des-hooks-non-jouees-en-ci.md.
- **Preuve de clôture** : docs/preuves/hooks-sans-dependance-au-shell.md.
- **Clôturé par** : la branche `workstream/hooks-sans-dependance-au-shell`.

## 2026-11-03 — Détour de docs/projects/attente-commandes-longues.md : le test de rappel de péremption des audits a une date figée

- **Défaut** : le test « rappel de péremption des audits (> 30 jours) » (`packages/drwil/test/kit.test.mjs`) écrivait un rapport « récent » daté du 2026-10-04 : le 2026-11-03, il avait plus de 30 jours et le test échouait, donc la suite du paquet et `run-checks`.
- **Cause** : une date figée en dur dans le jeu d'essai, que le temps périme seul.
- **Correction** : la date du rapport récent suit l'horloge (la veille). Vu échouer avant la correction ; sans effet sur le comportement livré.
- **Clôturé par** : la branche `detour/test-peremption-audit`.

## 2026-11-03 — Attente outillée des commandes longues

- **Décisions clés** : un seul script, `.githooks/wait-command.mjs <commande>` (attente de 100 s par défaut, sous les 120 s d'un appel d'outil, `--wait`, `--status`) ; la commande tourne détachée, son verdict est son code de sortie seul dans un fichier d'évidences locales, sa sortie reste dans un journal local dont le chemin est dit ; l'échéance ne tue rien, un second lancement rejoint l'exécution en cours, un verdict livré est consommé (QUA-219, QUA-220) ; le sous-agent `drwil-checks` impose le script et `run_in_background` et interdit la boucle `pgrep` (QUA-221).
- **Contrats** : QUA-219, QUA-220, QUA-221.
- **Cause d'un défaut trouvé en route** : un verdict lu pendant son écriture passait pour une exécution interrompue ; il est écrit puis renommé en place.
- **Limites connues** : le test de QUA-221 juge le texte de la consigne, pas que le modèle la suive ; seul Claude Code est outillé (les autres outils suivent le contrat de compatibilité) ; sous Windows la commande passe par le shell par défaut, non éprouvée en CI. Reprises dans l'intention docs/intentions/attente-commandes-longues-suites.md.
- **Hooks modifiés** : aucun hook existant ; `.githooks/wait-command.mjs` ajouté (livré). Périmètre élargi d'un chemin par un commit « Cadrage » séparé : le gabarit de `kit-mechanics.md`, que les projets installés lisent pour admettre un fichier de code.
- **Détour** : le test « rappel de péremption des audits » avait une date figée au 2026-10-04, périmée depuis 30 jours (branche `detour/test-peremption-audit`, PR #346 fusionnée).
- **Preuve de clôture** : docs/preuves/attente-commandes-longues.md.
- **Clôturé par** : la branche `workstream/attente-commandes-longues`.

## 2026-11-03 — Outiller tous les outils, à chaque consigne ou mécanisme du kit

- **Décisions clés** : une information, une seule source de texte (`docs/ia-first/8-conduct-rules.md`), plusieurs portes pour la lire : une ligne dans `AGENTS.md` (gabarit et dépôt) et la même consigne, en une ligne, dans les fichiers d'entrée natifs de Copilot CLI et de Cursor, qui ne faisaient que renvoyer. Une liste déclarée « mécanisme → marqueurs » est relue par `outils/parite-des-outils.test.mjs` ; un mécanisme nouveau s'y inscrit dans le chantier qui le crée. La matrice de compatibilité gagne la section « Instructions reach every tool » et déclare l'écart (pas de fichier de sous-agent propre au kit hors Claude Code) ; l'obéissance de chaque outil reste « not tested » (QUA-060).
- **Contrats** : QUA-222, QUA-223.
- **Limites connues** : le test juge le texte des consignes, pas que le modèle de chaque outil les suive ; la liste ne repère que les mécanismes qu'on y inscrit.
- **Hooks modifiés** : aucun.
- **Preuve de clôture** : docs/preuves/outiller-tous-les-outils.md.
- **Clôturé par** : la branche `workstream/outiller-tous-les-outils`.

## 2026-11-03 — Clôture d'un chantier sur un projet neuf

- **Décisions clés** : couverture et e2e « pas encore applicables » uniquement sans code dans la couche, puis bloquants dès le premier fichier source (QUA-224, QUA-225). L'origine neuf/existant est mémorisée à l'installation et le juge des garanties est partagé avec `verify` (QUA-226, QUA-227). La clôture ajoute le renvoi de preuve au journal et retire l'élément d'index ; seule la preuve future du chantier actif est tolérée avant sa création (QUA-228, QUA-229). Les renvois dont la correction dépasse le scope commité sont signalés en BUILD, avec extension proposée, jamais appliquée silencieusement (QUA-230).
- **Contrats modifiés** : QUA-174 (la classification humaine ne change pas le sens accepté ; une marque citée en code reste littérale). Contrats ajoutés : QUA-224 à QUA-230.
- **Hooks modifiés** : `.githooks/close.mjs`, `.githooks/close-checks.mjs`, `.githooks/close-texts.mjs`, `.githooks/closure-proof.mjs`, `.githooks/check-docs.mjs`, `.githooks/state-acceptance.mjs`, `.githooks/state.test.mjs`, `.githooks/briefs-criteria.mjs`, autorisés dans le cadrage et la reprise humaine du 2026-11-03 ; sources livrées éditées dans le gabarit puis installées. Extraction préalable de `.githooks/close-mechanics.mjs` et ajout de `.githooks/close-journal.mjs`.
- **Preuves** : quatre lots IA réalisés et commités, régressions vues échouer avant correction ; correction de classification `3a20b78`, après cadrage seul `62f5f69`. Vérification finale renouvelée sur `4f24b44` après correction Windows : `node .githooks/run-checks.mjs` code 0 (38 avertissements, 83 contrôles repris et 144 rejoués), puis `node packages/drwil/bin/drwil.js verify --agent` et `node packages/drwil/bin/drwil.js verify --evidence --agent` : `Verdict: GOVERNANCE: PASS (exit 0)` pour chacune. 202 PASS, 20 ATTESTED, aucun FAIL, ERROR ou MANUAL ; six critères PASS, évidence sur le commit propre. Les attestations restent celles de l'humain, aucune acceptation écrite par l'agent.
- **Intentions couvertes** : les deux notes du 2026-10-30 sur le classement neuf/existant et le désaccord de verdict entre `guarantees` et `verify` sont résolues par QUA-226 et QUA-227, et retirées de `docs/intentions/notes.md`.
- **Périmètre élargi avant code** : modules de juge, configuration et verdict nécessaires au juge partagé ; modules de mécanique, journal et références de clôture et leurs tests, carte d'architecture et fiche permanente de mécanique ; lecteurs de critères et tests de cycle pour préserver les citations littérales ; `README.md` et `packages/drwil/CHANGELOG.md` pour documenter les changements visibles (cadrage seul `10cf0ec`). Les chemins sources et miroirs sont conservés dans l'historique de la fiche.
- **Limites connues** : hook `.githooks/commit-msg` non exécutable préexistant, conservé dans docs/intentions/commit-msg-non-executable.md ; aucune garde contournée. Consommation Copilot indisponible : aucune mesure de cette branche dans les sources consultées, aucun coût inventé.
- **Correction documentaire liée à la clôture** : le rapport de clôture a révélé douze noms de fichiers historiques sans chemin dans le changelog nouvellement modifié ; les références actuelles sont qualifiées, les exemples historiques et de projet adoptant explicités, sans modifier de contrôle.
- **Défaut révélé par la PR #350** : CI Windows rouge sur le nouveau test QUA-224 (`PASS !== FAIL`) : les apostrophes de la commande d'échec restaient dans l'argument de Node sous Windows, qui évaluait une chaîne au lieu de sortir en échec. Fusion automatique annulée par la réouverture officielle `83f88a6`, puis guillemets doubles portables dans le seul jeu d'essai (`4f24b44`), sans changer l'assertion ni les règles. Test ciblé : `node --test --test-name-pattern="QUA-224 contrôles déjà cités" packages/drwil/test/guarantees.test.mjs`, code 0, un test réussi ; nouvelle preuve et même entrée de journal à la reclôture.
- **Clôturé par** : la branche `workstream/cloture-sur-projet-neuf`.

- **Preuve de clôture** : `docs/preuves/cloture-sur-projet-neuf.md`.

## 2026-11-03 — Signaler un défaut du kit

- **Décisions clés** : `drwil report` imprime un rapport à coller, sans écriture ni appel de forge : versions numériques, contrôles intégrés en échec au dernier instantané et messages publics normalisés. Aucun diagnostic brut, champ libre ou contrôle propre au projet ; l'instantané n'est pas réputé actuel. Recette livrée, README, changelog et carte d'architecture mis à jour.
- **Critères et preuves** : QUA-231 (version et contrôle en échec), QUA-232 (aucune donnée du projet), QUA-233 (aucune écriture externe ni forge), QUA-234 (lisibilité et reproductibilité jugées par l'humain). Six tests ciblés réussis ; couverture du module à 100 % lignes, branches et fonctions. Attestation humaine conservée par `936411c`. Acceptation humaine des critères relue par le helper officiel : empreinte acceptée et actuelle identiques, `sha256:9ccee6085b393b9a`, le 2026-11-03.
- **Vérification finale avant clôture** : sur `087cb41`, `node .githooks/run-checks.mjs` code 0 (6 avertissements, 216 contrôles repris et 15 rejoués), puis `node packages/drwil/bin/drwil.js verify --evidence --agent` : `Verdict: GOVERNANCE: PASS (exit 0)`. Évidence locale renouvelée, validée par le helper officiel.
- **Périmètre élargi avant code** : `packages/drwil/bin/drwil.js`, cadrage seul `77fd9c1`, indispensable pour enregistrer la commande dans le point d'entrée public.
- **Hooks modifiés** : aucun.
- **Limites connues** : messages normalisés et instantané non réputé actuel, choix explicites documentés dans la recette, sans promesse de diagnostic brut. Hook `.githooks/commit-msg` non exécutable préexistant : intention existante docs/intentions/commit-msg-non-executable.md, sans doublon ni contournement. Consommation indisponible pour cette branche dans les journaux et la recherche Copilot : aucun coût inventé.
- **Clôturé par** : la branche `workstream/signaler-un-defaut-du-kit` ; implémentation `97da286`, rattachement des preuves `787710a`, attestation `936411c`, reprise `087cb41`.

- **Preuve de clôture** : `docs/preuves/signaler-un-defaut-du-kit.md`.

## 2026-11-04 — Attester depuis la conversation

- **Décisions clés** : l'attestation humaine se fait par un sondage natif dont seule la réponse de l'outil enregistre l'attestation (Claude Code, Copilot CLI, Gemini CLI, Codex) ; pour Cursor, décision humaine du 2026-11-04 d'un client ACP dédié, `drwil cursor-acp`, sans hook deviné. Un moteur partagé lie session, appel natif ou nonce, question, preuve et heure, relance les contrôles et consomme le sondage une seule fois. `drwil attest` du terminal reste la voie de repli.
- **Critères et preuves** : QUA-235 (cinq outils, refus et réponse de l'agent n'enregistrent rien), QUA-032 (sondage lisible avec critère, essai et fichiers couverts), QUA-081 (liaison au texte et à la preuve), QUA-236 (jugement utile) et QUA-063 (matrice par outil), ces deux derniers attestés par l'humain le 2026-11-04. Tests fictifs locaux uniquement.
- **Périmètre élargi avant code** : le client ACP Cursor (`packages/drwil/src/cursor-acp.ts`, `packages/drwil/src/cursor-acp-session.ts`, `packages/drwil/src/cli-cursor.ts` et `packages/drwil/test/cursor-acp.test.mjs`), cadré seul dans `05d16fa`.
- **Hooks modifiés** : hooks d'attestation de Claude Code, Copilot CLI, Gemini CLI et Codex ; entrée stdin Cursor qui refuse.
- **Limites connues** : aucun essai interactif réel des cinq outils, matrice à « aucun » ; confiance déclarative, pas une identité forte face à un acteur local maître du code ou du PTY ; `.githooks/commit-msg` non exécutable préexistant. Le demandeur éprouvera l'attestation dans ses prochains développements et ouvrira une fiche si besoin : docs/intentions/essais-reels-en-attente.md (partie « ex-attestation-chat-essais-reels »).
- **Intentions couvertes** : le volet « attester depuis le chat » de docs/intentions/installation-fluide.md.
- **Clôturé par** : la branche `workstream/attester-depuis-le-chat`, PR #352.

- **Preuve de clôture** : `docs/preuves/attester-depuis-le-chat.md`.

## 2026-11-05 — Mise à jour du kit sans blocage

- **Décisions clés** : `drwil init` commite lui-même la mise à jour d'un projet équipé, sur la branche `workstream/kit-update`, avec le trailer `Drwil-Kit-Update` et les seuls fichiers du manifeste ; la barrière de périmètre reconnaît ce commit au pre-commit et au rejeu en CI, alors qu'une retouche à la main d'un fichier de mécanique reste refusée en SCOPING. `init` dit en fin de mise à jour ce qu'il a fait, ce qui reste à décider et la commande suivante. Aucun nouvel état ni mode de maintenance. Recettes, README, changelog, INSTALL, architecture et mécanique du kit mis à jour.
- **Critères et preuves** : QUA-237 (mise à jour commitée sur sa branche, sans refus), QUA-238 (reconnue par la barrière en local et en CI, retouche manuelle refusée), QUA-239 (compte rendu de fin de mise à jour) ; QUA-206 modifié, validé par le demandeur le 2026-11-04. Tests de `.githooks/scope-gate.test.mjs` et `packages/drwil/test/kit.test.mjs`. QUA-218 et QUA-236 attestés par l'humain le 2026-11-05 (`8e4acc6`).
- **Vérification finale avant clôture** : `node .githooks/run-checks.mjs` code 0, puis `node packages/drwil/bin/drwil.js verify --agent` : `Verdict: GOVERNANCE: PASS (exit 0)`.
- **Périmètre élargi avant code** : `packages/drwil/src/kit-update.ts` et `packages/drwil/templates/common/base/.githooks/scope-gate-kit.mjs` (`packages/drwil/src/index.ts` était déjà à 193 lignes, plafond de 200), puis `docs/projects/kit-mechanics.md` du gabarit (QUA-214).
- **Hooks modifiés** : `.githooks/scope-gate.mjs`, `.githooks/scope-gate-kit.mjs`, `.githooks/scope-gate-merge.mjs`, `.githooks/scope-gate-texts.mjs` (gabarit et copie du dépôt).
- **Limites connues** : manifeste forgé jugé conforme par la barrière, absence de branche principale ou de HEAD et `--no-git`, branche `workstream/kit-update` déjà présente, fichiers modifiés à la main : `docs/intentions/adoption-et-init.md`. Hook `.githooks/commit-msg` non exécutable préexistant : intention existante docs/intentions/commit-msg-non-executable.md.
- **Clôturé par** : la branche `workstream/mise-a-jour-du-kit-sans-blocage`.

- **Preuve de clôture** : `docs/preuves/mise-a-jour-du-kit-sans-blocage.md`.

## 2026-11-05 — Ajouter ou adopter un contrat par commande

- **Décisions clés** : deux commandes dans `packages/drwil/src/cli-contracts.ts`. `drwil contracts adopt <ID>` déplace le contrat du catalogue vers le registre, sans préfixe, et écrit le contrôle type du catalogue en champs Preuve et Manuel ; une ligne au contrôle vide est refusée. `drwil contracts add [ID] [--title] [--rule]` écrit le squelette d'un contrat propre ; sans ID, il propose le prochain `PRJ-<n>` libre, champs « À compléter ». Un agent peut ajouter et adopter ; modifier ou retirer un contrat reste un geste humain. Recette d'adoption, README, changelog et architecture mis à jour.
- **Critères et preuves** : QUA-240 (adoption), QUA-241 (adoption refusée sans rien écrire), QUA-242 (ajout), QUA-243 (ajout refusé sans rien écrire) ; tests de `packages/drwil/test/cycle.test.mjs`. Les attestations humaines de QUA-234 et QUA-236 du 2026-11-05 sont commitées (`30f579e`).
- **Vérification finale avant clôture** : `npx drwil verify --evidence` : `GOVERNANCE: PASS`.
- **Limites connues** : modifier ou retirer un contrat par commande : docs/intentions/modifier-ou-retirer-un-contrat.md. Le « ask » sur `git push` : docs/intentions/installation-fluide.md.
- **Clôturé par** : la branche `workstream/commande-de-contrat`.

- **Preuve de clôture** : `docs/preuves/commande-de-contrat.md`.

## 2026-11-05 — Empreinte des fichiers complétés par init

- **Décisions clés** : la correction se fait côté `init`, à la source (`packages/drwil/src/manifest-completed.ts`, appelé par `complete`). Un fichier complété encore intact depuis l'installation précédente reçoit sa nouvelle empreinte au manifeste ; tout autre fichier complété lors d'une mise à jour (retouché à la main, ou propre au projet) garde son entrée du manifeste et son empreinte après complétion est notée à part dans completed-files.json (dossier .drwil/, forme `{ files: [{ file, sha256 }] }`, jamais un chemin en clé pour ne pas déclencher la règle generic-api-key de gitleaks), réécrit à chaque passage, retiré quand il est vide, rien à une première installation. La barrière (`.githooks/scope-gate-kit.mjs`, gabarit et copie) l'admet dans le commit de mise à jour seulement ; `uninstall` retire ce fichier. Intention d'origine entièrement couverte, résumée ici et retirée.
- **Critères et preuves** : QUA-244 (la mise à jour du kit garde au manifeste l'empreinte des fichiers qu'elle complète), contrat créé ; test du paquet `packages/drwil/test/kit.test.mjs` qui installe, retouche ou non `.gitignore` et la fiche de mécanique, met à jour puis commite ; il échoue sans le correctif (commit de mise à jour refusé). QUA-238 inchangé.
- **Vérification finale avant clôture** : `node .githooks/run-checks.mjs` code 0, puis `node packages/drwil/bin/drwil.js verify --agent` : `Verdict: GOVERNANCE: PASS (exit 0)`.
- **Hooks modifiés** : `.githooks/scope-gate-kit.mjs` (gabarit et copie du dépôt), déclaré dans « Contrats modifiés ». `.githooks/scope-gate.test.mjs` non touché : la barrière est prouvée par le test du paquet, sa couverture tenue sans branche nouvelle.
- **Limites connues** : le message de refus de la barrière bloquante ne nomme pas les fichiers refusés (cause distincte) : noté dans `docs/intentions/notes.md`. Réouverture après CI rouge (PR #360 : le commit refusé du test n'avait pas d'identité git en CI) : `node .githooks/state.mjs reopen` refusait tant que l'intention retirée à la clôture manquait à la fiche restaurée ; intention restaurée à la main, puis retirée de nouveau ; écart noté dans `docs/intentions/notes.md`.
- **Clôturé par** : la branche `workstream/empreinte-des-fichiers-completes-par-init`.

- **Preuve de clôture** : `docs/preuves/empreinte-des-fichiers-completes-par-init.md`.

## 2026-11-05 — Reprendre un chantier sur un autre clone d'une commande

- **Décisions clés** : `node .githooks/state.mjs resume` (`.githooks/state-resume.mjs`, gabarit et copie) recopie ce que Git prouve sur `workstream/<fiche>` : BUILD sur la fiche présente, CLOSING quand un commit de la branche l'a supprimée et que la PR n'est pas fusionnée (git puis `gh`) ; jamais EVIDENCE ni VERIFY, jamais une décision humaine (fusion automatique, file, réouverture), dites à redemander. La branche principale se lit en locale, sinon `origin/main` ou `origin/master` : un `git clone -b` n'a pas de `master` local ; `origin/HEAD` écarté, il suit la branche courante du dépôt source. Le lot courant vient du trailer `Drwil-Lot: N`, ajouté par `.githooks/scope-gate.mjs --trailer` à côté de `Drwil-Brief` ; l'écriture du relevé des lots est exportée par `.githooks/state-lots.mjs` (`writeLots`). `.githooks/state-cli.mjs` (200 lignes) découpé : `briefs` et `resume` dans `.githooks/state-cli-commands.mjs`. Intention d'origine entièrement couverte, résumée ici et retirée.
- **Critères et preuves** : QUA-245 (reprise en BUILD ou CLOSING sur un clone neuf, commit suivant accepté par la barrière), QUA-246 (trailer `Drwil-Lot` et lot repris), QUA-247 (refus sans rien écrire, aucune décision humaine reconstruite), contrats créés ; tests `.githooks/state-resume.test.mjs` (dépôt d'origine cloné par `git clone -b`, identité git explicite) et `.githooks/scope-gate.test.mjs`. Couverture des hooks à 100 %.
- **Hooks modifiés** : `.githooks/scope-gate.mjs`, `.githooks/state-cli.mjs`, `.githooks/state-lots.mjs`, `.githooks/state-messages-fr.mjs`, `.githooks/state-messages-en.mjs` (gabarit et copie), déclarés dans « Contrats modifiés » sur le oui du demandeur le 2026-11-05.
- **Limites connues** : le message `usage` de `.githooks/state.mjs` ne cite pas `resume` (la puce validée excluait toute modification d'un message existant) ; seule `docs/projects/` est cherchée, un détour ne se reprend pas ; le lot repris est le dernier commité, un `lot next` sans commit suivant ne se voit pas dans l'historique. Notées dans `docs/intentions/notes.md`.
- **Clôturé par** : la branche `workstream/reprise-d-etat-sur-un-autre-clone`.

- **Preuve de clôture** : `docs/preuves/reprise-d-etat-sur-un-autre-clone.md`.

## 2026-11-06 — Les commandes de `node .githooks/state.mjs` rendent toujours la main

- **Décisions clés** : cause reproduite (`briefs --json` et `resume` en code 13, « unsettled top-level await ») et confirmée : `.githooks/state.mjs` attendait sa commande par un await de premier niveau, et `.githooks/state-resume.mjs`, chargé à la demande par `.githooks/state-cli-commands.mjs`, le réimportait encore en évaluation ; `start` vers un worktree (`.githooks/worktree.mjs`) bloquait de la même façon. `.githooks/state.mjs`, `.githooks/detour.mjs` et `.githooks/release-verdict.mjs` (gabarit et copies) lancent la commande par `main(…).then(…)`, même code de sortie. Le contrôle maison lit l'arbre syntaxique de TypeScript (déjà dépendance du dépôt) et ne vise que les hooks importés par un autre module : les points d'entrée seuls (`.githooks/run-checks.mjs`, `.githooks/pr-watch.mjs`, hooks Claude…) gardent leur await, sans danger. Le test de `start` vers un worktree simule un terminal (`--import` qui pose `isTTY`) et répond à chaque question quand elle s'affiche.
- **Critères et preuves** : QUA-248 (chaque sous-commande en vrai processus rend la main, dont `briefs --json`, `resume`, `lot`, `lot next` et `start` vers un worktree ; l'archive installée lance `briefs --json`), QUA-249 (await de premier niveau d'un hook importé refusé, nommé par fichier, ligne et importeur), contrats créés ; tests `.githooks/state-cli-process.test.mjs`, `outils/tester-tarball.test.mjs`, `outils/verifier-await-premier-niveau.test.mjs`. Les trois tests en vrai processus échouent en code 13 sur la version d'avant le correctif ; le contrôle y nomme les trois hooks, gabarit et copies.
- **Hooks modifiés** : `.githooks/state.mjs`, `.githooks/detour.mjs`, `.githooks/release-verdict.mjs` (gabarit et copie), déclarés dans « Contrats modifiés » sur le oui du demandeur le 2026-11-05.
- **Limites connues** : `start` vers un worktree est prouvé avec un terminal simulé (`isTTY` posé), pas un vrai pseudo-terminal (docs/intentions/essais-reels-en-attente.md (partie « ex-start-worktree-en-vrai-terminal »)) ; le contrôle ne suit que les imports relatifs littéraux, un `import()` calculé lui échappe, et les points d'entrée que rien n'importe gardent leur await de premier niveau (docs/intentions/await-premier-niveau-suites.md).
- **Attestations** : QUA-048, QUA-067 et QUA-175 (fichiers couverts : `.githooks/state.mjs`) réattestées par l'humain le 2026-11-06.
- **Clôturé par** : la branche `workstream/commandes-d-etat-bloquees`.

- **Preuve de clôture** : `docs/preuves/commandes-d-etat-bloquees.md`.

## 2026-11-06 — Une PR de doc passe la CI et fusionne en quelques minutes

- **Décisions clés** : sur une PR, la CI reprend le verdict de la dernière CI de la branche principale pour chaque contrôle inchangé (`DRWIL_CI_REUSE=1`, fichier de verdicts restauré par `actions/cache/restore`, sauvegardé seulement par un push sur la branche principale) ; Ubuntu saute les tests du paquet sur une PR de doc comme Windows et macOS ; la CI livrée en fait autant (GitHub : cache Actions ; GitLab : artefact du job `checks` de la branche principale, téléchargé avec `CI_JOB_TOKEN`, pas de cache). Le demandeur a levé « à jour avec master » (ruleset 24840343), `.github/ruleset-master.json` remis d'accord. Parce que deux PR vertes peuvent alors casser la branche principale ensemble, `node .githooks/pr-watch.mjs` suit après la fusion la CI de la branche principale et l'issue d'alerte, et une file ne lance le suivant (`next`, enchaînement de QUA-178) que sur la preuve verte du sommet de la branche principale ; un `start` humain n'est pas bloqué. Décision du demandeur du 2026-11-06 : ce verrou ne vaut que sur GitHub ; avec `origin` sur une autre forge (reconnue comme `drwil guarantees`, par l'URL), la file passe et le dit en une ligne ; sans `origin`, le verrou tient.
- **Critères et preuves** : QUA-250 (reprise en CI, dépôt et CI livrées), QUA-251 (preuve de CI de la branche principale, refus de `next` et de l'enchaînement, forge non GitHub non bloquée et dite), QUA-252 (protection sans « à jour », comparée à la forge en CI), contrats créés ; QUA-045, QUA-100, QUA-141 et QUA-178 modifiés et déclarés. Tests `.githooks/run-checks.test.mjs`, `.github/scripts/workflows-yaml.test.mjs`, `packages/drwil/test/kit.test.mjs`, `.githooks/pr-watch.test.mjs`, `.githooks/state.test.mjs` ; `node .github/scripts/verifier-ruleset.mjs` vert le 2026-11-06.
- **Hooks modifiés** : `.githooks/run-checks-verdicts.mjs`, `.githooks/run-checks.mjs`, `.githooks/pr-watch.mjs`, `.githooks/pr-watch-main.mjs` (nouveau), `.githooks/state-cli.mjs`, `.githooks/state-transitions.mjs`, `.githooks/state-context-texts.mjs`, messages `fr`/`en` (gabarit et copies), déclarés dans « Contrats modifiés » sur le oui du demandeur (2026-11-05 et 2026-11-06).
- **Limites connues** : aucune PR de doc encore mesurée avec la reprise, la preuve de CI de la branche principale jamais éprouvée sur une vraie fusion, la reprise GitLab par `CI_JOB_TOKEN` jamais jouée sur un vrai GitLab, et hors GitHub aucune preuve de CI de la branche principale (verrou absent) (docs/intentions/essais-reels-en-attente.md (partie « ex-ci-rapide-epreuves-reelles »)) ; `.githooks/wait-command.mjs` lancé deux fois en même temps sur la même commande plante (`lstat ENOENT`) (docs/intentions/attente-commandes-longues-suites.md).
- **Réouverture** : la CI de la PR #366 était rouge (tests de QUA-141 et QUA-250 dans `.githooks/run-checks.test.mjs`) : la passe d'une PR exporte `DRWIL_CI_REUSE=1`, dont les passes simulées des tests héritaient ; reproduit en local, la variable est retirée de l'environnement de ces tests (correctif accordé par l'humain, `detour.mjs allow`).
- **Attestations** : QUA-013, QUA-019 et QUA-151 réattestées par l'humain le 2026-11-06.
- **Clôturé par** : la branche `workstream/ci-rapide-pour-la-doc`.

- **Preuve de clôture** : `docs/preuves/ci-rapide-pour-la-doc.md`.

## 2026-11-06 — merge-auto dit vrai sur une PR déjà verte, et efface le rappel « fusion annulée »

- **Décisions clés** : quand la CI d'une PR est déjà verte, `gh pr merge --auto` fusionne sur-le-champ ; `.githooks/merge-auto.mjs` (gabarit et copie) lit alors une PR `MERGED` et sort en succès en disant « fusionnée », jamais « programmée » ; une PR ni programmée ni fusionnée reste un échec. Quand il voit la fusion programmée (`autoMergeRequest` non nul) sur la PR de la marque `merge_cancelled`, il efface la marque par l'outil (`writeState`) et le dit ; autre PR, programmation non vue ou PR fusionnée sur-le-champ la laissent. Une fusion reprogrammée à la main sur GitHub, sans `merge-auto`, garde la marque jusqu'au prochain passage de l'outil (pas d'appel `gh` à chaque rappel, décision du 2026-11-06). Le test de la marque vit dans `.githooks/merge-auto.test.mjs`, gardé avec `.githooks/merge-auto.mjs` par le rejeu de la CI avec les hooks de la branche principale (QUA-113) : dans `.githooks/state.test.mjs`, non déclaré, le rejeu le perdait et la couverture du diff tombait (reproduit en local par `node .githooks/base-checks.mjs --base master`).
- **Critères et preuves** : QUA-162 (succès dit « fusionnée » sur une PR fusionnée par la commande) et QUA-181 (marque effacée par `merge-auto` sur sa PR), contrats modifiés ; tests `.githooks/merge-auto.test.mjs`. L'intention d'origine (le rappel « fusion annulée » doit tomber quand l'humain reprogramme la fusion), entièrement couverte, est retirée.
- **Hooks modifiés** : `.githooks/merge-auto.mjs`, messages `fr`/`en` (gabarit et copies), déclarés dans « Contrats modifiés » sur le oui du demandeur le 2026-11-06.
- **Limites connues** : le commentaire de `merge_cancelled` dans `.githooks/state-validate.mjs` dit encore l'ancienne règle (docs/intentions/commentaire-merge-cancelled-a-jour.md) ; le contrôle `tests-qua-181` ne lance que `.githooks/state.test.mjs`, le nouveau test de QUA-181 tourne dans les tests des hooks (même intention) ; le hook qui ajoute `Drwil-Brief` fait, sur un message vide, un commit dont le trailer est le sujet, refusé ensuite par la barrière de périmètre (docs/intentions/trailer-sur-message-vide.md).
- **Clôturé par** : la branche `workstream/fusion-reprogrammee-efface-le-rappel`.

- **Preuve de clôture** : `docs/preuves/fusion-reprogrammee-efface-le-rappel.md`.

## 2026-11-07 — Un contrôle lent se joue une seule fois, en CI

- **Mesure (lot 3)** : temps d'un commit et d'un push dans le dépôt, avant et après le passage de `couverture-tests`, `couverture-hooks`, `couverture-claude`, `tarball` et `couverture-diff` à `runAt: ["ci"]`. Méthode, identique avant et après : une ligne de commentaire unique ajoutée à `.githooks/engine-runat.mjs` et à sa copie du gabarit, indexée ; chronométrage de `DRWIL_HOOK=pre-commit node .githooks/run-checks.mjs` (ce que lance le hook pre-commit), puis du hook `.githooks/pre-push origin <url>` nourri sur son entrée d'une ligne de référence de la branche (nouvelle branche distante), sans pousser ; changement retiré ensuite. Avant : commit 235,6 s, push 251,8 s (le plus lent, `couverture-tests`, 226 à 228 s). Après : commit 109,1 s, push 133,8 s, les cinq contrôles annoncés « confié à la CI, non exécuté ici ». Une mesure par cas, sur un poste WSL2 : un ordre de grandeur, pas un banc.
- **Décisions clés** : `couverture-diff` suit en CI : il rejoue toute la suite des hooks sous c8 (47,5 s au push avant le changement), un doublon de `couverture-hooks` en temps ; les tests rapides des contrats (`tests-qua-*`) restent en local. Aucun contrôle e2e n'est déclaré dans le dépôt. La recette et la compétence d'adoption proposent `runAt: ["ci"]` pour l'e2e de l'adoptant, en renvoyant à la section « What "end to end" means » du catalogue.
- **Ce qui change** : `runAt: ["ci"]` est permis (refusé sans CI GitHub ou GitLab déclarée) ; un tel contrôle ne tourne ni au commit, ni au push, ni dans `drwil verify`, chaque sortie le dit « confié à la CI » ; `verify` rend `GOVERNANCE: PASS (CI pending)` (verdict, `--json`, `--evidence`, `--agent`) ; `--with-ci-checks` le joue en local ; `pr-watch` et la clôture lisent la CI de la PR (GitHub) ou de la MR (GitLab, par `glab`) ; la CI livrée ne rejoue plus le push d'une branche à PR ou MR ouverte.
- **Critères et preuves** : QUA-208 et QUA-209 modifiés (validés par le demandeur le 2026-11-07) ; QUA-260 (`PASS (CI pending)`), QUA-261 (`--with-ci-checks`), QUA-262 (clôture acquise sur CI verte de la PR ou MR), QUA-263 (CI livrée sans double passage) créés — numérotés après le numéro 253, déjà pris par le chantier « une limite se traite pendant le chantier », alors en cours ; QUA-196, QUA-251 et QUA-034 prouvent les critères 7, 9 et 10. Attestations QUA-013, QUA-048, QUA-150, QUA-151 et QUA-236 renouvelées par le demandeur, au terminal.
- **Hooks modifiés** : `.githooks/engine.mjs`, `.githooks/engine-runat.mjs`, `.githooks/run-checks.mjs`, `.githooks/pr-watch.mjs`, `.githooks/close-checks.mjs`, `.githooks/close.mjs` (gabarit et copies), déclarés dans « Contrats modifiés » sur le oui du demandeur le 2026-11-07.
- **Limites connues** : GitLab prouvé par des réponses simulées seulement (docs/intentions/essais-reels-en-attente.md (partie « ex-gitlab-ci-de-la-mr-essai-reel »)) ; la clôture sans CI verte est un signal, pas un refus (`docs/intentions/cloture-et-attestations.md` (partie « ex-cloture-refusee-sans-ci-verte »)) ; texte de QUA-196 et `couverture-diff` sans contrat (`docs/intentions/garanties-la-suite.md` (partie « ex-contrats-a-aligner-apres-controles-en-ci »)) ; sondage d'attestation refusé au premier essai réel sous Claude Code (intention « sondage d'attestation refusé sous Claude Code », supprimée le 2026-11-09) ; échec ponctuel de `couverture-hooks` et `miroirs-gabarit` au lot 1, passés au rejeu (docs/intentions/couverture-paquet-100.md (partie « ex-couverture-hooks-intermittente »)).
- **Clôturé par** : la branche `workstream/controle-lent-une-seule-fois-en-ci`.

- **Preuve de clôture** : `docs/preuves/controle-lent-une-seule-fois-en-ci.md`.

## 2026-11-07 — Une limite se traite pendant le chantier ; hors cadre, l'humain choisit avant VERIFY

- **Ce qui change** : une limite dans le cadre de la fiche se traite sur le champ ; une limite hors cadre est soumise à l'humain, à la fin de BUILD et avant VERIFY, par un sondage `drwil-limite` lu par le hook (« Traiter maintenant » ou « Noter en intention », une question par limite), réponses enregistrées dans l'état ; `node .githooks/close.mjs` refuse, avant toute écriture, une fiche d'intention née sur la branche sans la réponse « Noter en intention », ou répondue « Traiter maintenant ». Règles de conduite, rappels de BUILD et de CLOSING, texte de fin de clôture, section 7 et recette des branches le disent. La fusion automatique se redonne en cours de chantier par un sondage autonome `drwil-merge` (« Automatic merge » ou « Manual merge ») lu par le hook ; `resume` ne la reconstruit toujours pas et dit comment la redonner ; le rappel d'état la dit « autorisée par l'humain ». Après la réouverture (QUA-116, PR #373) : ces deux sondages sont lus par le hook sous Gemini CLI, Codex et le client ACP de Cursor (`.claude/hooks/portable-polls.mjs`), Copilot CLI les lisant déjà par `.claude/settings.json` ; la clôture ne compte plus pour une seconde entrée du journal celle d'un autre chantier qui cite seulement la branche.
- **Décisions clés** : un seul sondage avant VERIFY, lu par un hook, contrôle dur à la clôture (demandeur, 2026-11-05) ; deux limites relevées en cours de chantier répondues « Traiter maintenant » par l'humain (rappels de clôture alignés ; fusion automatique redonnée par sondage), cadrage élargi sur ces oui ; à la réouverture, deux autres limites répondues « Traiter maintenant » (parité des sondages hors Claude Code, reconnaissance de l'entrée du journal) ; la fusion automatique reste une décision humaine lue par un outil, jamais une commande (demandeur, 2026-11-07).
- **Critères et preuves** : QUA-253 (sondage des limites, lot 1) ; QUA-264 (refus de clôture) et QUA-265 (sondage `drwil-merge` autonome) créés — numérotés après QUA-263, pris par le chantier « contrôle lent » fusionné entre-temps ; QUA-036 et QUA-247 modifiés (validés par le demandeur) ; à la réouverture, QUA-266 créé (sondages lus hors Claude Code, prouvés par la commande installée de chaque outil sur des entrées fictives) et QUA-228 modifié (reconnaissance de l'entrée du journal). Attestation QUA-048 renouvelée par le demandeur, au terminal ; à la réouverture, QUA-063 et QUA-236 réattestées par le demandeur, au terminal (fichiers couverts modifiés). Rouvert une seconde fois, CI Windows de la PR #373 rouge : les tests QUA-266 jouaient les commandes Bash des hooks par cmd.exe ; ils lancent sous Windows l'entrée déclarée avec node, comme les tests d'attestation. Essai réel du sondage `drwil-merge` sous Claude Code réussi le 2026-11-07 (réponse « Automatic merge » enregistrée dans l'état).
- **Hooks modifiés** : `.githooks/close.mjs`, `.githooks/state-texts.mjs`, `.githooks/state-context-texts.mjs`, `.githooks/close-texts.mjs`, `.githooks/state-messages-fr.mjs`, `.githooks/state-messages-en.mjs`, `.githooks/state-validate.mjs`, `.githooks/state-resume.mjs`, `.githooks/close-journal.mjs`, `.claude/hooks/prompt-hook.mjs` (entrée native de Gemini CLI et Codex) (gabarit et copies), et le client `drwil cursor-acp` (`packages/drwil/src/cli-cursor.ts`), déclarés dans « Contrats modifiés » sur le oui du demandeur.
- **Intention d'origine** : « traiter les limites pendant le chantier », entièrement couverte, résumée ici et retirée.
- **Limites connues** : aucune notée en intention. Aucun essai interactif réel des sondages `drwil-limite` et `drwil-merge` hors Claude Code : sous Copilot CLI, Gemini CLI, Codex et le client ACP de Cursor, ils ne sont prouvés que par des entrées fictives jouées par la commande installée (lecture sous Copilot CLI par `.claude/settings.json`, dont l'essai réel du 2026-10-20 a lu le sondage de lancement). Sous Copilot CLI, une question posée dans l'ancienne forme `question` / `choices` n'a pas d'en-tête et n'est pas lue ; le chat habituel de Cursor n'a pas de hook établi (client ACP dédié seul).
- **Clôturé par** : la branche `workstream/limites-pendant-le-chantier`.

- **Preuve de clôture** : `docs/preuves/limites-pendant-le-chantier.md`.

## 2026-11-07 — Une attestation humaine se propose d'abord par le sondage dans le chat, le terminal en repli

- **Ce qui change** : le sondage `drwil-attest` répondu « Attester » dans Claude Code enregistre de nouveau l'attestation : `.claude/hooks/attest-poll.mjs` tolère, en `PostToolUse` seulement et sans jamais les lire, les clés `answers` et `annotations` que Claude Code ajoute à `tool_input` après l'affichage ; seule `questions` est comparée à la préparation, toute autre clé reste refusée. Quand une attestation humaine est attendue, `drwil verify --agent` et `drwil verify`, le message du verdict `MANUAL` et le rappel de VERIFY de l'état, les skills `drwil` et `start-a-workstream`, la règle « Human gestures », la consigne de `drwil-checks`, `AGENTS.md` et les documents de preuve et d'état proposent d'abord le sondage (préparation `drwil attest-poll <ID> --tried …`), puis `drwil attest <ID>` au terminal en repli. Nouvelle recette `docs/recipes/attest-a-contract.md` : préparer et poser le sondage, outil par outil, sans réponse préremplie ni recommandation.
- **Décisions clés** : défaut du hook corrigé dans ce chantier, avant de proposer le sondage ; les deux voies toujours données, sans détecter l'outil ; preuve par un test en dur, pas une attestation de lisibilité (demandeur, 2026-11-06). Cause établie sur les trois refus réels (QUA-067 le 2026-11-05, QUA-013 et QUA-048 le 2026-11-07) : le hook exigeait un `tool_input` à une seule clé, égal à la préparation, alors que le schéma de `AskUserQuestion` (Claude Code 2.1.319) y ajoute `answers` et `annotations` ; texte de QUA-235 inchangé, la cause ne l'exigeant pas.
- **Critères et preuves** : QUA-235 prouvé par le test qui rejoue la forme réelle du retour ; QUA-267 créé (textes et sortie, test en dur `packages/drwil/test/attest-guidance.test.mjs`, contrôle `tests-qua-267`). Essai réel : QUA-236 attestée par le sondage sous Claude Code (origine `claude-poll`) au lot 1 ; QUA-063 et QUA-150 réattestées par le demandeur, par le sondage (fichiers couverts modifiés).
- **Hooks modifiés** : `.githooks/state-messages-fr.mjs`, `.githooks/state-messages-en.mjs`, `.githooks/state-context-texts.mjs` (gabarit et copies), déclarés dans « Contrats modifiés » sur le oui du demandeur du 2026-11-06.
- **Bloc scope élargi** : `packages/drwil/templates/common/base/docs/ia-first/6-limits-and-tool-compatibility.md` et sa copie `docs/ia-first/6-limits-and-tool-compatibility.md`, limite hors cadre répondue « Traiter maintenant » au sondage `drwil-limite` du 2026-11-07 : la matrice de compatibilité marquait encore « not tested » l'essai réel d'attestation par le chat sous Claude Code, fait au lot 1 ; puis `outils/banc-agents.test.mjs` (test de QUA-063), qui exigeait « not tested » pour les cinq outils, ajusté pour accepter l'essai daté et versionné de Claude Code, les quatre autres outils restant « not tested ».
- **Intention d'origine** : notes du 2026-11-05 (refus du sondage sous Claude Code, terminal relayé seul) et du 2026-11-06 (`verify --agent` sans sondage, aucune recette) de `docs/intentions/notes.md`, entièrement couvertes, résumées ici et retirées.
- **Limites connues** : aucune notée en intention. Essais réels sous Copilot CLI, Gemini CLI, Codex et Cursor toujours à faire (docs/intentions/essais-reels-en-attente.md (partie « ex-attestation-chat-essais-reels »)). L'intention « sondage d'attestation refusé sous Claude Code », couverte par le lot 1, est hors du bloc scope et n'a pas été retirée : à retirer au prochain cadrage.
- **Réouverture** (2026-11-07, CI rouge de la PR #374) : `kit-tests` attendait « Never run `drwil attest` » dans le skill `drwil`, que le lot 2 avait fait précéder de « Never answer the poll » ; la phrase est rétablie en tête, les deux interdictions gardées, le test de QUA-267 suit le nouvel ordre. Aucune règle changée.
- **Clôturé par** : la branche `workstream/attestation-par-sondage-d-abord`.

- **Preuve de clôture** : `docs/preuves/attestation-par-sondage-d-abord.md`.

## 2026-11-08 — Windows et macOS testés à la release, Ubuntu seul à chaque PR, barrière avant publication

- **Ce qui change** : une PR et un push de branche (`master` compris) ne lancent la suite du kit que sur Ubuntu ; Windows et macOS restent rapportés sous leur nom exigé par le ruleset, étapes sautées et notice qui le dit. Un tag de release (`vX.Y.Z`, `vX.Y.Z-rc.N`) et un lancement manuel (`workflow_dispatch`) testent les trois OS. Avec `release.requiredOs` renseigné, `.githooks/create-release.mjs` (directe ou candidate) et `.githooks/promote-release.mjs` refusent tant qu'un OS exigé n'a pas sa CI verte sur le commit visé
- **Décisions clés** : trois OS seulement à la release (demandeur, 2026-11-07, sondage « Moment ») ; barrière avant publication, réglage livré vide, actif dans ce dépôt (sondage « Barrière »). Un job aux étapes de test sautées ne compte jamais comme OS testé, ni pour la barrière ni dans la fiche de recette ; `gh` illisible : refus, jamais une release devinée verte (QUA-013)
- **Critères et preuves** : QUA-045 réécrit (`.github/scripts/ci-multi-os.test.mjs`) ; QUA-268 créé (barrière, jobs sautés, réglage absent, ordre dit par la recette et le README ; tests en dur, contrôle `tests-qua-268`)
- **Hooks modifiés** : `.githooks/create-release.mjs`, `.githooks/create-release-texts.mjs`, `.githooks/promote-release.mjs`, `.githooks/acceptance-sheet.mjs`, `.githooks/acceptance-sheet-texts.mjs` et leurs tests, `.githooks/run-checks.test.mjs` (gabarit et copies), déclarés dans « Contrats modifiés » sur le oui du demandeur des 2026-11-07 et 2026-11-08.
- **Limites connues** : `workflow_dispatch` ne s'essaie qu'une fois le workflow fusionné sur `master` ; le premier essai réel se fait à la release suivante. Notes ajoutées pendant le chantier, hors cadre : `drwil serve` (serveur de suivi dans le package) et la lecture de la réponse au sondage d'attestation par Copilot CLI, dans `docs/intentions/notes.md`.
- **Réouverture** (2026-11-08, CI rouge de la PR #376) : le seuil de couverture des hooks (100 % des branches) n'était pas atteint, trois branches de `.githooks/acceptance-sheet.mjs` et `.githooks/create-release.mjs` non couvertes ; une branche morte retirée (gabarit et copie), HEAD détaché couvert par un test. Correctif sur le oui du demandeur (`detour.mjs allow`). Aucune règle changée.

## ci-multi-os-a-la-release

- **Preuve de clôture** : `docs/preuves/ci-multi-os-a-la-release.md`.

## 2026-11-08 — `drwil serve` : une vue du projet en direct, pour tout adoptant

- **Ce qui change** : `drwil serve [--host] [--port] [--detach]` sert le dépôt courant en lecture seule, sur `127.0.0.1` par défaut, sans dépendance nouvelle. Hors de `127.0.0.1`, un jeton (`DRWIL_SERVE_TOKEN`) est obligatoire. La page, mobile first, en français et en anglais selon `lang`, montre CI, tableau, fil, releases, contrats, consommation, mesures, audits, fiches, intentions et notes, sur GitHub et GitLab. Skill `/drwil-serve`, `drwil serve --welcome`, hook d'accueil de session (`systemMessage`, aucun octet au modèle) proposé à l'installation et jamais activé sans réponse de l'humain, publication par `tailscale serve` si Tailscale est présent.
- **Décisions clés** : toutes du demandeur, le 2026-11-08 : générique pour tout adoptant (commande du paquet, skill et hook du gabarit), GitLab à parité dès la première version, Tailscale jamais requis, lecture seule, sondages cliquables après la première version. Aucune réponse de l'API ne contient d'adresse de forge : les liens PR et MR passent par une redirection côté serveur. Le jeton ne vient que de la variable d'environnement, jamais d'une option. Le retrait de `drwil-progress` est reporté à un chantier à part (PR plus petite) : seule la parité est livrée ici.
- **Critères et preuves** : contrats créés QUA-280 à QUA-279 (lecture seule, jeton hors local, aucune donnée nominative, un serveur par projet, parité des forges, journal hors du dépôt, vues vides sans erreur, page à 360 px, accueil de session, Tailscale, démarrage automatique) ; tests `packages/drwil/test/serve.test.mjs`, `packages/drwil/test/kit.test.mjs`, `packages/drwil/test/claude-hooks.test.mjs`, `packages/drwil/test/guarantees.test.mjs`. Essais réels : GitHub sur ce dépôt ; gitlab.com sur un projet d'essai privé (une MR ouverte, un pipeline en cours, un terminé) ; Tailscale avec HTTPS activé ; page ouverte sur un vrai téléphone par le demandeur (QUA-276 attesté, sa part humaine : la lisibilité). `verify` sur le dernier commit avant clôture : 242 PASS, 23 ATTESTED, 0 FAIL, 0 MANUAL, contrôles confiés à la CI en attente.
- **Contrats modifiés** : QUA-157 (taille des fichiers du kit) : plafond propre de 250 lignes pour `.claude/settings.json` et `.gemini/settings.json`, au lieu des 200 du code et des hooks ; hook `.githooks/check-kit-size.mjs` (gabarit et copie) modifié sur le oui du demandeur du 2026-11-08.
- **Attestations sans essai** : QUA-064 (choisir Copilot installe aussi l'arbre `.claude` et ses hooks natifs), QUA-066 (choisir Gemini installe aussi les hooks partagés et ses réglages natifs) et QUA-234 (un humain juge la lisibilité du rapport de défaut) sont tombées parce que le chantier touche leurs fichiers ; le demandeur les a réattestées par le sondage, sans essai manuel. Ces trois attestations ne prouvent donc pas un comportement observé sur cette version.
- **Scope élargi pendant le chantier** : huit modules `packages/drwil/src/serve-*.ts` issus de la découpe (plafond de QUA-001, taille des fichiers de code : `serve-board`, `serve-details`, `serve-github`, `serve-gitlab`, `serve-publish`, `serve-releases`, `serve-views`, `serve-watch`), `.githooks/check-kit-size.mjs` (gabarit et copie) et son test, les quatre intentions de limites.
- **Limites connues** : retrait de `drwil-progress`, sa migration et le passage de QUA-198 (tendances de la CI et du cache) sur `drwil serve` reportés (docs/intentions/retrait-de-drwil-progress.md). Accueil de session observé en réel sous Claude Code seul ; Gemini CLI non essayé (essai abandonné, décision du demandeur), Codex, Copilot CLI et Cursor relevés sur leur documentation, à reporter au document de compatibilité (docs/intentions/releve-accueil-par-outil.md). README du paquet muet sur `drwil serve` (docs/intentions/drwil-serve-readme-du-paquet.md). Forge détectée d'après toute l'adresse d'`origin` (docs/intentions/forge-detectee-sur-l-hote.md). Non essayés sur GitLab : une MR fusionnée, une release publiée, `/api/workstream`. Course résiduelle de QUA-272 (un serveur par projet) : fenêtre étroite sur un enregistrement périmé relu par deux démarrages simultanés. La CI n'a pas de navigateur : la tenue à 360 px y est prouvée structurellement, la mesure réelle a été faite dans Chromium.
- **Défaut révélé par la PR** : l'analyse CodeQL a signalé deux alertes (échappement incomplet du backslash dans le motif de version de `packages/drwil/src/serve-board.ts`, et flux texte du DOM vers HTML dans `stable()` de `packages/drwil/serve/page.html`). Corrigées : motif échappé avec le backslash, remplacement de `innerHTML` par `DOMParser` et `replaceChildren`. QUA-276 réattestée par l'humain après la modification de `page.html`. Le job `checks` de la CI refusait aussi le tarball (« fichier inattendu dans le paquet : serve/page.html », contrôle confié à la CI, non joué en local) : `serve/page.html` est ajouté au contenu attendu dans `outils/tester-tarball.mjs` et son test, ajoutés au bloc scope de la fiche pour cette raison. Une seconde passe de CodeQL gardait l'alerte `js/xss-through-dom` : le dictionnaire des libellés était lu par `textContent` ; il devient un littéral du script principal de `packages/drwil/serve/page.html` (`const I18N`), et `packages/drwil/test/serve.test.mjs` le lit à cet endroit.
- **Clôturé par** : la branche `workstream/drwil-serve`.

- **Preuve de clôture** : `docs/preuves/drwil-serve.md`.

## 2026-11-08 — Une CI plus rapide, pour le dépôt et pour l'adoptant

- **Ce qui change** : le rejeu par la branche principale reprend les verdicts des contrôles dont les hooks et l'empreinte sont identiques (QUA-113, un hook affaibli reste refusé) ; un push sur la branche principale dont l'arbre est celui d'une PR verte saute le rejeu et le dit (QUA-250, GitHub seulement) ; le téléchargement de gitleaks est retenté et son archive cachée, somme vérifiée à chaque passe, dans les trois CI (QUA-269, QUA-109) ; `run-checks` joue chaque fichier de test une fois par passe, avec un verdict par ID de contrat (QUA-033), et affiche en CI le classement complet des durées (QUA-136) ; les CI du gabarit portent les mêmes mécanismes (QUA-270).
- **Décisions clés** : lanceur outils/tests-par-fichier.mjs (retiré le 2026-11-20, remplacé par le module livré `.githooks/contract-tests.mjs`) plutôt qu'un lancement par contrat ; reprise bornée par l'empreinte propre de chaque contrôle ; `--tout-rejouer` quand la pose change le moteur de `run-checks`.
- **Critères et preuves** : QUA-113, QUA-250, QUA-269, QUA-270 ; QUA-033, QUA-109 et QUA-136 mis à jour. Mesure locale (8 cœurs, `run-checks --tout-rejouer`) : 352 s avant, 182 s après ; non mesuré en CI.
- **Hooks modifiés** : `.githooks/base-checks.mjs`, `.githooks/engine.mjs`, `.githooks/run-checks.mjs` et leurs tests (gabarit et copies), déclarés dans « Contrats modifiés » sur le oui du demandeur du 2026-11-08.
- **Bloc scope élargi** : `.github/workflows/banc.yml` et `outils/banc.test.mjs` (limite hors cadre « Traiter maintenant »), outils/tests-par-fichier.mjs et son test, les gabarits de `.githooks/engine.mjs`, `.githooks/run-checks.mjs` et `.githooks/base-checks.mjs`, `.githooks/engine.test.mjs`, `docs/architecture.md`.
- **Intention d'origine** : docs/intentions/suivi-ci-et-contexte.md, mise à jour (reste ouverte : durées en CI à relever, `checks-self-test` contre `couverture-hooks`, mise à jour de la configuration des projets existants).
- **Limites connues** : GitLab ne saute pas le rejeu d'un push sur la branche principale (rien ne permet de le prouver ici) ; `packages/drwil/test/kit.test.mjs` (~200 s) est joué d'un bloc et borne la passe ; gain en CI non mesuré.
- **Réouverture** (2026-11-08, CI rouge de la PR #380) : (1) CodeQL signalait `js/regex-injection` dans outils/tests-par-fichier.mjs (l'ID de contrat compilé en expression régulière) ; l'ID est comparé par préfixe, un test couvre un ID à métacaractères ; (2) le job `checks` échouait sur deux tests QUA-113 de `.githooks/base-checks.test.mjs` : `DRWIL_CI_REUSE=1`, posé par le workflow pour la première passe, fuyait dans le rejeu sans reprise ; le rejeu le vide dans ce cas (gabarit et copie de `.githooks/base-checks.mjs`), le test impose la variable. Correctif de hook accepté par l'humain (`detour.mjs allow`).
- **Clôturé par** : la branche `workstream/ci-plus-rapide`.

- **Preuve de clôture** : `docs/preuves/ci-plus-rapide.md`.

## 2026-11-08 — Une montée de version qui refuse la mauvaise version et garde le CI du projet (1 sur 2)

- **Ce qui change** : `init` refuse, avant d'écrire, une version plus ancienne que celle enregistrée à l’installation ou différente de `--target-version` (`--allow-older` passe outre ; QUA-282), et la montée ne laisse aucun `.bak`. Le fichier de CI livré (GitHub et GitLab) a deux zones du projet, entre marqueurs `# drwil-project-begin|end steps|jobs` : `init` réécrit hors zone et garde la zone ; un CI sans marqueurs, modifié depuis l'installation, n'est remplacé qu'après confirmation au terminal, qui nomme et montre ce qui disparaîtrait (QUA-283).
- **Décisions clés** : D1 à D3 et D6 de la fiche ; un CI sans marqueurs tel qu'installé (empreinte du manifeste) est remis au gabarit sans question ; confirmé, il est remplacé par le gabarit à zone vide (les étapes du projet ne sont pas replacées dans la zone) ; hors terminal, il reste intact et l'avertissement dit quoi relancer.
- **Critères et preuves** : QUA-282, QUA-283, tests de `packages/drwil/test/montee-de-version.test.mjs` (jeu d'essai de type `drwil_walk` sur les deux forges). `GOVERNANCE: PASS` à la clôture.
- **Bloc scope élargi** : `packages/drwil/src/ci-zone.ts` (module nouveau, plafond de 200 lignes de QUA-001), `packages/drwil/src/index.ts` et `packages/drwil/src/config.ts` (confirmation transmise à `init`), `docs/architecture.md` (carte, QUA-040).
- **Intention d'origine** : intention « une montée de version du kit qui ne rétrograde rien », couverte et supprimée le 2026-11-13, mise à jour (reste ouverte : la suite `docs/projects/journal.md`).
- **Limites connues** : essai final sur `drwil_walk` à lancer par le demandeur (risque HIGH) ; le CI confirmé perd ses étapes propres au lieu de les replacer dans la zone ; `resolve-drift` (et son `.bak`) subsiste jusqu'à la suite ; la CI du dépôt n'est pas rejouée sur son propre fichier à zones (marqueurs posés autour de `kit-tests` et `matrice-os`). Test `packages/drwil/test/serve.test.mjs` (QUA-272) vu en échec une fois sur `EADDRINUSE` (port 4680) pendant le lot 1, non reproduit ensuite : instable, non traité ici.
- **Clôturé par** : la branche `workstream/montee-de-version-sure`.

- **Preuve de clôture** : `docs/preuves/montee-de-version-sure.md`.

## 2026-11-09 — `init` traite les fichiers modifiés à la main, `resolve-drift` est retiré, `doctor` signale les traces d'une montée (2 sur 2)

- **Ce qui change** : `init` montre le diff de chaque fichier du kit modifié à la main et ne le remplace que sur un oui, sans `.bak` (QUA-286) ; `AGENTS.md`, les recettes, l'index des intentions et le catalogue du projet ne sont jamais réécrits (QUA-284) ; les clés du projet de `.drwil/ia-first.json` et `.drwil/state.json` (si présent) sont gardés, une clé nouvelle reçoit une valeur sûre (QUA-285) ; la commande `resolve-drift` n'existe plus ; `doctor` signale après coup un fichier du kit disparu, un `.bak`, une stack vide avec couches déclarées, un CI sans zone du projet (QUA-287).
- **Décisions clés** : D4 à D8 de la fiche ; QUA-027 et QUA-239 modifiés (validés par D7) ; les traces de `doctor` sont des avertissements, jamais des problèmes.
- **Critères et preuves** : QUA-284 à QUA-287, tests de `packages/drwil/test/montee-de-version.test.mjs` dont un scénario de montée dans un dépôt git ; QUA-064 et QUA-234 réattestés par l'humain. `GOVERNANCE: PASS` à la clôture.
- **Bloc scope élargi** : `packages/drwil/src/doctor-upgrade.ts` (module nouveau, `packages/drwil/src/doctor.ts` est au plafond de 200 lignes, QUA-001).
- **Limites connues** : commentaire `resolve-drift` de `packages/drwil/src/render.ts` (~l.122) hors scope ; `docs/recipes/adopt-the-kit.md` est un miroir du gabarit, non modifié ; essai sur `drwil_walk` à lancer par le demandeur (risque HIGH).
- **Clôturé par** : la branche `workstream/montee-de-version-sure-suite`.

- **Preuve de clôture** : `docs/preuves/montee-de-version-sure-suite.md`.

## 2026-11-09 — Détour de docs/projects/reouverture-sans-faux-blocage.md : banc-run, agent absent non détecté (EACCES)

- **Ce qui change** : `lancerAgent` (`outils/banc-run.mjs`, QUA-101) et `lancer` (`outils/banc-agents.mjs`, QUA-060) disent « absent » aussi sur `EACCES`, pas seulement `ENOENT`.
- **Cause** : sous WSL, un dossier du PATH inaccessible (dossiers Windows) fait renvoyer `EACCES` par `spawn` pour une commande introuvable ; les tests QUA-101 et QUA-060 échouaient donc dans cet environnement, sans lien avec la version de Node.
- **Preuve** : nouveau test `outils/banc.test.mjs` (PATH réduit à un dossier inaccessible) et test QUA-060 existant de `outils/banc-agents.test.mjs`, vus échouer avant le correctif.
- **Clôturé par** : la branche `detour/banc-absent-node26`.

## 2026-11-09 — Détour de docs/projects/reouverture-sans-faux-blocage.md : serve.test, test « port occupé » instable sous charge parallèle (QUA-272)

- **Ce qui change** : le test « port occupé » de `packages/drwil/test/serve.test.mjs` tolère un port du projet déjà tenu par un autre processus (c'est l'état qu'il veut) et vérifie que le serveur passe à un port plus haut, au lieu d'exiger exactement le suivant.
- **Cause** : le test occupait lui-même `preferredPort(dossier temporaire)` ; un autre rejeu du fichier tenant ce port levait EADDRINUSE non géré (vu : 127.0.0.1:4937 au run-checks). Non reproduit en 12 processus parallèles (collision rare), mais reproduit de façon déterministe par un tiers qui tient le port.
- **Preuve** : nouveau test « port du projet déjà pris par un autre processus », vu échouer (EADDRINUSE) avec l'ancien comportement, vert ensuite.
- **Clôturé par** : la branche `detour/serve-port-occupe-stable`.

## 2026-11-09 — La réouverture ne bloque plus à tort : fichiers cités restaurés, un test n'est plus une règle (2 lots)

- **Ce qui change** : `state.mjs reopen` restaure aussi, dans le commit de la fiche, les fichiers cités que la branche a supprimés, l'intention d'origine en tête (QUA-116) ; un fichier `.githooks/*.test.mjs` ajouté ou corrigé n'est plus un changement de règle au détour comme à la réouverture, seul un test dont le nom porte l'ID d'un contrat, retiré ou avec moins d'`assert`, attend le oui de l'humain et le refus le nomme (QUA-117, QUA-050).
- **Décisions clés** : test ajouté ou corrigé libre ; restauration limitée aux fichiers supprimés par la branche (`main..HEAD`), jamais un fichier absent de la branche principale.
- **Critères et preuves** : tests de `.githooks/state.test.mjs`, `.githooks/detour.test.mjs` et `.githooks/scope-gate.test.mjs` ; QUA-060 et QUA-150 attestés par l'humain ; `GOVERNANCE: PASS` à la clôture.
- **Bloc scope élargi** : `.githooks/scope-gate-texts.mjs` (original et gabarit), pour le message de refus d'un test de contrat affaibli.
- **Détour** : `detour/serve-port-occupe-stable` (test « port occupé » de `packages/drwil/test/serve.test.mjs`, QUA-272, PR #391) ; `detour/banc-absent-node26` (PR #390).
- **Limites connues** : le décompte des `assert` se fait par ligne du test nommé par l'ID, sans analyse syntaxique.
- **Réouverture** : la CI de la PR #392 était rouge (branche jamais atteinte à 100 % de couverture des hooks, QUA-004) ; boucle de restauration de `.githooks/state-reopen.mjs` simplifiée, correctif accepté par le oui de l'humain (QUA-117).
- **Clôturé par** : la branche `workstream/reouverture-sans-faux-blocage`.

- **Preuve de clôture** : `docs/preuves/reouverture-sans-faux-blocage.md`.

## 2026-11-09 — Les contrôles lents sont accélérés par la CI livrée : tranches parallèles et reprise d'une PR à l'autre (5 lots)

- **Ce qui change** : un contrôle déclaré `shards: N` (2 à 16, sa commande cite `DRWIL_SHARD_INDEX`) est joué par N jobs parallèles en CI GitHub (plan, matrice, agrégateur `checks` au nom inchangé) et GitLab (`parallel: 16`, tranches au-delà de N « non applicable ») ; `run-checks` gagne `--shard`, `--without-shards` et `--aggregate-shards` ; un verdict de PR lié à l'empreinte, au commit, à la base et à une somme est repris d'un push à l'autre (QUA-250 rouvert, D3) ; le local joue une seule passe.
- **Décisions clés** : D1 à D7 tranchées par le demandeur le 2026-11-08 ; la logique de recherche du run précédent vit dans `.githooks/run-checks-pr.mjs` (voie choisie par le demandeur le 2026-11-09 pour tenir le plafond de 200 lignes, QUA-157).
- **Critères et preuves** : contrats créés QUA-288 à QUA-291, projet d'essai synthétique de `packages/drwil/test/ci-shards.test.mjs` (QUA-270 étendu) ; QUA-013, QUA-019 et QUA-151 attestés par l'humain ; `GOVERNANCE: PASS (CI pending)` à la clôture.
- **Contrats modifiés** : QUA-250, QUA-113, QUA-251, QUA-270 et sept hooks déclarés, validés par le demandeur le 2026-11-09 ; QUA-208 confirmé.
- **Bloc scope élargi** : `packages/drwil/templates/common/base/docs/projects/kit-mechanics.md` (QUA-110), `.githooks/run-checks-pr.mjs` (original et gabarit) et son test.
- **Limites connues** : aucun YAML n'a tourné sur un vrai runner, aucune mesure réelle de gain (hors périmètre, décision du demandeur) ; une PR peut falsifier l'artefact de sa propre passe (D6 i, risque accepté) ; GitLab identifie la MR par projet et branche ; le seuil de lenteur de 60 s (`DRWIL_PR_SLOW_MS`) est un choix de réalisation ; le découpage automatique est noté en intention (`docs/intentions/notes.md`).

## ci-lents-controles

- **Preuve de clôture** : `docs/preuves/ci-lents-controles.md`.

## 2026-11-10 — Version 0.11.1 : montée de version et changelog (1 lot)

- **Ce qui change** : `package.json`, `package-lock.json` et `packages/drwil/package.json` passent à 0.11.1 ; la section « Unreleased » du changelog devient `0.11.1 (2026-11-10)`, une « Unreleased » vide la remplace ; README et `docs/features.md` disent ce qu'apporte la 0.11.1 (montée de version sûre, contrôles lents en tranches `shards: N`, reprise de verdict).
- **Décisions clés** : les 3 fiches restantes prévues en 0.11.1 passent en 0.12.0 (décision du demandeur, 2026-11-09).
- **Critères et preuves** : `GOVERNANCE: PASS` à la clôture ; `create-release.mjs --dry-run` se vérifie après la fusion.
- **Limites connues** : `shards` et la reprise de verdict n'ont jamais tourné sur un vrai runner ; la publication (tag, note GitHub, CI trois OS) est le lot 2, geste humain, hors de ce chantier.
- **Clôturé par** : la branche `workstream/version-0-11-1`.

- **Preuve de clôture** : `docs/preuves/version-0-11-1.md`.

## 2026-11-10 — Le test de la redirection de `drwil serve` (QUA-281) passe sur macOS (1 lot)

- **Ce qui change** : le test « QUA-281 : la redirection est refusée sans jeton valide » écoute sur `--host 0.0.0.0` (jeton obligatoire) et se connecte par `127.0.0.1`, au lieu de `127.0.0.2`, absent de macOS ; ses trois assertions sont inchangées.
- **Décisions clés** : corriger le test plutôt que le sauter sous macOS (décision du demandeur, 2026-11-10) ; aucun code produit modifié.
- **Critères et preuves** : `node --test packages/drwil/test/serve.test.mjs` : 60 tests verts ; plus aucune adresse `127.0.0.x` autre que `127.0.0.1` dans les tests de `drwil serve` ; `GOVERNANCE: PASS` à la clôture.
- **Limites connues** : la CI trois systèmes sur `master` après la fusion et la release 0.11.1 sont le lot 2, geste humain.
- **Clôturé par** : la branche `workstream/test-qua-281-portable-macos`.

- **Preuve de clôture** : `docs/preuves/test-qua-281-portable-macos.md`.

## 2026-11-10 — Détour de docs/projects/tests-de-serve-sous-windows.md : liens des critères d'acceptation

- **Ce qui change** : les critères 1 et 3 de la fiche citent `QUA-278` entre accents graves ; `drwil verify` lit comme preuve le dernier identifiant entre accents graves, et le critère 1 pointait sur `posix`, le critère 3 n'avait aucun lien.
- **Décisions clés** : critère 3 lié au contrat automatisé `QUA-278` plutôt que marqué `[humain]` (décision du demandeur, 2026-11-10) : un critère humain exige un contrat à attester, aucun n'existe pour ce point.
- **Critères et preuves** : l'analyseur des critères lit les trois liens (`QUA-278`, `QUA-272`, `QUA-278`) ; aucun test de non-régression, c'est une correction de fiche, sans comportement du code.
- **Limites connues** : `verify` ne signale pas qu'un identifiant entre accents graves n'est pas un contrat quand il est le dernier de la phrase (`posix` lu comme preuve) ; à noter en intention.
- **Clôturé par** : la branche `detour/liens-des-criteres`.

## 2026-11-10 — Les tests de `drwil serve` passent sous Windows (1 lot)

- **Ce qui change** : les deux tests QUA-278 au faux binaire `tailscale` en script sont sautés sous Windows par la constante `posix` ; le test QUA-272 ne vérifie l'effacement de l'enregistrement à l'arrêt que hors Windows (`kill` n'y lance pas le gestionnaire de `SIGTERM`), le reste du test tourne partout.
- **Décisions clés** : le faux Tailscale n'a pas à tourner sous Windows ; l'arrêt par signal n'y est pas vérifié (décision du demandeur, 2026-11-10) ; aucun code produit modifié.
- **Critères et preuves** : `node --test packages/drwil/test/serve.test.mjs` : 60 tests verts, aucun sauté sous Linux ; `GOVERNANCE: PASS` à la clôture.
- **Limites connues** : la CI trois systèmes sur `master` et la release 0.11.1 sont le lot 2, geste humain ; un vrai arrêt propre sous Windows reste hors cadre.
- **Clôturé par** : la branche `workstream/tests-de-serve-sous-windows`.

- **Preuve de clôture** : `docs/preuves/tests-de-serve-sous-windows.md`.

## 2026-11-10 — Détour de docs/projects/test-des-tranches-sans-variables-de-push.md : critère sans preuve

- **Ce qui change** : le critère « le test est vu échouer avant la correction » est retiré de la fiche : il décrit une méthode, aucun contrat ne peut le prouver, `drwil verify` le classait `no-proof` et refusait la clôture.
- **Décisions clés** : retrait plutôt que lien à un contrat ou critère `[humain]` (décision du demandeur, 2026-11-10) ; la preuve « vu échouer » reste dans le message du commit du chantier (11 verts et 7 en échec avant, 18 verts après) et dans la recette de correction.
- **Critères et preuves** : correction de fiche seule, sans comportement du code ; la fiche garde un critère, lié à `QUA-290`.
- **Limites connues** : le cadrage a de nouveau produit un critère sans lien ; `verify` ne le dit qu'à la fin de BUILD.
- **Clôturé par** : la branche `detour/critere-sans-preuve`.

## 2026-11-10 — Le test des tranches ne dépend plus des variables du push (2 lots)

- **Ce qui change** : `.githooks/run-checks-shards.test.mjs` retire de son environnement toutes les variables `DRWIL_PUSH_*` en début de fichier ; au push d'un tag seul, `pre-push` exporte `DRWIL_PUSH_TAGS_ONLY` et `DRWIL_PUSH_NO_BRANCH`, `.githooks/run-checks.mjs` se croyait alors « hooké » et n'écrivait plus le fichier de verdicts, ce qui faisait échouer sept tests et refuser le push du tag 0.11.1.
- **Décisions clés** : on neutralise l'environnement du test plutôt que de changer `.githooks/run-checks.mjs`, dont le comportement hooké est voulu ; aucun code produit modifié.
- **Critères et preuves** : `node --test .githooks/run-checks-shards.test.mjs` : 11 verts et 7 en échec avec `DRWIL_PUSH_TAGS_ONLY=1` avant, 18 verts et 0 échec après, avec ou sans les variables ; `GOVERNANCE: PASS (CI pending)` à la clôture.
- **Limites connues** : la publication 0.11.1 est le lot 2, geste humain ; le test instable QUA-268 (`.githooks/create-release.test.mjs`) reste noté en intention.
- **Clôturé par** : la branche `workstream/test-des-tranches-sans-variables-de-push`.

- **Preuve de clôture** : `docs/preuves/test-des-tranches-sans-variables-de-push.md`.

## 2026-11-11 — Les contrôles longs sont repris tant que leurs fichiers n'ont pas changé (5 lots)

- **Ce qui change** : `checks-self-test` sort du moteur vers `.githooks/engine-selftest.mjs` et déclare ses `paths` ; les `paths` de `tests-qua-039` et `tests-qua-047` sont réduits aux fichiers lus (sans `docs/**`) ; `miroirs-gabarit` ne lance plus que `outils/verifier-miroirs.test.mjs` puis `outils/verifier-miroirs.mjs`, sans `reuse: "tree"` ; le garde-fou statique de QUA-141 couvre tout script cité par la commande d'un contrôle. Contrats QUA-292 à QUA-295 (contrôles `tests-qua-292` à `295`).
- **Décisions clés** : D1 à D4 du demandeur (2026-11-11) : `paths` pour `checks-self-test`, resserrement par la liste des fichiers lus, `miroirs-gabarit` réduit, test statique sans traçage des lectures.
- **Critères et preuves** : mesure dans `run-checks.log` : avant, `checks-self-test` rejoué en ~49 s à chaque passe, `tests-qua-039` et `tests-qua-047` invalidés par toute fiche de `docs/` ; après, une passe sans fichier modifié reprend ces trois contrôles (« repris (fichiers du contrôle inchangés) »). `miroirs-gabarit` : sa ligne est nommée « dépôt et gabarit identiques, écarts déclarés (QUA-018) » dans `run-checks.log` (je ne l'avais pas retrouvée sous le nom du contrôle) ; rejoué après le changement du lot 5 en 716 ms, contre ~14 s relevés à la fiche avant le chantier ; sa reprise sur une passe sans changement n'est pas relevée, sa configuration est prouvée par QUA-293 et l'écart de miroir par `outils/verifier-miroirs.test.mjs`. `GOVERNANCE: PASS (CI pending)` avant clôture.
- **Limites connues** : la reprise de `miroirs-gabarit` sur une passe sans changement n'est pas relevée ; la liste des `paths` de `checks-self-test` est large (`packages/**`, `.github/**`…) car les tests des hooks lisent ces fichiers (QUA-013) ; le cache des verdicts en CI et le reste de l'optimisation sont les chantiers suivants de la 0.11.2.
- **Clôturé par** : la branche `workstream/controles-rejoues-reduits`.

- **Preuve de clôture** : `docs/preuves/controles-rejoues-reduits.md`.

## 2026-11-12 — Un fichier de code neuf reste couvert après la clôture de la fiche qui le listait (3 lots)

- **Ce qui change** : `closedBriefPatterns` (`.githooks/scope.mjs`) lit par Git les fiches que la branche a supprimées depuis sa base ; `outsideBriefs` les compte comme couvrantes, donc le job `checks` ne refuse plus un fichier neuf après la clôture, sur GitHub comme sur GitLab. `.githooks/prepare-commit-msg` garde le trailer `Drwil-Brief` du commit qui supprime la fiche active.
- **Décisions clés** : piste (a), lecture par Git de la fiche supprimée ; le correctif de hook passe par la déclaration « Contrats modifiés » de QUA-113 (`.githooks/scope.mjs`, son test, `.githooks/prepare-commit-msg`), sans contrôle désactivé ; QUA-173 précisé et QUA-172 complété (validés par le demandeur le 2026-11-12). Le hook refusant un commit rouge, le test de reproduction et le correctif forment un seul commit.
- **Critères et preuves** : QUA-173 et QUA-016 par `.githooks/scope.test.mjs` (fichier neuf listé par une fiche supprimée couvert, fichier jamais listé refusé, historique illisible sans fiche lue) ; QUA-172 par le test du commit de clôture ; QUA-113 par le test de la déclaration de `.githooks/scope.mjs` et de son test.
- **Limites connues** : `prepare-commit-msg` n'ajoute pas le trailer pendant un rebase ; le support GitLab complet et l'abandon d'un détour restent notés dans `docs/intentions/support-gitlab-et-abandon-de-detour.md`.
- **Clôturé par** : la branche `workstream/fichier-neuf-couvert-apres-cloture`.

- **Preuve de clôture** : `docs/preuves/fichier-neuf-couvert-apres-cloture.md`.

## 2026-11-12 — La couverture de `closedBriefPatterns` ne dépend plus de l'historique de la branche

- **Ce qui change** : `.githooks/scope.test.mjs` importe le vrai `closedBriefPatterns` de `.githooks/scope.mjs` au lieu d'une copie dans le dépôt temporaire, que c8 n'instrumentait pas ; les lignes 178 à 180 sont couvertes sur toute branche, y compris sans fiche supprimée.
- **Décisions clés** : aucun contrôle assoupli (QUA-019) ; `.githooks/scope.test.mjs` gardé à sa version de la branche par la déclaration « Contrats modifiés » (QUA-113).
- **Critères et preuves** : QUA-173 et QUA-004 par `.githooks/scope.test.mjs` (15 tests passent) et la CI de la PR.
- **Limites connues** : aucune.
- **Clôturé par** : la branche `workstream/couverture-de-closedbriefpatterns-en-ci`.

- **Preuve de clôture** : `docs/preuves/couverture-de-closedbriefpatterns-en-ci.md`.

## 2026-11-12 — La fusion automatique et le nettoyage des branches fonctionnent sur GitLab (3 lots)

- **Ce qui change** : `.githooks/merge-auto-forge.mjs` (neuf) donne à `.githooks/merge-auto.mjs` un client gh ou glab choisi par `changeForge` ; sur GitLab la MR est lue par `glab mr view`, mise à jour par `glab mr rebase`, la fusion programmée par `glab mr merge --auto-merge` et relue sur `merge_when_pipeline_succeeds`. `mergedPullRequests` (`.githooks/close-branches.mjs`) interroge `glab mr list --merged` sur GitLab : une MR fusionnée en squash est reconnue, la reprise d'un détour (`.githooks/state-resume.mjs`) et la réouverture (`.githooks/state-reopen.mjs`) suivent. Le rappel d'état dit « MR !n » sur GitLab ; la consigne de fusion automatique, le message d'autorisation de la PR de cadrage, les skills de lancement et de cadrage nomment l'outil de la forge (gh ou glab).
- **Décisions clés** : QUA-058 (une branche dont la PR ou MR est fusionnée est reconnue, squash compris) et QUA-059 (sans l'outil de la forge, seule la fusion classique est reconnue, et le message le nomme) réécrits, validés par le demandeur le 2026-11-12 ; les règles de QUA-161, QUA-162, QUA-163 (fusion automatique), QUA-116 (réouverture), QUA-245 et QUA-247 (reprise d'un détour) et QUA-048 (clôture en un geste, ménage des branches) ont reçu leur pendant GitLab ; leur modification est déclarée dans « Contrats modifiés » sur décision du demandeur (sondage dans le chat, 2026-11-12), règles gardées alignées sur le code GitLab. Hooks corrigés gardés à leur version de la branche par la déclaration « Contrats modifiés » (QUA-113). Bloc scope élargi sur décision humaine : la limite du gabarit `packages/drwil/templates/common/base/docs/projects/kit-mechanics.md`, puis trois limites « Traiter maintenant » au sondage `drwil-limite` (rappel d'état « MR !n », consigne de fusion automatique neutre, skill et message de cadrage).
- **Critères et preuves** : tests des hooks avec un faux glab injecté (`.githooks/merge-auto-forge.test.mjs`, `.githooks/merge-auto.test.mjs`, `.githooks/close-branches.test.mjs`), tests GitHub existants inchangés ; QUA-048 attesté par l'humain le 2026-11-12 (`.drwil/evidence/attestations/QUA-048-2026-11-12T17-39-57-219Z.json`) ; `GOVERNANCE: PASS (CI pending)` à la clôture (258 PASS, 23 ATTESTED).
- **Limites connues** : `glab mr merge --auto-merge` répondant 405 pendant le pipeline est traité comme « fusion non permise », sans attente ; l'abandon d'un détour et l'échec de `glab mr close` restent dans `docs/intentions/support-gitlab-et-abandon-de-detour.md` ; `.githooks/run-checks-pr.mjs` reste GitHub seul (hors périmètre).
- **Clôturé par** : la branche `workstream/support-gitlab-merge-auto`.

- **Preuve de clôture** : `docs/preuves/support-gitlab-merge-auto.md`.

## 2026-11-12 — Un lancement refusé le dit, à l'invite comme au sondage

- **Ce qui change** : cause trouvée — le refus d'un lancement enchaîné à l'invite était jeté par `.githooks/state-cli.mjs` : `settleClosing` (`.githooks/state-transitions.mjs`) renvoie désormais le résultat du lancement, et son refus (arbre sale compris, avec ce qu'il faut faire) s'affiche avant le rappel d'état. Le refus « ✗ » du sondage `/drwil-start` est aussi montré à l'humain par `systemMessage` (`.claude/hooks/prompt-hook.mjs`), plus seulement à l'agent. `.githooks/wait-command.mjs` : plusieurs appels rattachés à la même commande reçoivent tous son verdict au lieu de planter sur ENOENT.
- **Décisions clés** : quatre limites hors cadre traitées sur décision humaine (« Traiter maintenant » au sondage `drwil-limite`) : `.githooks/state-cli.mjs`, `systemMessage` du sondage, sortie figée du test de QUA-072 (rappel au sondage de lancement), `.githooks/wait-command.mjs` à rattachements multiples ; bloc scope élargi en conséquence. Puces « Contrats modifiés » de `.githooks/state-cli.mjs`, `.githooks/wait-command.mjs` et `.githooks/state.test.mjs` validées par le demandeur (QUA-113, fichiers de gouvernance gardés à leur version de la branche). Point 7a de docs/intentions/retours-du-demandeur-0-11-2.md marqué traité.
- **Critères et preuves** : tests du refus de lancement lisible (`.githooks/state.test.mjs`, QUA-179), du `systemMessage` (`packages/drwil/test/claude-hooks.test.mjs`), des rattachements multiples (`.githooks/wait-command.test.mjs`) ; QUA-067 attesté par l'humain le 2026-11-12 (`.drwil/evidence/attestations/QUA-067-2026-11-12T20-41-24-517Z.json`), le banc Gemini n'ayant pas répondu en 300 s sur le poste ; `GOVERNANCE: PASS (CI pending)` à la clôture (258 PASS, 23 ATTESTED, 0 FAIL, 0 MANUAL).
- **Limites connues** : le sondage d'attestation de QUA-067 dans le chat a été refusé deux fois par `.claude/hooks/attest-poll.mjs` sans raison lisible ; repli sur l'attestation au terminal.
- **Clôturé par** : la branche `workstream/lancement-refuse-dit-pourquoi`.

- **Preuve de clôture** : `docs/preuves/lancement-refuse-dit-pourquoi.md`.

## 2026-11-12 — init marque [IA] ce qu'un agent peut faire

- **Ce qui change** : cause trouvée en reproduisant sur un projet neuf (`drwil init` puis `drwil guarantees`) — les fiches de garantie écrites par `packages/drwil/src/guarantees-briefs.ts` marquaient chaque ligne d'index `[humain]`, et leur lot sans marque sous un titre « Lots » que l'enchaînement des lots ne lisait pas. Correctif dans `packages/drwil/src/guarantees-briefs.ts` : le lot et la ligne d'index portent `[IA]`, sous le titre français « Incréments » lu par l'enchaînement ; la décision reste en « Points à trancher » `[décision]`.
- **Décisions clés** : le versionnement est gardé `[humain]`, car il se règle sur la forge (dépôt distant, protection de branche), hors du dépôt. Point 6 de docs/intentions/retours-du-demandeur-0-11-2.md marqué traité.
- **Critères et preuves** : tests des marques `[IA]`/`[humain]` et du titre « Incréments » (`packages/drwil/test/guarantees.test.mjs`) ; QUA-092 attesté par l'humain le 2026-11-12 après un essai réel sur une pile Node et une pile Rust (`.drwil/evidence/attestations/QUA-092-2026-11-12T22-11-08-371Z.json`), le point `/drwil-start` vérifié par l'humain ; `GOVERNANCE: PASS (CI pending)` à la clôture (258 PASS, 23 ATTESTED, 0 FAIL, 0 MANUAL).
- **Limites connues** : la ligne « Unreleased » de `packages/drwil/CHANGELOG.md` n'est pas écrite, le fichier étant hors du bloc scope de la fiche.
- **Clôturé par** : la branche `workstream/init-marque-ia-ce-qui-est-faisable`.

- **Preuve de clôture** : `docs/preuves/init-marque-ia-ce-qui-est-faisable.md`.

## 2026-11-13 — Le contrôle des hooks Claude compile le paquet qu'il teste

- **Ce qui change** : cause reproduite (sans `packages/drwil/dist/`, `npm run test:claude:coverage` échouait sur `ERR_MODULE_NOT_FOUND`) — le script comptait sur `couverture-tests` pour compiler, or ce contrôle est repris d'un verdict précédent sur une PR hors `packages/`. Le script `test:claude:coverage` (`package.json`) compile d'abord (`tsc --build`) ; les `paths` de `couverture-claude` (`.drwil/ia-first.json`) couvrent `packages/drwil/src/**`, les deux `tsconfig.json` et les cinq fichiers de test de sa commande. Même lancement, `dist/` absent : réussi.
- **Décisions clés** : puce « Contrats modifiés » `.githooks/run-checks.mjs` validée par le demandeur le 2026-11-13 ; test de non-régression dans `.githooks/run-checks.test.mjs`, sans ID de contrat dans son titre, car rattacher le fichier au champ Tests de QUA-004 demanderait `docs/contracts.md`, hors du bloc scope.
- **Critères et preuves** : test de non-régression (échoue sur l'état d'avant, passe après) ; `node .githooks/run-checks.mjs` OK ; `GOVERNANCE: PASS (CI pending)` à la clôture (258 PASS, 23 ATTESTED, 0 FAIL, 0 MANUAL) ; CI de la PR et rejeu de la PR #416 à suivre après fusion.
- **Limites connues** : le test de non-régression n'est rattaché à aucun contrat (voir ci-dessus).
- **Clôturé par** : la branche `workstream/couverture-claude-compile-le-paquet`.

- **Preuve de clôture** : `docs/preuves/couverture-claude-compile-le-paquet.md`.

## 2026-11-13 — Le suivi de PR ne dit « verte » que sur la CI de la PR, qu'il attend si elle tarde

- **Ce qui change** : causes reproduites par des tests en échec contre le code d'avant (push seul visible, CI de PR absente puis inscrite, tête de PR en retard, file d'attente au délai, appel bloqué). `bucket` classe `SKIPPED` et `NEUTRAL` en « sauté », jamais réussi ; `ciOf` exige un contrôle réellement réussi et retient la verte, pendant le délai de grâce, tant que des contrôles sautés n'ont aucun run du même nom (run sauté d'un push avant celui de la PR) ; `watch` n'énonce « verte », « rouge » ou « fusionnée » que si la tête de la PR est le commit local de sa branche, attend 3 minutes (dans le délai global) une CI pas encore inscrite, sur GitHub comme sur GitLab, et nomme au délai les contrôles en cours et ceux en file d'attente, sans relance ; `ghJson`, `ghRun` et `glabRun` ont un délai de 60 s, un appel coupé valant « non exécuté ». Les lectures de la forge (`ghJson`, `bucket`, `ciOf`, `look`, `localTip`, `lookGitlab`) rejoignent `.githooks/merge-auto-forge.mjs`, réexportées par `.githooks/pr-watch.mjs`, pour tenir le plafond de 200 lignes (QUA-001) ; `lookMr` leur est passé en paramètre (l'importer bouclait sur `.githooks/close.mjs`). QUA-100 réécrit.
- **Décisions clés** : la tête de PR se compare au commit local de la branche de la PR (`HEAD` quand on est dessus), pas à `HEAD` seul : une session sur `master` qui suit la PR par son numéro n'attend pas 30 minutes ; branche absente en local, rien à comparer. Dans la fiche, `QUA-100` passe en dernière preuve de deux critères (queue de preuve, hors de l'empreinte d'acceptation) : `verify` lisait `QUA-013`, attesté par un humain, et les jugeait « non durables ».
- **Critères et preuves** : tests de `.githooks/pr-watch.test.mjs` et `.githooks/merge-auto-forge.test.mjs` (100 % des lignes et branches des deux hooks) ; `node .githooks/run-checks.mjs` OK ; `GOVERNANCE: PASS (CI pending)` à la clôture (258 PASS, 23 ATTESTED, 0 FAIL, 0 MANUAL).
- **Limites connues** : si le run de la PR n'apparaît pas dans les 3 minutes, le seul run sauté du push (avec ses jobs réussis) est jugé vert ; un `gh pr merge` coupé au délai est dit « refusé » (code 1) par `.githooks/merge-auto.mjs`, hors du cadre, jamais un succès.
- **Clôturé par** : la branche `workstream/pr-watch-attend-la-ci`.

- **Preuve de clôture** : `docs/preuves/pr-watch-attend-la-ci.md`.

## 2026-11-13 — Le cache de verdicts de la CI est de nouveau sauvegardé à chaque fusion

- **Ce qui change** : cause reproduite — sur le push de `afb44e5` (fusion #420), l'étape « Sauvegarder les verdicts de la branche principale » était sautée avec toute la passe, l'arbre étant déjà prouvé par la CI verte de la PR ; le dernier cache `run-checks-verdicts-*` datait du 2026-11-08, et chaque PR restaurait par le préfixe un cache de plus en plus ancien et rejouait presque tout (8 min pour la PR #405, documentation seule). Dans `.github/workflows/ia-first.yml`, la PR garde ses verdicts juste après sa passe (avant le rejeu QUA-113) dans l'artefact de l'arbre prouvé ; le push sauté, après comparaison des arbres, les copie puis l'étape de sauvegarde les enregistre sous le sha poussé (`::warning::` si absents ou illisibles) — QUA-296. Sur une PR, l'étape « Âge du cache de verdicts restauré » écrit au journal le commit du cache et son retard en commits sur la base, ou son absence, sans bloquer — QUA-297. Même changement dans le gabarit GitHub livré (`packages/drwil/templates/common/ci/github/.github/workflows/ia-first.yml`) : le job `plan` passe les verdicts de la preuve `proven-tree` au job `checks` par l'artefact `proven-verdicts`, `checks` restant le seul écrivain du cache ; gabarit tenu à 200 lignes (QUA-157). CHANGELOG « Unreleased » et `docs/projects/kit-mechanics.md` (section 4) à jour.
- **Intention couverte** : « le cache de verdicts de la CI retombe sur le bon commit de la branche principale » (constat du suivi de la PR #405 : clé exacte du cache introuvable, repli sur un cache 165 commits plus ancien, `tests-qua-013` et `tests-qua-015` rejoués ; cause racine : sauvegarde sautée avec la passe au push sur arbre prouvé), entièrement couverte par ce chantier (D1 sauvegarde au push sauté, D2 pas de repli par l'API, D3 âge du cache au journal) : retirée.
- **Décisions clés** : D1 à D3 tranchées par le demandeur le 2026-11-11. `QUA-250` modifié sur son oui le 2026-11-13 (« Contrats modifiés ») : un push sauté sur arbre prouvé sauvegarde aussi les verdicts, ceux de la PR fusionnée, jamais relus par cette PR (exception QUA-296). Le sha du cache est extrait par `${CLE##*-}` pour ne pas écrire « run-checks » dans le script (le test QUA-250 filtre par texte).
- **Critères et preuves** : tests QUA-296 et QUA-297 dans `.github/scripts/workflows-yaml.test.mjs` (dépôt et gabarit, en échec sur l'ancien workflow ; QUA-297 joue le script par bash sur un dépôt git temporaire) ; QUA-013 et QUA-019 attestés par l'humain le 2026-11-13 (`.drwil/evidence/attestations/QUA-013-2026-11-13T17-19-31-090Z.json`, `.drwil/evidence/attestations/QUA-019-2026-11-13T17-19-04-001Z.json`) ; `GOVERNANCE: PASS (CI pending)` à la clôture (260 PASS, 23 ATTESTED, 0 FAIL, 0 MANUAL). Le critère [humain] de durée du job `checks` d'une PR de documentation seule (8 min sur la PR #405 avant) se mesure après la fusion : cache sauvegardé à la première fusion, puis durée d'une PR de documentation suivante.
- **Limites connues** : la première fusion après ce chantier ne sauvegarde rien si sa PR a été prouvée par une CI d'avant le correctif (preuve sans verdicts : avertissement attendu) ; la CI GitLab du gabarit n'est pas concernée (hors périmètre).
- **Clôturé par** : la branche `workstream/cache-des-verdicts-de-ci-retabli`.

- **Preuve de clôture** : `docs/preuves/cache-des-verdicts-de-ci-retabli.md`.

## 2026-11-13 — Détour de docs/projects/unreleased-en-fin-de-build.md : test QUA-268 instable sur un chemin temporaire contenant « CI »

- **Ce qui change** : dans `.githooks/create-release.test.mjs`, l'assertion « réglage absent — la CI n'est pas lue » (QUA-268) retire les chemins temporaires (`tmpdir()`) de la sortie avant de chercher `/CI|requiredOs/` ; l'assertion elle-même est inchangée.
- **Décisions clés** : cause reproduite — la CI de la PR #423 a échoué sur un nom aléatoire `create-release-2XsCIS` contenant « CI » ; défaut préalable, hors du cadrage du chantier, d'où ce détour. Pas de changement de règle (test de hook corrigé, autant d'assertions).
- **Critères et preuves** : test vu échouer avant la correction avec `TMPDIR` contenant « CI », passe après ; fichier complet vert (28 tests).
- **Limites connues** : d'autres assertions `doesNotMatch` sur une sortie contenant des chemins temporaires pourraient avoir le même défaut ; seule celle-ci a été vue échouer.
- **Clôturé par** : la branche `detour/ci-dans-chemin-temporaire`.

## 2026-11-13 — La ligne « Unreleased » du changelog s'écrit en fin de BUILD

- **Ce qui change** : la consigne d'état BUILD (français et anglais, `.githooks/state-context-texts.mjs`) demande la ligne « Unreleased » du changelog dans le dernier lot quand le chantier change ce que voit l'utilisateur ; le rappel CLOSING ne la demande plus dans le commit de clôture, que la barrière de périmètre de CLOSING refusait (`.githooks/scope-gate.mjs`, liste fermée inchangée — QUA-016). L'en-tête « Unreleased » de `packages/drwil/CHANGELOG.md` et les recettes `docs/recipes/working-with-branches.md` et `docs/recipes/create-a-release.md` disent la même chose. `node .githooks/close.mjs --check` signale, sans bloquer, une branche qui change du code livré (fichiers du dossier d'un changelog hors tests, Markdown, `docs/` et dossiers en point) sans toucher la section « Unreleased » de ce changelog, et rien sans changelog — QUA-040. Lignes manquantes des trois chantiers du 2026-11-12 (fusion automatique GitLab, lancement refusé dit, marques [IA] d'`init`) ajoutées. Gabarit puis `npm run installer-depot` (QUA-018).
- **Intention couverte** : RSK-3 de `docs/audit-risques.md` et OPT-5 de `docs/decouverte-valeur.md` (scans du 2026-11-12 : la consigne « Unreleased » au commit de clôture ne se suivait pas sans contournement), entièrement couverts ; leur suite donnée renvoie à cette entrée.
- **Décisions clés** : 2026-11-13, la ligne s'écrit en fin de BUILD plutôt que d'admettre le changelog en CLOSING (option écartée) ; signal non bloquant. `QUA-040` modifié sur le oui du demandeur le 2026-11-13 (« Modifié » du contrat). Le README et la carte, de même logique, restent hors périmètre.
- **Critères et preuves** : tests QUA-040 dans `.githooks/state.test.mjs` (consignes BUILD et CLOSING ; signal : code livré sans ligne, ligne hors section, ligne non commitée, changelog d'un paquet, sans changelog), en échec contre le code d'avant ; QUA-048 attesté par l'humain le 2026-11-13 (`.drwil/evidence/attestations/QUA-048-2026-11-13T18-26-55-274Z.json`) ; `GOVERNANCE: PASS (CI pending)` à la clôture (260 PASS, 23 ATTESTED, 0 FAIL, 0 MANUAL).
- **Limites connues** : le signal compare la section « Unreleased » à celle de la base de la branche, pas la pertinence de la ligne écrite ; la carte et le README gardent leur rappel en CLOSING.
- **Réouverture** : 2026-11-13, la CI de la PR #423 a échoué sur un test instable sans rapport avec le chantier (QUA-268, nom de dossier temporaire contenant « CI ») ; chantier rouvert (QUA-116), défaut corrigé par le détour `ci-dans-chemin-temporaire` (PR #424, fusionnée). La branche, rebasée en local seulement sur la branche principale pour reprendre après le détour, est poussée sans force sous le nom `workstream/unreleased-en-fin-de-build-2` (nouvelle PR) ; la PR #423 est fermée et sa branche distante laissée intacte. Re-vérifié : `GOVERNANCE: PASS (CI pending)` (260 PASS, 23 ATTESTED, 0 FAIL, 0 MANUAL).
- **Clôturé par** : la branche `workstream/unreleased-en-fin-de-build` (poussée en `workstream/unreleased-en-fin-de-build-2`).

- **Preuve de clôture** : `docs/preuves/unreleased-en-fin-de-build.md`.

## 2026-11-14 — La fusion automatique est le comportement par défaut, sans sondage

- **Ce qui change** : `.githooks/merge-auto.mjs` programme la fusion sans autorisation, pour la seule PR (MR) de la branche git courante, et refuse tant que la marque `merge_cancelled` est présente ; plus de sondage `drwil-merge` au lancement ni `drwil-scope` en fin de cadrage (hook `merge-poll` et module `state-merge` supprimés) ; toute PR, code ou documentation, part en fusion automatique ; `start` au terminal ne pose plus « Retapez MERGE » ; l'outil d'état n'écrit plus `auto_merge`, `queue_merge` ni `scoping_merge`, un état ancien qui les porte reste valide ; un contrat retiré reste au registre, champ « Retiré », jamais compté PASS ni ATTESTED (QUA-298, nouveau) ; skills, sections 6 à 8, `AGENTS.md`, recettes, `drwil serve`, README et changelog à jour.
- **Intention couverte** : point 4 de docs/intentions/retours-du-demandeur-0-11-2.md (fusion automatique par défaut), marqué fait.
- **Décisions clés** : 2026-11-12, fusion inconditionnelle sans réglage. 2026-11-13, décisions du demandeur : QUA-189 et QUA-265 retirés (champ Retiré, contrôles retirés) ; QUA-162 durci (PR d'une autre branche refusée) ; QUA-181 garde son garde-fou ; QUA-099 réécrit (« toute PR, code ou documentation, part en fusion automatique, sans question ») ; modifiés aussi QUA-037, QUA-050, QUA-142, QUA-147, QUA-163, QUA-164, QUA-165, QUA-180, QUA-187, QUA-188, QUA-247, QUA-266 ; hooks déclarés gardés à leur version de la branche (QUA-113), dont `.githooks/merge-auto-forge.test.mjs` sur le oui du 2026-11-13. Élargissements du périmètre, chacun dans un commit de cadrage séparé : `packages/drwil/src/closure.ts`, la recette des branches, `packages/drwil/src/coverage.ts`, `packages/drwil/src/doctor.ts` ; puis, sur les réponses « Traiter maintenant » des sondages des limites, `.githooks/state-cli.mjs` et son test, la section 6, le menu du skill `drwil` et `docs/features.md`, le code mort de fusion (`drwil serve`, le module `state-merge`, `kit-mechanics.md`), la documentation visiteur (`README.md`, `packages/drwil/README.md`, recette `adopt-the-kit`) et le paramètre `autoMerge` mort (`.githooks/worktree.mjs`, `.githooks/state-draft.mjs`).
- **Critères et preuves** : tests de `.githooks/merge-auto.test.mjs`, `.githooks/merge-auto-forge.test.mjs`, `.githooks/state.test.mjs`, `.githooks/contracts.test.mjs`, `packages/drwil/test/kit.test.mjs`, `packages/drwil/test/guarantees.test.mjs`, `packages/drwil/test/portable-polls.test.mjs` ; `drwil verify --evidence` : `GOVERNANCE: PASS (CI pending)` ; QUA-048, QUA-063, QUA-067, QUA-175, QUA-236 et QUA-276 réattestés par l'humain le 2026-11-13 (`.drwil/evidence/attestations/`).
- **Limites connues** : le message de `resume` cite encore la fusion automatique parmi les décisions à redemander avant de dire qu'il n'y a rien à redemander (texte de QUA-245 inchangé) ; le test QUA-272 de `drwil serve --detach` a échoué une fois sous charge au pre-commit, vert rejoué seul ; aucun essai interactif réel des sondages hors Claude Code.
- **Clôturé par** : la branche `workstream/fusion-automatique-par-defaut`.

- **Preuve de clôture** : `docs/preuves/fusion-automatique-par-defaut.md`.

## 2026-11-14 — Une attestation ne tombe plus pour un changement sans rapport avec son objet

- **Ce qui change** : `outils/inventaire-attestations.mjs` donne, par contrat qui déclare `**Couvre**`, ses fichiers couverts, ses attestations archivées et les commits qui ont changé chaque fichier couvert depuis une date, sans rien écrire (QUA-299, nouveau). QUA-013 (contrôle non exécuté n'est pas passé) et QUA-175 (aucun agent ne peut écrire l'acceptation des critères) passent en test en dur, sans `**Manuel**` ni `**Couvre**`. Les `**Couvre**` de QUA-048, QUA-064, QUA-066, QUA-067 et QUA-234 sont resserrés sur leurs modules dédiés : `usesClaudeTree` passe dans `packages/drwil/src/config-tools.ts`, les textes du rapport de défaut dans `packages/drwil/src/cli-report-texts.ts`, sans changement de comportement ; la source de vérité de QUA-231 suit. QUA-081 est inchangé.
- **Intention couverte** : docs/intentions/attestations-qui-tombent-pour-leur-objet.md (OPT-4 de `docs/decouverte-valeur.md`), marquée faite.
- **Décisions clés** : 2026-11-13, contrat par contrat plutôt qu'une règle générale ; test en dur quand le jugement est mécanique (QUA-013, QUA-175), module dédié sinon ; QUA-081 non affaibli. 2026-11-14, sur les sondages du demandeur : limite QUA-231 (source de vérité qui citait encore `packages/drwil/src/cli-texts.ts`) « Traiter maintenant », et `.githooks/state.test.mjs` déclaré dans « Contrats modifiés ».
- **Critères et preuves** : tests de `outils/inventaire-attestations.test.mjs`, `packages/drwil/test/kit.test.mjs`, `.githooks/state.test.mjs`, `packages/drwil/test/report.test.mjs` ; `drwil verify --evidence` : `GOVERNANCE: PASS (CI pending)` ; QUA-048, QUA-064, QUA-066, QUA-067 et QUA-234 réattestés par l'humain le 2026-11-14, une dernière fois pour le changement de leur contrat (`.drwil/evidence/attestations/`).
- **Limites connues** : le sondage d'attestation dans le chat a été refusé par le hook sans cause dite (PostToolUse, message générique) ; repli au terminal — couvert le 2026-11-17 (journal, « Le refus du sondage d'attestation dit sa cause et se rejoue »). Une marque `[humain]` placée entre le tiret et l'ID de preuve d'un critère (« — [humain] `QUA-…` ») change l'empreinte des critères acceptés (`.githooks/state-acceptance.mjs` retire la preuve avant la marque) : la clôture a refusé jusqu'à ce que la marque passe en tête du critère. Doublon de clés d'un ancien `tests-qua-207` dans l'objet de `tests-qua-269` de `.drwil/ia-first.json`, sans effet, non corrigé.
- **Clôturé par** : la branche `workstream/attestations-qui-tombent-pour-leur-objet`.

- **Inventaire avant** (lot 1, `node outils/inventaire-attestations.mjs --depuis 2026-10-22`, le 2026-11-14 ; 26 contrats déclarent `**Couvre**`) : attestations archivées, commits (fusions exclues) sur l'ensemble des fichiers couverts, puis par fichier.

  | Contrat | Attestations | Commits | Fichiers couverts (commits) |
  |---|---|---|---|
  | QUA-013 | 21 | 18 | `.github/workflows/ia-first.yml` 14, `packages/drwil/src/verdict.ts` 4 |
  | QUA-015 | 9 | 6 | `.githooks/briefs.mjs` 6 |
  | QUA-018 | 5 | 6 | `outils/miroirs.json` 6 |
  | QUA-019 | 9 | 16 | `.githooks/pre-commit` 0, `.githooks/pre-push` 2, `.github/workflows/ia-first.yml` 14 |
  | QUA-041 | 1 | 34 | `README.md` 17, `packages/drwil/README.md` 23 |
  | QUA-048 | 14 | 26 | `.githooks/close-branches.mjs` 2, `.githooks/close.mjs` 13, `.githooks/state.mjs` 14 |
  | QUA-060 | 3 | 3 | `outils/banc-agents.mjs` 3 |
  | QUA-063 | 9 | 10 | `docs/ia-first/6-limits-and-tool-compatibility.md` 10 |
  | QUA-064 | 11 | 12 | `packages/drwil/src/config.ts` 6, `packages/drwil/src/drift.ts` 1, `packages/drwil/src/essentials.ts` 1, `packages/drwil/src/render.ts` 5, `packages/drwil/templates/common/tools/copilot/.github/hooks/drwil.json` 3 |
  | QUA-066 | 10 | 7 | `packages/drwil/src/config.ts` 6, `packages/drwil/templates/common/tools/gemini/.gemini/settings.json` 3 |
  | QUA-067 | 11 | 18 | `.claude/hooks/scope-reminder.mjs` 0, `.githooks/state-cli.mjs` 8, `.githooks/state.mjs` 14 |
  | QUA-069 | 1 | 11 | `.githooks/state-cli.mjs` 8, `packages/drwil/templates/common/tools/copilot/.github/hooks/drwil.json` 3 |
  | QUA-092 | 9 | 11 | `packages/drwil/src/guarantees-briefs.ts` 2, `packages/drwil/src/guarantees-forge-texts.ts` 2, `packages/drwil/src/guarantees-forge.ts` 4, `packages/drwil/src/guarantees-layers.ts` 3, `packages/drwil/src/guarantees-table.ts` 3, `packages/drwil/src/guarantees-texts.ts` 2, `packages/drwil/src/guarantees-tools.ts` 2, `packages/drwil/src/guarantees-verify.ts` 2, `packages/drwil/src/guarantees.ts` 6 |
  | QUA-106 | 0 | 5 | `docs/benchmark-protocole.md` 4, `outils/banc-juge.mjs` 4 |
  | QUA-122 | 9 | 1 | `docs/mesures-ci-reference.md` 1 |
  | QUA-150 | 15 | 35 | `.githooks/engine.test.mjs` 20, `outils/banc-agents.test.mjs` 6, `outils/banc.test.mjs` 10 |
  | QUA-151 | 7 | 18 | `.githooks/pre-push` 2, `.githooks/run-checks.mjs` 16 |
  | QUA-175 | 8 | 15 | `.githooks/state-acceptance.mjs` 2, `.githooks/state.mjs` 14 |
  | QUA-218 | 2 | 5 | `INSTALL.md` 5 |
  | QUA-234 | 7 | 8 | `packages/drwil/src/cli-report.ts` 1, `packages/drwil/src/cli-texts.ts` 8, `packages/drwil/templates/common/base/docs/recipes/report-a-kit-defect.md` 1 |
  | QUA-236 | 7 | 22 | `packages/drwil/src/attest-portable.ts` 3, `packages/drwil/src/attest.ts` 3, `packages/drwil/src/cli-cursor.ts` 3, `packages/drwil/templates/common/base/docs/recipes/adopt-the-kit.md` 19 |
  | QUA-240 | 0 | 8 | `packages/drwil/src/cli-contracts.ts` 2, `packages/drwil/src/cli-texts.ts` 8 |
  | QUA-241 | 0 | 8 | `packages/drwil/src/cli-contracts.ts` 2, `packages/drwil/src/cli-texts.ts` 8 |
  | QUA-242 | 0 | 8 | `packages/drwil/src/cli-contracts.ts` 2, `packages/drwil/src/cli-texts.ts` 8 |
  | QUA-243 | 0 | 8 | `packages/drwil/src/cli-contracts.ts` 2, `packages/drwil/src/cli-texts.ts` 8 |
  | QUA-276 | 4 | 7 | `packages/drwil/serve/page.html` 7 |

- **Confirmation du tableau de la fiche** (lot 1) : pour les sept contrats visés (QUA-013, QUA-048, QUA-064, QUA-066, QUA-067, QUA-175, QUA-234), le fichier carrefour est le fichier couvert le plus changé (ou à égalité) et aucun ne porte l'objet jugé : `usesClaudeTree` est dans `packages/drwil/src/config.ts` (à déplacer), le rendu de Gemini dans `packages/drwil/src/render-gemini.ts`, aucun format de Gemini dans `.githooks/state.mjs`, qui ne fait qu'appeler `.githooks/state-acceptance.mjs` pour l'acceptation, et les textes du rapport de défaut dans `packages/drwil/src/cli-texts.ts` (à déplacer) : aucune puce « Contrats modifiés » retirée. Les écarts avec le relevé du 2026-11-13 (QUA-013 : 21 attestations au lieu de 20, 18 commits au lieu de 15…) viennent des réattestations depuis et du décompte (fusions exclues, commits distincts sur l'ensemble). Aucun autre contrat désigné : QUA-240 à QUA-243 couvrent `packages/drwil/src/cli-texts.ts` sans `**Manuel**` (aucune attestation, rien ne retombe) ; QUA-151 couvre `.githooks/run-checks.mjs`, son objet même ; QUA-019, QUA-092, QUA-150 et QUA-236 sont hors périmètre par la fiche.

- **Inventaire après** (lot 2, `node outils/inventaire-attestations.mjs --depuis 2026-10-22`, le 2026-11-14, avant le commit du lot ; 24 contrats déclarent `**Couvre**` : QUA-013 et QUA-175, passés en test en dur, n'en déclarent plus). Pour les cinq contrats resserrés, les commits sur l'ensemble des fichiers couverts passent de 26 à 14 (QUA-048), de 12 à 10 (QUA-064), de 7 à 3 (QUA-066), de 18 à 8 (QUA-067) et de 8 à 1 (QUA-234) ; les fichiers neufs `packages/drwil/src/config-tools.ts` et `packages/drwil/src/cli-report-texts.ts` n'ont encore aucun commit.

  | Contrat | Attestations | Commits | Fichiers couverts (commits) |
  |---|---|---|---|
  | QUA-015 | 9 | 6 | `.githooks/briefs.mjs` 6 |
  | QUA-018 | 5 | 6 | `outils/miroirs.json` 6 |
  | QUA-019 | 9 | 16 | `.githooks/pre-commit` 0, `.githooks/pre-push` 2, `.github/workflows/ia-first.yml` 14 |
  | QUA-041 | 1 | 34 | `README.md` 17, `packages/drwil/README.md` 23 |
  | QUA-048 | 14 | 14 | `.githooks/close-branches.mjs` 2, `.githooks/close.mjs` 13 |
  | QUA-060 | 3 | 3 | `outils/banc-agents.mjs` 3 |
  | QUA-063 | 9 | 10 | `docs/ia-first/6-limits-and-tool-compatibility.md` 10 |
  | QUA-064 | 11 | 10 | `packages/drwil/src/config-tools.ts` 0, `packages/drwil/src/drift.ts` 1, `packages/drwil/src/essentials.ts` 1, `packages/drwil/src/render.ts` 5, `packages/drwil/templates/common/tools/copilot/.github/hooks/drwil.json` 3 |
  | QUA-066 | 10 | 3 | `packages/drwil/src/render-gemini.ts` 1, `packages/drwil/templates/common/tools/gemini/.gemini/settings.json` 3 |
  | QUA-067 | 11 | 8 | `.claude/hooks/scope-reminder.mjs` 0, `.githooks/state-cli.mjs` 8 |
  | QUA-069 | 1 | 11 | `.githooks/state-cli.mjs` 8, `packages/drwil/templates/common/tools/copilot/.github/hooks/drwil.json` 3 |
  | QUA-092 | 9 | 11 | `packages/drwil/src/guarantees-briefs.ts` 2, `packages/drwil/src/guarantees-forge-texts.ts` 2, `packages/drwil/src/guarantees-forge.ts` 4, `packages/drwil/src/guarantees-layers.ts` 3, `packages/drwil/src/guarantees-table.ts` 3, `packages/drwil/src/guarantees-texts.ts` 2, `packages/drwil/src/guarantees-tools.ts` 2, `packages/drwil/src/guarantees-verify.ts` 2, `packages/drwil/src/guarantees.ts` 6 |
  | QUA-106 | 0 | 5 | `docs/benchmark-protocole.md` 4, `outils/banc-juge.mjs` 4 |
  | QUA-122 | 9 | 1 | `docs/mesures-ci-reference.md` 1 |
  | QUA-150 | 15 | 35 | `.githooks/engine.test.mjs` 20, `outils/banc-agents.test.mjs` 6, `outils/banc.test.mjs` 10 |
  | QUA-151 | 7 | 18 | `.githooks/pre-push` 2, `.githooks/run-checks.mjs` 16 |
  | QUA-218 | 2 | 5 | `INSTALL.md` 5 |
  | QUA-234 | 7 | 1 | `packages/drwil/src/cli-report-texts.ts` 0, `packages/drwil/src/cli-report.ts` 1, `packages/drwil/templates/common/base/docs/recipes/report-a-kit-defect.md` 1 |
  | QUA-236 | 7 | 22 | `packages/drwil/src/attest-portable.ts` 3, `packages/drwil/src/attest.ts` 3, `packages/drwil/src/cli-cursor.ts` 3, `packages/drwil/templates/common/base/docs/recipes/adopt-the-kit.md` 19 |
  | QUA-240 | 0 | 8 | `packages/drwil/src/cli-contracts.ts` 2, `packages/drwil/src/cli-texts.ts` 8 |
  | QUA-241 | 0 | 8 | `packages/drwil/src/cli-contracts.ts` 2, `packages/drwil/src/cli-texts.ts` 8 |
  | QUA-242 | 0 | 8 | `packages/drwil/src/cli-contracts.ts` 2, `packages/drwil/src/cli-texts.ts` 8 |
  | QUA-243 | 0 | 8 | `packages/drwil/src/cli-contracts.ts` 2, `packages/drwil/src/cli-texts.ts` 8 |
  | QUA-276 | 4 | 7 | `packages/drwil/serve/page.html` 7 |

- **Preuve de clôture** : `docs/preuves/attestations-qui-tombent-pour-leur-objet.md`.

## 2026-11-14 — La reprise d'un détour ne réécrit jamais une branche déjà poussée

- **Ce qui change** : `node .githooks/detour.mjs resume` passe dans `.githooks/detour-resume.mjs` (neuf, ré-exporté par `.githooks/detour.mjs`). Une branche de chantier qui a un amont, ou dont l'amont est illisible, reçoit la fusion de la branche principale (commit de fusion, hooks joués, sortie « fusionnée »), jamais un rebase ni un conseil de push forcé ; une branche jamais poussée est rebasée comme avant ; une branche qui contient déjà la branche principale est reprise sans rien rejouer — QUA-050 modifié. Un conflit dont le seul fichier est le journal, pur ajout en fin de fichier des deux côtés, se résout en gardant les deux entrées, celle de la branche principale d'abord ; tout autre conflit est refusé comme avant — QUA-300, nouveau. Toute étape qui échoue remet la branche à son commit d'avant, l'état et la mise de côté inchangés. Recette `docs/recipes/corriger-un-defaut.md`, section 8 des consignes, carte, `docs/projects/kit-mechanics.md` et changelog à jour. Gabarit puis `npm run installer-depot` (QUA-018).
- **Intention couverte** : note du 2026-11-13 de `docs/intentions/notes.md` (« detour.mjs resume impose un rebase… »), promue en fiche et déjà retirée des notes ; entièrement couverte. Le cas d'origine : reprise du chantier `unreleased-en-fin-de-build` (PR #423 remplacée par la #425).
- **Décisions clés** : D1 à D3 du demandeur le 2026-11-13 (« le force est interdit, résoudre proprement ») : fusion d'une branche poussée, conflit du journal résolu en gardant les deux entrées, branche déjà à jour reprise telle quelle ; amont illisible traité comme poussé. Puce QUA-050 et hooks `.githooks/detour.mjs`, `.githooks/detour-texts.mjs` gardés à leur version de la branche (QUA-113), validés le 2026-11-13. Gabarit de `docs/projects/kit-mechanics.md` ajouté au bloc scope par un commit de cadrage séparé, sur la réponse « Traiter maintenant » du 2026-11-14. Les documents livrés (recette, section 8) ne citent pas d'ID : QUA-050 et QUA-300 ne sont pas au catalogue d'un projet installé, dont check-docs refusait la citation.
- **Critères et preuves** : `.githooks/detour-resume.test.mjs` sur de vrais dépôts git avec dépôt distant et vrai hook `prepare-commit-msg` (10 tests QUA-050, 8 tests QUA-300 dont les tests de résolution en échec contre le code d'avant ; les appels git en échec joués par un git du PATH qui échoue sur un seul appel nommé) ; `node .githooks/run-checks.mjs` OK ; `drwil verify --evidence` : `GOVERNANCE: PASS (CI pending)` (263 PASS, 21 ATTESTED, 0 FAIL, 0 MANUAL).
- **Limites connues** : seul le journal des chantiers est résolu, pas d'autre fichier d'ajout ; `resume` ne pousse toujours rien. La recette `corriger-un-defaut` disait encore « mode de fusion décidé au lancement » pour la PR de détour : corrigé en passant (fusion automatique comme toute PR).
- **Réouverture** : 2026-11-14, la CI de la PR #429 a échoué sur la couverture des branches des hooks (100 %, QUA-004) : sept branches de `.githooks/detour-resume.mjs` sans test (amont configuré disparu, journal sans ancêtre des deux côtés, appels git en échec). Chantier rouvert (QUA-116), tests ajoutés sur la même branche, sans réécriture ; couverture du module à 100 %.
- **Clôturé par** : la branche `workstream/reprise-de-detour-sans-reecriture`.

- **Preuve de clôture** : `docs/preuves/reprise-de-detour-sans-reecriture.md`.

## 2026-11-14 — Une couche Node en dette joue ses tests une seule fois pour le seuil et le diff

- **Ce qui change** : pour une couche Node existante en dette, `drwil guarantees` déclare un seul contrôle `coverage-diff-<couche>` (plus de `coverage-<couche>`) : il efface le rapport cobertura, joue `npm test` une fois sous c8 au seuil mesuré (cliquet), puis passe ce rapport à `diff-cover` à 100 % ; `drwil verify` n'exige plus que lui — QUA-301, nouveau ; QUA-093 modifié (règle et source de vérité). La paire `coverage-<couche>` + `coverage-diff-<couche>` exactement générée par le kit est fusionnée en ce contrôle unique (`packages/drwil/src/guarantees-merge.ts`, neuf) ; une paire modifiée à la main n'est jamais réécrite — QUA-302, nouveau. `drwil doctor` signale « Couverture jouée en double » pour chaque paire c8 encore déclarée, de série ou personnalisée, avec la commande unique qui garde les options du demandeur, sans rien écrire (`packages/drwil/src/doctor-coverage.ts`, neuf, qui reçoit aussi les points de couverture des contrats sortis de `packages/drwil/src/doctor.ts`) — QUA-303, nouveau. Python et une couche à 100 % sont inchangés. Carte et changelog (« Unreleased ») à jour.
- **Intention couverte** : docs/intentions/couverture-un-seul-run.md, mise à jour ; reste ouverte pour la seule mesure chez drwil_walk.
- **Décisions clés** : D1 à D5 du demandeur le 2026-11-11 (un contrôle qui enchaîne seuil et diff, ID `coverage-diff-<couche>`, rapport effacé avant le run, fusion par `guarantees` des seules paires de série, `doctor` pour les paires personnalisées) ; « de série » = égalité des commandes avec celles de la table au même seuil et aux mêmes exclusions. Le 2026-11-14, le demandeur a retiré la marque [humain] du critère de mesure (prouvé par QUA-013, entièrement automatisé) et ré-accepté les critères.
- **Critères et preuves** : `packages/drwil/test/guarantees.test.mjs` (QUA-301, QUA-093) et `packages/drwil/test/coverage-merge.test.mjs` (QUA-302 : série, personnalisée, déjà fusionnée, Python, 100 % ; QUA-303 : paire de série et personnalisée signalées, projet fusionné non signalé) ; QUA-092 (dossier vide, garantie de couverture en vrai) réattesté par l'humain après essai réel ; `node .githooks/run-checks.mjs` OK ; couverture du paquet en local au-dessus des seuils (98,9 % lignes, 92,61 % branches, 99,09 % fonctions) ; `drwil verify --evidence` : `GOVERNANCE: PASS (CI pending)` (266 PASS, 21 ATTESTED, 0 FAIL, 0 MANUAL).
- **Limites connues** : le gain chez drwil_walk (au moins 30 s par vérification complète) n'est pas mesuré : à relever à la main après la publication, avant et après dans `run-checks.log`. La place de la marque [humain] dans un critère (entre le tiret et l'ID de preuve) entre dans l'empreinte des critères acceptés : la retirer change l'empreinte et demande une nouvelle acceptation ; déjà notée au chantier des attestations.
- **Clôturé par** : la branche `workstream/couverture-un-seul-run-de-tests`.

- **Preuve de clôture** : `docs/preuves/couverture-un-seul-run-de-tests.md`.

## 2026-11-15 — La consommation de Copilot CLI est mesurée comme celle de Claude Code

- **Ce qui change** : `.githooks/consumption.mjs` lit aussi les sessions locales de Copilot CLI (`~/.copilot/session-state/<session>/events.jsonl`, ou `$COPILOT_HOME/session-state` ; `--copilot-logs` pour un autre dossier) : un événement `session.usage_record` par appel de modèle (jetons, cache lu et écrit, modèle, `accounting.usageId` unique), la branche et le projet lus du dernier `session.start` ou `session.context_changed` ; un journal qui ne cite pas le chemin du projet n'est pas analysé ; aucun contenu de message lu ni écrit. Lecteur `readCopilotLog` et `copilotFolder` dans `.githooks/consumption-log.mjs`. `--record` écrit `source` nommant l'outil (`claude-code-logs`, `copilot-cli-logs`, les deux joints par `+`) et, pour un chantier mené avec les deux outils, `tools` donnant la part de chacun, sans session comptée deux fois — QUA-042 modifié. `drwil serve` montre sous chaque chantier sa répartition par outil (`packages/drwil/src/serve-journal.ts`, `serve/page.html`) ; une ligne ancienne sans outil s'affiche « outil inconnu » ; seuls le nom de l'outil et ses totaux atteignent l'API — QUA-304, nouveau. Recette `track-consumption-per-increment`, compétence `drwil-usage`, rappel CLOSING, README, README du paquet, recette des branches, carte, `docs/projects/kit-mechanics.md` et changelog à jour. Gabarit puis `npm run installer-depot` (QUA-018).
- **Intention couverte** : point 1 de docs/intentions/retours-du-demandeur-0-11-2.md (mesurer la consommation sur Copilot), marqué fait ; l'intention reste ouverte pour ses autres points. docs/intentions/consommation-autres-outils.md réduite à Cursor, Codex et Gemini.
- **Décisions clés** : 2026-11-12, source et centralisation tranchées (journaux de session locaux, un fichier `.drwil/usage.jsonl` par dépôt) ; 2026-11-14, un chantier à deux outils additionne les deux consommations sur une ligne qui nomme chaque outil, et la répartition s'affiche dans `drwil serve` seul (tableau de bord statique non touché) ; 2026-11-15, quatre limites hors cadre (compétence `drwil-usage`, rappel CLOSING, intention des autres outils, doc utilisateur) répondues « Traiter maintenant » au sondage `drwil-limite` et traitées ici, bloc scope élargi par deux commits de cadrage séparés. Hooks `consumption*.mjs` gardés à leur version de la branche (QUA-113), validés le 2026-11-13 ; texte du rappel CLOSING et évolution de QUA-042 validés par le demandeur le 2026-11-15. QUA-276 (page de `drwil serve` utilisable à 360 px) réattesté par l'humain après la répartition par outil.
- **Critères et preuves** : `.githooks/consumption.test.mjs` (lecteur Copilot CLI sur journaux factices, `--copilot-logs`, session sans journal, chantier à deux outils, part illisible ; QUA-042) ; `packages/drwil/test/serve.test.mjs` (répartition par outil, ligne ancienne « outil inconnu », colonnes filtrées ; QUA-304, contrôle `tests-qua-304`) ; `node .githooks/run-checks.mjs` OK ; `drwil verify --evidence` : `GOVERNANCE: PASS (CI pending)` (267 PASS, 21 ATTESTED, 0 FAIL, 0 MANUAL).
- **Limites connues** : Cursor, Codex et Gemini restent estimés à la main (docs/intentions/consommation-autres-outils.md) ; le tableau de bord statique n'affiche pas la répartition par outil. Ce chantier a été mené sous Claude Code seul : sa ligne de `.drwil/usage.jsonl` n'a pas de part Copilot CLI.
- **Clôturé par** : la branche `workstream/consommation-copilot-cli`.

- **Preuve de clôture** : `docs/preuves/consommation-copilot-cli.md`.

## 2026-11-15 — Le coût d'un chantier se répartit entre production, vérification et gouvernance

- **Ce qui change** : l'état de gouvernance garde l'horodatage de chaque transition du chantier en cours (champ `history`, `[{ activity, at, reopened? }]`, `.githooks/state-history.mjs`), ouvert au lancement, complété par chaque `move` et par la réouverture, jamais reconstruit ; un état sans historique reste valide — QUA-305, nouveau. `node .githooks/consumption.mjs` répartit les requêtes de chaque chantier par l'activité de l'état à leur instant (`.githooks/consumption-split.mjs`) : production = BUILD ; vérification = EVIDENCE et VERIFY ; gouvernance = branche de cadrage, SCOPING, CLOSING et tout BUILD qui suit une réouverture ; une requête sans activité connue va dans la part « non attribuée », dite, jamais devinée — QUA-306. `--record` ajoute à la ligne de `.drwil/usage.jsonl` le champ `activities` (tokens pondérés et requêtes par part) sans changer les champs existants ; le tableau de bord statique lit les deux formes — QUA-307. `drwil serve` montre la répartition sous chaque chantier, une ligne ancienne dite non répartie — QUA-308. Les appels de Copilot CLI se répartissent de même ; un appel sans horodatage est compté en « non attribuée », hors temps actif et hors `--since` — QUA-309, et QUA-042 modifié. Le relevé compte les chantiers répartis vers le bilan des 10, puis donne la part moyenne de chaque activité, sans seuil ni refus — QUA-310. Recette `track-consumption-per-increment`, carte, `docs/projects/kit-mechanics.md` et changelog à jour. Gabarit puis `npm run installer-depot` (QUA-018).
- **Intention couverte** : l'intention d'origine (cout-par-activite), entièrement couverte, résumée ici et retirée : découpage par activité de l'état, sans part « décisions humaines » distincte (question 1) ; nouveaux champs de la ligne, rétrocompatibles (question 2) ; 10 chantiers mesurés avant le bilan, sans seuil (question 3) ; Copilot CLI inclus, Gemini, Codex et Cursor laissés à docs/intentions/consommation-autres-outils.md (question 4). La décision D1 de docs/projects/fin-des-sous-agents-de-chantier.md (garder ou retirer les sous-agents de chantier) attend désormais les 10 chantiers répartis.
- **Décisions clés** : D1 à D4 le 2026-11-13 (découpage par activité, champs de la ligne, mesure seule sur 10 chantiers, Copilot CLI inclus) ; D5 le 2026-11-15 (répartition affichée dans `drwil serve`, tableau de bord statique non touché). Hooks `consumption*.mjs` et `state-*.mjs` gardés à leur version de la branche (QUA-113), validés le 2026-11-13 ; évolution de QUA-042 (appel de Copilot CLI sans horodatage compté en « non attribuée », appel sans clé jamais compté) et puces de `.githooks/state.mjs` et `.githooks/dashboard.mjs` (cités, non modifiés) validées par le demandeur le 2026-11-15. QUA-276 (page de `drwil serve` utilisable à 360 px) réattesté par l'humain après la répartition par activité.
- **Critères et preuves** : `.githooks/state.test.mjs` (historique au lancement, aux transitions, à la réouverture, état ancien valide, formes refusées ; QUA-305) ; `.githooks/consumption.test.mjs` (répartition sur journaux et historique fictifs, Copilot CLI, `--since`, ligne consignée, compte vers le bilan ; QUA-306, QUA-307, QUA-309, QUA-310) ; `.githooks/dashboard.test.mjs` (lignes anciennes et nouvelles ; QUA-307) ; `packages/drwil/test/serve.test.mjs` (répartition affichée, ligne non répartie ; QUA-308) ; `node .githooks/run-checks.mjs` OK ; `drwil verify --evidence` : `GOVERNANCE: PASS (CI pending)` (273 PASS, 21 ATTESTED, 0 FAIL, 0 MANUAL).
- **Limites connues** : l'historique ne vit que dans l'état local, non suivi : une reprise sur un clone neuf (`state.mjs resume`) le perd et les requêtes d'avant vont en « non attribuée » ; ce chantier, commencé avant l'historique, a une part non attribuée pour ses requêtes antérieures. Le tableau de bord statique n'affiche pas la répartition. Le bilan des 10 chantiers reste à faire.

- **Preuve de clôture** : `docs/preuves/cout-par-activite.md`.

## 2026-11-16 — Les fichiers dérivés du périmètre sont admis d'office, sans élargissement ni règle touchée

- **Ce qui change** : `.githooks/scope-derived.mjs` (neuf) porte la seule définition du fichier dérivé du scope de la fiche active, admis comme s'il y était cité, dans quatre cas fermés : (1) test qui cite le chemin d'un module cadré ; (2) fichier des champs `**Périmètre**` ou `**Tests**` d'un contrat que la fiche cite ; (3) fichier neuf sur la branche, dans le dossier d'un fichier cadré, nommé d'après lui suivi d'un tiret et importé par lui (sa découpe) ; (4) source de gabarit d'une copie cadrée (`scopeMirrors` à rebours) — QUA-311. La barrière de périmètre l'applique au commit (HEAD et index) et au rejeu (parent et commit jugé, jamais la copie de travail) ; `check-docs` et la garde d'écriture de l'agent sur la copie de travail ; au moindre doute, rien n'est admis. Jamais un fichier de règles (registre, `rulesFiles`, consignes, réglages et hooks des assistants), dont le refus dit qu'il en est un — QUA-312. Chaque admission est dite au commit (tout réglage `scopeGate`) ; `node .githooks/close.mjs` compte et liste les fichiers de la branche admis d'office dans l'entrée du journal (ligne « Admis d'office », absente sans admission), `--check` les annonce — QUA-313. QUA-016 et QUA-173 réécrits : un fichier dérivé, y compris d'une fiche supprimée à la clôture, est couvert. Rappel de cadrage, modèle de fiche, `docs/projects/kit-mechanics.md`, carte et changelog à jour. Gabarit puis `npm run installer-depot` (QUA-018).
- **Intention couverte** : docs/intentions/scope-des-fiches-suit-les-fichiers-decoupes.md, piste (b) livrée, mise à jour et gardée (pistes a et c écartées ; carte, `docs/projects/kit-mechanics.md` et découpe d'un hook restent à citer).
- **Décisions clés** : D1 à D4 le 2026-11-13 (admission d'office par la barrière, quatre cas fermés, jamais un fichier de règles, admission dite au commit et comptée à la clôture). Hooks `.githooks/scope.mjs`, `.githooks/scope-gate.mjs`, `.githooks/scope-gate-texts.mjs`, `.githooks/check-docs-workstreams.mjs`, `.githooks/close.mjs`, `.githooks/close-journal.mjs` et `.githooks/close-texts.mjs` gardés à leur version de la branche (QUA-113), validés le 2026-11-13 ; `.githooks/check-docs.test.mjs` déclaré le 2026-11-16 sur le oui du demandeur. QUA-048 et QUA-067 réattestés par l'humain le 2026-11-16 (`.githooks/close.mjs` et `.claude/hooks/scope-reminder.mjs` modifiés).
- **Critères et preuves** : `.githooks/scope-gate.test.mjs`, `.githooks/scope.test.mjs`, `.githooks/check-docs.test.mjs`, `packages/drwil/test/claude-hooks.test.mjs` (QUA-311, QUA-312, QUA-313, QUA-016, QUA-173) ; `.githooks/close.test.mjs` (compte de la clôture, QUA-313) ; contrôles du commit OK ; `drwil verify --evidence` : `GOVERNANCE: PASS (CI pending)` (276 PASS, 21 ATTESTED, 0 FAIL, 0 MANUAL).
- **Réouverture** (2026-11-16, PR #445) : CI rouge, couverture des branches de `.githooks/close-journal.mjs` sous 100 % (QUA-004) ; les replis impossibles de `branchAdmissions` sur un commit listé sont retirés (un échec de git refuse la clôture, QUA-013), correctif autorisé par l'humain (`node .githooks/detour.mjs allow`) ; `drwil verify --evidence` de nouveau `GOVERNANCE: PASS (CI pending)`.
- **Limites connues** : aucune limite hors cadre relevée. Le compte de la clôture ne compte que les commits portant le trailer de la fiche ; les élargissements et les catégories de limites sont livrés le 2026-12-27 (`QUA-358` à `QUA-360`).

- **Preuve de clôture** : `docs/preuves/perimetre-prevu-au-cadrage.md`.

## 2026-11-17 — Le refus du sondage d'attestation dit sa cause et se rejoue

- **Ce qui change** : le hook Claude Code du sondage d'attestation (`.claude/hooks/attest-poll.mjs`) nomme la cause de chaque refus — champ inattendu (avec ses clés), plusieurs questions, recommandation (avec l'option fautive), résumé différent de la préparation (avec la première ligne qui diffère), préparation absente ou expirée, réponse illisible, preuve ou couverture changée, appel non corrélable — et ce qu'il faut refaire (relancer `drwil attest-poll` et poser le sondage tel quel) ; le refus choisi par l'humain se dit comme tel, distinct d'un refus de forme ; un message du moteur (contrat déjà prouvé, non attestable…) est rendu tel quel. La dernière charge refusée, masquée par `redact` et sans chemin local (`cwd`, `transcript_path`), est écrite sous .drwil/evidence/ (attest-poll-refused.json) et se rejoue telle quelle. La recommandation n'est cherchée que dans les libellés et descriptions des options : un contrat qui cite « (recommandé) » ne fait plus refuser son sondage. Les entrées `AskUserQuestion` de `.claude/settings.json` (gabarit et dépôt) déclarent un `timeout` de 600 s pour la relance de `verify`. QUA-235 réécrit ; changelog à jour. Gabarit puis `npm run installer-depot` (QUA-018).
- **Intention couverte** : RSK-2, RSK-8 et RSK-9 de `docs/audit-risques.md` et OPT-3 de `docs/decouverte-valeur.md`, marqués faits. L'essai interactif réel de docs/intentions/essais-reels-en-attente.md reste à faire (hors périmètre).
- **Décisions clés** : 2026-11-13, nouvelle rédaction de QUA-235 validée au cadrage ; frontière humain/agent inchangée : seul `tool_response.answers` confirme, un message plus précis ne donne rien à confirmer à l'agent.
- **Critères et preuves** : `packages/drwil/test/claude-hooks.test.mjs` — un cas par cause de refus, charge gardée rejouée, résumé citant « (recommandé) » accepté, charge PostToolUse au format réel de Claude Code rejouée jusqu'à l'attestation, `timeout` des deux réglages (QUA-235) ; les nouveaux tests échouaient contre l'ancien hook ; `npm run test:claude:coverage` OK ; `node .githooks/run-checks.mjs` OK ; `drwil verify --evidence` : `GOVERNANCE: PASS (CI pending)` (276 PASS, 21 ATTESTED, 0 FAIL, 0 MANUAL).
- **Limites connues** : aucune limite hors cadre relevée. Les adaptateurs portables (Copilot CLI, Gemini CLI, Codex, client ACP de Cursor) gardent leurs messages de refus, hors périmètre de la fiche. Aucun essai interactif réel du nouveau message.

- **Preuve de clôture** : `docs/preuves/refus-d-attestation-lisible.md`.

## 2026-11-17 — `close.mjs --fix` n'applique que les corrections, une clôture faite n'est pas refusée, un renvoi réorienté reste juste

- **Ce qui change** : `node .githooks/close.mjs --fix` n'écrit plus que les corrections proposées, en CLOSING comme ailleurs (ni preuve, ni fiche supprimée, ni index touché, ni consommation consignée) ; la proposition et `--fix` donnent `node .githooks/close.mjs` à lancer ensuite — QUA-076. `.githooks/close-done.mjs` (neuf) reconnaît une clôture déjà faite sur ses trois traces (fiche absente, preuve écrite, ligne d'index retirée) : relancée, la clôture dit « clôture déjà faite », code 0, sans rien réécrire ni parler d'empreinte ; il porte aussi le signal des critères d'acceptation modifiés depuis leur acceptation, ajouté à `closingReport` (donc à `--check` et au passage vers EVIDENCE), même texte que le refus — QUA-048. `deadReferences` (`.githooks/doc-coherence.mjs`) ne réoriente la fiche close vers le journal que dans un simple renvoi (entre parenthèses, après « voir », « see » ou « cf. », après un tiret en fin de ligne) ; sinon, signal « à réécrire à la main » sans correction — QUA-076. Phrases fausses déjà écrites par une réorientation réécrites (docs/projects/release-feu-vert-et-squash.md, `docs/intentions/garanties-la-suite.md`, docs/intentions/retours-du-demandeur-0-11-2.md, origine de QUA-309). QUA-048 et QUA-076 réécrits ; carte, `docs/projects/kit-mechanics.md` et changelog à jour. Gabarit puis `npm run installer-depot` (QUA-018).
- **Intention couverte** : note du 2026-11-15 de `docs/intentions/notes.md` (chantier consommation-copilot-cli), entièrement couverte et retirée.
- **Décisions clés** : 2026-11-15, les deux voies prises (`--fix` sans mécanique et clôture faite reconnue) ; un renvoi qui n'est pas un simple renvoi est signalé, jamais réécrit par la machine. Les deux critères mécaniques de QUA-048 (clôture faite reconnue, `--check` qui voit les critères modifiés) portent la marque [humain], faute de contrat purement testé : intention notée le 2026-11-17 dans `docs/intentions/notes.md` de séparer QUA-048 en un contrat testé, sans volet humain. QUA-048 réattesté par l'humain le 2026-11-17 par le sondage du chat, sur un essai partiel : `--check` et `--fix` joués dans un projet neuf ; la clôture en CLOSING et sa relance ne sont couvertes que par les tests automatiques.
- **Critères et preuves** : `.githooks/close.test.mjs` (`--fix` en CLOSING sans mécanique, clôture relancée après une clôture faite, `--check` sur critère modifié ; QUA-048, QUA-076) et `.githooks/doc-coherence.test.mjs` (renvoi dans une phrase signalé, renvoi entre parenthèses réorienté ; QUA-076), en échec contre l'ancien code ; `.githooks/close-done.mjs` couvert à 100 % ; `node .githooks/run-checks.mjs` OK ; `drwil verify --evidence` : `GOVERNANCE: PASS (CI pending)` (276 PASS, 21 ATTESTED, 0 FAIL, 0 MANUAL).
- **Limites connues** : aucune limite hors cadre relevée. `.githooks/close.mjs` est au plafond de 200 lignes (QUA-001). L'empreinte des critères elle-même relevait d'un chantier à part, « marque-humain-et-empreinte-des-criteres » (entrée du 2026-11-17 ci-dessous).

- **Preuve de clôture** : `docs/preuves/cloture-fix-une-seule-fois.md`.

## 2026-11-17 — La place de la marque `[humain]` ne change plus l'empreinte des critères acceptés

- **Ce qui change** : dans `criteriaFingerprint` (`.githooks/state-acceptance.mjs`), la marque `[humain]` (`[human]`) est effacée avant la preuve de fin de ligne : en tête du critère, entre le tiret et la preuve (« — [humain] `QUA-013` »), après la preuve ou absente, l'empreinte est la même ; une marque citée entre accents graves reste du texte. `acceptanceCheck` compare aussi l'empreinte enregistrée au calcul d'avant (preuve retirée avant la marque) : un chantier accepté avant la mise à jour se clôt sans nouvelle acceptation ; le repli relit, jamais n'enregistre (QUA-175). QUA-174 réécrit, changelog à jour. Gabarit puis `npm run installer-depot` (QUA-018).
- **Intention couverte** : l'intention « la place de la marque [humain] ne change jamais l'empreinte des critères acceptés », notée le 2026-11-14 après deux clôtures gênées (PR #428 : marque déplacée en tête pour passer ; PR #430 : marque retirée, nouvelle acceptation au terminal) ; entièrement couverte et retirée.
- **Décisions clés** : D1 (2026-11-14), marque effacée avant la preuve, aucune place imposée par `check-docs` ; D2 (2026-11-14), ancienne empreinte relue en repli plutôt qu'exiger aucun chantier en cours à la mise à jour.
- **Critères et preuves** : `.githooks/state.test.mjs` (quatre places de la marque, marque citée en code, repli sur l'ancienne empreinte sans écriture, critère modifié refusé avec les deux calculs ; QUA-174), en échec contre l'ancien code ; `node .githooks/run-checks.mjs` OK ; `drwil verify --agent` : `GOVERNANCE: PASS (CI pending)` (276 PASS, 21 ATTESTED, 0 FAIL, 0 MANUAL).
- **Limites connues** : le repli ne couvre pas une marque retirée d'entre le tiret et la preuve après une acceptation à l'ancien calcul (l'empreinte enregistrée contient la preuve) : une nouvelle acceptation reste demandée dans ce seul cas. L'avertissement du lancement (`.githooks/state-hooks.mjs`, QUA-137) ramène un test cité au module qu'il teste (`.githooks/state.test.mjs` vers `.githooks/state.mjs`) et annonce un refus de clôture que la règle de clôture, qui ne regarde que les fichiers modifiés, ne prononce pas : faux positif, déjà noté le 2026-11-15 dans `docs/intentions/notes.md`, non corrigé ici.

## marque-humain-et-empreinte-des-criteres

- **Preuve de clôture** : `docs/preuves/marque-humain-et-empreinte-des-criteres.md`.

## 2026-11-17 — La fusion d'une PR s'attend sans tourner à vide, et les retouches de cadrage se regroupent

- **Ce qui change** : `node .githooks/pr-watch.mjs` ne rend plus « verte » une PR dont la fusion automatique est programmée (`autoMergeRequest` ; GitLab : `merge_when_pipeline_succeeds`) : il attend la fusion dans le même délai de 30 minutes, « non exécuté » au délai dépassé ; la fusion se lit par git (`mergedInMain` de `.githooks/pr-watch-main.mjs` : tête contenue dans la branche principale distante après `git fetch`, commit de fusion ou avance rapide), même méthode sur GitHub et GitLab, sans attendre l'état de la forge, et le suivi de la CI de la branche principale (QUA-251) part de ce commit ; une PR fermée sans fusion vue reste « fermée sans fusion » — QUA-100 réécrit. Les skills de cadrage et de lancement (gabarit et copies) regroupent d'office les retouches de cadrage d'une conversation sur une branche et une PR, fusion programmée au besoin (lancement qui a besoin d'une de ses fiches, demande de l'humain, proposition en fin d'échange), jamais de push sur une branche dont la fusion est programmée ou faite — QUA-314 créé. Carte et changelog à jour. Gabarit puis `npm run installer-depot` (QUA-018).
- **Intention couverte** : l'intention « attendre la fusion d'une PR sans tourner à vide, et regrouper les retouches de cadrage », notée le 2026-11-14 après huit PR de documentation à la suite (#431 à #438) : CI déjà courte (1 min 40 s pour une PR de doc), temps perdu à relancer `pr-watch` sur une fusion programmée, à attendre l'état « fusionnée » de la forge en retard sur la branche principale (PR #431 et #437), et à payer le circuit d'une PR par retouche de cadrage ; entièrement couverte et retirée.
- **Décisions clés** : D1 (2026-11-14), regroupement d'office des retouches de cadrage, fusion au besoin ; D2 (2026-11-14), même détection par git sur GitHub et GitLab ; D3 (2026-11-14), thème Expérience au quotidien, en tête de file.
- **Critères et preuves** : `.githooks/pr-watch.test.mjs` (fusion programmée suivie jusqu'à la fusion, forge en retard vue fusionnée, GitLab, délai dépassé, `git fetch` en échec, PR fermée sans fusion, `mergedInMain` sur dépôts jetables ; QUA-100 ; skills de cadrage et de lancement livrés, copies identiques ; QUA-314), en échec contre l'ancien code ; couverture 100 % de `.githooks/pr-watch.mjs` et `.githooks/pr-watch-main.mjs` ; `node .githooks/run-checks.mjs` OK ; `drwil verify --agent` : `GOVERNANCE: PASS (CI pending)` (277 PASS, 21 ATTESTED, 0 FAIL, 0 MANUAL).
- **Limites connues** : aucune limite hors cadre relevée. `.githooks/pr-watch.mjs` est à 199 lignes sur un plafond de 200 (QUA-001). Le menu `/drwil` décrit toujours `/drwil-scope` comme la seule mise en fusion automatique de la PR de cadrage, sans le regroupement (hors du bloc scope).

- **Preuve de clôture** : `docs/preuves/attente-de-fusion-courte.md`.

## 2026-11-17 — L'avertissement de lancement nomme le hook réellement cité par le bloc scope (avertissement-de-lancement-juste)

- **Ce qui change** : l'avertissement du lancement (QUA-137, hook modifié non déclaré signalé avant la clôture) nomme chaque fichier de `.githooks/` tel que le bloc `scope` le cite : un fichier de test est nommé comme test, plus renommé en son module, et la puce proposée porte son nom ; le message dit « le bloc scope cite », qu'un test modifié se déclare par son nom ou par celui de son module, et qu'aucune puce n'est due pour un fichier seulement mentionné dans le texte de la fiche. Règle de clôture (`undeclaredHooks`) et rejeu (QUA-113) inchangés. QUA-137 réécrit ; gabarit puis `npm run installer-depot` (QUA-018) ; ligne « Unreleased » du changelog.
- **Intention couverte** : la note du 2026-11-15 (chantier cout-par-activite, puces écrites pour des fichiers non modifiés), retirée de `docs/intentions/notes.md`. Reproduction réelle au lancement de ce chantier : « le cadrage cite `.githooks/state.mjs` » alors que le bloc scope cite `.githooks/state.test.mjs`.
- **Décisions clés** : 2026-11-15, corriger le message, garder la règle de clôture.
- **Critères et preuves** : `.githooks/state.test.mjs` (test cité seul nommé comme test, en échec contre l'ancien code ; puce au nom du test acceptée au lancement et par `undeclaredHooks` ; hook mentionné hors du bloc sans avertissement ; anglais) ; `node .githooks/run-checks.mjs` OK ; `drwil verify --evidence` : `GOVERNANCE: PASS (CI pending)` (277 PASS, 21 ATTESTED, 0 FAIL, 0 MANUAL).
- **Limites connues** : aucune limite hors cadre relevée.

- **Preuve de clôture** : `docs/preuves/avertissement-de-lancement-juste.md`.

## 2026-11-18 — Le plus gros fichier de tests du kit est découpé par thème pour être joué en parallèle (tests-du-kit-decoupes-par-theme)

- **Ce qui change** : les 209 tests de `packages/drwil/test/kit.test.mjs` sont répartis, sans changement, dans dix fichiers `packages/drwil/test/kit-<thème>.test.mjs` (consignes 37, fiches 13, hooks 24, installation 37, mise-a-jour 18, ci 15, modules 16, verify 27, verify-reprise 11, attestation 11) ; leurs helpers partagés sortent dans `packages/drwil/test/kit-commun.mjs`. QUA-315 créé : un test de non-perte compare les fichiers du kit à l'inventaire figé avant la découpe (`packages/drwil/test/decoupe-kit.inventaire.json`). Contrôles `tests-<ID>`, champs **Tests**, **Source de vérité** et **Périmètre** de `docs/contracts.md`, `paths` de `tests-qua-212`, `tests-qua-160` (qui ne joue plus que `.githooks/state.test.mjs`, seul porteur d'un test QUA-160) et carte d'architecture suivent la découpe. Aucune ligne « Unreleased » : les tests ne sont pas publiés dans le paquet.
- **`packages/drwil/test/kit.test.mjs` gardé vide** (un commentaire) : `packages/drwil/README.md`, des intentions et des fiches passées le citent, hors du bloc `scope`, et check-docs refuserait un chemin disparu ; `node --test` le compte comme un test vide qui passe.
- **Intention couverte** : en partie, les notes du 2026-11-07 « Tests de contrat plus rapides » et du 2026-11-08 « Accélérer run-checks » (`docs/intentions/notes.md`, mise à jour).
- **Décisions clés** : 2026-11-11, D1 découper par thème (pas de dépôt git temporaire partagé), D2 dossiers temporaires hors chantier, D3 aucun objectif chiffré ; 2026-11-18, marque `[humain]` retirée du critère du plafond (QUA-013 entièrement automatique).
- **Mesures** (même poste, 8 cœurs, node 26, même `dist`, charge 1 min sous 2,6 ; avant = fichier du commit `faf8ee04`) : avant, `packages/drwil/test/kit.test.mjs` entier 131,3 s ; après, chaque fichier seul : attestation 8,3 s, ci 21,5 s, consignes 4,9 s, fiches 13,3 s, hooks 13,7 s, installation 16,2 s, mise-a-jour 16,6 s, modules 11,5 s, verify-reprise 14,3 s, verify 17,5 s (138 s en série). Plafond retenu : 30 s par fichier joué seul. Suite du paquet (`node --test`, parallélisme par défaut) : 179,4 s avant, 213,4 s après : **aucun gain mesuré sans tranches**, les dix fichiers se disputant les 8 cœurs ; le gain attendu est celui des tranches (chantier 4), qui les répartissent.
- **Limites hors cadre traitées** (« Traiter maintenant » au sondage des limites) : le test de QUA-212 jouait `packages/drwil/test/kit.test.mjs` vidé, et le test de QUA-217 ne jouait rien : tous deux passaient sans jouer aucun test, depuis avant la découpe (le `node --test` relancé héritait de `NODE_TEST_CONTEXT` et sautait ses fichiers ; le motif `^(?!QUA-21x)` rejouait sous node 26 le test lui-même). Ils jouent les fichiers du kit découpé et la suite du moteur, exclusion par `--test-skip-pattern`, et exigent un nombre de tests joués ; corrigé en route, QUA-217 prenait sous un hook git le dossier `git-core` pour le dossier système de git.
- **Réattestations humaines** (2026-11-18) : QUA-150, tombée par ce chantier (`.githooks/engine.test.mjs` couvert, modifié) ; QUA-015, QUA-064, QUA-066 et QUA-067, trouvées en attente à la vérification.
- **Critères et preuves** : `packages/drwil/test/decoupe-kit.test.mjs` (QUA-315, vert à chaque commit de déplacement) ; mesures ci-dessus ; `node .githooks/run-checks.mjs` OK ; `drwil verify --evidence` : `GOVERNANCE: PASS (CI pending)` (278 PASS, 21 ATTESTED, 0 FAIL, 0 MANUAL).
- **Limites connues** : la suite du paquet jouée seule n'est pas plus courte ; les fichiers laissés dans le dossier temporaire par les tests restent hors chantier (D2).

- **Preuve de clôture** : `docs/preuves/tests-du-kit-decoupes-par-theme.md`.

## 2026-11-19 — Tout geste humain se fait aussi depuis le chat, et l'attestation se fait par lot (gestes-humains-depuis-le-chat)

- **Ce qui change** : chaque geste humain encore au terminal a son sondage du chat, préparé par l'outil et lu par le hook, le terminal restant possible. Attestation par lot : `drwil attest-poll ID1 ID2 …` (4 ID au plus) prépare un sondage `drwil-attest` à choix multiple, chaque ID coché attesté à part (`.claude/hooks/attest-batch.mjs`) ; `drwil attest ID1 ID2 …` au terminal. Acceptation des critères : `node .githooks/state.mjs poll accept`, sondage `drwil-accept`, écrit par le seul hook `.claude/hooks/accept-poll.mjs`. Verdict de recette : `node .githooks/release-verdict-poll.mjs`, sondage `drwil-verdict` (`.claude/hooks/verdict-poll.mjs`). Transitions humaines et oui au détour : `node .githooks/state.mjs poll move|detour`, sondages `drwil-move` et `drwil-detour`. Les cinq passent par un socle commun, `.claude/hooks/prepared-poll.mjs` (préparation liée à la session et à l'appel, consommée une fois, une heure au plus, chaque refus nommé).
- **Copilot CLI** : cause de la lecture manquée trouvée dans ses journaux de session (CLI 1.0.112) : `ask_user` prend `message` / `requestedSchema`, le preToolUse natif porte `toolCalls[]` ; l'attestation portable ne préparait donc jamais rien. `.claude/hooks/copilot-polls.mjs` convertit un sondage préparé en `ask_user` et l'événement natif en forme Claude Code, pour les cinq sondages ; `drwil attest-poll <ID> --tool copilot`.
- **Contrats réécrits** (champ « Modifié ») : QUA-235, QUA-175, QUA-053, QUA-117, QUA-063, puis, limites traitées, QUA-174 et QUA-050.
- **Limites hors cadre traitées** (« Traiter maintenant », 2026-11-19) : `paths` des contrôles `tests-qua-235` et `tests-qua-117` ; clôture sur critères modifiés qui cite le sondage `drwil-accept` ; règle « Human gestures » (section 8) et `AGENTS.md` ; recettes du oui au détour ; message `humanDecision` ; origine `copilot-poll` des attestations (`packages/drwil/src/evidence.ts`) ; `packages/drwil/README.md`.
- **Intention couverte** : la note du 2026-11-07 « Gestes humains depuis le chat » (retirée de `docs/intentions/notes.md` au lot 5) ; partie Copilot de docs/intentions/sondage-worktree-copilot-cli.md mise à jour (cause trouvée), son essai réel restant ouvert.
- **Décisions clés** : 2026-11-18, P0 de la 0.11.2, tous les gestes sauf l'installation, Claude Code et Copilot CLI ; 2026-11-19, critère Copilot marqué [human], essais interactifs réels sous Copilot CLI et Gemini CLI laissés à l'usage par le demandeur.
- **Réattestations humaines** (2026-11-19, par le sondage du chat) : QUA-236 ; QUA-063 et QUA-067 en un sondage par lot. Banc Gemini relancé ce jour : « non testé », l'API Google répondant 503 (modèle surchargé) avant tout hook.
- **Critères et preuves** : tests des hooks (`packages/drwil/test/claude-hooks.test.mjs`, `packages/drwil/test/portable-attest.test.mjs`), `.githooks/state.test.mjs`, `.githooks/detour.test.mjs`, `.githooks/release-verdict.test.mjs`, `.githooks/close.test.mjs` ; `node .githooks/run-checks.mjs` OK ; `drwil verify --evidence` : `GOVERNANCE: PASS (CI pending)` (278 PASS, 21 ATTESTED, 0 FAIL, 0 MANUAL).
- **Réouverture** (2026-11-19, PR #456) : CodeQL `js/incomplete-sanitization` sur un test QUA-235 Copilot CLI qui altérait le résumé par `replace("\n", …)` ; la ligne « modifié » s'insère désormais par `split` / `toSpliced`, même refus attendu.
- **Limites connues** : aucun essai interactif réel des cinq sondages sous Copilot CLI (matrice « not tested ») ; retrait du protocole à nonce de Copilot noté en intention (docs/intentions/retrait-nonce-copilot.md) ; dans un sondage, un chemin de l'essai déclaré peut s'afficher `[REDACTED]` (constaté sur QUA-236, non traité à la demande du demandeur) ; le délai du banc des agents tue Gemini en retard, celui-ci se relançant dans un second processus (`outils/banc-agents.mjs`, non traité).

## gestes-humains-depuis-le-chat

- **Preuve de clôture** : `docs/preuves/gestes-humains-depuis-le-chat.md`.

## 2026-11-19 — Le cadrage de documentation se fait dans le dossier d'un chantier en BUILD (cadrage-en-build)

- **Ce qui change** : en BUILD, une fiche (`docs/projects/`) ou une intention (`docs/intentions/`) se crée ou se modifie dans le dossier du chantier, sur sa branche, sans worktree, et fusionne avec sa PR. Le skill `scope-a-workstream` et la section 7 (`docs/ia-first/7-starting-and-closing.md`) le décrivent ; ligne « Unreleased » au changelog.
- **Cause relevée** : la barrière de périmètre commitait déjà fiches et intentions en BUILD (pre-commit réel sur une fiche et une intention d'essai : code 0) ; gênaient le skill, qui exigeait SCOPING, et la clôture, qui refusait toute intention née sur la branche sans réponse « Noter en intention » (QUA-264).
- **Contrats modifiés** : QUA-016, champ Tests (ajout de `.githooks/scope-gate.test.mjs`, trois tests : état et fiche active inchangés, code de la nouvelle fiche refusé, registre refusé hors périmètre), validé par le demandeur le 2026-11-19 ; QUA-264, une intention ajoutée par un commit de cadrage (fiches et intentions seules, sans la fiche active) est exceptée, « Traiter maintenant » restant refusé (champ « Modifié »).
- **Limite hors cadre traitée** (« Traiter maintenant », 2026-11-19) : l'exception de QUA-264 (`.githooks/close-limits.mjs`, gabarit compris), test rouge avant, vert après.
- **Intention couverte** : en partie, `docs/intentions/cadrer-pendant-un-chantier.md` (mise à jour ; reste l'index par fiche, `docs/projects/index-par-fiche.md`).
- **Décisions clés** : 2026-11-12, cadrage de documentation dans le dossier du chantier, sans worktree dédié (P0, 0.11.2).
- **Critères et preuves** : `.githooks/scope-gate.test.mjs` (57 tests), `.githooks/close-limits.test.mjs` (5 tests) ; `node .githooks/run-checks.mjs` OK ; `drwil verify --evidence` : `GOVERNANCE: PASS (CI pending)` (278 PASS, 21 ATTESTED, 0 FAIL, 0 MANUAL).
- **Limites connues** : l'exception de QUA-264 se fonde sur la forme du commit ; une limite commitée seule dans un commit de fiches et d'intentions y échapperait (dit dans le contrat, retenue par la relecture). Le critère « test rouge avant » du lot 1 n'a pas pu l'être pour la barrière, qui acceptait déjà.

## cadrage-en-build

- **Preuve de clôture** : `docs/preuves/cadrage-en-build.md`.

## 2026-11-20 — Détour de docs/projects/controles-contrats-groupes.md : une attestation ne tombe plus quand seul le lanceur équivalent de son contrôle change

- **Défaut** : en basculant les contrôles du dépôt de `node outils/tests-par-fichier.mjs <ID> <fichiers>` au lanceur livré (même ID, mêmes fichiers, même effet : verdict par ID lu dans une exécution par fichier), dix attestations humaines tombaient (empreinte d'effet, version 4).
- **Cause** : `proofFingerprints` (`packages/drwil/src/fingerprint.ts`) hachait la commande telle qu'écrite et les `paths` tels quels, où le fichier du lanceur change aussi.
- **Correction** : une table courte de lanceurs équivalents ramène, avant le hachage, la commande du lanceur livré (éventuellement avec `--runner node`, `--all` valant `--tous`) à la forme historique, et ses fichiers dans les `paths` au fichier historique. Les attestations enregistrées restent valides (aucune empreinte changée avec la déclaration actuelle ; aucune attestation valide ne tombe avec celle du chantier). Toute autre différence (ID, fichiers de tests, dossier, autres paths, autre lanceur) les fait toujours tomber. Test de non-régression (QUA-183), vu échouer avant la correction.
- **Contrats modifiés** : QUA-183 et QUA-184 (champ « Modifié »), validé par le demandeur le 2026-11-20, oui au détour (`detour.mjs allow`) ; ligne « Unreleased » au changelog.
- **Clôturé par** : la branche `detour/attestation-lanceur-equivalent`.

## 2026-11-20 — Les contrôles de contrats lancent chaque fichier de tests une fois par passe, pas une fois par contrat (controles-contrats-groupes)

- **Ce qui est livré** : lot 1, le lanceur groupé `.githooks/contract-tests.mjs` (et ses reporters) : Vitest, Jest ou `node --test` lancé une seule fois par passe pour tous les contrats qui le partagent, verdict par ID, un contrat sans test à son ID ou un lancement qui n'a rien joué en échec, rejoué hors passe (QUA-316, QUA-317) ; recette d'adoption et registre livré en forme groupée. Lot 2, l'e2e n'est plus rejoué en seconde passe : cause reproduite, un contrôle sans `paths` n'a pas d'empreinte propre (QUA-141), la recette fait déclarer ses `paths`. Lot 3, `drwil doctor` signale les contrôles de contrats non groupés et les contrôles CI sans `paths`, avec la forme groupée (QUA-318). Lot 4, une seule couverture sur une couche à 100 % : la paire de série est fusionnée (QUA-302), la paire Vitest réglée à la main est signalée avec sa commande unique (QUA-303). Lot 5, parité des CI livrées GitHub et GitLab : la CI GitLab saute le pipeline de la branche principale dont l'arbre est celui qu'une MR verte a prouvé et sauvegarde quand même ses verdicts, dit la date des verdicts repris, test de parité étape par étape (QUA-319, QUA-250 et QUA-296 modifiés).
- **Limites traitées sur le champ** (huit réponses « Traiter maintenant » au sondage des limites) : `wait-command` lance une commande de plusieurs mots sans interpréteur et transmet le stdin redirigé (QUA-219) ; une seule source pour le lanceur par fichier, les contrôles `tests-<id>` du dépôt, `miroirs-gabarit` et l'autotest des hooks passent par le module livré (`--all`), outils/tests-par-fichier.mjs retiré (QUA-033) ; une couche existante à 100 % n'exige plus que `coverage-<couche>` (QUA-093) ; `doctor --fix` réécrit la forme sûre (QUA-318, QUA-303) ; registre livré en forme groupée ; recette d'adoption, étape 7, citant les points de `doctor` ; texte `twiceDetail` de `doctor` sur la paire Vitest ; `docs/features.md` dit le saut du push prouvé.
- **Détour** : PR #461 (`detour/attestation-lanceur-equivalent`) : un lanceur équivalent garde l'empreinte d'effet d'une attestation (QUA-183, QUA-184).
- **Contrats créés** : QUA-316, QUA-317, QUA-318, QUA-319. **Contrats modifiés** : QUA-302, QUA-303, QUA-250, QUA-296, QUA-219, QUA-033, QUA-093, QUA-318 (`--fix`), validés par le demandeur les 2026-11-19 et 2026-11-20 ; QUA-183 et QUA-184 par le détour.
- **Mesure (critère QUA-013, lot 6)** : sur une copie de même forme que `marinade-poulet` (27 contrats Vitest 3.2, jsdom) : 27 lancements `vitest run -t "<ID>"` = 38,8 s ; les 27 contrôles groupés = 3,8 s dans une passe (un seul lancement). Autotest des hooks : 310,4 s avec l'ancien lanceur, 268,0 s avec le module livré, même machine.
- **Attestations renouvelées** : QUA-092, QUA-150, QUA-236 (par le demandeur, 2026-11-20).
- **Intention couverte** : le constat d'origine (CI de `marinade-poulet` passée d'environ 12 à 22 minutes en deux jours) est couvert côté kit ; reste la mesure sur la CI réelle du projet après sa mise à jour.
- **Critères et preuves** : `.githooks/contract-tests.test.mjs`, `.githooks/wait-command.test.mjs`, `packages/drwil/test/doctor-checks.test.mjs`, `packages/drwil/test/doctor-fix.test.mjs`, `packages/drwil/test/coverage-merge.test.mjs`, `packages/drwil/test/coverage-vitest.test.mjs`, `packages/drwil/test/ci-parite.test.mjs` ; `drwil verify --evidence` : `GOVERNANCE: PASS (CI pending)` (303 contrats : 282 PASS, 21 ATTESTED, 0 FAIL, 0 MANUAL, 0 ERROR).
- **Limites connues** : essai réel sur un vrai pipeline GitLab (partie humaine du lot 5) à faire par l'humain : le job `plan` du pipeline de la branche principale doit dire « Checks not replayed: tree … is the one the green pipeline of <branche> proved », `checks` « Checks not replayed: this tree is proven » (verdicts gardés en artefact), la MR suivante « Verdicts cache: the main branch's last successful pipeline, run at … » et reprendre ses contrôles inchangés. `marinade-poulet` doit lancer `npx drwil init` puis `npx drwil doctor --fix`. QUA-092 dit « /drwil-start ne propose qu'elle » alors qu'il propose les 4 fiches de garantie bloquantes. `doctor --fix` réécrit `.drwil/ia-first.json` au format JSON du kit. Une paire de couverture citée par un contrat n'est pas réécrite (signal seul). La forme Vitest `--coverage.enabled true` n'est pas reconnue. Le sondage drwil-detour est refusé sous Claude Code (multiSelect retiré par l'outil, note du 2026-11-20). Aucune fiche d'intention créée (aucune réponse « Noter en intention »).

## controles-contrats-groupes

- **Preuve de clôture** : `docs/preuves/controles-contrats-groupes.md`.

## 2026-11-21 — Détour de docs/projects/controles-lents-decoupes-des-le-depart.md : les sondages préparés n'écrivent plus multiSelect:false, retiré par Claude Code avant le hook

- **Défaut** : sous Claude Code, aucune acceptation des critères, attestation, transition réservée, oui au détour ni verdict de recette ne passait par le sondage du chat : le hook refusait (« questions[0].multiSelect — ≠ false »). Constaté les 2026-11-20 et 21 (note des intentions).
- **Cause** : AskUserQuestion retire `multiSelect` quand il vaut false (valeur par défaut) avant les hooks ; les préparations (`state.mjs poll move` et `poll accept`, `.githooks/detour.mjs`, `.githooks/release-verdict-poll.mjs`, `drwil attest-poll`) l'écrivaient, et la comparaison de `.claude/hooks/prepared-poll.mjs` exigeait le champ.
- **Correction** : `multiSelect` n'est écrit qu'à true (attestation par lot) ; `.claude/hooks/prepared-poll.mjs` compare préparation et sondage posé avec `multiSelect` absent tenu pour false (Copilot CLI l'écrit toujours, à false : `.claude/hooks/copilot-polls.mjs` inchangé ; `.claude/hooks/portable-polls.mjs` ne lit que le sondage des limites, non préparé). Test de non-régression (`packages/drwil/test/claude-hooks.test.mjs`, « Claude Code retire multiSelect:false avant le hook… »), vu échouer avant la correction.
- **Clôturé par** : la branche `detour/sondages-sans-multiselect`.

## 2026-11-21 — Un contrôle lent est découpé en tranches dès sa déclaration, chez tout adoptant (controles-lents-decoupes-des-le-depart)

- **Ce qui est livré** : lot 0, points d'installation de `doctor` extraits dans `packages/drwil/src/doctor-install.ts` (sans changement de comportement). Lot 1, le moteur accepte `shards: "auto"` avec `shardsCount` : le plan des tranches (`run-checks --shard-plan`, déjà joué à chaque CI GitHub et GitLab) compte les tests et fixe N = tests / 5 arrondi au-dessus, plafonné à 16 ; sous 2, une seule passe ; un comptage impossible fait échouer le plan ; tranche et agrégation lisent N du plan ; YAML de CI livrés inchangés. Lot 2, table des outils e2e (Playwright, Vitest, Jest) dans `packages/drwil/src/guarantees-e2e-tools.ts` : `drwil guarantees` déclare lui-même le contrôle `e2e` en `"auto"` (setup compris), garde tout contrôle `e2e` existant, annonce un outil hors table (une seule passe). Lot 3, point `doctor` « Contrôle lent non découpé » (`packages/drwil/src/doctor-shards.ts`). Lot 4, `doctor --fix` passe en `"auto"` le contrôle `e2e` non découpé d'un outil de la table, écrit à la main ou par le kit, en gardant ses autres champs. Lot 5, la mise à jour du kit (`npx drwil init`) n'écrit rien sur ce contrôle et invite à lancer `npx drwil doctor --fix` (barrière de périmètre QUA-238 inchangée). Lot 6, CHANGELOG « Unreleased », carte d'architecture, `catalog:QUA-020` du gabarit.
- **Décisions** : D1 à D6 tranchées par le demandeur le 2026-11-09 ; D1 et D6 revues le 2026-11-20 : N calculé à chaque CI (`"auto"`, jamais stocké), `doctor --fix` corrige aussi un contrôle écrit à la main, la mise à jour du kit invite au lieu de réécrire.
- **Détour** : PR #463 (`detour/sondages-sans-multiselect`) : les sondages préparés n'écrivent plus `multiSelect:false`, retiré par Claude Code avant le hook.
- **Contrats créés** : QUA-320, QUA-321, QUA-322, QUA-323, QUA-324. **Contrats modifiés** : `catalog:QUA-020` et le moteur des tranches (`.githooks/engine-shards.mjs`, `.githooks/run-checks-shards.mjs`, `.githooks/engine-texts.mjs`, `.githooks/run-checks-shards.test.mjs`), validés par le demandeur le 2026-11-20.
- **Attestations renouvelées** : QUA-092 et QUA-236 (par le demandeur, 2026-11-21 ; QUA-236 après le détour #463).
- **Intention couverte** : la note du 2026-11-09 « Rendre le découpage en tranches systématique pour l'adoptant » (`docs/intentions/notes.md`) est couverte et retirée.
- **Critères et preuves** : `.githooks/engine-shards.test.mjs`, `.githooks/run-checks-shards.test.mjs`, `packages/drwil/test/ci-shards.test.mjs`, `packages/drwil/test/guarantees.test.mjs`, `packages/drwil/test/shards-proposal.test.mjs` ; `drwil verify --agent` : `GOVERNANCE: PASS (CI pending)` (308 contrats : 287 PASS, 21 ATTESTED, 0 FAIL, 0 MANUAL, 0 ERROR).
- **Réouverture (QUA-116)** : la PR #464 a révélé une alerte CodeQL (`js/incomplete-sanitization`) dans un test du lot 2 (`packages/drwil/test/guarantees.test.mjs`, RegExp construite avec un échappement des seuls points) ; le test compare désormais la chaîne exacte (`includes`).
- **Limites connues** : aucune limite hors cadre relevée pendant le chantier (aucune fiche d'intention créée). Reste la mesure sur la CI réelle d'un adoptant (par exemple `drwil_walk`) après sa mise à jour et `npx drwil doctor --fix`.

## controles-lents-decoupes-des-le-depart

- **Preuve de clôture** : `docs/preuves/controles-lents-decoupes-des-le-depart.md`.

## 2026-11-22 — Détour de docs/projects/installation-dans-un-depot-existant.md : sous Copilot CLI, l'issue du sondage de lancement atteint l'agent

- **Défaut** : sous Copilot CLI interactif (1.0.112), `/drwil-start` répondu « This folder » ne lançait rien et aucun message `[drwil]` n'arrivait, ni refus ni confirmation (« New worktree » créait son worktree, en silence lui aussi). Constaté le 2026-11-22 dans un dépôt d'essai équipé du kit.
- **Cause** : Copilot lance le hook de lancement depuis `.claude/settings.json` (charge snake_case), qui lit bien la réponse `fiche=…, drwil-worktree=This folder` ; dans le dépôt d'essai, resté sur une branche `cadrage/…` dont la fusion n'est pas établie, le lancement était refusé à bon droit (QUA-179), mais le refus n'était rendu que dans la forme de Claude Code (`hookSpecificOutput.additionalContext`, `systemMessage`). Copilot ne lit après un outil que `additionalContext` au premier niveau (son format natif, déjà celui de `copilot-start`, QUA-065) : son journal de session montre l'agent sans aucune ligne `[drwil]`. Reproduit hors Copilot en rejouant la charge sur une copie du dépôt d'essai.
- **Correction** : `.claude/hooks/prompt-hook.mjs` rend aussi le message en `additionalContext` de premier niveau quand le sondage est à la forme Copilot (`message`) ; la sortie sous Claude Code est inchangée. Test de non-régression (`packages/drwil/test/claude-hooks.test.mjs`, « prompt-hook : sous Copilot CLI, l'issue du sondage de lancement se dit aussi en additionalContext de premier niveau… »), vu échouer avant la correction. Ligne « Fixed » du changelog du paquet.
- **Limite** : la lecture de `additionalContext` par Copilot après un outil n'est établie que par son journal des modifications et son code, pas encore par un essai interactif réel. Le message du refus de fusion non établie cite « glab unreachable » puis « make gh reachable » : écart de libellé relevé, non traité ici.
- **Clôturé par** : la branche `detour/copilot-lancement-ce-dossier`.

## 2026-11-22 — `drwil init` s'installe et se met à jour dans un dépôt existant sans commit refusé ni CI perdue (installation-dans-un-depot-existant)

- **Ce qui est livré** : lot 1, une installation à neuf dans un dépôt Git qui a déjà des commits coupe `workstream/kit-installation` depuis la branche principale et y commite le kit avec le trailer `Drwil-Kit-Update` (préconditions et commit partagés avec la mise à jour) ; la barrière reconnaît ce commit par le manifeste (parent sans manifeste, configuration créée sans garde coupée) (QUA-206, QUA-238). Lot 2, dans le calcul de couverture, une fiche présente sur disque prime sur sa version supprimée par la branche : les hooks cités par `docs/projects/kit-mechanics.md` ne sont plus « outside any brief » (QUA-173). Lot 3, `init` réécrit la partie du kit du fichier de CI (GitHub et GitLab, balisé ou non, installation comme mise à jour) et replace dans des zones projet balisées les jobs et stages qui ne sont pas du kit, en les nommant ; une clé globale en conflit (GitLab `workflow`, `default`, `variables`, `include` ; GitHub `on`, `env`, `permissions`) laisse le fichier tel quel, nommée avec ce qu'il faut faire ; le message ne cite une branche que s'il y en a une (QUA-283). Lot 4, le commit du kit n'a plus de délai qui le coupe et montre la sortie des hooks (QUA-237) ; au pre-commit d'un commit de `init` et au pre-push d'une suite de commits du kit, entièrement expliqués par le manifeste, les contrôles du projet à `paths` sont différés (« non exécuté », rejoués en CI) (QUA-325, `.githooks/run-checks-kit.mjs`). Lot 5, `INSTALL.md`, `packages/drwil/README.md` et « Unreleased » du CHANGELOG. Lot 6, dans un fichier sans balises issu d'une version livrée, les étapes que le projet a ajoutées dans un job du kit sont replacées à l'identique (empreintes des gabarits livrés v0.1.0 à v0.8.0) ; une étape non établie laisse le fichier tel quel et est nommée (QUA-283).
- **Limites traitées sur le champ** (six réponses « Traiter maintenant » au sondage des limites, aucune fiche d'intention créée) : `QUA-244`, une installation commitée note à part les fichiers complétés (`recordCompletion`, `noteInstallCompletions` retiré) ; code mort `confirmCi`/`confirmCiWith`/`ciQuestion` retiré avec son branchement et son test ; l'aperçu `init --dry-run` n'annonce plus le manque « ci » qu'`init` traite ; commentaire de `packages/drwil/src/drift.ts` corrigé (« the update branch keeps the old version ») ; zone projet de préparation avant les contrôles (`setup` dans `checks`, `shard-setup` et `shard-steps` dans le job des tranches) où vont les étapes d'installation du projet (QUA-283) ; sur GitHub, une étape du projet replacée dans `checks` reçoit la condition de saut du plan, une étape à condition propre est gardée telle quelle et nommée (QUA-283).
- **Détour** : PR #467 (`detour/copilot-lancement-ce-dossier`) : sous Copilot CLI, l'issue du sondage de lancement atteint l'agent (`additionalContext` de premier niveau).
- **Recettes réelles** : copies jetables de `marinade-poulet` (`main`, kit 0.11.1, GitLab) : réinstallation et mise à jour commitées sans erreur, job `build` et stages `build`/`deploy` dans leurs zones, aucune ligne du projet perdue, `init` complet en 2,3 s au lieu de 142 s pour le seul commit ; copies jetables de `drwil_walk` (kit 0.10.0, GitHub ; walk2 à walk4) : commit sur `workstream/kit-update`, workflow au gabarit (plan, tranches, checks, alerte), installations du projet dans `setup` et `shard-setup` avec la condition de saut, publication gardée dans `steps`, `doctor --fix` découpe `e2e`.
- **Contrats créés** : QUA-325, QUA-326. **Contrats modifiés** : QUA-206, QUA-238, QUA-237, QUA-283, QUA-173, QUA-315, QUA-244 et les hooks `.githooks/scope-gate-kit.mjs`, `.githooks/scope.mjs`, `.githooks/run-checks.mjs`, `.githooks/run-checks-kit.mjs` (neuf), `.githooks/pre-push` et leurs tests, validés par le demandeur les 2026-11-21 et 2026-11-22.
- **Attestations** : QUA-326 (recette humaine sur `marinade-poulet`), QUA-218 et QUA-064 (par le demandeur, 2026-11-22), après QUA-019, QUA-151, QUA-218 et QUA-326 le 2026-11-21.
- **Intention couverte** : les notes du demandeur du 2026-11-21 (constats a à d reproduits sur `marinade-poulet` et un dépôt minimal), sans fiche d'intention, sont couvertes. Le constat e (tests du projet `marinade-poulet` en échec sur un clone frais) reste hors périmètre, propre au projet.
- **Critères et preuves** : `packages/drwil/test/kit-installation.test.mjs`, `packages/drwil/test/kit-mise-a-jour.test.mjs`, `packages/drwil/test/montee-de-version.test.mjs`, `packages/drwil/test/kit-ci.test.mjs`, `.githooks/scope-gate.test.mjs`, `.githooks/scope.test.mjs`, `.githooks/check-docs.test.mjs`, `.githooks/run-checks.test.mjs` ; `drwil verify --evidence` : `GOVERNANCE: PASS (CI pending)` (310 contrats : 288 PASS, 22 ATTESTED, 0 FAIL, 0 MANUAL, 0 ERROR).
- **Limites connues** : la lecture de `additionalContext` par Copilot après un outil n'est pas encore établie par un essai interactif réel (détour #467) ; une étape à condition propre n'est pas combinée avec la condition de saut, seulement nommée ; la fusion sémantique d'une clé globale en conflit reste à la main de l'adoptant (D-f).
- **Réouverture (QUA-116)** : la PR #470 a échoué en CI (`kit-tests (ubuntu-latest)`, `checks`, CodeQL) sur `packages/drwil/test/montee-de-version.test.mjs` : la CI clone sans étiquettes, et deux tests du lot 6 relisaient les gabarits livrés v0.1.0 à v0.8.0 par `git show <version>:…` (`invalid object name 'v0.1.0'`) ; le runner n'a pas d'identité git globale, et `init` refusait de commiter dans le test du message de branche principale ; CodeQL signalait `js/incomplete-sanitization` (RegExp bâtie sur un nom d'étape échappant les seules parenthèses). Les gabarits livrés sont figés à l'octet près dans `packages/drwil/test/ci-livres/` et lus de là, le test règle une identité git locale, et le nom d'étape est cherché en texte brut (`includes`).

## installation-dans-un-depot-existant

- **Preuve de clôture** : `docs/preuves/installation-dans-un-depot-existant.md`.

## 2026-11-24 — Un chantier plus rapide chez l'adoptant : contrôles ciblés, empreinte par contrôle, formatage au commit (acceleration-des-controles)

- **Ce qui est livré** : la passe ciblée pendant un lot (`QUA-327`) ; l'empreinte d'un contrôle limitée à sa déclaration et à la configuration qu'il lit (`QUA-141`), avec la ligne « première passe complète, puis reprise des verdicts » à la mise à jour ; la vérification du formatage au commit, clé `format` et sous-clé `check` en un seul appel (`QUA-328`, `QUA-329`) ; les chemins des contrôles générés sans `paths: ["**"]`, réécrits par la mise à jour et par `drwil doctor --fix` (`QUA-087`, `QUA-089`, `QUA-303`) ; `parallel` proposé à l'adoption, signalé par `doctor`, jamais activé par une mise à jour (`QUA-333`, `QUA-334`) ; le motif `!` dans les `paths` et l'outil `outils/resserrer-paths.mjs` (`QUA-141`, `QUA-338`) ; le garde des commandes qui refuse les boucles `while`/`until` sur `pgrep` (`QUA-337`) ; la recette réelle recommandée dès le premier lot et son outil (`QUA-330`, `QUA-331`, `QUA-332`).
- **Limites traitées sur le champ** (sondages `drwil-limite`) : sept « Traiter maintenant » (contrôles du projet en parallèle, page des contrôles, racine du point `doctor`, chemins du dépôt resserrés et leur suite par les imports, boucles `pgrep`, adoptant sans reprise). Une « Noter en intention » : docs/intentions/tests-a-dependances-declarees.md. Deux autres notes écrites en cours de route : docs/intentions/voies-de-sortie-quand-bloque.md (cas relevés par le demandeur : trois blocages crus, un seul réel) et le défaut `E2BIG` de `.githooks/format-staged.mjs` dans `docs/intentions/notes.md`.
- **Recettes réelles** (tarball du chantier) : marinade-poulet et `drwil_walk` mis à jour, commit passé, arbre propre, sans clé `format`, première passe complète annoncée (2,2 s et 2 s) ; marinade-poulet à neuf sur un état vierge, `init` coupe `workstream/kit-installation` et commite en 5,8 s, fichier de CI GitLab du projet +199 lignes et 0 supprimée ; passe après avoir touché `README.md` : 33 s, 29 repris et 10 rejoués, contre 6 min 37 s pour la première passe.
- **Mesures, dites sans optimisme** : `parallel` sur une copie de marinade-poulet, 442 s avec 2 échecs (dossier `coverage/` partagé), puis 639 s avec 1 échec, contre 574 s en série : gain non démontré. Chemins resserrés dans le dépôt : en moyenne 99,3 contrôles invalidés par fichier touché avant, 93,9 après ; `.githooks/state.mjs` et `.githooks/engine.mjs` 194 → 188 ; `.githooks/contract-tests.mjs` 295 → 295.
- **Constat** : le chantier accélère l'adoptant (reprise des verdicts, formatage, chemins générés), il accélère peu le dépôt drwil lui-même : un fichier de `.githooks/` ou de `packages/drwil/` invalide encore 188 à 295 contrôles, et les commits de fin de chantier ont pris 5 à 15 minutes chacun. Le levier restant est le travail noté dans docs/intentions/tests-a-dependances-declarees.md : des tests à dépendances déclarées au lieu de copier tout `.githooks` ou d'importer `dist`.
- **Contrats créés** : `QUA-327` à `QUA-334`, `QUA-337`, `QUA-338`. **Contrats modifiés** : `QUA-141`, `QUA-328`, `QUA-087`, `QUA-089`, `QUA-303`, `QUA-238` et les hooks `.githooks/pre-commit`, `.githooks/fingerprints.mjs`, `.githooks/engine.mjs`, `.githooks/format-staged.mjs`, `.githooks/glob.mjs`, `.githooks/check-control-coverage.mjs`, `.githooks/scope-gate-kit.mjs` et leurs tests, validés par le demandeur les 2026-11-22, 2026-11-23 et 2026-11-24.
- **Attestations** : `QUA-332`, `QUA-326`, `QUA-092`, `QUA-150`, `QUA-019`, `QUA-015` et `QUA-276` par le demandeur le 2026-11-24 (les deux dernières étaient tombées parce que la preuve de leur contrôle avait changé, leurs fichiers couverts non). Pour `QUA-019`, l'agent a avoué une tentative de saut des hooks dans un dépôt jetable, refusée par le garde (`QUA-114`) et non répétée.
- **Réouverture** : la PR #473 a échoué en CI avant d'être verte, par des causes que la machine locale ne montrait pas : le test `QUA-329` supposait une identité git (absente en CI) ; une alerte CodeQL de sévérité haute sur l'échappement d'un identifiant dans `outils/resserrer-paths-lecture.mjs` ; `.githooks/format-staged.mjs` à 0 % de couverture, car ses tests le lançaient dans des dépôts temporaires qui en contiennent une copie (tests en processus ajoutés).
- **Limites connues** : les tests du dépôt copient tout `.githooks` ou importent `dist`, d'où 188 à 295 contrôles invalidés par un fichier de ces dossiers (intention docs/intentions/tests-a-dependances-declarees.md, répondue « Noter en intention ») ; une commande `stdin` de plus de 128 Ko fait planter `checkStaged` avec une trace brute au lieu d'un message (le commit est refusé quand même) ; le garde `pgrep` refuse aussi un texte entre guillemets qui commence par une telle boucle et ne voit pas une condition sur plusieurs lignes ; `outils/resserrer-paths.mjs` déclare neuf modules « sous-processus lus » en dur ; la recette n'a pas rejoué un vrai commit avec hooks sur la copie de `drwil_walk`.

## acceleration-des-controles

- **Preuve de clôture** : `docs/preuves/acceleration-des-controles.md`.
- **Admis d'office** : 2 — `packages/drwil/templates/common/base/docs/projects/kit-mechanics.md` (cas 4, de `docs/projects/kit-mechanics.md`), `outils/resserrer-paths-lecture.mjs` (cas 3, de `outils/resserrer-paths.mjs`).

## 2026-11-24 — La première mise à jour vers la 0.11.2 passe la CI de l'adoptant (maj-0-11-2-passe-la-ci-de-l-adoptant)

- **Constat** : l'essai avant publication de la 0.11.2 (tarball de `master` sur `marinade-poulet`, GitLab, kit 0.11.1) commitait sans erreur mais son pipeline poussé était rouge au seul contrôle « brief scope » (`1 file(s) outside briefs without a Drwil-Brief trailer`, pipeline 3110028564). Cause : la CI rejoue avec le garde de la branche principale (`QUA-113`), celui de la 0.11.1, qui refuse la réécriture des `paths` de `coverage-root` et `coverage-diff-root` que la mise à jour faisait dans son commit (`QUA-141`) ; rejeu local par `base-checks.mjs --base origin/main`.
- **Ce qui est livré** : `repathConfig` (`packages/drwil/src/guarantees-e2e-tools.ts`, `guardAdmits`) ne réécrit les `paths` que si le garde du projet **avant** la mise à jour exporte déjà `kitPathsOf` (lu dans `HEAD`, jamais sur la version annoncée) ; sinon les `paths` restent à `["**"]` et le compte rendu dit « Reste à décider » avec `npx drwil doctor --fix`. Le garde de la branche principale n'est pas assoupli. Contrat étendu : `QUA-238` ; `QUA-141` précisé.
- **Recette réelle** (tarball du chantier, copies jetables) : `marinade-poulet` au kit 0.11.1 : commit de mise à jour passé, sans clé `format`, première passe complète annoncée, `paths` non réécrits et dit ; le garde de `origin/main` rejoué sur ce commit ne refuse plus « brief scope » ; passe suivante après une ligne du fichier App.js de marinade-poulet : 27 repris, 13 rejoués, 1 min 33 s (première passe : 7 min 14 s). `drwil_walk` : commit passé en 2,4 s, sans clé `format`. Dossier vide Node puis Rust : `QUA-092` rejoué.
- **Attestations** : `QUA-332` (mise à jour réelle par le tarball) et `QUA-092` (la garantie de couverture se prouve en vrai) par le demandeur le 2026-11-24 ; elles étaient tombées parce que l'effet de leur contrôle avait changé.
- **Limites connues** : dans la copie jetable de `marinade-poulet`, deux contrôles de couverture ont échoué sur un test du projet (App.test.js de marinade-poulet, « a refused registration is only logged »), qui passait dans le dépôt réel : à surveiller sur le vrai pipeline ; ni push ni CI réelle sur la forge ; le second commit d'un projet est refusé en SCOPING par sa propre gouvernance (la reprise a été mesurée par `run-checks`) ; la détection de `kitPathsOf` est un motif sur le texte du garde, prudent (« non admis ») si `git` ne lit pas `HEAD`. La branche `workstream/kit-update` poussée sur `marinade-poulet` pendant l'essai a été supprimée ; sa mise à jour est à refaire avec la release.
- **Réouverture (QUA-116)** : la PR #477 a échoué en CI (`kit-tests (ubuntu-latest)`) sur le test ajouté par le chantier : sous `CI=true`, `init` ne commite pas dans le dépôt temporaire du test, qui relisait `HEAD` et y voyait l'ancien garde (« le garde de la 0.11.2 est installé »). Le correctif de `repathConfig` n'était pas en cause ; reproduit en local avec `CI=true GITHUB_ACTIONS=true`, le test neutralise désormais les variables de CI comme il pose l'identité git. Les assertions sur `HEAD` étaient en outre vides sous CI, puisqu'un `HEAD` non mis à jour porte déjà `["**"]`.

## maj-0-11-2-passe-la-ci-de-l-adoptant

- **Preuve de clôture** : `docs/preuves/maj-0-11-2-passe-la-ci-de-l-adoptant.md`.

## 2026-11-25 — Le script du pipeline GitLab livré s'exécute sous bash 3.2, celui de macOS (bash-3-2-du-pipeline-gitlab-livre)

- **Constat** : le workflow `.github/workflows/ia-first.yml` lancé à la main sur `master` (run 45436393675), qui rejoue tous les tests, était rouge sous macOS : trois tests de `packages/drwil/test/ci-parite.test.mjs` (`QUA-296`, `QUA-288`, `QUA-321`) échouaient sur `syntax error near unexpected token ';;'`. La CI d'une PR ne l'avait pas vu : elle reprend des verdicts et saute ces tests quand l'arbre est prouvé. Sans trois systèmes verts, `.githooks/create-release.mjs` refuse la 0.11.2.
- **Cause** (reproduite sous `bash:3.2`, Docker) : le script `plan` du gabarit GitLab livré met un `case … ;; esac` aux motifs non parenthésés dans une substitution `$( { … } )` ; bash 3.2 compte mal la parenthèse fermante du motif.
- **Ce qui est livré** : le motif est parenthésé, `(*" $sha "*)`, dans `packages/drwil/templates/common/ci/gitlab/.gitlab-ci.yml` ; un test statique côté Linux (`packages/drwil/test/ci-parite-bash.test.mjs`) refuse un `case` aux motifs non parenthésés dans un `$( )` de tout script du pipeline livré et vérifie qu'il voit le défaut sur un exemple fautif ; contre l'ancien gabarit il échoue. Contrat étendu : `QUA-296`. La CI GitHub livrée n'a aucun `case`.
- **Limite traitée sur le champ** (sondage `drwil-limite`, « Traiter maintenant ») : `packages/drwil/test/ci-parite.test.mjs` passait à 203 lignes ; le test neuf est dans un fichier à part et l'ancien repasse à 186 lignes. Cadrage élargi par un commit séparé.
- **Limites connues** : seule la syntaxe du script est vérifiée sous bash 3.2 (`bash -n`), pas son exécution complète (il lui faut `node` et `git`) ; le garde statique lit à partir du premier `$(` d'une ligne et refuserait à tort un `case` non parenthésé placé plus loin hors substitution sur la même ligne, sans effet sur le script actuel ; le vert des trois systèmes se prouve par le workflow lancé sur `master` après la fusion (geste humain).

## bash-3-2-du-pipeline-gitlab-livre

- **Preuve de clôture** : `docs/preuves/bash-3-2-du-pipeline-gitlab-livre.md`.

## 2026-11-28 — Aucune fusion n'est permise avant un contrôle réellement exécuté et réussi (fusion-avant-les-vrais-controles)

- **Constat** : sur la PR #481, la fusion automatique a abouti avant la fin du `checks` de la PR ; déduit alors : le `checks` sauté du push de la branche satisfaisait la règle. Reproduit le 2026-11-27 sur un dépôt d'essai protégé : une PR au contrôle en échec a été fusionnée avant que l'échec soit connu, par une fusion à la main (CI du dépôt, PR #3) et par `gh pr merge --auto` exécuté en fusion immédiate (CI livrée, PR #7). Sur la PR #7, un push réellement réussi avant l'ouverture suffisait : ne plus sauter n'aurait pas corrigé.
- **Décision (P1)** : le nom rapporté dépend de l'évènement. Seuls un run `pull_request` et un push de la branche principale rapportent `checks` (et, dans le dépôt, les `kit-tests (<os>)`) ; tout autre run les suffixe « (push) ». Le saut reste : pas de double passage, une branche sans PR reste testée, les noms exigés par les règles de branche ne changent pas.
- **Ce qui est livré** : les deux workflows `.github/workflows/ia-first.yml` (celui du dépôt et celui du gabarit GitHub), tests vus en échec avant le correctif, changelog avec l'effet de la mise à jour chez un adoptant. Contrats réécrits : `QUA-121`, `QUA-263` ; contrat `Manuel` créé : `QUA-339`. La CI GitLab livrée est inchangée (un seul pipeline par push).
- **Preuve réelle** : essais avec le workflow final (PR #15 à #17 du dépôt d'essai, après la #14 au lot 2) : `BLOCKED` avant, pendant et après l'échec ; `QUA-339` et `QUA-019` attestés par le demandeur par le sondage du chat.
- **Limites connues** : aucune PR de code essayée ; la CI livrée au workflow final n'a pas été essayée posée sur la branche principale ; l'essai de la PR #17 cumulait ruleset et protection classique ; aucune fusion par une fusion automatique restée programmée n'a été obtenue dans les reproductions ; déduit : un autre run `pull_request` réussi sur le même commit rapporte aussi `checks` ; une branche créée avant le correctif rapporte encore `checks` depuis ses push tant qu'elle n'a pas intégré la branche principale (annoncé au changelog) ; un des tests neufs est sauté sous Windows. GitHub désactive une fusion automatique tentée trop tôt alors qu'elle a été annoncée programmée : le signaler relève de `docs/projects/fusion-auto-perdue-signalee.md` (si présent), déjà cadrée. Le dépôt d'essai est conservé, à supprimer par le demandeur quand il le souhaite.

## fusion-avant-les-vrais-controles

- **Preuve de clôture** : `docs/preuves/fusion-avant-les-vrais-controles.md`.

## 2026-11-30 — publier une release en un seul geste, livré dans le kit

- **Ce qui est livré** (lots [IA] 1 à 4) : le module de release est installé par défaut, à l'installation comme à la mise à jour, sans rien publier ni écraser une version du projet (`QUA-340`) ; le geste `/drwil-release` mène de la montée de version à la release publiée, avec des arrêts sûrs (`QUA-341`), une publication incomplète jamais annoncée réussie (`QUA-342`), l'admission du commit de version par la barrière (`QUA-343`), un accord que seul l'humain donne (`QUA-344`), enregistré, relu et effacé par l'outil (`QUA-345`), une seule réponse (`QUA-346`), sur GitHub et sur GitLab (`QUA-347`). La ligne du changelog est sous « Unreleased ».
- **Contrats modifiés** (puces de la fiche, validées par le demandeur) : le 2026-11-28, `QUA-051`, `QUA-052`, `QUA-053`, `QUA-054`, `QUA-078`, `QUA-079`, `QUA-080`, `QUA-098`, `QUA-172`, `QUA-199`, `QUA-200`, `QUA-201`, `QUA-235`, `QUA-268` ; le 2026-11-29, `QUA-100` ; le 2026-11-30, `QUA-063` ; les hooks et le test déclarés aux mêmes dates. Contrat `Manuel` créé : `QUA-348`.
- **Élargissements du bloc scope et leurs raisons** (commits de cadrage) : lot 2, les modules du plan et de la montée de version (plafond de taille) et la barrière de périmètre avec sa page, qui refusait le commit de version fait hors chantier, au commit comme en CI ; lot 3, le module de l'accord (module principal au plafond de taille) et le noyau de l'état de gouvernance, qui vérifie la forme de l'accord ; lot 4, le client GitLab dans son propre module (client de forge trop près du plafond) ; limite « README du paquet », qui classait encore le module parmi les optionnels ; limite « sondage de release sous Copilot CLI », les deux pages de la section 6 sur la parité des outils.
- **Écart de périmètre à connaître** : le lot 1 a aussi modifié deux mentions du chemin de la fiche de recette (`packages/drwil/templates/common/base/.githooks/acceptance-sheet.mjs`, déplacé de l'ancien module optionnel) dans docs/projects/release-feu-vert-et-squash.md.
- **Limites** (sondage `drwil-limite`) : « Traiter maintenant », faites : le README du paquet, le sondage `drwil-release` sous Copilot CLI et l'attente inutile du suivi de PR après une CI verte aux jobs sautés (`.githooks/pr-checks-early.mjs`, périmètre élargi à la lecture de la PR) ; après la première clôture, la réouverture qui échouait sur un motif du bloc scope (`QUA-116`) et le suivi de PR qui abandonnait à la première lecture manquée (`QUA-100`). « Noter en intention » : docs/intentions/nom-de-test-fige-release.md, docs/intentions/candidate-et-promotion-sur-gitlab.md, docs/intentions/os-exiges-sur-gitlab.md, `docs/intentions/ci-github-actions-artefacts-node-20.md`. La dernière avait d'abord été répondue « Traiter maintenant » : la mise à jour des actions, faite puis retirée avant tout envoi, faisait retomber les attestations de `QUA-019` et `QUA-339` ; l'agent ne l'avait pas annoncé au premier sondage. La fiche n'avait pas d'intention d'origine.
- **Intention qui semble obsolète**, non supprimée : docs/intentions/copies-create-release-dans-scope-mirrors.md. Vérifié le 2026-11-28 : le module est passé dans la base du gabarit, que `scopeMirrors` de `.drwil/ia-first.json` couvre déjà ; un chemin du gabarit du module couvre désormais sa copie dans `.githooks/`.
- **Preuve réelle** (lot 5 [humain], 2026-11-29) : une release `v0.1.0` publiée en un geste sur un projet d'essai privé GitHub et un GitLab, CI jouée sur un runner auto-hébergé prêté pour GitLab ; `QUA-348` attesté par le demandeur le 2026-11-30. `QUA-063` et `QUA-064` attestés de nouveau le même jour sur la seule relecture des différences, sans nouvel essai de Copilot ni du banc.
- **Après la première clôture** (PR #486) : la CI a refusé la couverture (`QUA-004`) du nouveau module, contrôle confié à la CI et non joué avant l'envoi ; `reopen` ayant échoué, le demandeur a validé un autre chemin : retour en SCOPING avant la fusion, annulation du commit de clôture par un nouveau commit, puis `resume`.
- **Limites connues** : la cause des deux lectures de `gh` en échec n'est pas établie ; les paquets d'essai ont été construits avant le correctif du suivi de PR, vérifié ensuite par des tests et des lectures des PR d'essai réelles, pas par une nouvelle release ; avec plusieurs workflows de PR, la confirmation tirée d'un run ne prouve pas que les autres sont inscrits ; empreintes des tarballs et registre npm non vérifiés. Le sondage sous Copilot CLI n'est éprouvé que sur des événements fictifs. Le geste s'arrête sans publier sans CI sur les envois vers la branche principale ou sans commits de fusion permis ; seuls les manifestes npm sont montés. Sur le projet GitLab neuf, la CI de la branche principale n'a pas repris la preuve de la branche : cause non établie, sujet voisin de docs/projects/preuve-gitlab-non-reprise.md. Les deux projets d'essai sont conservés.

- **Preuve de clôture** : `docs/preuves/release-en-un-geste.md`.
- **Admis d'office** : 1 — `packages/drwil/templates/common/base/docs/projects/kit-mechanics.md` (cas 4, de `docs/projects/kit-mechanics.md`).

## 2026-12-07 — Détour de docs/projects/montee-tranches-refusees.md : dépendance de développement cross-spawn vulnérable (faille critique, SEC-006)

- **Défaut** : `npm audit` signalait `cross-spawn` 7.0.6, dépendance de développement (c8 → foreground-child), avec un avis critique et deux high (injections de commande sous Windows) ; le contrôle `audit-dependances` (SEC-006) échouait. L'audit de production était vide.
- **Cause** : le verrou figeait 7.0.6, antérieure aux correctifs ; la plage `^7.0.6` de foreground-child admettait déjà la version corrigée.
- **Correction** : `package-lock.json` seul, `cross-spawn` porté à 7.1.2 (`npm update cross-spawn`) ; au moins 7.1.1 est nécessaire. Garde : le contrôle `audit-dependances`, vu échouer avant la correction et passer après ; pas de test ajouté.
- **Limite** : quatre failles moderate restent (c8, test-exclude, glob, minimatch), non bloquantes ; leur correctif demanderait un changement majeur de c8, écarté ici.
- **Clôturé par** : la branche `detour/cross-spawn-vulnerable`.

## 2026-12-07 — La PR de mise à jour de drwil valide ses tranches (montee-tranches-refusees)

- **Défaut** : un projet adoptant avec un contrôle découpé (`shards`) ne pouvait pas monter de la 0.11.1 à la 0.11.2 : toutes les tranches vertes, puis l'agrégation les refusait (« jouée sur d'autres fichiers ou une autre déclaration du contrôle »), sans qu'un nouvel essai de CI y change rien.
- **Cause** : sur une PR, les tranches sont jouées avec les hooks de la branche principale (`QUA-113`), leur empreinte (`QUA-141`) porte donc le moteur de la base ; la première agrégation, jouée avec les hooks de la PR, la comparait à une empreinte portant le moteur de la PR. Reproduit par un test sur un dépôt temporaire (branche qui change un module du moteur), vu échouer avant le correctif.
- **Ce qui est livré** (lot unique [IA]) : sur une PR, l'agrégation accepte aussi l'empreinte que calcule le moteur de la base, sur les mêmes fichiers et la même déclaration ; `.githooks/base-overlay.mjs` (nouveau, livré dans le gabarit) pose les fichiers de `.githooks/` de la base, lus par Git, sur une copie de ceux de la PR (les fichiers que la PR ajoute y restent, comme dans le rejeu) et fait calculer l'empreinte par le moteur de la base lui-même, quelle que soit sa version. Au moindre doute (base illisible ou sans hooks, moteur de la base en échec, contrôle inconnu), refus (`QUA-013`). Un autre commit, d'autres fichiers, une autre déclaration, une tranche absente, doublée ou en échec restent refusés. Ligne « Fixed » du changelog du paquet.
- **Contrats modifiés** (puces de la fiche, validées par le demandeur) : `QUA-288` (le 2026-11-28) ; `.githooks/engine-shards.mjs` et son test (le 2026-12-07). Le contrat `QUA-113` n'est pas modifié.
- **Élargissement du bloc scope** : la carte du kit du gabarit (`packages/drwil/templates/common/base/docs/projects/kit-mechanics.md`), sans quoi le kit installé refusait le nouveau hook comme fichier hors de toute fiche.
- **Détour** : `cross-spawn` 7.0.6, faille critique de développement (`SEC-006`), porté à 7.1.2 dans le verrou (PR #487, branche `detour/cross-spawn-vulnerable`).
- **Limites connues** : le cas n'a pas été rejoué avec les hooks de la 0.11.1 publiée (étiquette git) ni sur une copie d'adoptant (`outils/recette-adoptant.mjs`) : prouvé par des tests sur des dépôts temporaires aux hooks du dépôt. La CI GitLab n'a pas été essayée. Quatre failles moderate de développement restent (c8, test-exclude, glob, minimatch).

- **Preuve de clôture** : `docs/preuves/montee-tranches-refusees.md`.
- **Admis d'office** : 1 — `packages/drwil/templates/common/base/docs/projects/kit-mechanics.md` (cas 4, de `docs/projects/kit-mechanics.md`).

## montee-tranches-refusees

- **Preuve de clôture** : `docs/preuves/montee-tranches-refusees.md`.
- **Admis d'office** : 1 — `packages/drwil/templates/common/base/docs/projects/kit-mechanics.md` (cas 4, de `docs/projects/kit-mechanics.md`).

## 2026-12-08 — Une clé concurrency du projet ne bloque plus la mise à jour de la CI (ci-concurrency-gardee)

- **Défaut** : un projet adoptant avec une clé `concurrency` de premier niveau dans son workflow GitHub ne recevait plus les corrections de la CI : `drwil init` laissait tout le fichier tel quel, avec un message disant la clé définie « par le projet et par le kit », alors que le gabarit n'a pas `concurrency`.
- **Cause** : `placeProject` (`packages/drwil/src/ci-zone-move.ts`) mettait en conflit toute clé GitHub de premier niveau absente du gabarit, hors `jobs`. Reproduit par des tests vus échouer avant le correctif.
- **Ce qui est livré** (lot unique [IA]) : une clé `concurrency` du projet, fichier balisé ou non, est gardée à l'identique juste avant `jobs:` et le reste du fichier mis à jour ; rejouer `init` ne change plus rien. Dans un fichier balisé, un `on:` différent du gabarit est toujours remplacé par celui du kit, et `init` l'annonce désormais. Une autre clé de premier niveau sans place laisse le fichier tel quel, dite propre au projet. Nouveau module `packages/drwil/src/ci-zone-keys.ts` (`packages/drwil/src/ci-zone-move.ts` était à 200 lignes). Ligne « Fixed » du changelog du paquet.
- **Contrats modifiés** (puce de la fiche, validée par le demandeur le 2026-11-28) : `QUA-283` (une clé GitHub de premier niveau du projet sans place : `concurrency` est désormais gardée, le reste du fichier mis à jour).
- **Attestation** : `QUA-326` (`drwil init` s'installe et se met à jour sur un vrai dépôt existant sans commit refusé ni CI du projet perdue), attesté par le demandeur le 2026-12-08 depuis le chat, sur l'essai réel de l'agent : tarball du chantier sur des copies de marinade-poulet, à neuf (commit d'init accepté, stages et job build gardés à l'identique) et en mise à jour depuis la 0.11.2 publiée (commit accepté, fichier de CI GitLab du projet inchangé à l'octet).
- **Limites connues** : notée en intention par le demandeur (sondage des limites) : un run annulé par la `concurrency` du projet avant le démarrage du job `checks` sans tranches n'est pas prouvé ne jamais compter comme réussi (`QUA-339`) — `docs/intentions/ci-checks-annule.md`. Les lignes vides autour de la clé `concurrency` ne sont pas gardées (seules la clé et son contenu le sont). La CI GitLab n'est pas concernée : marinade-poulet est un projet GitLab, le correctif GitHub y est prouvé par trois tests et un projet GitHub jetable.

## ci-concurrency-gardee

- **Preuve de clôture** : `docs/preuves/ci-concurrency-gardee.md`.

## 2026-12-24 — Détour de docs/projects/gitleaks-windows-sans-unzip.md : le test QUA-219 de wait-command ne dépend plus du PATH de la machine

- **Défaut** : le push du chantier était refusé : le test QUA-219 de `.githooks/wait-command.test.mjs` (plusieurs mots lancés sans interpréteur) attendait `ENOENT` pour un programme absent et recevait `EACCES`.
- **Cause** : le programme absent se cherchait dans le PATH de la machine ; un dossier sans droit de parcours dans ce PATH (sous WSL, le PATH Windows ajouté par défaut, avec le dossier `nvm` d'un autre compte) change l'erreur en `EACCES`. Le script `.githooks/wait-command.mjs` rapportait fidèlement l'erreur : seul le test dépendait de la machine. Le test n'existe que dans le dépôt : le livrable n'est pas touché.
- **Correction** : `.githooks/wait-command.test.mjs` seul : le programme absent se cherche dans un PATH vide, maîtrisé par le test. Garde : ce test, vu échouer avant la correction avec un dossier sans droit en tête du PATH, et passer après, avec ce PATH comme avec celui de la machine.
- **Clôturé par** : la branche `detour/wait-command-path-inaccessible`.

## 2026-12-25 — La CI de release installe gitleaks sous Windows sans `unzip` (gitleaks-windows-sans-unzip)

- **Défaut** : la release v0.11.3 s'est arrêtée avant le tag (version fusionnée, PR #492) : `kit-tests (windows-latest)` échouait à l'étape « Installer gitleaks 8.21.2 », `unzip: command not found` (run 48826158531).
- **Cause** : l'image Windows de GitHub n'a plus `unzip` dans Git Bash. Une PR ne pouvait pas le voir : Windows n'est testé qu'à la release (`QUA-045`).
- **Ce qui est livré** (lot unique [IA]) : dans `.github/workflows/ia-first.yml`, l'archive `.zip` est extraite par `Expand-Archive` (PowerShell intégré à Windows), dans le même dossier du `PATH` ; la somme sha256 reste vérifiée avant l'extraction. Le livrable n'a pas cette étape : il n'est pas touché.
- **Preuve** : lancement manuel du workflow sur la branche, commit `6245b1e` (run 51788047608) : `kit-tests (windows-latest)` vert, `gitleaks version` répond 8.21.2, 559 tests, 0 échec, 20 sautés ; Ubuntu et `checks` verts ; macOS vert au troisième essai, les deux premiers annulés par GitHub, faute de machine macOS disponible au premier.
- **Attestations** : `QUA-019` (pas de contournement d'un contrôle) et `QUA-339` (une PR au contrôle en échec reste non fusionnable), attestés par le demandeur le 2026-12-25 depuis le chat.
- **Limites connues** : l'essai réel de `QUA-339` sur un dépôt GitHub protégé n'a pas été rejoué, ce que le sondage disait ; les noms, conditions et déclencheurs des jobs n'ont pas changé. Le critère vise master : le workflow n'y a pas encore été lancé avec ce correctif, le geste de release le fera.

## gitleaks-windows-sans-unzip

- **Preuve de clôture** : `docs/preuves/gitleaks-windows-sans-unzip.md`.

## 2026-12-25 — Le trailer `Drwil-Brief` d'un commit de fusion reste lisible avec un git ancien (trailer-colle-git-ancien)

- **Défaut** : avec git 2.43 (sessions cloud), un commit fait par `git merge` pendant un chantier portait un `Drwil-Brief` collé au titre, illisible : la CI ne savait plus à quelle fiche le rattacher, et un test de reprise d'un détour (`QUA-050`) échouait sur une telle machine.
- **Cause** : `git merge` donne au hook `prepare-commit-msg` un message sans saut de ligne final, auquel `git interpret-trailers` de git 2.43.0 colle le trailer ; git 2.56.1 insère la ligne vide. Reproduit par des tests vus échouer avant le correctif, avec les deux versions.
- **Ce qui est livré** (lot unique [IA]) : `.githooks/scope-gate.mjs` (`addTrailer`) et `.githooks/prepare-commit-msg` (commit de clôture) terminent le message par un saut de ligne avant d'ajouter le trailer. Ligne « Fixed » du changelog du paquet.
- **Contrat créé** : `QUA-349` (le trailer est relu par git quelle que soit sa version). **Hooks modifiés** : les deux ci-dessus, validés par le demandeur le 2026-12-25.
- **Preuve en réel** : le commit du correctif, la fusion de master dans la branche (`git merge --no-edit`, trailer lu) et `drwil verify` ont tourné avec le git 2.43.0 de la machine, sans git plus récent.
- **Limites connues** : la CI n'a pas de git ancien ; un `git` simulé y reproduit le collage, les vraies fusions n'y passent qu'avec un git récent. En session cloud (compte `root`), la couverture des hooks échoue hors de ce chantier : les tests de `QUA-133` et `QUA-134` sur un dossier non supprimable s'y sautent ; la CI reste le juge de ce contrôle.

## trailer-colle-git-ancien

- **Preuve de clôture** : `docs/preuves/trailer-colle-git-ancien.md`.

## 2026-12-26 — Une PR n'attend plus une machine macOS ou Windows qui ne teste rien (pr-sans-attendre-macos)

- **Défaut** : sur une PR, `kit-tests (macos-latest)` et `kit-tests (windows-latest)` ne testent rien (`QUA-045`), mais réservaient leur vraie machine. Le 2026-12-25, GitHub a annulé celui de macOS faute de machine sur les PR #496, #498 et #499 ; chaque fusion a attendu une relance à la main.
- **Ce qui est livré** (lot unique [IA]) : la matrice de `.github/scripts/ci-multi-os.mjs` donne la machine (`machine`) à part du nom rapporté (`os`), et `runs-on` lit la machine. Un système non testé est rapporté sous son nom exigé depuis Ubuntu ; un système testé l'est toujours sur sa machine. Propre au dépôt : le livrable n'a pas de matrice.
- **Contrat modifié** (puce de la fiche, validée par le demandeur le 2026-12-25) : `QUA-045`. Tests vus échouer avant le correctif. Un test tient aussi que la barrière de release (`QUA-268`), qui lit la machine du job, ne compte jamais un système rapporté depuis Ubuntu.
- **Preuve en réel** : lancement manuel sur la branche, commit `8ea4409` (run 51864375558), vert sur les vraies machines Ubuntu, Windows et macOS. L'autre moitié, une PR verte sans machine macOS ni Windows, se lit sur la PR de ce chantier.
- **Attestations** : `QUA-019` (pas de contournement d'un contrôle) et `QUA-339` (une PR au contrôle en échec reste non fusionnable), attestés par le demandeur les 2026-12-25 et 2026-12-26 depuis le chat.
- **Limites connues** : l'essai réel de `QUA-339` sur un dépôt GitHub protégé n'a pas été rejoué, ce que le sondage disait. Une release et un lancement manuel ont toujours besoin d'une machine macOS et peuvent encore l'attendre.

## pr-sans-attendre-macos

- **Preuve de clôture** : `docs/preuves/pr-sans-attendre-macos.md`.

## 2026-12-26 — GitHub joint lui-même le paquet à chaque release (paquet-joint-a-la-release)

- **Défaut** : la v0.11.3, publiée depuis la page GitHub, est restée plus d'une heure sans `drwil-0.11.3.tgz` : l'adresse d'installation du README répondait 404, et le paquet a été joint à la main.
- **Ce qui est livré** (dépôt) : le workflow `.github/workflows/paquet-release.yml` part à chaque release publiée, ou à la main pour un tag. Il attend la CI du tag, verte sur les trois systèmes (90 minutes au plus), construit le paquet sur le commit du tag et le joint. Un paquet déjà là n'est jamais touché ; une version différente ou une CI rouge fait échouer le job, qui dit pourquoi. Contrats `QUA-350` à `QUA-355`.
- **Limite traitée** (dépôt et livrable, sondage « Traiter maintenant » du 2026-12-26) : la barrière de release (`QUA-268`) tenait un système pour testé dès qu'un job vert quelconque y avait tourné, CodeQL compris. Elle ne compte plus que la suite de tests, nommée par `release.testJobs`, sinon les jobs d'un passage entièrement vert d'un workflow de `ciFiles`. La fiche de recette, la promotion et la release en un geste lisent la même chose.
- **Cadrage changé** (demandeur, 2026-12-26) : l'essai réel sort du chantier, car il n'est possible qu'une fois le workflow fusionné ; il est suivi dans docs/intentions/essais-reels-en-attente.md. Critères acceptés de nouveau par le demandeur.
- **Preuve** : `GOVERNANCE: PASS (CI pending)` en local, puis CI de la PR #502 verte sur le commit `794815d`, couvertures et paquet installé compris. Tests à `gh` et `npm` simulés. Script joué à la main sur la v0.11.3, vraie CI et vrai tag, envoi simulé : même sha256 que le paquet publié.
- **Attestations** : `QUA-018` (périmètre dépôt ou livrable) et `QUA-348` (release en un geste), par le demandeur le 2026-12-26 depuis le chat.
- **Limites connues** : le workflow n'a jamais tourné sur GitHub. Pour une candidate `vX.Y.Z-rc.N`, il échoue sans rien joindre ; `.githooks/create-release.mjs` joint déjà son paquet. Le passage réel de `QUA-348` n'a pas été rejoué, ce que le sondage disait. Sans `release.testJobs`, un job de lint dans un passage entièrement vert compte encore pour son système.

## paquet-joint-a-la-release

- **Preuve de clôture** : `docs/preuves/paquet-joint-a-la-release.md`.

## 2026-12-26 — drwil programme et suit la fusion en session cloud (fusion-en-session-cloud)

- **Défaut** : en session cloud de Claude Code, GitHub refuse GraphQL, donc presque toutes les commandes `gh pr`. Sur la PR #495, `merge-auto` a répondu « gh injoignable », `pr-watch` n'a rien suivi, et le demandeur a fusionné à la main.
- **Ce qui est livré** (livrable, lots 2 à 4 [IA]) : `.githooks/forge-rest.mjs`, seule traduction de REST vers la forme de `gh … --json`, ne sert qu'au refus reconnu de GraphQL. Suivi de la PR, de la branche principale et des branches fusionnées ; fusion programmée par la route `ccr/auto_merge` de l'environnement, puis relue ; réouverture qui relit l'annulation ; release refusée dès l'annonce et avant tout tag, avec les étapes de l'humain et la page GitHub préremplie.
- **Contrats modifiés** (puces de la fiche, validées par le demandeur les 2026-12-25 et 2026-12-26) : `QUA-058`, `QUA-100`, `QUA-116`, `QUA-161`, `QUA-162`, `QUA-251`, `QUA-341`. Contrat créé : `QUA-357` (essai réel).
- **Cadrage élargi** : `docs/architecture.md`, car la carte doit citer tout nouveau hook (`QUA-040`) ; `.githooks/release-gesture-plan.mjs` et trois fichiers de tests de la release, avec l'accord du demandeur, pour refuser avant la question. Le module séparé prévu par cet accord n'a pas été créé : il aurait demandé de modifier aussi `packages/drwil/src/release-module.ts`.
- **Changement hors session cloud** : une PR relue fusionnée est toujours dite « fusionnée », même si sa programmation reste lisible ; une PR fusionnée pendant l'annulation refuse la réouverture.
- **Preuve** : `GOVERNANCE: PASS (CI pending)` en local, puis CI de la PR #504 verte sur le commit `69aec0ed`, couvertures et paquet installé compris. Essai réel : PR #503 programmée par `merge-auto`, vue fusionnée par `pr-watch`, CI de `master` verte.
- **Attestations** : `QUA-357`, `QUA-348` (release en un geste) et `QUA-048` (clôture en un geste), par le demandeur le 2026-12-26 depuis le chat. Critères acceptés de nouveau, le dernier citant désormais `QUA-357`.
- **Limites connues** : l'annulation d'une fusion n'est éprouvée qu'avec un `gh` simulé ; `QUA-348` et `QUA-048` n'ont pas été rejoués en réel, ce que les sondages disaient. Par REST, une PR venue d'un fork ne se retrouve que par son numéro : sa branche fusionnée en squash est gardée. Le refus de release n'est cherché que si `CLAUDE_CODE_REMOTE` vaut `true`. Les candidates et la promotion du mode équipe restent hors périmètre.

## fusion-en-session-cloud

- **Preuve de clôture** : `docs/preuves/fusion-en-session-cloud.md`.

## 2026-12-27 — une limite hors cadre dit son lien avec le problème, et l'élargissement se compte

- **Élargissement du périmètre** : 2 chemins ajoutés au bloc scope depuis le lancement — packages/drwil/templates/common/base/docs/ia-first/6-limits-and-tool-compatibility.md, docs/ia-first/6-limits-and-tool-compatibility.md ; limites soumises à l'humain : 2 — docs/intentions/section-6-categorie-copilot.md (lié, « Traiter maintenant »), docs/intentions/qua-266-refus-sans-categorie.md (lié, « Traiter maintenant »).
- **Besoin** : un chantier découvre des défauts voisins, et le sondage des limites les présentait tous pareils ; 72 commits d'élargissement relevés du 2026-10-22 au 2026-11-12, sans aucun chiffre tenu à la clôture.
- **Ce qui est livré** (livrable, deux lots [IA]) : chaque question du sondage `drwil-limite` porte une ligne `Catégorie : <bloquant | lié | périphérique> — <fait>`, sinon le hook la refuse avant affichage sous les cinq outils (`QUA-358`) ; la catégorie est gardée dans l'état avec la réponse (`QUA-359`) ; `.githooks/close-widening.mjs` écrit au journal les chemins ajoutés au bloc scope et chaque limite avec sa catégorie et sa réponse, ou « non mesuré » et pourquoi (`QUA-360`). La décision reste humaine, sans recommandation ni seuil.
- **Contrats modifiés** (puces validées par le demandeur les 2026-11-13 et 2026-12-27) : `QUA-253`, `QUA-266`.
- **Limites traitées** (sondage du 2026-12-27, premier au nouveau format, posé et lu en réel sous Claude Code) : la section 6 dit où écrire la catégorie, la liste des refus de `QUA-266` la cite.
- **Intention d'origine** : couverte et retirée ; ses trois questions sont tranchées (champ lu par le hook, compte écrit par `.githooks/close.mjs`, pas de seuil). Un seuil d'alerte se rediscutera sur les comptes du journal.
- **Preuve** : `GOVERNANCE: PASS (CI pending)` en local, puis CI de la PR #505 verte sur le commit `a2b0d3ba`, couvertures et paquet installé compris.
- **Attestations** : `QUA-048` (clôture en un geste) et `QUA-063` (matrice de compatibilité), par le demandeur le 2026-12-27 depuis le chat, sans nouvel essai réel, ce que les sondages disaient. Critères acceptés de nouveau, trois contrats y étant désormais cités.
- **Limites connues** : le hook juge que le fait est écrit, pas qu'il est vrai. Aucun essai interactif réel sous Copilot CLI, Gemini CLI, Codex et Cursor. Si une partie d'un chantier est fusionnée en cours de route, sa fiche déjà élargie devient la base et le compte est trop bas.
- **Clôturé par** : `workstream/limites-classees-par-lien` (PR #505).

- **Preuve de clôture** : `docs/preuves/limites-classees-par-lien.md`.

## 2026-12-27 — une relecture critique légère avant la clôture, sans frein au full auto

- **Élargissement du périmètre** : 13 chemins ajoutés au bloc scope depuis le lancement — packages/drwil/templates/common/base/docs/recipes/review-before-closing.md, packages/drwil/templates/common/tools/claude/.claude/skills/drwil/SKILL.md, packages/drwil/templates/common/base/.githooks/state-messages-fr.mjs, packages/drwil/templates/common/base/.githooks/state-messages-en.mjs, .githooks/state.test.mjs, packages/drwil/test/review-before-closing.test.mjs, packages/drwil/templates/common/base/docs/architecture.md, packages/drwil/test/montee-de-version.test.mjs, packages/drwil/test/kit-verify.test.mjs, .drwil/ia-first.json, README.md, INSTALL.md, packages/drwil/README.md ; limites soumises à l'humain : 10 — docs/intentions/contrat-relecture-avant-cloture.md (lié, « Traiter maintenant »), docs/intentions/relecture-dans-le-rappel-de-build.md (lié, « Traiter maintenant »), docs/intentions/skills-absents-du-readme.md (périphérique, « Traiter maintenant »), docs/intentions/documents-d-accueil-inexacts.md (périphérique, « Traiter maintenant »), docs/intentions/skills-absents-du-menu-drwil.md (périphérique, « Traiter maintenant »), docs/intentions/relecture-hors-claude-code.md (périphérique, « Traiter maintenant »), docs/intentions/init-avant-fusion-perd-les-reglages.md (périphérique, « Noter en intention »), docs/intentions/ci-ajoutee-apres-coup-carte-incomplete.md (périphérique, « Traiter maintenant »), docs/intentions/exemple-cinq-minutes-mal-teste.md (périphérique, « Traiter maintenant »), docs/intentions/montee-de-version-package-json.md (périphérique, « Noter en intention »).
- **Besoin** : `verify` dit si le travail est conforme aux contrats, pas s'il est juste ; trois chantiers en `GOVERNANCE: PASS` le 2026-11-12, puis un audit y trouvait un test validant un défaut.
- **Ce qui est livré** (livrable) : la recette `docs/recipes/review-before-closing.md`, pour tous les outils, nommée par le rappel de BUILD et la section 7 ; le skill `review-before-closing` y mène. À la fin de BUILD, l'agent relit le diff contre les critères (bug, critère, optimisation, performance, sécurité, documentation, deux questions de preuve et de biais), 10 constats au plus par passe, corrige sans demander ce qui tient dans le cadre, puis relit, trois passes au plus. Jamais bloquante. Contrat créé : `QUA-361`.
- **Cadrage changé** (demandeur, 2026-12-27) : la relecture, cadrée consultative, oblige l'agent à corriger puis à la repasser ; critères 1 et 2 réécrits et acceptés de nouveau.
- **Limites traitées** (trois sondages) : contrat propre à la relecture, car `QUA-062` acceptait le skill vidé de son corps ; rappel de BUILD ; menu `/drwil` et tableau du README ; relecture hors Claude Code ; dix défauts des documents d'accueil relevés par un agent lecteur neuf ; CI ajoutée après l'installation, par une ligne du gabarit de la carte ; test DRWIL-031, qui joue désormais l'exemple « Five-minute » verdict par verdict.
- **Constats de la relecture, sur ce chantier** : 4 au premier essai du skill (1 `MAJOR`), puis 16 en trois séries de trois passes (2 `MAJOR`, 13 `MINOR`, 1 `OBSERVATION`). Tous corrigés, dont trois du premier essai par le sondage des limites ; aucun écarté. Les deux `MAJOR` des séries, un exemple au verdict faux et une mise à jour refusée, étaient passés sous `verify`.
- **Limites notées en intention**, puis traitées par le chantier « installer, relancer et mettre à jour drwil sans contournement » (entrée suivante) : `init` relancé avant la fusion de l'installation, montée de version et `package.json`. La même fiche porte la carte des projets installés en 0.11.3 ou avant.
- **Preuve** : `GOVERNANCE: PASS (CI pending)` en local, puis CI de la PR #506 verte sur le commit `63315e5f`, couvertures et paquet installé compris.
- **Attestation** : `QUA-218` (prérequis `node` dans `INSTALL.md`), par le demandeur le 2026-12-27 depuis le chat, sans nouvel essai avec fnm.
- **Limites connues** : `QUA-361` tient le texte livré, pas la qualité d'une relecture, et rien n'empêche un agent de la sauter. L'auteur se relit lui-même, sans regard indépendant. Aucune vraie session Codex ou Cursor. Les attestations de `QUA-041` et `QUA-069`, d'un format ancien sans empreinte de fichiers (`QUA-082`), ne tombent pas quand leurs fichiers changent ; `QUA-041` sera renouvelée avant la release, sur décision du demandeur.
- **Clôturé par** : `workstream/relecture-critique-avant-cloture` (PR #506).

- **Preuve de clôture** : `docs/preuves/relecture-critique-avant-cloture.md`.

## 2026-12-28 — installer, relancer et mettre à jour drwil sans contournement

- **Élargissement du périmètre** : 16 chemins ajoutés au bloc scope depuis le lancement — packages/drwil/src/ci-zone.ts, packages/drwil/src/ci-zone-move.ts, packages/drwil/src/ci-zone-steps.ts, packages/drwil/src/manifest.ts, packages/drwil/src/cli-install.ts, packages/drwil/src/cli-texts.ts, packages/drwil/test/uninstall-ci.test.mjs, packages/drwil/test/ci-livres/v0.11.1.github.yml, packages/drwil/test/ci-livres/v0.11.1.gitlab.yml, packages/drwil/test/ci-livres/v0.11.2.github.yml, packages/drwil/test/ci-livres/v0.11.2.gitlab.yml, packages/drwil/test/ci-livres/v0.11.3.github.yml, packages/drwil/test/ci-livres/v0.11.3.gitlab.yml, packages/drwil/templates/common/base/docs/contracts.md, packages/drwil/templates/common/base/docs/ia-first/4-checks-in-git.md, docs/ia-first/4-checks-in-git.md ; limites soumises à l'humain : 3 — docs/intentions/init-relance-depot-neuf-sans-commit.md (lié, « Traiter maintenant »), docs/intentions/etapes-ci-hors-zone-perdues.md (lié, « Traiter maintenant »), docs/intentions/uninstall-supprime-la-ci-du-projet.md (périphérique, « Traiter maintenant »).
- **Besoin** : un lecteur neuf des documents d'accueil butait sur trois refus ou résultats faux, dont les documents donnaient le contournement ; le demandeur a voulu la correction, pas la marche à suivre.
- **Ce qui est livré** (livrable) : `init` commite `package.json` et `package-lock.json` avec le kit quand seul drwil y change, la barrière de périmètre jugeant leur contenu (`QUA-237`, `QUA-238`, `.githooks/scope-gate-package.mjs`) ; relancé avant la fusion de l'installation, il continue sur la même branche, réglages gardés, dépôt neuf sans branche principale compris (`QUA-206`, `QUA-237`) ; le contrôle de la carte n'exige plus un dossier du seul kit, une CI GitHub s'ajoute donc après coup (`QUA-040`) ; les étapes du projet ajoutées dans les jobs `checks` et `shards` de la CI du kit sont replacées dans leurs zones (`QUA-283`) ; `drwil uninstall` garde un fichier de CI qui porte du travail du projet. Contrat créé : `QUA-362`.
- **Décisions clés** (demandeur, 2026-12-27) : D1, `init` commite ces fichiers, sans exception générale de la barrière ; D2, npm d'abord ; D3, continuer sur l'installation non fusionnée ; D4, ignorer les dossiers du seul kit. Trois limites répondues « Traiter maintenant » : dépôt neuf (D5), étapes de CI perdues (D6), CI supprimée à la désinstallation (D7).
- **Essais réels** (paquets d'essai, copies de deux vrais projets, rien de poussé) : mises à jour depuis la 0.11.3 et la 0.11.1 commitées, contrôles verts, rejeu par les hooks de la branche principale compris ; installation à neuf commitée ; verdicts repris au commit suivant. Ils ont montré les pertes de CI (D6, D7), un refus qui ne nommait pas la version de npm et un conseil faux, corrigés. Aucune vraie CI de forge ni e2e.
- **Constats des relectures** : 3 `MAJOR`, 6 `MINOR` et 1 `OBSERVATION`, tous corrigés.
- **Attestations** : `QUA-326`, `QUA-332` et `QUA-218`, par le demandeur le 2026-12-28 depuis le chat, sur les essais de l'agent. Pour `QUA-332`, la réécriture des `paths: ["**"]` n'a pas été vue en réel (aucun des deux projets n'en a) et la première passe complète n'est annoncée que depuis la 0.11.1.
- **Preuve** : `GOVERNANCE: PASS (CI pending)` en local, puis CI de la PR #507 verte sur le commit `862ca607`, couvertures et paquet installé compris.
- **Limites connues** : depuis la 0.11.3 ou avant, `package.json` et son verrou restent modifiés une dernière fois et la CI GitHub s'ajoute en deux passes ; la barrière ne juge pas d'où vient drwil, la revue de la PR le fait ; pnpm et yarn restent hors du commit (`docs/intentions/montee-de-version-pnpm-yarn.md`) ; une étape du kit retouchée revient à la version du kit, une étape qui appelle `.githooks/` n'est pas replacée ; chaque version livrée doit avoir sa copie figée dans `packages/drwil/test/ci-livres/`, qu'aucun contrôle n'exige.
- **Clôturé par** : `workstream/installer-et-mettre-a-jour-sans-contournement` (PR #507).

- **Preuve de clôture** : `docs/preuves/installer-et-mettre-a-jour-sans-contournement.md`.

## 2026-12-28 — version 0.11.4, documents d'accueil justes et montée de version

- **Élargissement du périmètre** : non mesuré, fiche introuvable à la base de fusion ad3f49e0eb ; limites soumises à l'humain : 1 — docs/intentions/e2e-sans-doublon.md (périphérique, « Traiter maintenant »).
- **Besoin** : publier ce qui est fusionné depuis la `v0.11.3`, avec des documents d'accueil justes.
- **Ce qui est livré** : `0.11.4` dans les manifestes, le verrou et le changelog ; `README.md` et `docs/features.md` disent ce qu'elle apporte (`QUA-098`). Un agent lecteur neuf a lu et essayé les documents : les parcours principaux fonctionnent, 8 défauts et 4 détails relevés. Corrigés : consigne de désinstaller avant la 0.10.0, inutile et impossible telle quelle ; verdict sans gitleaks ; commit de l'installation et fichiers par outil dans la recette d'adoption (livrable) ; audit des dépendances, date de la 0.11.3, `npx` dans les exemples, version de Node, restes de la désinstallation.
- **Limite traitée** (sondage `drwil-limite`, « Traiter maintenant ») : la recette `docs/recipes/add-an-e2e-test.md` (livrable), nommée par `AGENTS.md` et le catalogue, fait chercher le test de bout en bout à compléter avant d'en écrire un. Contrat créé : `QUA-363`. Le chantier a été rouvert pour elle après une première CI verte de la PR.
- **Constat** : `npm version`, avec un npm d'une autre version, retirait des lignes `libc` du verrou ; la version est posée par les fonctions du geste de release (`.githooks/release-gesture-files.mjs`), qui ne changent que le numéro.
- **Attestations** : `QUA-041` renouvelée après cette relecture, `QUA-218` et `QUA-236` (recette d'adoption corrigée), par le demandeur le 2026-12-28 depuis le chat.
- **Preuve** : `GOVERNANCE: PASS (CI pending)` en local, puis CI de la PR #508 verte sur le commit `73885799`.
- **Limites connues** : trois défauts du produit et le signalement automatique des doublons notés dans `docs/intentions/notes.md` (0.11.6) : diff annoncé par `init` et jamais proposé, journal de contrôles laissé par la désinstallation, libellé français dans un projet anglais. La recette des tests de bout en bout est une consigne : aucun contrôle ne refuse un doublon. La publication reste à faire, depuis la page GitHub.
- **Clôturé par** : `workstream/version-0-11-4` (PR #508).

- **Preuve de clôture** : `docs/preuves/version-0-11-4.md`.

## 2026-12-28 — le test du dépôt neuf ne dépend plus des fins de ligne de la machine

- **Élargissement du périmètre** : non mesuré, fiche introuvable à la base de fusion b73c74c0b1 ; limites soumises à l'humain : 0.
- **Besoin** : le workflow des trois OS, exigé avant la `v0.11.4`, était rouge sous Windows sur un test sur 606 (`QUA-237`, run 52280063605).
- **Cause** : le git de Windows (`core.autocrlf=true`) réécrit les fichiers à un checkout ; `init` dit alors modifié un fichier du kit intact et note son empreinte à part. Reproduit sous Linux par un fichier de configuration utilisateur : les tests effacent les variables `GIT_*`, un réglage passé par elles n'est pas vu.
- **Ce qui change** : `depotNeuf`, dans `packages/drwil/test/montee-de-version.test.mjs`, fixe `core.autocrlf` à `false`, comme les autres dépôts d'essai ; aucune attente modifiée.
- **Preuve** : deux tests en échec sans le correctif avec ce réglage, trois réussis avec ; les trois OS verts sur la branche (run 52285749417) ; `GOVERNANCE: PASS (CI pending)`, puis CI de la PR #509 verte sur le commit `61a4df9d`.
- **Limites connues** : le défaut du produit que ce test a révélé reste, déjà présent en 0.11.3 : dans un dépôt cloné sous Windows avec ce réglage, une mise à jour ne rafraîchit pas les fichiers du kit, dits modifiés à la main (`docs/intentions/notes.md`).
- **Clôturé par** : `workstream/test-depot-neuf-fins-de-ligne` (PR #509).

- **Preuve de clôture** : `docs/preuves/test-depot-neuf-fins-de-ligne.md`.

## 2026-12-30 — l'agent continue seul quand rien n'est affaibli et que le relecteur est d'accord

- **Élargissement du périmètre** : 21 chemins ajoutés au bloc scope depuis le lancement — packages/drwil/templates/common/base/.githooks/weakening-tests.mjs, packages/drwil/templates/common/base/.githooks/weakening-checks.mjs, packages/drwil/templates/common/base/.githooks/weakening-contracts.mjs, packages/drwil/templates/common/base/.githooks/weakening-ci.mjs, packages/drwil/templates/common/base/.githooks/weakening-accord.mjs, packages/drwil/templates/common/base/.githooks/weakening-accord-texts.mjs, packages/drwil/templates/common/base/.githooks/weakening-register.mjs, packages/drwil/templates/common/base/.githooks/weakening-bullets.mjs, packages/drwil/templates/common/base/.githooks/weakening-branch.mjs, .githooks/weakening-accord.test.mjs, .githooks/weakening-branch.test.mjs, packages/drwil/templates/common/base/.githooks/scope-gate-trailer.mjs, docs/contracts.md, docs/architecture.md, packages/drwil/templates/common/base/docs/projects/kit-mechanics.md, AGENTS.md, packages/drwil/templates/common/base/AGENTS.md, packages/drwil/templates/common/base/.githooks/state-context-texts.mjs, packages/drwil/templates/common/base/docs/projects/model-brief.md, packages/drwil/templates/common/base/docs/recipes/review-before-closing.md, packages/drwil/templates/common/base/docs/recipes/working-with-branches.md ; limites soumises à l'humain : 0.
- **Besoin** : un contrat modifié, un périmètre élargi ou un détour arrêtaient l'agent jusqu'au oui du demandeur, alors que le plus souvent rien n'est affaibli.
- **Ce qui est livré** (livrable) : `.githooks/weakening.mjs` dit « rien n'est affaibli » ou nomme chaque affaiblissement, une lecture impossible comptant pour un affaiblissement (`QUA-364`) ; sans affaiblissement et avec l'accord d'un relecteur au contexte neuf, `.claude/agents/drwil-reviewer.md`, un contrat modifié, un détour, une réouverture et une limite bloquante ou liée passent sans l'humain, une limite périphérique se note sans question (`QUA-365`) ; cet accord tombe au premier octet changé (`QUA-366`) ; l'entrée du journal dit chaque accord et son fait (`QUA-367`) ; la barrière rejoue le contrôle sur la branche et en CI avec les règles de la branche principale (`QUA-368`, `QUA-113`).
- **Contrats modifiés**, validés par le demandeur au cadrage (PR #511, avant le lancement) : `QUA-023`, `QUA-050`, `QUA-117`, `QUA-253`, leur ancien critère gardé au registre.
- **Le relecteur n'a pas donné son accord** : premier vrai lancement de `drwil-reviewer`, sur le diff d'empreinte `6d800db57457`, verdict **désaccord**. Ces quatre contrats exigent moins : le oui humain gagne une exception, et une limite que l'agent dit périphérique passe sans question. C'est exact ; ils tiennent à la seule validation du demandeur. Ses deux autres faits sont corrigés : sept fichiers déclarés validés que la branche ne touchait pas (puces et chemins retirés), et une phrase fausse de `docs/architecture.md`. Il n'a pas relu ces corrections.
- **Essais** : contrôle joué sur les PR #499 à #509, aucun faux « rien n'est affaibli », deux faux affaiblissements gardés par prudence (#502, #504) ; mise à jour d'une copie d'un vrai projet, 13 fichiers ajoutés, 18 modifiés, aucun du projet, règle changée refusée sans accord et acceptée avec, verdicts du relecteur y étant écrits à la main.
- **Relecture avant clôture** : passe 1, deux `MINOR` corrigés ; passe 2, rien.
- **Preuve** : `GOVERNANCE: PASS (CI pending)` en local ; les couvertures et le paquet installé restent à prouver par la CI de la PR.
- **Limites connues** : l'accord est un fichier local que l'agent pourrait écrire, une aide et non une preuve d'identité ; une puce « validé par le demandeur » qui nomme un fichier accepte tout affaiblissement de ce fichier, et rien ne prouve qui l'a écrite ; un affaiblissement accepté dans la fiche empêche tout accord sur la même branche ; une branche qui déclare `.githooks/scope-gate.mjs` et n'y appelle plus le rejeu n'est retenue que par la relecture de la PR ; sur la PR de ce chantier le rejeu dit « non exécuté », la branche principale n'ayant pas encore le module ; l'agent classe lui-même une limite « périphérique ». Couverture des hooks sous root : docs/intentions/couverture-hooks-sous-root.md.
- **Clôturé par** : `workstream/accord-sans-affaiblissement`.

- **Preuve de clôture** : `docs/preuves/accord-sans-affaiblissement.md`.
- **Accords sans l'humain** : 0 ; limites réglées sans question : 1 — docs/intentions/couverture-hooks-sous-root.md (périphérique, « le contrôle de couverture des hooks est confié à la CI, donc ni verify ni la clôture ne le jouent ici ; sous root, deux tests antérieurs au chantier se sautent, et sous un compte ordinaire tout passe à 100 % »).

## 2026-12-31 — les attestations se donnent en lot avant la release, sans arrêter les chantiers

- **Élargissement du périmètre** : 39 chemins ajoutés au bloc scope depuis le lancement — docs/contracts.md, docs/architecture.md, packages/drwil/src/cli-verify.ts, packages/drwil/README.md, packages/drwil/templates/common/base/.githooks/state-context-texts.mjs, packages/drwil/templates/common/base/docs/ia-first/5-proving-the-work.md, packages/drwil/templates/common/base/docs/recipes/working-with-branches.md, docs/recipes/working-with-branches.md, packages/drwil/templates/common/tools/claude/.claude/skills/drwil/SKILL.md, packages/drwil/templates/common/tools/claude/.claude/skills/start-a-workstream/SKILL.md, README.md, packages/drwil/templates/common/base/.githooks/release-attestations.mjs, packages/drwil/templates/common/base/.githooks/release-attestations-texts.mjs, .githooks/release-attestations.test.mjs, .github/workflows/ia-first.yml, packages/drwil/templates/common/ci/github/.github/workflows/ia-first.yml, packages/drwil/templates/common/ci/gitlab/.gitlab-ci.yml, packages/drwil/src/release-module.ts, docs/recipes/create-a-release.md, packages/drwil/templates/common/base/docs/projects/kit-mechanics.md, docs/projects/kit-mechanics.md, packages/drwil/templates/common/tools/claude/.claude/hooks/attest-poll.mjs, packages/drwil/templates/common/tools/claude/.claude/hooks/attest-batch.mjs, packages/drwil/templates/common/tools/claude/.claude/hooks/prepared-poll.mjs, packages/drwil/templates/common/tools/claude/.claude/hooks/portable-attest.mjs, packages/drwil/templates/common/tools/claude/.claude/hooks/attest-adapters.mjs, packages/drwil/src/attest-texts.ts, packages/drwil/test/claude-hooks.test.mjs, packages/drwil/test/portable-attest.test.mjs, packages/drwil/test/cursor-acp.test.mjs, packages/drwil/templates/common/base/.githooks/promote-release.mjs, .githooks/promote-release.test.mjs, outils/tri-des-preuves-humaines.md, outils/tri-preuves-humaines.test.mjs, outils/pas-de-contournement.test.mjs, outils/releves-preuves.mjs, outils/releves-preuves.test.mjs, outils/releve-controles-ci.json, outils/releve-appels-forges.json ; limites soumises à l'humain : 0.
- **Besoin** : une attestation humaine attendue avait arrêté 18 chantiers sur 65 (relevé du 2026-12-08), alors que la plupart jugent une lisibilité ou un essai réel, utiles avant de publier.
- **Ce qui est livré** (livrable) : un chantier dont tous les contrôles joués passent se clôt sans attestation, `verify` disant « to attest before the release », jamais « prouvé » (`QUA-369`) ; `drwil due` liste ce qui est dû (`QUA-370`) ; la release et la promotion d'une candidate sont refusées tant qu'une attestation est due, avec les sondages préparés, quatre contrats au plus chacun (`QUA-371`) ; un refus de l'humain, lu par le hook, ouvre une intention qui retient la release (`QUA-372`) ; la CI refuse aussi une PR ou un tag de version, sur réglage `release.attestationsInCi`, activé dans ce dépôt (`QUA-373`).
- **Tri des preuves humaines** (dépôt, `QUA-374`, `outils/tri-des-preuves-humaines.md`), jugé par le demandeur le 2026-12-31 : `SEC-001`, `QUA-122`, `QUA-151`, `QUA-186`, `QUA-218` et `QUA-332` retirés ; part humaine de `QUA-015`, `QUA-019`, `QUA-048`, `QUA-060` et `QUA-067` retirée ; `QUA-339` et `QUA-348` couvrent un relevé extrait de la CI et du code (`outils/releves-preuves.mjs`), tenu à jour par un test, au lieu de fichiers entiers. La réduction des fichiers couverts par `QUA-064` reste une proposition, non demandée.
- **Contrats modifiés**, validés par le demandeur les 2026-12-30 et 2026-12-31 : `QUA-034`, `QUA-037`, `QUA-084`, `QUA-149`, `QUA-019` et ceux du tri, leur ancien critère gardé au registre ou dans la fiche.
- **Le relecteur n'a pas donné son accord** : diff d'empreinte `ec9d1d8c51f7`, verdict **désaccord**, l'outil l'arrêtant au réglage `release.attestationsInCi` ; il a ensuite rendu un avis consultatif de lecture, qui n'est pas un accord. Les puces tiennent à la validation du demandeur. Ses trois défauts sont corrigés, les deux premiers vus en échec par un test d'abord : un verdict `MANUAL` passait à la release une fois tout attesté ; une PR qui passait au mode `team` échappait à la CI ; `--agent` disait que tous les contrôles passent quand certains sont confiés à la CI. Il n'a pas relu ces corrections, ni l'application du tri.
- **Relecture avant clôture** : trois passes, un `MAJOR` (`INSTALL.md` ajouté à `QUA-041` sans effet, une attestation d'un format ancien tenant encore) et deux `MINOR` corrigés, un `BLOCKER` hors cadre levé par la validation du demandeur ; tests des lots 1 et 2 non relus ligne à ligne.
- **Preuve** : `GOVERNANCE: MANUAL REVIEW REQUIRED (to attest before the release)` en local, 0 FAIL, 0 ERROR ; les couvertures et le paquet installé restent à prouver par la CI de la PR.
- **Attestations dues avant la release** : `QUA-041` (documentation d'entrée), `QUA-236` (sondage d'attestation), `QUA-326` (installation et mise à jour sur un vrai projet), `QUA-339` (PR en échec jamais fusionnable), `QUA-348` (release réelle sur chaque forge), `QUA-374` (tri appliqué comme jugé).
- **Limites connues** : retirer l'intention ouverte par un refus lève la barrière sans que personne vérifie la correction ; aucune garde n'empêche un agent d'écrire un fichier d'attestation, et une attestation non commitée entre dans le commit de version, que seule la revue de la PR relit ; `release.attestationsInCi` se retire en deux temps, une PR qui l'éteint puis une PR de version ; la promotion lit les attestations et le verdict du dossier courant, pas du commit de la candidate ; une release faite à la main, sans PR de version, n'est vue qu'après coup, par la CI du tag ; le relevé des appels aux forges ne voit que les formes d'appel que son test liste ; aucun essai interactif réel du refus au sondage. Notées en intention :, `docs/intentions/attestation-v2-sans-couverture.md`.
- **Clôturé par** : `workstream/attestations-avant-release`.

- **Preuve de clôture** : `docs/preuves/attestations-avant-release.md`.
- **Accords sans l'humain** : 0 ; limites réglées sans question : 2 — docs/intentions/accord-apres-affaiblissement-accepte.md (périphérique, « le chantier aboutit sans : le demandeur a accepté les huit puces le 2026-12-31 ; le défaut est dans weakening-accord.mjs (QUA-365), pas dans le délai des attestations ») ; docs/intentions/attestation-v2-sans-couverture.md (périphérique, « le chantier aboutit sans : la lecture d'une attestation de version 2 date d'avant lui, dans fingerprint.ts, et un seul contrat reste concerné, QUA-069 »).

## 2026-12-31 — une séance de cadrage, une suite de fiches prêtes, un seul lancement

- **Élargissement du périmètre** : 12 chemins ajoutés au bloc scope depuis le lancement — packages/drwil/templates/common/tools/claude/.claude/hooks/start-all.mjs, packages/drwil/templates/common/tools/claude/.claude/hooks/prompt-hook.mjs, packages/drwil/templates/common/base/.githooks/briefs.mjs, packages/drwil/templates/common/base/.githooks/engine.mjs, packages/drwil/templates/common/base/.githooks/repeated-failures.mjs, .githooks/repeated-failures.test.mjs, packages/drwil/templates/common/base/docs/ia-first/7-scope-barrier.md, packages/drwil/templates/common/base/docs/recipes/scope-a-new-project.md, packages/drwil/templates/common/base/docs/projects/kit-mechanics.md, docs/contracts.md, docs/architecture.md, docs/features.md ; limites soumises à l'humain : 0.
- **Besoin** : le cadrage d'un projet neuf ne produisait pas de suite de fiches, et le sondage de lancement n'en montrait que quatre ; une application en demande davantage.
- **Ce qui est livré** (livrable) : la recette `docs/recipes/scope-a-new-project.md` pose toutes les questions avant de coder, un point sans réponse recevant un choix par défaut écrit (`QUA-377`), et finit par une suite ordonnée de fiches prêtes, la première donnant une application qui démarre et son test de bout en bout (`QUA-378`) ; le sondage de lancement propose « Toutes les fiches prêtes (N) », la liste étant relue par le hook avant l'affichage et à la réponse (`QUA-375`) ; au troisième échec de suite du même contrôle, sa sortie et le rappel d'état disent à l'agent de s'arrêter et d'expliquer, sans changer le verdict (`QUA-376`).
- **Contrat modifié**, validé par le demandeur le 2026-12-30 : `QUA-037`, son ancien critère gardé au registre.
- **Le relecteur a donné son accord, au second passage** : `drwil-reviewer`, lancé par la session principale, a d'abord rendu un **désaccord** (diff d'empreinte `da000a15495b`) : la puce de `.githooks/state-texts.mjs`, dite validée par le demandeur, ne décrivait pas le vrai changement ; rien d'affaibli ailleurs. Puce corrigée, un relecteur neuf a rendu son **accord** sur le diff d'empreinte `defdec797d2d`. Premier accord réel obtenu sans l'humain.
- **Essai de sortie**, joué par la session principale : agent neuf, dossier vierge, idée inventée, demandeur fictif. 16 questions en 4 groupes avant tout écrit, deux choix par défaut écrits et montrés, 7 fiches prêtes et 5 intentions commitées, `check-docs` 0 erreur, sondage accepté par le hook avec « Toutes les fiches prêtes (7) ». La recette a ensuite été corrigée d'après ses retours, et l'essai n'a pas été rejoué sur la recette corrigée.
- **Relecture avant clôture** : deux passes, trois constats corrigés (`QUA-378` inexact, accord sur la protection de branche demandé trop tard, `docs/features.md` périmé), un écarté avec sa raison.
- **Preuve** : `GOVERNANCE: MANUAL REVIEW REQUIRED (to attest before the release)` en local, 337 PASS, 10 ATTESTED, 0 FAIL, 6 MANUAL, 0 ERROR ; les couvertures et le paquet installé restent à prouver par la CI de la PR.
- **Réouverture (QUA-116)**, 2026-12-31 : la CI de la PR #514 était verte, mais un fil de discussion CodeQL (« Improper code sanitization ») retenait la fusion. Cause : un test de `QUA-375`, dans `packages/drwil/test/claude-hooks.test.mjs`, écrivait du code à partir d'une valeur insérée telle quelle. Correction : il lit sa liste de fiches dans un fichier JSON, le comportement éprouvé ne change pas. Un nouveau passage de `drwil-reviewer` a rendu son **accord** sur le diff d'empreinte `5349021d06d8` ; la vérification complète, rejouée, rend le même verdict et les mêmes comptes.
- **Attestations dues avant la release** : `QUA-041` (documentation d'entrée), `QUA-236` (sondage d'attestation), `QUA-326` (installation et mise à jour sur un vrai projet), `QUA-339` (PR en échec jamais fusionnable), `QUA-348` (release réelle sur chaque forge), `QUA-374` (tri appliqué comme jugé). Toutes étaient déjà dues avant ce chantier ; il a retouché un fichier couvert par `QUA-236`, `docs/recipes/adopt-the-kit.md`, à relire dans son état d'aujourd'hui.
- **Limites connues** : aucun test ne prouve qu'un agent pose les questions, écrit de bonnes fiches ou s'arrête au troisième échec ; à l'essai, les questions étaient posées en texte, pas par un vrai sondage, et les tests du hook reçoivent des événements fictifs ; la recette ne demande plus le niveau de risque que `QUA-038` liste encore, elle met toutes les fiches en HIGH, le plus strict (remarque du relecteur, pas un affaiblissement) ; deux causes différentes d'échec du même contrôle comptent pour un même problème ; l'absence de protection de branche sur un dépôt GitHub privé gratuit est reprise de la doc du kit, non revérifiée chez GitHub. Notées en intention : `docs/intentions/suites-de-la-seance-de-cadrage.md`. Le pilote reste dans `docs/intentions/du-cadrage-a-l-appli.md`.
- **Clôturé par** : `workstream/du-cadrage-au-lancement-unique`.

- **Preuve de clôture** : `docs/preuves/du-cadrage-au-lancement-unique.md`.
- **Accords sans l'humain** : 2 — 2026-12-31, diff defdec797d2d : « diff entier lu, rien d'affaibli : start-all.mjs n'ajoute que des refus, la condition d'entrée en file est déplacée telle quelle, repeated-failures.mjs change la sortie d'un contrôle en échec et jamais son verdict, aucune assertion ni aucun contrôle retiré, les puces disent ce qui change » ; 2026-12-31, diff 5349021d06d8 : « diff entier relu après la réouverture, tests non joués par le relecteur : rien d'affaibli, les tests et ia-first.json ne font que gagner des lignes, la lecture du sondage n'ajoute que des refus, l'échec répété ne change jamais un verdict, les puces correspondent aux changements » ; limites réglées sans question : 1 — docs/intentions/suites-de-la-seance-de-cadrage.md (périphérique, « l'essai de sortie a produit sept fiches prêtes et un sondage accepté malgré ces trois points »).

## 2026-12-31 — `drwil doctor` guide le groupement des contrôles sans rien faire perdre en silence

- **Élargissement du périmètre** : 4 chemins ajoutés au bloc scope depuis le lancement — packages/drwil/src/doctor-test-names.ts, packages/drwil/README.md, packages/drwil/templates/common/base/docs/recipes/adopt-the-kit.md, docs/recipes/adopt-the-kit.md ; limites soumises à l'humain : 0.
- **Besoin** : sur un projet adoptant, la ligne groupée proposée par `drwil doctor` retirait le premier contrôle d'une commande enchaînée, et le groupement faisait tomber des attestations humaines sans avertissement.
- **Ce qui est livré** (livrable, `QUA-318`) : une ligne n'est proposée que si elle garde tout ce que fait la commande, et c'est exactement celle que `--fix` écrirait ; sinon `doctor` nomme le contrôle et dit de le regrouper à la main en gardant le reste. Sans `--fix`, il nomme les attestations valides que grouper ferait tomber, même pour un contrat d'un autre ID ; avec `--fix`, celles qu'il a fait tomber, à réattester. Il n'écrit jamais d'attestation, et la règle qui les fait tomber est inchangée (`QUA-184`).
- **Pertes trouvées en chemin, même cause**, corrigées : contrôle lancé dans un sous-dossier ; module groupé absent du projet ; options du script `test`, `pretest` et `posttest` ; test dont le nom contient l'ID sans commencer par lui, reproduit avec un vrai Jest. `--fix` perdait déjà les `pretest` et `posttest`, et ce dernier cas.
- **Décisions du demandeur** (2026-11-29) : signaler sans ligne plutôt que proposer une ligne qui garde le reste ; réécrire et prévenir plutôt que laisser intact un contrôle attesté.
- **Contrat modifié** : `QUA-318`, son ancien critère gardé au registre. La ligne sans perte et les attestations dites sont validées par le demandeur le 2026-11-29 ; les refus supplémentaires de `--fix` et le texte remis d'accord avec `QUA-303` le sont par la preuve et le relecteur.
- **Le relecteur a donné son accord au premier passage** : `drwil-reviewer`, lancé par la session principale, sur le diff d'empreinte `28f584ed4695`. Rien n'a changé entre cet accord et la vérification ; seul le commit de clôture a suivi.
- **Essai** : projet neuf jetable, vrai Vitest. Attestations annoncées sans `--fix`, configuration inchangée ; `--fix` groupe trois contrôles et nomme les deux attestations tombées, que `verify` rend `MANUAL` ; les deux commandes non sûres restent intactes ; un second `--fix` n'écrit rien.
- **Relecture avant clôture** : deux passes, deux `MAJOR` et quatre `MINOR` corrigés.
- **Preuve** : `GOVERNANCE: MANUAL REVIEW REQUIRED (to attest before the release)` en local, 337 PASS, 10 ATTESTED, 0 FAIL, 6 MANUAL, 0 ERROR ; les couvertures (paquet, hooks, hooks Claude, code modifié) et le paquet installé restent à prouver par la CI de la PR.
- **Attestations dues avant la release** : `QUA-041` (documentation d'entrée), `QUA-236` (sondage d'attestation), `QUA-326` (installation et mise à jour sur un vrai projet), `QUA-339` (PR en échec jamais fusionnable), `QUA-348` (release réelle sur chaque forge), `QUA-374` (tri appliqué comme jugé). Toutes étaient déjà dues avant ce chantier, qui n'en fait tomber aucune de plus ; il a retouché deux fichiers couverts, `packages/drwil/README.md` (`QUA-041`) et le gabarit de `docs/recipes/adopt-the-kit.md` (`QUA-236`), à relire dans leur état d'aujourd'hui.
- **Limites connues** : un nom de test importé ou assemblé, sans que l'ID soit écrit dans un fichier de tests, n'est pas vu (dit dans `QUA-318`) ; sans `--fix`, seules les attestations que ferait tomber le groupement sont annoncées, celles que feraient tomber les `paths` ou le découpage de l'e2e ne sont nommées qu'après `--fix`. Noté en intention : `docs/intentions/doctor-annonce-toutes-les-attestations.md`.
- **Clôturé par** : `workstream/doctor-groupement-sans-perte`.

- **Preuve de clôture** : `docs/preuves/doctor-groupement-sans-perte.md`.
- **Accords sans l'humain** : 1 — 2026-12-31, diff 28f584ed4695 : « diff entier et code voisin lus : safeGrouped ne gagne que des refus, fingerprint.ts et verify.ts inchangés, le contrôle de QUA-318 gagne un fichier de tests, les tests modifiés gardent leurs cas (21 sur 21 joués par le relecteur) ; seule est retirée la ligne proposée qui pouvait faire perdre une partie de la commande » ; limites réglées sans question : 1 — docs/intentions/doctor-annonce-toutes-les-attestations.md (périphérique, « la section 2 de la fiche met les autres points de doctor hors périmètre ; les critères n'exigent l'annonce avant réécriture que pour le groupement »).

## 2026-12-31 — attestations gardées, relecteur utile après un accord humain, tests de bout en bout revus, fusion retenue expliquée

- **Élargissement du périmètre** : 25 chemins ajoutés au bloc scope depuis le lancement — packages/drwil/templates/common/tools/claude/.claude/hooks/attestation-shell.mjs, packages/drwil/templates/common/tools/claude/.claude/hooks/accept-poll.mjs, .gemini/settings.json, packages/drwil/templates/common/base/.githooks/pr-watch-texts.mjs, packages/drwil/src/release-module.ts, outils/tri-des-preuves-humaines.md, outils/releves-preuves.mjs, docs/features.md, README.md, packages/drwil/README.md, docs/recipes/create-a-release.md, packages/drwil/templates/common/base/docs/recipes/create-a-release.md, packages/drwil/templates/common/base/.githooks/state-acceptance-poll.mjs, packages/drwil/templates/common/base/.githooks/poll-size.mjs, packages/drwil/templates/common/base/.githooks/state-polls.mjs, packages/drwil/templates/common/base/.githooks/release-verdict-poll.mjs, packages/drwil/templates/common/base/.githooks/release-gesture-agreement.mjs, packages/drwil/templates/common/tools/claude/.claude/hooks/prepared-poll.mjs, packages/drwil/templates/common/tools/claude/.claude/hooks/copilot-polls.mjs, packages/drwil/templates/common/tools/claude/.claude/hooks/start-all.mjs, packages/drwil/templates/common/tools/claude/.claude/hooks/limit-poll.mjs, packages/drwil/src/cli-attest.ts, .githooks/release-verdict.test.mjs, .githooks/release-gesture-agreement.test.mjs, packages/drwil/test/cadrage-complet.test.mjs ; limites soumises à l'humain : 0.
- **Besoin** : quatre défauts relevés pendant les trois premiers chantiers de la 0.12.0. Rien n'empêchait l'agent d'écrire une attestation ; un affaiblissement accepté par le demandeur empêchait le relecteur de juger le reste ; un parcours qui change ne faisait pas revoir ses tests de bout en bout ; `pr-watch` attendait sans dire pourquoi une PR verte n'était pas fusionnée (PR #514 et #441).
- **Ce qui est livré** (livrable) : l'agent ne peut plus écrire dans le dossier des attestations par l'édition ni par une commande qui le nomme (`QUA-379`), le sondage lu par le hook et `drwil attest` écrivant toujours (`QUA-380`), et la page de compatibilité dit ce qui est tenu, outil par outil (`QUA-381`) ; la CI d'une version liste les attestations données, renouvelées ou retirées (`QUA-382`) ; le relecteur juge le reste d'une branche dont l'humain a accepté un affaiblissement (`QUA-383`), jamais sur une puce que l'agent a écrite seul (`QUA-384`) ; la recette, le modèle de fiche et la relecture font décider le sort de chaque test d'un parcours changé (`QUA-363`, `QUA-385`) ; `pr-watch` dit ce qui retient une PR verte et s'arrête (`QUA-100`) ; un sondage préparé tient dans ce que l'outil affiche, sinon il est refusé avec sa voie de repli (`QUA-386`) ; l'essai réel de la release n'est plus demandé que sur GitHub (`QUA-348`).
- **Contrats modifiés**, puces acceptées par le demandeur au sondage du 2026-12-31 : `QUA-365`, `QUA-174`, `QUA-175`, `QUA-363`, `QUA-100`, `QUA-348`. Validés par la preuve et le relecteur : `QUA-235`, et les précisions ultérieures de `QUA-174` et `QUA-175`. Anciens critères gardés au registre.
- **Sondage `drwil-accept` posé en réel** le 2026-12-31 : l'outil l'a d'abord refusé, trop long (2 165 caractères) ; découpé en deux questions, il a été accepté par le demandeur, critères et six puces. L'acceptation tient toujours après la correction de la fin des critères.
- **Le relecteur, quatre passages**, lancé par la session principale : **désaccord** (`3909b36479da`), `QUA-348` exigeait moins sans qu'aucun texte accepté lui soit montré, cause corrigée ; **accord** (`78b9b7dcc2e0`) ; **désaccord** (`20152e9d1fe2`), le sondage d'acceptation cachait la fin d'un critère, défaut que le passage précédent n'avait pas vu, corrigé ; **accord** (`01711d98adcd`) sur le diff final, inchangé jusqu'à la vérification.
- **Essais** : dans des sessions Claude Code non interactives, `Write`, `Edit` et huit commandes refusés, lecture, indexation et commit permis ; paquet de la branche installé en mise à jour sur une copie de `drwil_walk`, gardes et liste essayées par événements donnés aux hooks installés ; forge simulée pour la fusion retenue.
- **Relecture avant clôture** : deux passes, puis une sur les corrections ; cinq `MAJOR` et deux `MINOR` corrigés, deux constats écartés avec leur raison. Aucun parcours couvert par un test de bout en bout n'a changé.
- **Preuve** : `GOVERNANCE: MANUAL REVIEW REQUIRED (to attest before the release)` en local, 345 PASS, 7 ATTESTED, 0 FAIL, 9 MANUAL, 0 ERROR ; les couvertures (paquet, hooks, hooks Claude, code modifié) et le paquet installé restent à prouver par la CI de la PR.
- **Attestations dues avant la release** : `QUA-041` (documentation d'entrée), `QUA-063` (matrice de compatibilité), `QUA-066` (réglage de Gemini), `QUA-236` (sondage d'attestation), `QUA-326` (installation et mise à jour sur un vrai projet), `QUA-339` (PR en échec jamais fusionnable), `QUA-348` (release réelle sur GitHub), `QUA-357` (fusion programmée en session cloud), `QUA-374` (tri appliqué comme jugé). `QUA-063`, `QUA-066` et `QUA-357` s'ajoutent à celles de la clôture précédente.
- **Intention couverte et retirée** : `accord-apres-affaiblissement-accepte`. Tranché : il faut une réponse de l'humain lue par l'outil, sur le texte exact de la puce, et l'accord nomme ce qu'il ne couvre pas. Dans un détour ou un chantier rouvert, tout affaiblissement demande encore le oui de l'humain au commit.
- **Limites connues** : le refus d'écrire une attestation arrête l'erreur et le raccourci, pas un contournement délibéré (script qui construit le chemin, autre terminal), et n'est pas tenu sous Cursor, ni pour l'édition sous Codex ; l'acceptation est un fichier local que l'agent pourrait écrire ; `QUA-023` et `QUA-253` disaient encore « si rien n'est affaibli », sans l'exception de `QUA-365` et `QUA-383`, et `.githooks/briefs-criteria.mjs` ôtait le dernier nom de code d'un critère dans la preuve de clôture et la feuille de recette (affichage seul), deux points corrigés par le chantier « ménage des étapes et de l'index » (2027-01-01, `QUA-383` et `QUA-395`) ; l'accord de release de la 0.12.0 ne tiendra pas dans un sondage, il se donnera au terminal ; en session cloud, l'ancienne protection de branche et la relecture exigée d'un propriétaire de code ne se lisent pas, `pr-watch` dit « cause non lue ». Non essayés en réel : une PR vraiment retenue, GitLab, la liste sur une vraie PR de version, la garde sous Copilot CLI, Gemini CLI et Codex, une attestation donnée avec la garde installée.
- **Clôturé par** : `workstream/attestations-et-relecteur`.

- **Preuve de clôture** : `docs/preuves/attestations-et-relecteur.md`.
- **Accords sans l'humain** : 2 — 2026-12-31, diff 78b9b7dcc2e0 : « diff entier lu : rien d'affaibli au-delà des six puces acceptées par l'humain (QUA-348, 365, 100, 174, 175, 363), qui ne vont pas plus loin que leur texte ; aucun contrôle, assertion, étape de CI ni refus retiré ; un vrai fichier de secrets demande toujours l'accord » ; 2026-12-31, diff 01711d98adcd : « diff entier lu, suite de tests non jouée par le relecteur : les contrats adoucis (QUA-365, 174, 175, 363, 100, 348) ne vont pas plus loin que leur puce acceptée ; rien d'autre d'affaibli, aucun test, assertion, contrôle ni étape de CI retiré ; les mots après une preuve comptent désormais ».

## 2027-01-01 — installation dans un dépôt vide, avertissement quand rien ne teste le code, audit des dépendances livré

- **Élargissement du périmètre** : 12 chemins ajoutés au bloc scope depuis le lancement — packages/drwil/templates/common/base/.githooks/check-dependencies-texts.mjs, outils/tester-tarball.mjs, packages/drwil/test/identite.gitconfig, packages/drwil/test/kit-commun.mjs, packages/drwil/test/config-write.test.mjs, packages/drwil/test/cycle.test.mjs, packages/drwil/test/existing-code.test.mjs, packages/drwil/test/protection.test.mjs, packages/drwil/src/doctor.ts, packages/drwil/src/kit-update-branch.ts, docs/projects/journal.md, docs/intentions/qua-018-gain-non-reporte.md ; limites soumises à l'humain : 0.
- **Besoin** : dans un dépôt git sans commit, `drwil init` ne commitait rien et le premier commit était refusé ; un projet neuf avec du code et sans test voyait partout « OK » ; `SEC-006` (pas de dépendance vulnérable connue) était livré sans contrôle.
- **Ce qui est livré** (livrable) : `init` commite le kit dans un dépôt sans commit, ou refuse avant d'écrire (identité git absente, code pas encore commité), débloque un dépôt déjà bloqué, et commite aussi quand la branche principale porte un autre nom que `main` ou `master` (`QUA-206`) ; `init`, `drwil doctor`, `drwil verify` et une passe de contrôles disent que rien ne teste le code, sans échouer (`QUA-387`, `QUA-388`) ; `drwil guarantees` pose un audit npm et Python, `.githooks/check-dependencies.mjs`, que `SEC-006` cite (`QUA-389`) ; `drwil doctor` le propose à un projet déjà installé ou d'une autre pile, sans rien ajouter (`QUA-390`) ; la recette de cadrage le prévoit dans la première fiche (`QUA-377`). Ce dépôt joue le même audit, son ancien outil est retiré.
- **Contrats modifiés**, acceptés par le demandeur : `QUA-206` (dépôt sans commit), `QUA-377`, `SEC-006` et le remplacement de l'ancien outil d'audit, ces deux derniers au sondage `drwil-accept` du 2027-01-01. Validés par la preuve et le relecteur : `QUA-206` (branche d'un autre nom), `QUA-013`. Anciens critères gardés au registre, ou, pour `QUA-013` et `QUA-377`, dans la fiche (historique git).
- **Le relecteur, deux passages** : **désaccord** (`2bec163b67cb`), tout audit non exécuté passait au commit, plus large que la puce de `SEC-006` ; corrigé, seul un registre injoignable y avertit ; **accord** (`d87c9b19a956`) sur le diff final, inchangé jusqu'à la vérification.
- **Essais réels** : paquet de la branche et paquet public v0.11.4 dans des dépôts jetables (vide, README, clone d'un distant vide, sans identité, parcours npm, dépôt bloqué) ; minimist 0.0.8 et jinja2 2.10 refusés au commit, 1.2.8 et 3.1.6 acceptés ; npm et pip-audit réseau coupé, avertis au commit, refusés en CI ; mise à jour d'une copie de `drwil_walk` commitée, arbre propre.
- **Relecture avant clôture** : trois passes, deux `MINOR` corrigés, la troisième sans constat.
- **Preuve** : `GOVERNANCE: MANUAL REVIEW REQUIRED (to attest before the release)` en local, 349 PASS, 6 ATTESTED, 0 FAIL, 10 MANUAL, 0 ERROR ; les couvertures (paquet, hooks, hooks Claude, code modifié) et le paquet installé restent à prouver par la CI de la PR.
- **Attestations dues avant la release** : `QUA-041` (documentation d'entrée), `QUA-063` (matrice de compatibilité), `QUA-066` (réglage de Gemini), `QUA-092` (garantie de couverture sur un dossier vide), `QUA-236` (sondage d'attestation), `QUA-326` (installation et mise à jour sur un vrai projet), `QUA-339` (PR en échec jamais fusionnable), `QUA-348` (release réelle sur GitHub), `QUA-357` (fusion programmée en session cloud), `QUA-374` (tri appliqué comme jugé). `QUA-092` s'ajoute à celles de la clôture précédente : ce chantier modifie `packages/drwil/src/guarantees*.ts`, qu'elle couvre.
- **Intentions couvertes et retirées** : `premier-commit-du-kit-sous-barriere-bloquante` (tranché : `init` fait le premier commit du kit, la barrière reste bloquante) et `controle-du-kit-masque-l-alerte-sans-controle` (tranché : les contrôles du kit ne comptent pas comme contrôles du projet, l'avertissement n'échoue pas ; son second point, `docs/ia-first.md` trop long, n'a plus d'objet, le document étant découpé).
- **Limites connues** : la mise à jour d'un projet équipé dont la branche principale porte un autre nom, sans `origin/HEAD`, reste dans l'arbre, non commitée (`QUA-237` l'écrit ainsi ; `git remote set-head origin -a` la règle quand il y a un distant) ; la gravité d'une faille Python n'a pas été lue en réel (`api.osv.dev` bloqué ici), elle compte alors comme grave, et une faille Python moyenne n'est prouvée que par des sorties enregistrées ; au commit, un registre mal réglé ne se distingue pas d'un réseau coupé et avertit, l'envoi et la CI refusent ; une connexion coupée en route refuse ; hors ligne, pip-audit peut répondre depuis son cache récent ; les commandes d'audit proposées aux autres piles ne sont pas jouées ; le refus du travail direct sur la branche principale ne connaît que `main` et `master` (`QUA-017`) ; un contrôle du projet qui ne teste rien (un lint seul) fait taire l'avertissement. Aucune notée en intention : le choix revient au demandeur.
- **Clôturé par** : `workstream/installation-depot-vide`.

- **Preuve de clôture** : `docs/preuves/installation-depot-vide.md`.
- **Accords sans l'humain** : 1 — 2027-01-01, diff d87c9b19a956 : « rien d'affaibli au-delà des textes acceptés : seul un registre injoignable au commit hors CI avertit, seuil, chemins et refus à l'envoi et en CI gardés, cinq cas de test repris » (ne couvre pas, accepté par l'humain : .drwil/ia-first.json : contrôle aux chemins réduits (« paths ») : audit-dependances, .drwil/ia-first.json : commande d'un contrôle changée : audit-dependances, outils/audit-dependances.mjs : fichier de garde retiré, outils/audit-dependances.test.mjs : fichier de tests retiré).

## 2027-01-01 — l'index ne garde que les sujets choisis

Lot 3 du chantier « ne plus rejouer pour rien les mêmes tests, et un index réduit à ce qui sert ». Liste acceptée par le demandeur le 2026-12-31 (sondage du chat, « Oui, garder 27 sujets ») ; son texte entier, comme celui de chaque fiche et intention retirée, reste dans l'historique git (`git log --all -- <chemin>`). Un sujet retiré peut toujours être redemandé. Les numéros sont ceux de la liste.

**Règle suivie** : rester si cela sert la release 0.12.0, le pilote ou une petite équipe sur GitHub, ou protège contre un faux vert, une perte ou un accès de trop.

- **Comptes** : 115 sujets relevés, soit 27 gardés, 24 fusionnés, 56 retirés, 8 soldés. Quatre des gardés sont faits depuis (4, 13, 59, 60, voir plus bas) : restent 23 lignes, plus une notée après l'accord (`drwil doctor` annonce toute attestation que `--fix` ferait tomber), que le demandeur n'a pas encore jugée.
- **Gardés puis faits** : 4, `doctor` groupe sans perte (2026-12-31) ; 13, fusion automatique perdue, dite (chantier « attestations et relecteur », 2026-12-31) ; 59, premier commit du kit refusé, et 60, contrôle du kit qui masque « aucun contrôle » (chantier « installation dans un dépôt vide », 2027-01-01).

**Retirés (56)**

- **GitLab n'est plus dans la base** (décidé le 2026-12-28) : 6, preuve non reprise (ne touche que le temps) ; 7, tranches à vide (gain de temps) ; 8, correctif de la preuve (dépend du 6) ; 48, lecture de la CI d'une MR et CI du gabarit, jamais vues sur un vrai GitLab ; 76, candidate et promotion ; 77, OS exigés à la release. Sortent aussi la part GitLab du 18 (RSK-11, jeton en argument de `curl`, non corrigé) et du 89 (`merge-auto` qui attend le pipeline, repli de `glab mr close`).
- **Autres outils, hors du pilote mené avec Claude Code** : 26, accueil relevé par outil (document seulement) ; 29, Cursor et Copilot lisent les renvois (la page de compatibilité dit déjà « non testé ») ; 30, sonder les quatre outils ; 31, attestation depuis la conversation sur cinq outils (Claude Code éprouvé depuis le 2026-11-07) ; 33, hooks de repli sous PowerShell (cas étroit, aucun défaut) ; 34, Gemini sous Windows ; 42, sondages sous Copilot CLI (cause corrigée le 2026-11-19, essai laissé à l'usage) ; 43, nonce de Copilot CLI (nettoyage interne) ; 85, sondage parallèle dans Copilot CLI ; 95, tokens des autres outils ; 102, Codex, 103, Cursor et 104, les autres outils au niveau de Claude Code (dits « non testé », à rouvrir si quelqu'un les utilise).
- **Le pilote remplace le banc** : 105, `verify` jamais vert dans le banc ; 106, campagne du mini-banc (le protocole reste, `docs/benchmark-protocole.md`) ; 108, banc complet ; 107, fabrique autonome (la suite actuelle et le pilote en tiennent lieu).
- **Catalogue de contrats** (décidé le 2026-12-30 : un projet neuf reçoit onze règles, rien ne le réclame) : 96, format ; 97, profils par risque (à rouvrir si le pilote trouve les règles trop lourdes) ; 98, adoption ciblée (l'ajout d'une règle par commande existe).
- **Mécanisme ou confort de plus, sans demande ni défaut constaté** : 10, cadrer en parallèle par une commande (se fait à la main avec un dossier à part) ; 11, priorisateur (l'ordre tient en une courte liste) ; 19, analyse d'urgence d'une fiche P0 ; 27, tout faire depuis `drwil serve` (un produit à part entière, treize questions ouvertes) ; 36, `pr-watch` en temps réel (la forge l'affiche) ; 66, modifier un contrat par commande (rare, à la main) ; 72, alléger les fichiers de l'adoptant (sans demande depuis octobre) ; 78, lancer depuis un cadrage local (une séance de cadrage ne demande qu'une PR) ; 83, se repositionner après une clôture (les branches fusionnées sont supprimées au lancement suivant) ; 94, accueil drwil à l'ouverture (l'état s'affiche déjà) ; 99, suites de l'attente des commandes longues (aucun défaut sur trois chantiers).
- **Règle ou propreté interne à drwil** : 17, journal à l'entrée coupée en deux (présentation ; les trois dernières clôtures sont correctes) ; 20, chantiers sans sous-agent (la règle est un sous-agent par lot ; mesure non redemandée) ; 21, tests sans gitleaks (la CI l'installe) ; 25, forge lue sur l'hôte (cas rare) ; 35, corps de PR conforme au modèle (forme) ; 39, lancement dans un dossier à part, vrai terminal (aucun défaut) ; 40, await de premier niveau (aucun défaut) ; 56, tests qui laissent des fichiers (le dossier de la passe est effacé) ; 69, documentation qui reste juste (les renvois morts sont refusés) ; 70, écart déclaré trop large ; 75, nom de test devenu faux (un commentaire l'explique) ; 80, audit de cohérence des garanties (le pilote dira mieux ce qui manque) ; 88, trailer sur un message vide (sans perte) ; 101, tests à dépendances déclarées (gain pour drwil seul, travail long).
- **Tests et couverture** : 46, tests de mutation (rien ne montre que les tests laissent passer) et relecture exigée en nombre ; 51, couverture des hooks intermittente (vue deux fois, jamais reproduite ; à rouvrir si elle revient) ; 52, couverture des hooks en root (ce dépôt seul, la CI joue ce contrôle) ; 57, couverture à 100 % du paquet (seuils déjà élevés, tout hook modifié couvert à 100 % ; la cible reste dans `QUA-004`) ; 58, contrôle lent selon le chemin critique (remplacé par ce chantier).

**Soldés (8)** : 9, version 0.11.2 (publiée, puis dépassée) ; 22, ordre du sondage chez l'adoptant (la recette de cadrage d'un projet neuf fait écrire la section lue) ; 28, feu vert de release et squash (feu vert enregistré depuis la 0.11.3 ; aucun défaut sur les squashs) ; 32, paquet joint à une vraie release (v0.11.4, installé depuis son adresse publique le 2026-12-30) ; 37, CI rapide éprouvée en réel (PR de documentation en 3 min, branche principale en 10 s ; part GitLab sortie) ; 74, copies du module de release (rejoint la base du gabarit) ; 86, lots menés par des sous-agents neufs (trois chantiers) ; 91, lancer un thème (remplacé par « Toutes les fiches prêtes »).

**Fusionnés (24)**

- Dans la fiche `docs/projects/hooks-livres-regroupes.md` : 14, retirer le hook commit-msg (déjà son lot 0).
- Dans ce chantier : 15, rejeux mesurés et commit poussé ; 16, temps des contrôles journalisé (mesure à la main, avant et après) ; 47, suivi de la CI et du contexte ; 65, moins de demandes d'autorisation (l'envoi d'une branche, `QUA-204`).
- Dans `docs/intentions/menage-du-kit.md` : 23, retirer `drwil-progress` ; 93, vue de relecture.
- Dans `docs/projects/routine-maintenance.md` : 24, `drwil serve` dans le README du paquet ; 73, README des recettes ; 87, commentaire de `merge_cancelled`.
- Dans `docs/intentions/du-cadrage-a-l-appli.md` : 38, fusion ordonnée d'une PR en retard, à observer pendant le pilote.
- Dans `docs/intentions/garanties-la-suite.md` : 41, identité forte pour l'attestation ; 45, contrôle sauté dit « non exécuté » ; 49, quitter la clôture sans CI verte ; 50, contrats à aligner après la CI.
- Dans `docs/intentions/forge-dans-le-livrable.md` : 63, barrière de fusion vérifiée.
- Dans `docs/intentions/adoption-et-init.md` : 71, détection de technologies élargie.
- Dans `docs/intentions/cloture-et-attestations.md` : 82, lancement intercalé qui efface la file.
- Dans `docs/projects/index-par-fiche.md` : 84, conflits d'index et de journal.
- Dans `docs/intentions/full-ia-sans-perte.md` : 92, fluidité sans perte de rigueur ; 100, voies de sortie quand l'agent est bloqué.
- Dans `docs/intentions/packager-kit-ia-first.md` : 114, validation commerciale ; 115, Community Ready.
- Traité par le chantier « attestations et relecteur » (2026-12-31) : 53, accord après un affaiblissement accepté.

**Points encore vrais des sujets fusionnés dans ce chantier, sans fiche** : `.githooks/pre-push` ne transmet pas le commit local poussé, si bien que `git push origin autre:courante` depuis une branche propre passe pour l'envoi de la branche courante ; les tests des hooks ne tournent que sur Node 22 en CI ; `cat >> <journal>` est refusé comme une lecture ; un projet équipé de longue date ne reçoit ni `build` ni `parallel` ; le registre et le journal restent chacun un seul fichier, lu par morceaux ; le cache lu par requête n'a pas été comparé (référence : 170 k).

**Intentions hors de l'index, déjà faites, supprimées après lecture** : attestations qui tombent pour leur objet (2026-11-14), un seul run de couverture (2026-11-14 ; le gain chez un adoptant n'a pas été relevé), retours du demandeur pour la 0.11.2 (chacun cadré ou fait), scope qui suit les fichiers découpés (2026-11-16 ; à reprendre si les élargissements comptés par `QUA-360` restent nombreux). Partent avec leur sujet : cadrer en parallèle, `drwil serve` comme le chat, ordre du sondage, priorisateur, tests sans gitleaks, commit-msg non exécutable, pre-push et commit poussé.

**Fiches** : 10 retirées, 3 soldées, 2 fusionnées dans ce chantier. Gardées mais plus « prêtes » : clôture et fiche permanente (5), index par fiche (12), durcissements de l'audit (18) ; la quatrième de la liste (13) est faite. L'index passe de 110 à 24 lignes ouvertes, ses anciens plans et son historique sont dans git. `QUA-394` garde la suite en cours, et attend l'attestation du demandeur avant la release.

## 2027-01-01 — autres outils que Claude Code : plus d'essai réel demandé à l'humain

Lot 5 du même chantier. Décidé par le demandeur le 2026-12-31, dans le chat : « oui, retire ces essais mais reste compatible ». Code, tests automatiques et installation pour Copilot CLI, Gemini CLI, Codex et Cursor sont gardés.

- **Part humaine retirée** : `QUA-063` (matrice de compatibilité), `QUA-064` (choisir Copilot installe ses hooks), `QUA-066` (choisir Gemini installe ses hooks). Leur contrôle reste.
- **Retiré** : `QUA-069`, Copilot CLI enchaîne deux chantiers d'un seul sondage. Son texte : un essai sous Copilot CLI réel, fait par l'humain, enchaîne deux fiches prêtes lancées d'un seul sondage (champ `drwil-merge` compris), mène chaque chantier dans un sous-agent qui porte les hooks et l'état, et s'arrête au premier blocage humain. Il n'était que cet essai, sans contrôle ; fait et attesté le 2026-10-20, sur la 0.6.8.
- **Dit dans la matrice** : chaque essai fait garde sa date ; le reste, dont les sondages et l'enchaînement de Copilot CLI livrés depuis, est « not tried for real » (non essayé en réel).

## 2027-01-01 — les mêmes tests ne sont plus rejoués pour rien, et une branche de chantier s'envoie sans demande

- **Élargissement du périmètre** : 27 chemins ajoutés au bloc scope depuis le lancement — packages/drwil/templates/common/base/docs/ia-first/6-limits-and-tool-compatibility.md, outils/banc-agents.test.mjs, outils/tri-des-preuves-humaines.md, docs/features.md, packages/drwil/templates/common/base/.githooks/briefs-criteria.mjs, .githooks/close.test.mjs, .githooks/acceptance-sheet.test.mjs, .githooks/weakening-accord.test.mjs, packages/drwil/templates/common/base/.githooks/run-checks-lock.mjs, packages/drwil/templates/common/base/.githooks/contract-tests.mjs, .githooks/contract-tests.test.mjs, packages/drwil/src/verify-checks.ts, packages/drwil/src/verify.ts, packages/drwil/src/config-tools.ts, packages/drwil/templates/common/base/.githooks/state-limits-texts.mjs, packages/drwil/templates/common/base/docs/recipes/review-before-closing.md, packages/drwil/test/kit-verify-reprise.test.mjs, packages/drwil/templates/common/base/docs/ia-first/4-checks-in-git.md, packages/drwil/test/kit-hooks.test.mjs, INSTALL.md, outils/index-des-chantiers.test.mjs, packages/drwil/templates/common/tools/claude/.claude/hooks/bash-guard.mjs, packages/drwil/templates/common/tools/claude/.claude/hooks/push-guard.mjs, packages/drwil/templates/common/tools/claude/.claude/hooks/attestation-shell.mjs, packages/drwil/templates/common/tools/claude/.claude/hooks/shell-split.mjs, packages/drwil/test/claude-hooks.test.mjs, packages/drwil/templates/common/base/docs/ia-first/7-scoping-reminder.md ; limites soumises à l'humain : 0.
- **Besoin** : sur trois chantiers mesurés, 33 passes longues et 3 h 55 d'attente, souvent sur un code inchangé, et trois envois restés de 52 min à 5 h 33 sans départ ; un index de 115 sujets ouverts.
- **Ce qui est livré** (livrable) : un commit qui ne touche aucun fichier lu par les tests des hooks ne les joue pas et les dit « non exécutés », commit de clôture compris (`QUA-391`) ; un contrôle court déclaré « d'abord » qui échoue arrête la passe avant les contrôles longs (`QUA-392`) ; la fin d'un chantier a un seul ordre, une passe complète puis la preuve qui la reprend (`QUA-393`) ; l'envoi simple d'une branche `workstream/` ou `cadrage/` part sans demande, tout autre envoi est demandé ou refusé par une garde, dans tous les modes (`QUA-204`) ; la preuve de clôture et la feuille de recette montrent chaque critère en entier (`QUA-395`) ; une seule passe de contrôles à la fois dans un dossier (`QUA-396`).
- **Ce qui est livré** (dépôt) : l'index réduit (`QUA-394`) et la fin des essais réels demandés à l'humain sur les autres outils que Claude Code (`QUA-063`, `QUA-064`, `QUA-066`, `QUA-069` retiré) ont chacun leur entrée, ci-dessus.
- **Contrats modifiés**, acceptés par le demandeur : `QUA-035`, `QUA-204`, `QUA-063`, `QUA-064`, `QUA-066`, `QUA-069` et les cinq contrôles déclarés « d'abord » (`taille-kit`, `miroirs-gabarit`, `tests-contrats`, `lint`, `taille-fichiers`, commande et fichiers inchangés), avec quatre critères, au sondage `drwil-accept` du 2027-01-01 posé en trois parties. Validés par la preuve et le relecteur : `QUA-119`, `QUA-023`, `QUA-253`, `QUA-060`, `QUA-067`, et les renvois corrigés de `QUA-004`, `QUA-077`, `QUA-106`, `QUA-165` et `QUA-194`. Anciens critères gardés au registre ou dans la fiche (historique git).
- **Le relecteur, trois passages** : **désaccord** (`32e07b8ce418`), des envois n'étaient nommés par aucune règle de demande (autre branche, autre dépôt distant, `-qf`), plus large que la puce de `QUA-204` ; corrigé, une garde les demande dans tous les modes ; **désaccord** (`bae08f2bc019`), un envoi placé après une chaîne `$'…\'…'` échappait à cette garde ; corrigé, toute commande composée où un envoi figure est refusée, et le même défaut de lecture est corrigé dans la garde des attestations et celle du saut des hooks ; **accord** (`625988d7e6d7`) sur le diff final, inchangé jusqu'à la vérification.
- **Durées de la fin, avant et après** (min:s) :

| Chantier | Dernier commit de code | Passe complète | Preuve (`verify --evidence`) | Commit de clôture | Contrôles de l'envoi |
|---|---|---|---|---|---|
| `accord-sans-affaiblissement` | 9:18 | — | 8:38, 342 rejoués | 6:46 | 7:22, 312 rejoués |
| `attestations-avant-release` | 8:00 | 7:47 | 9:07, 351 rejoués | 7:28 | quelques secondes, 15 rejoués |
| `du-cadrage-au-lancement-unique` | 7:15 | 7:19 | 0:11, 353 repris | 6:21 | quelques secondes, 13 rejoués |
| ce chantier | 10:08 | 10:45 | 0:16, 377 repris, 2 rejoués | dans la PR | dans la PR |

- **Ce que disent ces durées** : la preuve ne rejoue plus rien de long. Le dernier commit de code et la passe complète, eux, sont plus longs qu'avant : la passe rejoue désormais tout (`--tout-rejouer`), et les tests des hooks durent à eux seuls 6:50 ; la part des tests ajoutés et celle de la charge de la machine n'ont pas été mesurées. Les deux dernières durées ne peuvent pas figurer ici, puisque ce texte part avec le commit de clôture : elles sont dans la description de la PR.
- **Preuves refaites** : trois preuves ont été prises avant celle de la clôture, puis périmées par un correctif : deux par les désaccords du relecteur, la troisième par la correction de la garde du saut des hooks et celle de la consigne de fin. Cette troisième preuve avait rejoué 131 contrôles en 5:04, la passe ayant repris d'anciens verdicts ; la consigne demande depuis `--tout-rejouer`.
- **Essais réels** : sur une copie de ce dépôt, commit de clôture type 1,5 s contre 393 s avant ; recette trop longue d'une ligne refusée en 1,8 s ; deux passes, `drwil verify` et un commit lancés ensemble, seule la première joue et finit sans perdre de fichier ; 117 commandes jugées par le vrai Claude Code avec la garde, mêmes décisions en `default`, `acceptEdits` et `auto` ; paquet de la branche en mise à jour sur une copie d'adoptant, commitée, arbre propre, avant le lot 5.
- **Relecture avant clôture** : deux passes, trois défauts mineurs corrigés, la seconde sans constat.
- **Preuve** : `GOVERNANCE: MANUAL REVIEW REQUIRED (to attest before the release)` en local, 357 PASS, 3 ATTESTED, 0 FAIL, 10 MANUAL, 0 ERROR, mêmes nombres après chacune des deux réouvertures ; les couvertures (paquet, hooks, hooks Claude, code modifié) et le paquet installé restent à prouver par la CI de la PR.
- **Réouverture (QUA-116)**, 2027-01-01 : la CI de la PR #520 a échoué sur un test du paquet, « verify --agent : PASS sans action… ». Cause : le verrou de `QUA-396` créait le dossier `.drwil/evidence` et le laissait derrière lui, alors que `verify --agent` ne doit rien écrire. Correctif (`.githooks/run-checks-lock.mjs`, livré) : à sa fin, une passe retire les dossiers qu'elle a créés pour son verrou, s'ils sont vides ; un dossier d'avant, ou qui contient autre chose, reste. Pourquoi la CI seule l'a vu : ce test ne cite aucun contrat, donc seuls des contrôles réservés à la CI le jouent (couverture du paquet, job `kit-tests`) ; la même vérification est maintenant aussi dans un test de `QUA-396`, joué au commit. Accords : le demandeur a autorisé la réouverture à changer les règles, par le sondage `drwil-detour` ; `drwil-reviewer` a rendu un second **accord** (`f717b630934e`) sur le diff corrigé. Contrôles réservés à la CI, joués cette fois en local avant l'envoi : couvertures du paquet, des hooks Claude et du code modifié, et paquet installé, réussis ; couverture des hooks sous le seuil (99,97 % des lignes au lieu de 100 %), deux tests étant sautés sous l'utilisateur root ; la CI l'a jouée ensuite, réussie. Nouvelle fin : passe complète 10:33, preuve 0:15 (377 repris, 2 rejoués).
- **Seconde réouverture (QUA-116)**, 2027-01-01 : la CI de la PR #520 était verte sur les trois systèmes, mais un fil de discussion CodeQL (« Improper code sanitization ») retenait la fusion. Cause : un test de `packages/drwil/test/claude-hooks.test.mjs` construisait du code à partir d'une valeur ; il est récrit en textes fixes. Le relecteur a alors rendu un **désaccord** (`8a44d2f78d86`) : la lecture commune de `$'…'`, écrite par ce chantier, prenait `$$'` (le numéro du processus, puis un guillemet) pour `$'`, et la commande suivante échappait aux gardes, alors que la branche principale la voyait. Correctif (`.claude/hooks/shell-split.mjs` et `.claude/hooks/attestation-shell.mjs`, livrés) : `$$` est lu comme tel, et l'ancienne lecture est gardée en plus de la nouvelle, un refus de l'une suffisant. Essai jugé par bash sur 120 000 commandes tirées au hasard : aucune de celles que la branche principale refusait ne passe. `drwil-reviewer` a rendu un troisième **accord** (`327fa65553f1`) sur le diff corrigé. Nouvelle fin : couverture du code modifié réussie en local, passe complète 10:28, preuve 0:16 (377 repris, 2 rejoués).
- **Limite de la seconde réouverture** : les formes tordues du shell que les gardes ne voyaient déjà pas sur la branche principale ne sont toujours pas vues.
- **Limites de la réouverture** : une passe tuée laisse le dossier créé pour son verrou ; `node .githooks/state.mjs reopen` rend la fiche, pas sa ligne dans l'index, et le test de `QUA-394` échoue tant qu'elle n'est pas rétablie à la main, puis retirée de nouveau à la clôture. Aucune notée en intention.
- **Lot humain** : lot 4, le demandeur confirme que l'index est celui qu'il a choisi ; c'est l'attestation de `QUA-394`, due avant la release. À juger avec elle : la ligne de `docs/intentions/doctor-annonce-toutes-les-attestations.md`, notée après l'accord, et `docs/intentions/fichiers-charges-courts.md`, sans ligne, dont les points sont livrés.
- **Attestations dues avant la release** : `QUA-041` (documentation d'entrée), `QUA-092` (garantie de couverture sur un dossier vide), `QUA-150` (tests qui mesurent une durée), `QUA-236` (sondage d'attestation), `QUA-326` (installation et mise à jour sur un vrai projet), `QUA-339` (PR en échec jamais fusionnable), `QUA-348` (release réelle sur GitHub), `QUA-357` (fusion programmée en session cloud), `QUA-374` (tri appliqué comme jugé), `QUA-394` (index choisi). `QUA-150` et `QUA-394` s'ajoutent à la clôture précédente : ce chantier modifie deux fichiers de tests que couvre la première, et crée la seconde. `QUA-063` et `QUA-066` ne s'attestent plus.
- **Limites connues** : un envoi que le texte de la commande n'écrit pas (fichier de script, alias git, nom construit par des variables) n'est pas vu par la garde et suit le mode choisi ; un texte qui cite un envoi dans une commande composée est refusé à tort ; l'envoi d'une branche `detour/` ou `release/` reste demandé ; un test des hooks qui lirait un fichier absent de la liste connue ne serait joué qu'à la passe complète ou en CI (`docs/intentions/reprise-par-controle-limites.md`) ; une passe arrêtée par un contrôle court montre moins d'échecs à la fois ; une réponse à un sondage d'attestation lue pendant une passe est refusée, à redonner ensuite ; deux conteneurs qui partagent un dossier ne voient pas la passe l'un de l'autre. Renvois à une fiche retirée laissés : `outils/miroirs.json` (le corriger ferait tomber l'attestation de `QUA-018`), `docs/preuves/drwil-serve.md` et deux notes anciennes. Non essayés en réel : le mode `bypassPermissions`, refusé à l'utilisateur root ; une passe à la fois sous Windows et macOS, jouée par les tests à la release. Aucune notée en intention.
- **Clôturé par** : `workstream/menage-des-etapes-et-de-l-index`.

- **Preuve de clôture** : `docs/preuves/menage-des-etapes-et-de-l-index.md`.
- **Admis d'office** : 2 — `.githooks/run-checks-lock.test.mjs` (cas 1, de `.drwil/ia-first.json`), `packages/drwil/test/verify-une-passe.test.mjs` (cas 1, de `.githooks/engine.mjs`).
- **Accords sans l'humain** : 3 — 2027-01-01, diff 625988d7e6d7 : « rien d'affaibli au-delà des puces acceptées : les contrôles joués d'abord gardent commande et fichiers, tout envoi autre que l'envoi simple d'une branche de chantier ou de cadrage est demandé ou refusé par la garde, aucun test retiré ni vidé » (ne couvre pas, accepté par l'humain : .drwil/ia-first.json : réglage d'un contrôle changé : taille-fichiers (first), .drwil/ia-first.json : réglage d'un contrôle changé : miroirs-gabarit (first), .drwil/ia-first.json : réglage d'un contrôle changé : lint (first), .drwil/ia-first.json : réglage d'un contrôle changé : tests-contrats (first), .drwil/ia-first.json : réglage d'un contrôle changé : taille-kit (first), docs/contracts.md : contrat couvrant moins de fichiers : QUA-063 (docs/ia-first/6-limits-and-tool-compatibility.md), docs/contracts.md : contrat couvrant moins de fichiers : QUA-064 (packages/drwil/src/config-tools.ts, packages/drwil/src/render.ts, packages/drwil/src/drift.ts, packages/drwil/src/essentials.ts, packages/drwil/templates/common/tools/copilot/.github/hooks/drwil.json), docs/contracts.md : contrat couvrant moins de fichiers : QUA-066 (packages/drwil/src/render-gemini.ts, packages/drwil/templates/common/tools/gemini/.gemini/settings.json), docs/contracts.md : contrat marqué « Retiré », sans preuve désormais : QUA-069) ; 2027-01-01, diff f717b630934e : « rien d'affaibli au-delà des textes acceptés ; le verrou ne retire que les dossiers vides qu'il a créés, une passe refusée rend 1, aucun test retiré ni vidé » (ne couvre pas, accepté par l'humain : .drwil/ia-first.json : réglage d'un contrôle changé : taille-fichiers (first), .drwil/ia-first.json : réglage d'un contrôle changé : miroirs-gabarit (first), .drwil/ia-first.json : réglage d'un contrôle changé : lint (first), .drwil/ia-first.json : réglage d'un contrôle changé : tests-contrats (first), .drwil/ia-first.json : réglage d'un contrôle changé : taille-kit (first), docs/contracts.md : contrat couvrant moins de fichiers : QUA-063 (docs/ia-first/6-limits-and-tool-compatibility.md), docs/contracts.md : contrat couvrant moins de fichiers : QUA-064 (packages/drwil/src/config-tools.ts, packages/drwil/src/render.ts, packages/drwil/src/drift.ts, packages/drwil/src/essentials.ts, packages/drwil/templates/common/tools/copilot/.github/hooks/drwil.json), docs/contracts.md : contrat couvrant moins de fichiers : QUA-066 (packages/drwil/src/render-gemini.ts, packages/drwil/templates/common/tools/gemini/.gemini/settings.json), docs/contracts.md : contrat marqué « Retiré », sans preuve désormais : QUA-069) ; 2027-01-01, diff 327fa65553f1 : « rien d'affaibli au-delà des textes acceptés ; les lecteurs de shell gardent l'ancienne lecture en plus de la nouvelle, aucun refus perdu ; une passe retenue rend 1 ; aucun test retiré ni vidé » (ne couvre pas, accepté par l'humain : .drwil/ia-first.json : réglage d'un contrôle changé : taille-fichiers (first), .drwil/ia-first.json : réglage d'un contrôle changé : miroirs-gabarit (first), .drwil/ia-first.json : réglage d'un contrôle changé : lint (first), .drwil/ia-first.json : réglage d'un contrôle changé : tests-contrats (first), .drwil/ia-first.json : réglage d'un contrôle changé : taille-kit (first), docs/contracts.md : contrat couvrant moins de fichiers : QUA-063 (docs/ia-first/6-limits-and-tool-compatibility.md), docs/contracts.md : contrat couvrant moins de fichiers : QUA-064 (packages/drwil/src/config-tools.ts, packages/drwil/src/render.ts, packages/drwil/src/drift.ts, packages/drwil/src/essentials.ts, packages/drwil/templates/common/tools/copilot/.github/hooks/drwil.json), docs/contracts.md : contrat couvrant moins de fichiers : QUA-066 (packages/drwil/src/render-gemini.ts, packages/drwil/templates/common/tools/gemini/.gemini/settings.json), docs/contracts.md : contrat marqué « Retiré », sans preuve désormais : QUA-069).
