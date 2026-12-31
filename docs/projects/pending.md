# Chantiers en attente — index

Une ligne par sujet. Le détail et le **statut** vivent dans la fiche liée,
seule source : cet index ne recopie aucun état.

Marqueur obligatoire sur chaque case ouverte : `[IA]` faisable par un agent
dans le dépôt ; `[humain]` geste hors du dépôt ; `[décision]` à trancher par
le demandeur avant tout travail. Un agent ne tente pas un geste `[humain]` et
ne tranche pas une `[décision]` : il la pose.

Priorité facultative, non vérifiée par check-docs.mjs (simple convention) :
`[P0]` le plus urgent, `[P1]` élevée, `[P2]` normale, `[P3]` le moins urgent.
Sans tag, un sujet est considéré `[P2]`.

Un chantier dont la fiche est **entièrement** terminée (pas un simple point
parmi d'autres) est condensé dans `docs/projects/journal.md` puis retiré de
cet index, pas coché : voir `docs/recipes/working-with-branches.md`,
section « Clôturer ». Les lignes cochées restantes concernent des points
déjà faits d'une fiche qui reste ouverte par ailleurs.

## Objectif

Décidé par le demandeur le 2026-10-11 : une **fabrique autonome de
logiciels de qualité**, aux standards de l'industrie, qui **baisse la
consommation de tokens**, et dont les exigences s'adaptent au **risque du
produit** (une page HTML n'a pas les contraintes d'un logiciel bancaire).
Chaque vague y contribue :

| Vague | Rôle vers l'objectif |
|---|---|
| 1 — hygiène et preuves | des contrôles fiables (fait) |
| 2 — décisions prouvables | des filets avant de bouger le code |
| 3 — mesurer | savoir ce que coûte chaque chantier en tokens (fait) |
| 4 — restructurations | un code et un cycle plus simples, un seul gabarit en anglais |
| 5 — catalogue et profils | les contrats et leurs contrôles, choisis par profil de risque |
| 6 — la fabrique | mini-banc avec / sans drwil, puis pilote autonome dans ce dépôt, gradué par le risque |
| 7 — le produit | publier, quand tout est opérationnel |

Objectifs stabilisés par le demandeur le 2026-10-21 (base de la refonte
de la roadmap) : prouver la valeur par des chiffres avant de décider de
publier ou vendre ; cible : solo et équipe, avec un réglage équipe / solo ;
horizon : quelques jours ; contraintes à tenir ensemble : rigueur, fluidité,
coût, en visant la fabrique autonome.

## Plan d'action (2026-10-26)

Décidé avec le demandeur le 2026-10-26 ; **remplace les ordres précédents**
(section « Historique »). Deux voies : la **réalisation** des fiches cadrées,
une à la fois (elles partagent `.githooks/state.mjs`, `.githooks/state.test.mjs`
et `packages/drwil/test/cycle.test.mjs` ; seule `niveau-de-protection` touche un
autre code), et le **cadrage** par thème, entre deux chantiers. Les priorités
des fiches suivent cet ordre, pour que `/drwil-start` le propose tel quel.

1. **Réaliser les fiches cadrées**, dans l'ordre de la section suivante ; un
   chantier par session, le suivant après la fusion du précédent. Les quatre
   premières (plafond à 200 lignes, puis découpe de la CLI, des hooks de
   base, des modules et outils) sortent ensemble en 0.10.0 (décision du
   2026-10-27) ; le thème H (hooks d'agent et `AGENTS.md` courts, et le
   contrôle livré qui surveille la taille de tous les fichiers générés par
   drwil) y entre aussi, en tête de pile (décision du 2026-10-27).
2. **Cadrer par thème** (l'agent propose les réponses, le demandeur tranche
   en un sondage, une PR de cadrage par thème) : A. release allégée (tout de
   suite) ; B. protection, garanties, contournements (après
   `niveau-de-protection`) ; C. cible de couverture (après
   `verify-rejoue-les-echecs`) ; D. preuves et contrôles (après
   `attestations-sur-l-effet-et-couvre`) ; E. adoption et documentation,
   dont la montée de version sans perte pour le projet (CI extensible,
   données du projet hors prose du kit, alertes avant et après écrasement,
   détection de stack élargie, aide à alléger les fichiers de l'adoptant (après la 0.10.0) ; constatée sur drwil_dbox le 2026-10-26,
   donc en tête du thème ; ces intentions touchent `packages/drwil/src`
   et les gabarits, pas les fichiers partagés des fiches cadrées), puis le
   parcours fluide (worktree toujours proposé, attestation depuis le chat,
   ajout ou adoption d'un contrat par commande, jugé important ; demandés le 2026-10-27 : ils touchent le sondage de lancement et
   `drwil attest`, donc `.githooks/state.mjs` que les fiches cadrées
   partagent, d'où leur place après elles) ;
   F. fluidité et relecture, dont l'accueil de session (après
   `cycle-de-vie-des-fiches`) ;
   G. clôture, file et chantiers en parallèle (après
   `cycle-de-vie-des-fiches`, qui modifie déjà `.githooks/close.mjs`, et
   `retour-scoping-branche-sondage`, voisine de la file) : la clôture d'une fiche
   permanente, la note « un lancement intercalé efface la file » de
   `docs/intentions/cloture-et-attestations.md`, le repositionnement après
   une clôture, les conflits d'index et de journal entre worktrees ;
   H. fichiers chargés courts : les hooks d'agent sous le plafond de 200
   lignes, un `AGENTS.md` court qui aiguille vers le détail, et un contrôle
   livré dans le paquet qui surveille la taille de tous les fichiers générés
   par drwil (tout de suite, en 0.10.0, demande du 2026-10-27 ; il touche `AGENTS.md` et
   `.claude/hooks/`, pas les fichiers partagés des fiches cadrées) —
   `docs/intentions/fichiers-charges-courts.md`.
3. **Grands sujets, ensuite** : catalogue et profils, autres outils (dont
   le sondage parallèle dans Copilot CLI et la consommation de tokens des
   autres outils), banc et fabrique (après le catalogue, décision du
   2026-10-26), produit.

**Versions visées (décidé avec le demandeur le 2026-10-28)** :

- **0.11.0** : la réalisation des sept fiches cadrées de la section suivante,
  une par session, dans l'ordre indiqué (en tête de pile, décidé le 2026-11-02 : `parite-des-outils`), puis, décidé le 2026-10-30, les fiches de
  correctifs vus à l'installation de `drwil_walk` (`cloture-sur-projet-neuf`, `installation-depot-neuf`,
  `adoption-fluide-projet-neuf`, `perimetre-visible`, `attente-commandes-longues`, `signaler-un-defaut-du-kit`) ; entre deux chantiers, le cadrage des
  thèmes C (cible de couverture) et D (preuves et contrôles).
- **0.12.0** : la fluidité de l'adoption (thèmes B, E, F et G), cadrée pendant
  la 0.11 : le premier commit du kit sous la barrière bloquante, le
  `judgeGuarantees` mort, la clôture d'une fiche permanente (qui laisse
  l'état en BUILD après une montée de version), les garanties, la montée de
  version sans perte, le worktree toujours proposé et l'attestation depuis le
  chat.

Ordre de la 0.12.0 (tag `(0.12.0, n)` sur chaque intention de « Intentions par
thème »), décidé le 2026-11-08 après la montée de drwil_walk en 0.11.0 : la montée de version
passe en tête, car elle rétrograde et écrase des fichiers du projet ; elle absorbe les données du
projet hors prose du kit, le CI que la mise à jour n'écrase pas et l'alerte avant et après
écrasement. 1 la montée de version sûre (passée en 0.11.1 le 2026-11-09, réalisée et fusionnée), 2 le premier commit du kit, 3 la clôture d'une fiche
permanente (avancée en tête de la 0.11.3 le 2026-11-26), 4 le `judgeGuarantees` mort, 5 le contrôle du kit qui masque l'alerte, 6 les
garanties, la suite ; puis les thèmes E (worktree toujours proposé, attestation depuis le chat) et F,
à cadrer pendant la 0.11.

Une limite trouvée à une clôture rejoint l'intention de son thème, jamais un
doublon. Une intention qui attend une condition (chiffres du banc, essai réel
d'un outil) la dit dans son statut.

## Feuille de route par version (2026-11-09)

Étiquette `(version)` sur chaque ligne ouverte ; sans étiquette = plus tard. Remplace « Versions visées » pour ce qui reste.

- **0.11.1** : publier « Unreleased » tel quel (montée de version sûre, contrôles lents en tranches) pour patcher drwil_walk.
- **0.11.2, optimisation des tests** (décidée le 2026-11-11 ; chaque sujet est son propre chantier, une session chacun, la release les regroupe). **Ordre** (décidé le 2026-11-14 ; il suit celui de la section « Fiches cadrées » ci-dessous, seule source) : faits le 2026-11-14 — attestations qui ne tombent que pour leur objet (OPT-4), reprise de détour sans réécriture, un seul run de couverture ; doublon des tests des hooks abandonné (gain trop faible : `docs/intentions/suivi-ci-et-contexte.md`). **Réordonné le 2026-11-14 par le demandeur**, un sous-titre par thème dans la section (une nouvelle fiche se range sous le sien) : d'abord ce qui améliore le plus l'expérience au quotidien (périmètre prévu, refus d'attestation lisible, marque `[humain]`, limites, cadrage en BUILD, index par fiche, hook commit-msg, relecture critique), puis la mesure (Copilot CLI, coût par activité), la vitesse (tranches dès le départ, tests du kit, preuves fiables, temps des contrôles), enfin la fiabilité (audit, analyse d'urgence, sans sous-agent). Les chantiers sont lancés l'un après l'autre, le suivant après la fusion du précédent. Contraintes : un seul run de couverture avant les tranches (`doctor` et `guarantees` partagés) ; preuves fiables avant le temps des contrôles journalisé (`run-checks-verdicts`) ; la consommation de Copilot CLI avant le coût par activité ; la fiche sans sous-agent de chantier attend la mesure du coût par activité. La mesure de la durée du job `checks` sur une PR de documentation seule (gain du cache de verdicts, contre 8 min sur la PR #405) se fait sur la PR de ce cadrage (branche `cadrage/priorites-opt4-detour`).
- **Périmètre de la 0.11.2 resserré** (décidé le 2026-11-19 par le demandeur) : quatre chantiers, dans cet ordre — gestes humains depuis le chat (fait le 2026-11-19, PR #456), cadrage en BUILD, contrôles de contrats groupés (ajouté le 2026-11-19 : CI de marinade-poulet), tranches dès le départ ; puis la release. Le reste des fiches étiquetées 0.11.2 passe en 0.11.3.
- **0.11.3, courte** (décidée le 2026-11-28 par le demandeur, la montée en 0.11.2 étant bloquée chez un adoptant) : la fusion bloquée jusqu'aux vrais contrôles (fusionnée, PR #483), la release en un geste livrée dans le kit (en premier, décidé le 2026-11-28), les tranches de la PR de mise à jour, la clé `concurrency` gardée ; puis publication.
- **0.11.4, recentrée sur les arrêts mesurés** (objectif full IA décidé le 2026-12-10, contenu recentré le 2026-12-25 par
  le demandeur) : n'y entre qu'un chantier qui retire un arrêt mesuré (`docs/intentions/full-ia-sans-perte.md`) ou un
  blocage constaté. Dans l'ordre : le trailer avec un git ancien (fait le 2026-12-25, PR #499), les PR sans attente de
  macOS, le paquet joint à la release, la fusion en session cloud ; les réouvertures sur CI
  rouge évitables ; le contrôle « rien n'est affaibli » qui vaut accord, avec les limites classées par lien et la
  relecture critique ; le tri des attestations manuelles ; puis `transitions: agent` à décider. Décidé le 2026-12-27 :
  les volets sans fiche sont reportés (0.11.5 et 0.11.7, ci-dessous). Proposition de mesure : dix chantiers à risque
  faible ou moyen d'affilée, sans geste humain ni défaut découvert après coup.
- **0.12.0, le full IA, le ménage, puis le pilote** (décidé le 2026-12-30 par le demandeur ; remplace le gel décidé le 2026-12-28 :
  l'application qui adopte drwil reçoit 11 contrats, les 346 sont ceux de drwil lui-même). Dans l'ordre de la section « D'abord »
  ci-dessous : l'accord sans affaiblissement, les attestations avant la release, le lancement unique, le ménage des étapes, les hooks
  regroupés ; puis la release, puis le pilote sur une vraie application. Après lui, seulement ce qui a gêné, et drwil est fini. Le
  nouveau produit est en pause. Les lignes suivantes restent comme mémoire, quelle que soit leur étiquette ; aucune n'est à lancer
  sans une demande explicite.
- **0.12.0, gouvernance crédible, et la campagne du mini-banc** (critères de décision écrits le 2026-11-09 dans `docs/intentions/campagne-mini-banc.md`, à insérer au protocole ; essai réel, budget et 12 passages : gestes humains) : attestation authentifiée, contrôle sauté dit « non exécuté », contournements
  restants, clôture sans CI verte, pre-push, contrats à aligner, premier commit du kit, garanties ; les trois fiches reportées (hook commit-msg, gitleaks, ordre du sondage) ; petites hygiènes.
- **0.13.0, adoption, clôture et parallèle** : `init` sur projet réel, stack élargie, contrat modifiable par commande,
  worktrees et clôture, accueil de session, relecture avant fusion, CI éprouvée en réel (GitHub, GitLab, `merge-auto`).
- **0.14.0, mesurer** : coût en tokens, tests de mutation, catalogue et profils, publication npm.
- **Plus tard** : fabrique autonome, banc complet, validation commerciale, Community Ready, autres outils, forge du livrable.

## Fiches cadrées, dans l'ordre de réalisation

### D'abord : le full IA, le ménage, puis le pilote (2026-12-30)

- [ ] [décision] [P0] Retirer les étapes en double et les sujets que personne ne réclame ; à affiner, sur la mesure des chantiers
  précédents — `docs/projects/menage-des-etapes-et-de-l-index.md`.
- [ ] [décision] [P0] Quelques fichiers livrés dans `.githooks/`, au lieu de 132 ; à affiner, sur un essai —
  `docs/projects/hooks-livres-regroupes.md`.


### Ensuite : retours d'un projet adoptant (2026-11-26)

- [ ] [décision] (0.11.7) Un run de CI annulé ne compte jamais comme un `checks` réussi, cas sans tranches à trancher
  (notée le 2026-12-08, reportée de la 0.11.3 le 2026-12-10) — `docs/intentions/ci-checks-annule.md`.

- [ ] [IA] [P0] (0.11.5) `drwil doctor` ne propose aucune ligne de groupement qui ferait perdre une partie d'une
  commande, et dit les attestations que le groupement fait tomber ; prêt (cadré le 2026-11-29) —
  `docs/projects/doctor-groupement-sans-perte.md`.

- [ ] [IA] [P0] (0.11.5) La clôture ne supprime jamais la fiche permanente d'entretien courant ; prêt,
  P1 à P4 tranchés (cadré le 2026-11-26) — `docs/projects/cloture-fiche-permanente.md`.
- [ ] [IA] [P0] (0.11.6) La CI GitLab dit pourquoi une preuve ou des verdicts ne sont pas repris ; prêt, cause non
  établie (cadré le 2026-11-26) — `docs/projects/preuve-gitlab-non-reprise.md`.
- [ ] [IA] [P1] (0.11.7) La CI GitLab ne démarre pas de job de tranche inutile ; à affiner, mécanisme à essayer
  (cadré le 2026-11-26) — `docs/projects/tranches-gitlab-a-vide.md`.
- [ ] [décision] La CI GitLab reprend la preuve de la branche fusionnée : correctif décidé après la mesure sur un vrai
  pipeline (notée le 2026-11-26) — `docs/intentions/correctif-preuve-gitlab.md`.

### Vitesse chez l'adoptant (en tête, demande du 2026-11-22)

- [ ] [IA] [P1] (0.11.2) Version 0.11.2 : montée de version, changelog et mise à jour de marinade-poulet avec tout ce
  qui est fusionné depuis la 0.11.1 ; publication et mise à jour de marinade-poulet : gestes humains ; prêt (cadré le
  2026-11-24) — `docs/projects/version-0-11-2.md`.
- [ ] [IA] Cadrer en parallèle du chantier dans un worktree depuis la branche principale, avec sa propre PR : une
  commande crée le worktree sans dépendances puis commite, pousse, ouvre la PR et la programme ; un push de
  documentation seule ne joue que ses contrôles concernés ; prêt, P1 à P8 tranchés (cadré le 2026-11-22) —
  `docs/projects/cadrer-en-parallele-du-chantier.md`.
- [ ] [décision] Un priorisateur par urgence et valeur propose l'ordre de l'index avec la raison de chaque rang,
  validé par un sondage, sans jamais lancer ; à affiner, P1 à P12 ouverts (cadré le 2026-11-22) —
  `docs/projects/priorisateur-urgence-et-valeur.md`.

### Expérience au quotidien

- [ ] [IA] [P0] (0.11.6) Un fichier d'index par fiche, sans conflit sur l'index commun (cadré le 2026-11-12) — `docs/projects/index-par-fiche.md`.
- [ ] [IA] [P1] (0.11.7) Une fusion automatique qui n'est plus programmée est dite par `pr-watch`, avec la commande
  `merge-auto` à relancer ; après l'attente de fusion (cadré le 2026-11-15) —
  `docs/projects/fusion-auto-perdue-signalee.md`.
- [ ] [IA] [P1] (0.12.0) Retirer le hook commit-msg et son refus « Co-Authored-By » (cadré le
  2026-11-06) — `docs/projects/retirer-le-hook-commit-msg.md`.

### Mesure


### Vitesse

- [ ] [IA] [P1] (0.11.7) Les rejeux d'une clôture sont mesurés et le pre-push juge le commit réellement poussé ; prêt,
  D1 à D3 tranchées (cadré le 2026-11-11) — `docs/projects/preuves-fiables-rejeux-mesures.md`.
- [ ] [IA] [P1] (0.11.7) Le temps passé dans les contrôles d'un chantier est journalisé à la clôture, dans
  `.drwil/usage.jsonl`, et livré aux projets ; prêt, D1 à D3 tranchées (cadré le 2026-11-11) —
  `docs/projects/temps-des-controles-journalise.md`.

### Fiabilité

- [ ] [IA] [P1] (0.11.7) La clôture rattache sa preuve à l'entrée du journal écrite sur la branche, refusée sans
  entrée reconnue ; plus d'entrée réduite au renvoi (cadré le 2026-11-17) — `docs/projects/journal-sans-entree-vide.md`.
- [ ] [IA] [P1] (0.11.7) Durcissements de l'audit du 2026-11-12 : préfixes de code, preuve de file protégée,
  recette d'audit, jeton GitLab (cadré le 2026-11-13) — `docs/projects/durcissements-audit-2026-11-12.md`.
- [ ] [IA] [P1] (0.11.7) Une fiche P0 passe d'abord une analyse d'urgence (cadré le 2026-11-12) —
  `docs/projects/analyse-d-urgence-des-fiches.md`.
- [ ] [IA] [P0] (0.11.6) Un chantier se mène dans la session principale, sans sous-agent : à affiner, attend la
  mesure de cout-par-activite (cadré le 2026-11-12, suspendu le 2026-11-13) —
  `docs/projects/fin-des-sous-agents-de-chantier.md`.

### Plus tard (P2, P3)

- [ ] [IA] [P2] (0.12.0) Les tests de run-checks passent sans gitleaks, grâce à un faux gitleaks (cadré
  le 2026-11-06) — `docs/projects/tests-de-run-checks-sans-gitleaks.md`.
- [ ] [IA] [P2] (0.12.0) L'ordre du sondage /drwil-start fonctionne chez l'adoptant, un ordre non lu se
  signale (cadré le 2026-11-06) — `docs/projects/ordre-du-sondage-chez-l-adoptant.md`.
- [ ] [décision] [P2] Retirer `drwil-progress`, maintenant que `drwil serve` est à parité (notée le 2026-11-08) —
  `docs/intentions/retrait-de-drwil-progress.md`.
- [ ] [décision] [P2] Documenter `drwil serve` dans le README du paquet (notée le 2026-11-08) —
  `docs/intentions/drwil-serve-readme-du-paquet.md`.
- [ ] [décision] [P2] Détecter la forge d'après l'hôte d'`origin`, pas d'après toute son adresse (notée le
  2026-11-08) — `docs/intentions/forge-detectee-sur-l-hote.md`.
- [ ] [décision] [P3] Reporter dans le document de compatibilité ce que chaque outil montre de l'accueil de session
  (notée le 2026-11-08) — `docs/intentions/releve-accueil-par-outil.md`.


En attente d'une décision (à affiner) ou d'un geste humain :

- [ ] [décision] Tout faire depuis `drwil serve` comme dans le chat (converser, cadrer, lancer, répondre aux
  sondages, suivre les PR), de la même façon sous Claude Code et Copilot CLI ; à affiner, P1 à P13 ouverts, priorité
  P1 proposée (cadré le 2026-11-22) — `docs/projects/drwil-serve-comme-le-chat.md`.
- [ ] [IA] [P3] Release : feu vert de publication enregistré par l'outil, recette
  qui signale un squash (cadré le 2026-10-26 ; à lancer après
  `docs/projects/journal.md`) —
  `docs/projects/release-feu-vert-et-squash.md`.
- [ ] [humain] [P3] Vérifier que Cursor et Copilot lisent les fichiers de renvoi —
  `docs/projects/suites-kit-portable.md` (point 2).

## Intentions par thème

### Parité des outils

- [ ] [humain] [P1] Sonder les quatre outils (lot 1 non fait) et dater le tableau de parité ; banc et file parallèle à
  décider — `docs/intentions/parite-des-outils-suites.md`.
- [ ] [humain] [P2] Essais réels de l'attestation depuis la conversation, cinq outils, au fil des développements du
  demandeur — `docs/intentions/essais-reels-en-attente.md` (partie « ex-attestation-chat-essais-reels »).
- [ ] [humain] [P1] (0.11.4) Essai réel du paquet joint : publier la prochaine release depuis la page GitHub sans fichier,
  constater son paquet et l'installer — `docs/intentions/essais-reels-en-attente.md` (partie « le paquet joint à une vraie
  release »).
- [ ] [décision] [P3] Les formes PowerShell des hooks de repli jouées en CI —
  `docs/intentions/formes-powershell-des-hooks-non-jouees-en-ci.md`.
- [ ] [décision] [P3] Un message de repli pour les hooks de Gemini sous Windows —
  `docs/intentions/gemini-sous-windows-repli-node.md`.

### Fichiers chargés courts

Cadré le 2026-10-27 en trois fiches (livrées), puis le 2026-10-28 en une
quatrième (voir « Fiches cadrées », 0.11.0) :
`docs/projects/journal.md`. Intention :
`docs/intentions/fichiers-charges-courts.md`.

### Preuves, contrôles, vitesse

- [ ] [décision] [P2] (0.12.0) Le corps d'une PR suit `.github/pull_request_template.md`, contrôlé par une machine
  (note du 2026-10-27, écart sur la PR #273) — `docs/intentions/corps-de-pr-conforme-au-modele.md`.
- [ ] [décision] [P3] (0.13.0) `pr-watch` montre la CI en temps réel : jobs, étapes et durées, GitHub et GitLab (note du
  2026-11-07) — `docs/intentions/pr-watch-en-temps-reel.md`.

- [ ] [décision] (0.13.0) La CI rapide éprouvée en réel (mesure d'une PR de doc, preuve de CI de la branche
  principale sur une vraie fusion, reprise GitLab par `CI_JOB_TOKEN`) et la preuve de CI de la
  branche principale hors GitHub — `docs/intentions/essais-reels-en-attente.md` (partie « ex-ci-rapide-epreuves-reelles »).
- [ ] [décision] (0.13.0) La fusion automatique ordonnée (`merge-auto`) éprouvée sur une
  vraie PR en retard sur la branche principale —
  `docs/intentions/essais-reels-en-attente.md` (partie « ex-merge-auto-eprouve-en-reel »).
- [ ] [décision] [P3] `start` vers un worktree prouvé dans un vrai terminal, pas
  un terminal simulé (`QUA-248`) — `docs/intentions/essais-reels-en-attente.md` (partie « ex-start-worktree-en-vrai-terminal »).
- [ ] [décision] [P3] Le contrôle des await de premier niveau : `import()` calculés
  et points d'entrée encore lancés par un await (`QUA-249`) —
  `docs/intentions/await-premier-niveau-suites.md`.
- [ ] [décision] [P1] (0.12.0) Une identité forte pour l'attestation (commits
  signés, revue GitHub authentifiée), les niveaux de garantie étant documentés
  (`QUA-197`) ; montée de P3 en P1 le 2026-11-09 : l'analyse externe y voit la
  faiblesse principale (une attestation se fabrique) —
  `docs/intentions/garanties-la-suite.md` (partie « ex-e2e-et-attestation-precises »).
- [ ] [décision] [P1] (0.12.0) Les sondages posés sous Copilot CLI (`drwil-start`, `drwil-scope`) sont lus par le hook ;
  pour l'attestation et les quatre autres sondages préparés, cause trouvée et corrigée le 2026-11-19 (journal
  « gestes-humains-depuis-le-chat »), essai interactif réel laissé à l'usage par le demandeur —
  `docs/intentions/sondage-worktree-copilot-cli.md` (partie « ex-sondages-lus-sous-copilot-cli »).
- [ ] [décision] Retirer le protocole d'attestation à nonce de Copilot CLI, devenu inutile (noté en intention le
  2026-11-19, limite du chantier gestes-humains-depuis-le-chat) — `docs/intentions/retrait-nonce-copilot.md`.
- [ ] [décision] [P1] (0.11.7) Un gain fait pour le dépôt est pesé pour le livrable : critère à ajouter à QUA-018, et
  cinq gains non reportés à trier (audit des dépendances, YAML de la CI, inventaire des attestations, analyse
  statique, matrice multi-OS) (noté le 2026-11-19) — `docs/intentions/qua-018-gain-non-reporte.md`.
- [ ] [décision] [P1] (0.12.0) Un contrôle exigé sauté (job de la forge, branche principale déjà prouvée) se dit
  « non exécuté » au lieu d'être rapporté réussi (analyse externe du 2026-11-09) —
  `docs/intentions/garanties-la-suite.md` (partie « ex-controles-sautes-dits-non-executes »).
- [ ] [décision] [P2] (0.14.0) Des tests de mutation sur les contrats de sécurité et d'attestation, et la relecture
  humaine exigée en nombre sur la forge (analyse externe du 2026-11-09) —
  `docs/intentions/garanties-la-suite.md` (partie « ex-tests-de-mutation-et-relecture-exigee »).
- [ ] [décision] [P1] Suivre la durée de la CI et le contexte relu, et trancher
  leurs calibrages (dont l'avertissement `[ia-first-warning]` et un `verify`
  en FAIL sans contrat en échec, repris le 2026-10-26) —
  `docs/intentions/suivi-ci-et-contexte.md`.
- [ ] [décision] (0.13.0) La lecture de la CI d'une MR GitLab (QUA-262) et la CI GitLab du
  gabarit (QUA-263), éprouvées en réel —
  `docs/intentions/essais-reels-en-attente.md` (partie « ex-gitlab-ci-de-la-mr-essai-reel »).
- [ ] [décision] (0.12.0) Sortir de CLOSING refusé en dur sans CI verte sur les contrôles
  confiés à la CI (QUA-262) — `docs/intentions/cloture-et-attestations.md` (partie « ex-cloture-refusee-sans-ci-verte »).
- [ ] [décision] (0.12.0) Aligner QUA-196 et la couverture du diff sur les contrôles
  confiés à la CI — `docs/intentions/garanties-la-suite.md` (partie « ex-contrats-a-aligner-apres-controles-en-ci »).
- [ ] [décision] (0.12.0) Comprendre l'échec intermittent de la couverture des hooks
  (QUA-004) vu deux fois sous charge parallèle, jamais reproduit seul —
  `docs/intentions/couverture-paquet-100.md` (partie « ex-couverture-hooks-intermittente »).
- [ ] [décision] [P3] La couverture des hooks (QUA-004) n'atteint pas 100 % sur une machine en root, deux tests s'y
  sautant (notée le 2026-12-30) — `docs/intentions/couverture-hooks-sous-root.md`.
- [ ] [décision] [P1] (0.12.0) Le relecteur ne peut plus donner son accord sur une branche dès qu'un affaiblissement y
  est accepté par le demandeur (notée le 2026-12-31) — `docs/intentions/accord-apres-affaiblissement-accepte.md`.
- [ ] [décision] [P2] (0.12.0) Une attestation de version 2 tient encore un contrat sans regarder ses fichiers couverts
  (notée le 2026-12-31) — `docs/intentions/attestation-v2-sans-couverture.md`.
- [ ] [décision] (0.11.7) Surveiller qu'un contrôle ne lit que ses `paths` (reprise
  par contrôle, QUA-141) —
  `docs/intentions/reprise-par-controle-limites.md`.
- [ ] [décision] (0.12.0) Les tests qui laissent des fichiers dans leur dossier
  temporaire se corrigent à la source (31 contrôles nommés par
  `run-checks` le 2026-10-25) —
  `docs/intentions/tests-qui-laissent-des-fichiers-temporaires.md`.
- [ ] [décision] [P3] (0.14.0) La couverture à 100 %, le paquet et tout code modifié :
  une seule cible à trancher avec la fiche ci-dessus (release testée par
  mock, tranché le 2026-10-16) — `docs/intentions/couverture-paquet-100.md`.
- [ ] [décision] [P3] (0.13.0) Lancer un contrôle lent au commit seulement si le chantier
  touche un chemin critique — `docs/intentions/controle-lent-chemin-critique.md`.

### Protection, garanties, contournements

- [ ] [décision] [P1] (0.12.0, 2) Le premier commit du kit est refusé en SCOPING sous la
  barrière bloquante, et la recette d'adoption ne le dit pas —
  `docs/intentions/premier-commit-du-kit-sous-barriere-bloquante.md`.
- [ ] [décision] [P2] (0.12.0, 5) Le contrôle `taille-kit` déclaré à l'installation compte comme
  contrôle du projet et masque l'alerte « aucun contrôle du projet déclaré »,
  même en CI chez un projet neuf —
  `docs/intentions/controle-du-kit-masque-l-alerte-sans-controle.md`.
- [ ] [décision] [P2] (0.12.0, 6) Les garanties obligatoires, la suite (`doctor` sur le dépôt
  drwil compris), à cadrer avec ou juste après la fiche du niveau de
  protection — `docs/intentions/garanties-la-suite.md`.
- [ ] [décision] [P1] (0.12.0) Les contournements encore ouverts : juger l'effet, pas
  le texte (garde shell, juge du banc), le clone superficiel,
  l'auto-élargissement du cadrage, les seuils d'un détour —
  `docs/intentions/contournements-restants.md`.
- [ ] [décision] [P1] drwil_com, priorité 3 : vérifier la barrière de
  fusion (protection absente, mal configurée, conforme) — section « Retour
  de drwil_com » de `docs/intentions/forge-dans-le-livrable.md`.

### Adoption, installation, documentation

- [ ] [décision] [P2] La montée de version de drwil se commite aussi avec pnpm et yarn (notée le 2026-12-27) —
  `docs/intentions/montee-de-version-pnpm-yarn.md`.
- [ ] [décision] [P1] (0.13.0) Un parcours d'installation et de chantier sans demande
  d'autorisation à chaque commande : reste le réexamen du « ask » sur
  `git push`, `merge` et `rebase` (demande du 2026-10-25) —
  `docs/intentions/installation-fluide.md`.
- [ ] [décision] (0.13.0) Modifier ou retirer un contrat par commande, geste humain
  (limite du chantier commande-de-contrat, 2026-11-05) —
  `docs/intentions/modifier-ou-retirer-un-contrat.md`.
- [ ] [décision] (0.13.0) L'adoption et `init` sur un projet réel : code existant,
  couche d'un dossier apparu après l'installation, dépôt git existant avant
  `init` — `docs/intentions/adoption-et-init.md`.
- [ ] [décision] Suites de l'essai de la séance de cadrage : niveau HIGH de toute fiche d'un projet neuf, passages propres
  à un outil dans la recette d'adoption, aperçu d'`init` — `docs/intentions/suites-de-la-seance-de-cadrage.md`.
- [ ] [décision] `drwil doctor` annonce toute attestation que `--fix` ferait tomber, pas seulement par groupement —
  `docs/intentions/doctor-annonce-toutes-les-attestations.md`.
- [ ] [décision] (0.13.0) Une documentation qui reste juste : renvois, citations,
  index, doc visiteur — `docs/intentions/coherence-de-la-doc.md`.
- [ ] [décision] (0.12.0) Un écart déclaré entre le gabarit et sa copie ne couvre que
  ce qu'il déclare (`miroirs-gabarit`) —
  `docs/intentions/miroirs-ecart-declare-trop-large.md`.
- [ ] [décision] (0.13.0) La détection de stack reconnaît plus de technologies (C/C++,
  Swift, Elixir…) et signale une stack vide (constaté sur drwil_dbox le
  2026-10-26) — `docs/intentions/detection-de-stack-elargie.md`.
- [ ] [décision] [P3] Aider l'adoptant à alléger ses fichiers (outil de
  découpe, fiches d'allègement à l'adoption) — demande du 2026-10-27, après
  la 0.10.0 — `docs/intentions/alleger-les-fichiers-de-l-adoptant.md`.

### Release

- [ ] [décision] [P3] `docs/recettes/README.md` dit encore que la note « sans
  verdict » arrive par la PR, alors qu'en `solo` elle est le corps de la
  release — `docs/intentions/recettes-readme-note-sans-verdict.md`.
- [ ] [décision] [P3] (0.12.0) Déclarer les copies `.githooks/` du module de release
  dans `scopeMirrors` — `docs/intentions/copies-create-release-dans-scope-mirrors.md`.
- [ ] [décision] Un test du module de release garde un nom devenu faux, figé par
  l'inventaire de la découpe des tests — `docs/intentions/nom-de-test-fige-release.md`.
- [ ] [décision] Candidate, verdict et promotion sur GitLab (mode `team`) —
  `docs/intentions/candidate-et-promotion-sur-gitlab.md`.
- [ ] [décision] Prouver les OS exigés à la release sur GitLab —
  `docs/intentions/os-exiges-sur-gitlab.md`.

### Clôture, file et chantiers en parallèle

- [ ] [décision] Lancer un chantier depuis un cadrage resté en local, sur le même poste : sans PR de cadrage, fiche et
  code dans une seule PR (notée le 2026-11-29) — `docs/intentions/lancer-depuis-un-cadrage-local.md`.
- [ ] [décision] CI GitHub : sortir les actions d'artefacts de Node.js 20, avec l'essai réel sur dépôt protégé (notée le
  2026-11-30) — `docs/intentions/ci-github-actions-artefacts-node-20.md`.
- [ ] [décision] [P2] Audit de cohérence des garanties existantes (preuve et clôture, sept thèmes) : rapport seul,
  verdicts couvert, écart démontré, non couvert ; chaque écart devient une fiche (noté le 2026-11-17) —
  `docs/intentions/audit-coherence-des-garanties-existantes.md`.
- [ ] [décision] [P2] (0.12.0) Clôture, réouverture et reprise : la barrière de périmètre nomme chaque fichier refusé, la
  réouverture rend l'intention retirée, `resume` et les faux positifs de la barrière de réouverture (4 notes
  regroupées le 2026-11-09) — `docs/intentions/cloture-et-attestations.md` (partie « ex-cloture-reouverture-et-reprise-defauts »).

- [ ] [décision] (0.13.0) Clôture, réouverture et attestations : cadrée en cinq fiches
  le 2026-10-26 ; reste la note « un lancement intercalé efface la file » —
  `docs/intentions/cloture-et-attestations.md`.
- [ ] [décision] (0.13.0) Se repositionner après une clôture : nettoyer le worktree et
  les branches, revenir sur `master`, créer la branche de cadrage —
  `docs/intentions/nettoyage-des-worktrees.md`.
- [ ] [décision] (0.13.0) Conflits d'index et de journal entre chantiers en parallèle —
  `docs/intentions/cloture-et-attestations.md` (partie « ex-conflits-de-cloture-entre-worktrees »).
- [ ] [décision] (0.13.0) Le sondage parallèle (plusieurs worktrees) vérifié dans
  Copilot CLI ; le sondage à une fiche l'est (2026-10-26) —
  `docs/intentions/sondage-worktree-copilot-cli.md`.
- [ ] [décision] L'enchaînement des lots (un sous-agent neuf par lot) éprouvé sur
  une vraie fiche à lots, consommation mesurée —
  `docs/intentions/essais-reels-en-attente.md` (partie « ex-essai-reel-lots-en-sous-agents »).
- [ ] [décision] (0.12.0) Le commentaire de `merge_cancelled` dans `.githooks/state-validate.mjs` dit encore
  l'ancienne règle de QUA-181 —
  `docs/intentions/commentaire-merge-cancelled-a-jour.md`.
- [ ] [décision] (0.12.0) Le hook qui ajoute `Drwil-Brief` fait, sur un message vide, un commit dont le
  trailer est le sujet — `docs/intentions/trailer-sur-message-vide.md`.
- [ ] [décision] Abandonner un détour par une commande, `merge-auto` qui attend le pipeline GitLab avant
  de programmer la fusion, repli quand `glab mr close` échoue (constaté par un projet adoptant sous GitLab) —
  `docs/intentions/support-gitlab-et-abandon-de-detour.md`.

### Fluidité et relecture

- [ ] [décision] [P0] (0.11.5) Full IA sans perte de qualité, volet 1 en 0.11.5, volet 2 livré le 2026-12-30, volet 3 cadré : retirer d'abord les arrêts mesurés au journal (16 réouvertures
  sur CI rouge en tête), puis un contrôle « rien n'est affaibli » qui vaut accord, puis le tri des contrats « Manuel »
  (demande du 2026-12-08) — `docs/intentions/full-ia-sans-perte.md`.
- [ ] [décision] [P1] Lancer les fiches d'un thème depuis `/drwil-start` : ne proposer que ce thème, et le mettre
  en file d'un geste ; le thème déclaré par chaque fiche et contrôlé au cadrage (demande du 2026-11-14) — `docs/intentions/lancer-un-theme.md`.
- [ ] [décision] [P1] (0.13.0) Fluidité sans perte de rigueur : restent le
  regroupement (PR, attestations) et qui décide chaque transition (agent ou
  humain), déclaré et affiché (v1:CTR-015, v1:GOV-002) —
  `docs/intentions/fluidite-sans-perte-de-rigueur.md`.
- [ ] [décision] [P1] (0.13.0) Vue de relecture et relecture avant fusion, choisie
  au lancement : montrer à l'humain ce qui demande son jugement dans une PR
  (décisions, cadrage, règles, preuves, exceptions), et une question de plus
  dans le sondage (`drwil-review`), cadrées ensemble avec la protection de
  master — `docs/intentions/vue-de-relecture.md`.
- [ ] [décision] (0.13.0) Un accueil drwil court à l'ouverture d'une session (où en
  est le projet, commandes utiles ; l'essentiel seulement, le détail à la
  demande ; demande du 2026-10-27) —
  `docs/intentions/accueil-drwil-a-l-ouverture.md`.

### Coût en tokens

- [ ] [décision] (0.14.0) La consommation de tokens mesurée aussi pour les autres
  outils IA (Cursor, Codex, Gemini ; Copilot CLI couvert le 2026-11-15) —
  `docs/intentions/consommation-autres-outils.md`.

### Catalogue et profils (casse une compatibilité : avant la publication npm)

Questions du catalogue tranchées le 2026-10-13 (porte avant publication
reportée à la phase produit) ; reste à valider l'intention et à écrire le
critère de sortie de chaque fiche —
`docs/intentions/catalogue-cycle-de-vie.md`.

- [ ] [décision] [P1] Format du catalogue : JSON canonique, schéma
  versionné, statuts (+ NOT_APPLICABLE), sévérités BLOQUANT / MAJEUR /
  MINEUR avec échéance, mode de contrôle, Markdown généré, une quinzaine
  de contrats déjà tenus (v1:CTR-003, v1:CTR-010, v1:CTR-012) — fiche 1.
- [ ] [décision] [P1] Profils par risque du produit (LÉGER, STANDARD,
  RENFORCÉ, CRITIQUE ; DOGFOODING cumulable) : contrats applicables et
  sévérité choisis par profil (v1:CTR-014, v1:HOOK-006), hors garanties
  obligatoires de l'adoption (décidé le 2026-10-22) — fiche 2.
- [ ] [décision] [P1] Adoption ciblée : détection et questions à `init`,
  liste classée, `drwil contracts add <ID>` — fiche 3.

### Autres outils

- [ ] [décision] (0.13.0) Suites de l'attente outillée des commandes longues : Windows, garde de commande, double lancement simultané —
  `docs/intentions/attente-commandes-longues-suites.md`.
- [ ] [décision] Voies de sortie quand l'agent se croit bloqué : toutes les issues licites listées d'un coup, jamais un contournement —
  `docs/intentions/voies-de-sortie-quand-bloque.md`.
- [ ] [décision] Tests à dépendances déclarées : des contrôles de tests moins souvent invalidés (6 sur 264 resserrés au lot 13) —
  `docs/intentions/tests-a-dependances-declarees.md`.
- [ ] [décision] [P1] Codex, après la 0.6.7 (intention : à installer, rien
  d'essayé) — `docs/intentions/compatibilite-des-outils.md` (partie « ex-compat-codex »).
- [ ] [décision] [P1] Cursor, après la 0.6.7 (intention : mode de preuve à
  choisir) — `docs/intentions/compatibilite-des-outils.md` (partie « ex-compat-cursor »).
- [ ] [décision] Les autres outils au niveau de Claude Code (5 suites
  regroupées le 2026-10-25 dans l'intention mère) —
  `docs/intentions/compatibilite-des-outils.md`.

### Banc et fabrique (après le catalogue, décision du 2026-10-26)

Prérequis : la protection de master (faite le 2026-10-13) ; le banc mesure le
drwil qui fera tourner la fabrique, et la fabrique a besoin de ses chiffres.

- [ ] [décision] (0.14.0) `verify` ne donne jamais PASS dans la copie du banc :
  contrats à attester, humain absent (limite du chantier « Mini-banc :
  copie « avec » adoptée » du 2026-10-23) —
  `docs/intentions/banc-verify-jamais-pass.md`.
- [ ] [décision] [P2] (0.12.0) Campagne du mini-banc : essai réel en CI avec
  l'abonnement, puis 12 passages et leur rapport ; critères de décision écrits le 2026-11-09 (re-datation du protocole et de son test, au chantier) —
  `docs/intentions/campagne-mini-banc.md`.
- [ ] [décision] [P2] Fabrique autonome graduée par le risque (outillage,
  mutation, rôles séparés, une session par fiche, auto-fusion LOW),
  cadrée sur les chiffres du mini-banc et de la consommation —
  `docs/intentions/fabrique-autonome.md`.
- [ ] [décision] [P3] Banc complet avec / sans drwil (5 tâches), décidé
  sur les chiffres du mini-banc — `docs/intentions/bench-avec-sans-drwil.md`.

### Produit, quand tout est opérationnel

- [ ] [décision] [P3] En pause depuis le 2026-12-30 : un nouveau produit inspiré de drwil, qui ne garde que ce qui sert
  (demande du 2026-12-28) — `docs/intentions/menage-du-kit.md`.
- [ ] [décision] [P0] Du cadrage complet à une application qui marche, d'un seul lancement, éprouvé par un pilote réel que
  le demandeur garde, après la 0.12.0 — `docs/intentions/du-cadrage-a-l-appli.md`.
- [ ] [décision] [P2] Après le pilote : une machine vérifie qu'un nouveau test de bout en bout n'est pas un doublon non dit —
  `docs/intentions/controle-des-doublons-e2e.md`.
- [ ] [décision] [P2] (0.14.0) Publication npm du kit, avec une porte avant
  `npm publish` (v1:HOOK-013, v1:REL-006, v1:PKG-010) ; tranche aussi la
  question 3 du catalogue, reportée ici le 2026-10-13 —
  `docs/intentions/packager-kit-ia-first.md`.
- [ ] [décision] [P2] Protection de la forge dans le livrable (ruleset,
  CODEOWNERS, vérification en CI, diagnostic, identité de l'agent guidée) —
  `docs/intentions/forge-dans-le-livrable.md`.
- [ ] [décision] [P2] Validation commerciale : des équipes veulent-elles
  utiliser et payer DRWIL ? — `docs/intentions/validation-commerciale.md`.
- [ ] [décision] [P3] Community Ready : fichiers et parcours pour qu'un
  contributeur externe puisse participer sans demander au mainteneur ;
  questions à trancher (langue, gabarit de PR, canal sécurité, contrats
  COM) — `docs/intentions/community-ready.md`.

## Historique

Ordres et vagues décidés avant le plan d'action du 2026-10-26, gardés pour
leurs décisions et leurs dates ; les cases ouvertes sont remontées plus haut.

### Ordre de réalisation (2026-10-11)

Décidé par le demandeur le 2026-10-11, revu le même jour : **mesurer avant
de construire** (vague 3 insérée, les suivantes renumérotées), puis **la
fabrique avant la publication**, repoussée en dernier, quand tout est
opérationnel. Principe : **petits filets d'abord, mesure ensuite,
restructurations après, publication en dernier** ; tout ce qui casse une compatibilité (noms,
formats, sorties) passe **avant** la publication npm, quand il ne coûte
encore aucune migration aux utilisateurs. Les priorités suivent les vagues
(vague 1 : P0 ; vagues 2 à 4 : P1 ; vagues 5 à 7 : P2 ; ensuite : P3),
pour que `/drwil-lancer` propose les chantiers dans cet ordre. Chaque ligne
cite les contrats candidats `v1:` qu'elle rend réels
(`docs/intentions/catalogue-cycle-de-vie.md`, annexe). Un refactoring suit
`docs/recipes/refactor-without-breaking.md` : tests de caractérisation
d'abord, d'où les seuils de couverture (vague 2) avant le refactoring de
`packages/drwil/src/index.ts` (vague 4).

Revu par le demandeur le 2026-10-13 : le **catalogue** (vague 5) passe
avant le reste de la vague 4, parce que ses décisions sont fraîches, que son
format casse une compatibilité et qu'il ne touche pas le même code que la
relecture et la fluidité. Revu de nouveau le 2026-10-13 par le demandeur :
`init` sur un projet existant passe en tête, en `[P0]`, à lancer dès que
possible et à publier par une release dès sa clôture, parce qu'il casse
aujourd'hui l'adoption de drwil sur tout projet déjà outillé. Ordre de
réalisation :

1. Fait le 2026-10-13 : `init` sur un projet existant, puis release 0.5.1
   (journal du 2026-10-13).
2. Fait le 2026-10-13 : protéger master (journal du 2026-10-13).
3. Fait le 2026-10-14 : sécuriser le moteur (feuille de route du
   2026-10-14, phase 1 ; vague 2 ci-dessous).
4. Fait le 2026-10-15 : preuves de bout en bout (phase 2), puis fiabiliser
   le package (phase 3) ; vague 2 ci-dessous.
5. Catalogue, fiche 1 : format.
6. Catalogue, fiche 2 : profils.
7. Catalogue, fiche 3 : adoption ciblée.
8. Relecture avant fusion et vue de relecture, cadrées ensemble (même
   sondage, même état, appuyées sur master protégé).
9. Fluidité sans perte de rigueur (touche aussi les transitions et le
   sondage : après le 8 pour ne pas le refaire).
10. Petite correction sous barrière bloquante.
11. Consommation écrite à la clôture : faite le 2026-10-16, avancée pour
    le pilote de la 0.6.0 (journal du 2026-10-16).
12. Vague 6, la fabrique.
13. Vague 7, le produit, dont la validation commerciale.

Revu le 2026-10-17 par le demandeur, après le premier pilote
(`drwil_com`) et une découverte de valeur : les retours du pilote passent
avant les points 5 à 13, en trois versions.

- **0.6.2** — débloquer le pilote : premier essai propre (installation par
  l'URL de la release, premier `verify` sans CI expliqué ; fait, journal du
  2026-10-17) et le sondage de lancement dans tous les cas (un seul brief,
  hook jamais muet ; fait, journal du 2026-10-17), lancés en file ;
  publiée le 2026-10-17 (tag `v0.6.2`).
- **0.6.3** — des mises à jour qui servent, des réponses lisibles : en
  tête, un identifiant sans libellé rattrapé (fait, journal du
  2026-10-17 ; affichage vérifié dans le terminal le même jour) et la mise à
  jour qui rafraîchit la prose non modifiée (fait, journal du
  2026-10-17) ; puis la barrière qui
  laisse passer les documents de cadrage (fait, journal du 2026-10-17),
  la racine des
  hooks (fait, journal du 2026-10-17), `npm init -y`
  (fait, journal du 2026-10-17) et un guide de
  démarrage réduit (`docs/intentions/adoption-et-init.md`, ex-« guide-de-demarrage »). Les six
  sont cadrées le 2026-10-17 (une fiche chacune, lignes de l'index
  ci-dessous) ; publiée le 2026-10-18 (tag `v0.6.3`).
- **0.6.4** — décidé le 2026-10-18 par le demandeur : en tête, une CI
  plus rapide (Windows et macOS testés seulement quand une PR touche du
  code ; fait, journal du 2026-10-18) ; puis la file de chantiers
  menée par sous-agents (fait, journal du 2026-10-18) ; ajouté le
  2026-10-18 par le demandeur avant la release : un workflow CI au YAML
  invalide refusé au commit (fait, journal du 2026-10-18) ;
  enfin la release (fait, journal du 2026-10-18 ; tag `v0.6.4` après la
  fusion, sur feu vert).
- **0.6.5** — décidé le 2026-10-18 par le demandeur : une clôture
  allégée, cadrée d'un seul tenant puis réalisée en quatre PR, dans cet
  ordre : date gardée et feu vert de publication
  (fait, journal du 2026-10-18), ordre de la file
  (fait, journal du 2026-10-18), clôture outillée
  (fait, journal du 2026-10-18), détour pour une correction
  intercalée (fait, journal du 2026-10-18) ; puis, dans une PR séparée, la
  fiche de recette pour une équipe hors dépôt
  (fait, journal du 2026-10-19), avant la release.
- **0.6.5 publiée** le 2026-10-19 par le parcours de recette (candidate
  `v0.6.5-rc.1` approuvée, promue en `v0.6.5`).
- **0.6.6** — la stabilisation, décidée le 2026-10-19 par le demandeur :
  les points bloquants et critiques d'abord, dans cet ordre : un push
  depuis un worktree ne touche jamais le vrai dépôt
  (fait, journal du 2026-10-19), les branches fusionnées par squash
  (fait, journal du 2026-10-19), un contrat ajouté pendant un détour
  (fait, journal du 2026-10-19), une fiche de recette juste
  (fait, journal du 2026-10-19) ; puis la release (version posée,
  journal du 2026-10-19 ; candidate, verdict et promotion après la fusion).
- **0.6.7** — la compatibilité, décidée le 2026-10-18 par le demandeur,
  renumérotée le 2026-10-19 (après la stabilisation) : chaque agent de code tenu par la même gouvernance
  (`docs/intentions/compatibilite-des-outils.md`), dans cet ordre : le
  socle (fait, journal du 2026-10-19), Copilot CLI
  (fait, journal du 2026-10-19), Gemini CLI
  (fait, journal du 2026-10-19), Codex
  (`docs/intentions/compatibilite-des-outils.md` (partie « ex-compat-codex »)), Cursor
  (`docs/intentions/compatibilite-des-outils.md` (partie « ex-compat-cursor »)), ces deux derniers repassés en
  intention le 2026-10-19 (demande de l'humain) : le périmètre de la
  0.6.7 est donc ramené à trois outils (socle, Copilot CLI, Gemini CLI),
  puis la release (faite, journal du 2026-10-20).
- **Ordre des versions suivantes**, validé par le demandeur le 2026-10-19 :
  1. 0.6.7, la release (faite, journal du 2026-10-20).
  2. 0.6.8, Copilot CLI enchaîne les chantiers (fait, journal du
     2026-10-20) : décision de fusion au sondage, retour en SCOPING après la
     fusion, sous-agent dès le premier chantier ; reste la file pour les
     autres outils (`docs/intentions/compatibilite-des-outils.md`).
  3. 0.6.9, la fluidité de la clôture (faite, journal du 2026-10-21) :
     clôture guidée, message clair du critère humain, note à tout moment.
  4. Avant la 0.7.0 (demande du 2026-10-21), la cohérence de la
     documentation à la clôture (faite, journal du 2026-10-21)
     et la note de recette conservée dans le dépôt (faite, journal du
     2026-10-21).
  5. 0.7.0, la preuve qui dure (ci-dessous).
  6. 0.7.x, mesure et efficacité : consommation de Copilot CLI puis des
     autres outils (`docs/intentions/consommation-autres-outils.md`),
     fluidité sans perte de rigueur, vue de relecture, relecture avant
     fusion.
  7. 0.8, catalogue et adoption (P1) d'abord ; puis, en P2, Codex et Cursor,
     personas et application de suivi (abandonnés le 2026-10-25),
     chantiers en parallèle (abandonnés puis rouverts le même jour,
     `docs/projects/journal.md`),
     couche d'un nouveau dossier de code
     (`docs/intentions/adoption-et-init.md`),
     publication npm et protection de la forge.
- **Pendant la 0.6.3** : trancher les questions de l'attestation liée à
  son objet, pour que sa fiche technique soit prête à la sortie.
- **0.7.0** — la preuve qui dure : attestation liée à son objet (fait,
  journal du 2026-10-21), critères et
  preuves durables (fait, journal du 2026-10-21),
  barrière de fusion vérifiée (`docs/intentions/forge-dans-le-livrable.md`).

Valeur et effort sont des estimations de l'agent, tirées du code et d'un
seul pilote.

Les trois fiches du catalogue passent en `[P1]` pour que `/drwil-start`
les propose dans cet ordre.

### Vague 1 — hygiène et preuves : terminée le 2026-10-11

Faite dans l'ordre : la règle `git -c` recalibrée, SEC-006 outillé, la
carte du dépôt, la consigne de fusion automatique, lint, formatage et
versions de Node (voir `docs/projects/journal.md`). Le README a été
repris le 2026-10-12.

### Vague 2 — rendre les décisions humaines prouvables, relever les preuves

Ajoutés le 2026-10-14 (feuille de route du demandeur, phases 1 à 3) :

- [x] [IA] [P0] Sécuriser le moteur : chemins de désinstallation, tests
  négatifs, contrôles non exécutés, barrière de périmètre — fait le
  2026-10-14 (voir `docs/projects/journal.md`).
- [x] [IA] [P0] Gitleaks dans les tests du kit en CI — fait le 2026-10-14
  (voir `docs/projects/journal.md`).
- [x] [IA] [P1] Analyse statique du code en CI (CodeQL) — fait le
  2026-10-14 (voir `docs/projects/journal.md`).
- [x] [IA] [P1] Preuves de bout en bout : cycle complet, sept activités,
  verdicts, attestations, contournements — fait le 2026-10-15
  (voir `docs/projects/journal.md`).
- [x] [IA] [P1] Une documentation à jour pour la 0.6.0, et qui le reste
  — fait le 2026-10-16 (voir `docs/projects/journal.md`).

Séance de décision tenue le 2026-10-11 : non-régression et couverture
tranchées. Fait : couverture du paquet relevée au réel avec cliquet (lot 3a
de `docs/projects/journal.md`) ; non-régression continue ;
CLI testée depuis le tarball ; gitleaks en CI (journal, 2026-10-11).

Fait le 2026-10-13 : la protection de master (compte machine de
l'agent, revue des code owners ; journal du 2026-10-13).

### Vague 3 — mesurer avant de construire

Fait : consommation de tokens par chantier, lue dans les journaux de
session (`node .githooks/consumption.mjs`, journal du 2026-10-11) ; livrée
à tout projet et consignée à la clôture (QUA-042, journal du 2026-10-16).

### Vague 4 — restructurations, protégées par les filets, décidées sur les chiffres

Ordre décidé le 2026-10-12 (demandeur) : duplication, puis refactor, puis
anglais (chantiers B, A, C, `DRWIL-012` avec C), puis fluidité et voie légère, puis vue de
relecture. Inséré en tête le 2026-10-12 (demandeur) : le correctif
d'`init` et `apply`, avant le refactor qui touche le même code.

Fait : duplication dépôt / gabarit supprimée, le dépôt s'installe depuis
son gabarit (`npm run installer-depot`) ; `init` et `apply` gardent les
réglages d'un projet déjà installé (v1:INI-005, v1:INI-010) ; index.ts,
etat.mjs et verify.ts découpés, plafond de 400 lignes adopté (QUA-001) ;
livrable en anglais, chantiers B et A : un seul gabarit, en anglais,
`lang` devient la langue du projet ; cœur (hooks, état, config, bloc,
trailer, code commun) en anglais, migration des projets équipés par
`init` / `apply`, version 0.4.0 — journal du 2026-10-12.

### Vague 5 — catalogue et profils (ce qui casse une compatibilité)

Questions du catalogue tranchées le 2026-10-13 (porte avant publication
reportée à la vague 7) ; reste à valider l'intention et à écrire le
critère de sortie de chaque fiche —
`docs/intentions/catalogue-cycle-de-vie.md`.

### Vague 6 — la fabrique, en pilote dans ce dépôt

Prérequis : la protection de master (vague 2), reportée le 2026-10-11 :
aucune fusion autonome sans elle. Le mini-banc y a été déplacé le
2026-10-12 (demandeur) : il mesure le drwil restructuré qui fera tourner la
fabrique, et c'est la décision de la fabrique qui a besoin de ses chiffres.

### Vague 7 — le produit, quand tout est opérationnel

### Retours d'expérience

Limites relevées en cours de chantier, consignées en intention le
2026-10-15 (chantier « capitaliser les non-régressions ») ; les recadrer est
une décision du demandeur.

- [x] [IA] [P1] 0.6.7, 1 sur 3 : compatibilité des agents, le socle
  commun (banc, règle « intention ou demande », en-têtes YAML stricts,
  matrice) — fait, journal du 2026-10-19.
- [x] [IA] [P1] 0.6.7, 2 sur 3 : Copilot CLI tenu — fait, journal du
  2026-10-19.
- [x] [IA] [P1] 0.6.7, 3 sur 3 : Gemini CLI tenu — fait, journal du
  2026-10-19.
- [x] [IA] [P1] 0.6.8 : Copilot CLI enchaîne les chantiers — fait, journal
  du 2026-10-20.
- [x] [IA] [P1] Release 0.6.9, la fluidité de la clôture — fait, journal
  du 2026-10-21.

### Fait

- [x] [IA] [P1] La carte, le README et le changelog d'un projet dans la
  langue choisie (réglage `docLang`) — fait le 2026-10-16 (voir
  `docs/projects/journal.md`).

### Ordres précédents (2026-10-23 et 2026-10-26, avant le plan d'action)

Ordre de réalisation (2026-10-23), porté par les priorités ci-dessous
(même priorité : ordre des chemins) : 1. la barrière de périmètre
jugeant une fusion sur sa résolution (fait le 2026-10-23, voir
`docs/projects/journal.md`) ;
2. CODEOWNERS protégeant le registre sous son nom actuel (fait le
2026-10-24, voir `docs/projects/journal.md`) ;
3. la réouverture d'un chantier dont la PR révèle un défaut (fait le
2026-10-24, voir `docs/projects/journal.md`) ; 4. les contournements restants fermés ou assumés (fait le
2026-10-24, voir `docs/projects/journal.md`) ;
5. `docs/projects/journal.md` (son niveau « contrôles CI
actifs » s'appuie sur le 4).

Ordre des fiches cadrées, proposé au rangement du 2026-10-26 : plusieurs
touchent les mêmes fichiers (`.githooks/state.mjs` et
`.githooks/state-texts.mjs` du gabarit pour cinq d'entre elles,
`packages/drwil/src/evidence.ts` pour trois, `packages/drwil/src/verify.ts`
pour deux) ; elles
s'enchaînent, jamais en parallèle : 1. `verify-rejoue-les-echecs` ;
2. `attestations-sur-l-effet-et-couvre` ; 3. `cycle-de-vie-des-fiches` ;
4. `retour-scoping-branche-sondage` (ex-`next-attend-la-fusion`) ; 5. `reouverture-dite-et-eprouvee` ;
6. `test-unitaire-fusion-automatique` (il teste un texte que les
précédentes modifient). `niveau-de-protection` touche un autre code et
peut s'intercaler ; `release-feu-vert-et-squash` attendait la release allégée,
livrée le 2026-10-30 (journal), qui l'a gardée.
