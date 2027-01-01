# Intention : la liste acceptée pour le ménage de l'index

**Statut** : acceptée par le demandeur le 2026-12-31 (sondage du chat, « Oui, garder 27 sujets ») ; appliquée puis supprimée par le lot 3 de
`docs/projects/menage-des-etapes-et-de-l-index.md`.

## Besoin

Donner à ce lot, sujet par sujet, ce qui reste, ce qui se rattache ailleurs et ce qui sort, avec la raison à écrire au journal.

**Depuis l'accord** : le n° 13 (fusion automatique perdue) a été traité par le chantier « attestations et relecteur », clos le 2026-12-31 (au
journal), et les n° 59 et 60 par le chantier « installation dans un dépôt vide », clos le 2027-01-01 (au journal), à la demande du
demandeur ; les intentions des n° 59 et 60 sont retirées : ces trois lignes ne restent pas à part. Le n° 53 (accord après un affaiblissement
accepté) a été traité par le chantier « attestations et relecteur », son intention est retirée. Du n° 44, l'audit des dépendances est livré
(`QUA-389`) ; le reste demeure.

## Existant

Relevé du 2026-12-31 dans `docs/projects/pending.md` : **115 sujets ouverts** (et non 70 : 93 décisions, 18 pour l'agent, 4 gestes humains).

| Proposition | Nombre | Ce que cela veut dire |
|---|---|---|
| **garder** | 27 | reste une ligne de l'index |
| **fusionner** | 24 | disparaît comme ligne ; son contenu utile rejoint une ligne gardée, un chantier de la suite ou l'entretien courant |
| **retirer** | 56 | sort de l'index avec sa raison au journal ; l'historique git garde le texte |
| **solder** | 8 | déjà fait ou remplacé ; le journal le dit |

L'index passerait de 115 à 28 lignes : les 27 gardées et la nouvelle fiche « attestations et relecteur ».

**Règle suivie** : rester si cela sert la release 0.12.0, le pilote ou une petite équipe sur GitHub, ou protège contre un faux vert, une
perte ou un accès de trop. Un sujet retiré peut toujours être redemandé.

**Deux sujets gardés gênaient le pilote** et devaient passer avant lui : le n° 59 et le n° 60, corrigés le 2027-01-01. Le n° 59 avait été
reproduit : `drwil init` dans un dépôt vide déjà créé avec `git init` ne commitait rien, puis le premier commit de ces 249 fichiers était
refusé, avec un conseil qui ne débloquait pas (« une mise à jour du kit se commite par `npx drwil init` »).

### Ce que les trois chantiers et l'essai du paquet ont réglé

- `accord-sans-affaiblissement` : volet 2 du « full IA » (n° 90).
- `attestations-avant-release` : volet 3 du « full IA » (n° 90).
- `du-cadrage-au-lancement-unique` : lancer un thème (n° 91), ordre du sondage chez l'adoptant (n° 22), arrêt au troisième échec
  (une part du n° 100) ; ses suites restent (n° 68).
- Les trois ensemble : lots menés par des sous-agents neufs (n° 86), CI rapide vue en réel sur GitHub (n° 37).
- Essai du paquet joint (n° 32) : **réussi le 2026-12-30**. `drwil-0.11.4.tgz` est joint à la release v0.11.4 et s'installe depuis son adresse
  publique dans un projet neuf.

## Sujet par sujet

### D'abord : le full IA, le ménage, puis le pilote (2026-12-30)

| N° | Sujet | Proposition | Raison | Fiche |
|---|---|---|---|---|
| 1 | Étapes en double et index | **garder** | la suite avant la 0.12.0 (chantier 5) | `menage-des-etapes-et-de-l-index` |
| 2 | Moins de fichiers livrés | **garder** | la suite avant la 0.12.0 (chantier 6) | `hooks-livres-regroupes` |

### Ensuite : retours d'un projet adoptant (2026-11-26)

| N° | Sujet | Proposition | Raison | Fiche |
|---|---|---|---|---|
| 3 | Run de CI annulé jamais compté comme réussi | **garder** | protège la fusion ; un cas n'est pas prouvé. Après le pilote | `ci-checks-annule` |
| 4 | `doctor` groupe sans perte | **garder** | chantier 4, le prochain de la file | `doctor-groupement-sans-perte` |
| 5 | Clôture qui supprime la fiche permanente | **garder** | perte d'un fichier, signalée deux fois par un projet adoptant | `cloture-fiche-permanente` |
| 6 | GitLab : preuve non reprise | **retirer** | GitLab n'est plus dans la base (décidé le 2026-12-28) ; ne touche que le temps, pas la justesse | `preuve-gitlab-non-reprise` |
| 7 | GitLab : tranches à vide | **retirer** | GitLab, gain de temps seulement | `tranches-gitlab-a-vide` |
| 8 | GitLab : correctif de la preuve | **retirer** | GitLab, dépend de la ligne sur la preuve non reprise | `correctif-preuve-gitlab` |

### Vitesse chez l'adoptant (en tête, demande du 2026-11-22)

| N° | Sujet | Proposition | Raison | Fiche |
|---|---|---|---|---|
| 9 | Version 0.11.2 | **solder** | publiée, puis dépassée par les 0.11.3 et 0.11.4 | `version-0-11-2` |
| 10 | Cadrer en parallèle, par une commande | **retirer** | se fait déjà à la main avec un dossier à part ; une séance unique de cadrage en réduit le besoin | `cadrer-en-parallele-du-chantier` |
| 11 | Priorisateur | **retirer** | personne ne l'attend pour le pilote ; l'ordre se tient en une courte liste | `priorisateur-urgence-et-valeur` |

### Expérience au quotidien

| N° | Sujet | Proposition | Raison | Fiche |
|---|---|---|---|---|
| 12 | Un fichier d'index par fiche | **garder** | deux personnes en parallèle se gênent sur l'index et le journal. Après le pilote | `index-par-fiche` |
| 13 | Fusion automatique perdue, dite | **garder** | une PR verte est restée bloquée sans raison affichée le 2026-12-31 (#514) ; à élargir à « pourquoi elle ne fusionne pas » | `fusion-auto-perdue-signalee` |
| 14 | Retirer le hook commit-msg | **fusionner** | avec le chantier 6 : un fichier livré de moins | `retirer-le-hook-commit-msg` |

### Vitesse

| N° | Sujet | Proposition | Raison | Fiche |
|---|---|---|---|---|
| 15 | Rejeux mesurés, commit poussé | **fusionner** | avec le chantier 5, qui a fait la mesure ; la partie sur l'envoi n'a gêné aucun des trois chantiers | `preuves-fiables-rejeux-mesures` |
| 16 | Temps des contrôles journalisé | **fusionner** | avec le chantier 5 : mesure avant et après, à la main | `temps-des-controles-journalise` |

### Fiabilité

| N° | Sujet | Proposition | Raison | Fiche |
|---|---|---|---|---|
| 17 | Journal : entrée coupée en deux | **retirer** | défaut de présentation ; les trois dernières clôtures sont correctes | `journal-sans-entree-vide` |
| 18 | Durcissements de l'audit du 2026-11-12 | **garder** | sécurité : preuve de file non protégée, code non reconnu ; la part GitLab sort | `durcissements-audit-2026-11-12` |
| 19 | Analyse d'urgence d'une fiche P0 | **retirer** | mécanisme de plus, sans défaut constaté | `analyse-d-urgence-des-fiches` |
| 20 | Chantiers sans sous-agent | **retirer** | la règle actuelle est un sous-agent par lot, suivie sur les trois derniers chantiers ; la mesure attendue n'a pas été redemandée | `fin-des-sous-agents-de-chantier` |

### Plus tard (P2, P3)

| N° | Sujet | Proposition | Raison | Fiche |
|---|---|---|---|---|
| 21 | Tests sans gitleaks | **retirer** | confort de développement de drwil ; la CI l'installe | `tests-de-run-checks-sans-gitleaks` |
| 22 | Ordre du sondage chez l'adoptant | **solder** | la recette de cadrage d'un projet neuf fait écrire la section lue par le sondage (2026-12-31) | `ordre-du-sondage-chez-l-adoptant` |
| 23 | Retirer `drwil-progress` | **fusionner** | avec le ménage du kit, après le pilote | `retrait-de-drwil-progress` |
| 24 | `drwil serve` dans le README du paquet | **fusionner** | avec l'entretien courant : un paragraphe, avant la 0.12.0 | `drwil-serve-readme-du-paquet` |
| 25 | Forge lue sur l'hôte | **retirer** | cas rare : un dépôt dont le nom contient celui d'une autre forge | `forge-detectee-sur-l-hote` |
| 26 | Accueil relevé par outil | **retirer** | document seulement, sur des outils hors du pilote | `releve-accueil-par-outil` |
| 27 | Tout faire depuis `drwil serve` | **retirer** | un produit à part entière, treize questions ouvertes ; à redemander après le pilote si l'envie reste | `drwil-serve-comme-le-chat` |
| 28 | Feu vert de release et squash | **solder** | le feu vert est enregistré par l'outil depuis la release en un geste (0.11.3) ; la part sur les fusions « squash » sort, sans défaut constaté depuis | `release-feu-vert-et-squash` |
| 29 | Cursor et Copilot lisent les renvois | **retirer** | autres outils : la page de compatibilité dit déjà « non testé » | `suites-kit-portable` |

### Parité des outils

| N° | Sujet | Proposition | Raison | Fiche |
|---|---|---|---|---|
| 30 | Sonder les quatre outils | **retirer** | idem : le pilote se fait avec Claude Code | `parite-des-outils-suites` |
| 31 | Attestation depuis la conversation, cinq outils | **retirer** | idem ; Claude Code est éprouvé depuis le 2026-11-07 | `essais-reels-en-attente` |
| 32 | Paquet joint à une vraie release | **solder** | réussi le 2026-12-30 : paquet de la v0.11.4 joint, puis installé depuis son adresse publique dans un projet neuf | `essais-reels-en-attente` |
| 33 | Hooks de repli sous PowerShell | **retirer** | cas étroit, aucun défaut constaté | `formes-powershell-des-hooks-non-jouees-en-ci` |
| 34 | Gemini sous Windows | **retirer** | cas étroit, outil hors du pilote | `gemini-sous-windows-repli-node` |

### Preuves, contrôles, vitesse

| N° | Sujet | Proposition | Raison | Fiche |
|---|---|---|---|---|
| 35 | Corps de PR conforme au modèle | **retirer** | forme seulement | `corps-de-pr-conforme-au-modele` |
| 36 | `pr-watch` en temps réel | **retirer** | confort ; la forge l'affiche déjà | `pr-watch-en-temps-reel` |
| 37 | CI rapide éprouvée en réel | **solder** | vue sur GitHub les 30 et 31 décembre : PR de documentation en 3 min, contrôles de la branche principale en 10 s ; la part GitLab sort | `essais-reels-en-attente` |
| 38 | Fusion ordonnée d'une PR en retard | **fusionner** | avec le pilote : à observer en vrai, sans essai à part | `essais-reels-en-attente` |
| 39 | Lancement dans un dossier à part, vrai terminal | **retirer** | aucun défaut constaté | `essais-reels-en-attente` |
| 40 | Await de premier niveau | **retirer** | règle interne au code de drwil, aucun défaut constaté | `await-premier-niveau-suites` |
| 41 | Identité forte pour l'attestation | **fusionner** | avec « garanties, la suite » : l'approbation d'une PR par un membre est la cible pour une équipe | `garanties-la-suite` |
| 42 | Sondages sous Copilot CLI | **retirer** | cause corrigée le 2026-11-19 ; essai laissé à l'usage | `sondage-worktree-copilot-cli` |
| 43 | Nonce de Copilot CLI | **retirer** | nettoyage interne, outil hors du pilote | `retrait-nonce-copilot` |
| 44 | Gains du dépôt absents du livrable | **garder** | l'audit des dépendances et l'analyse statique peuvent servir un vrai projet. Après le pilote | `qua-018-gain-non-reporte` |
| 45 | Contrôle sauté dit « non exécuté » | **fusionner** | avec « garanties, la suite » : touche la vérité du verdict | `garanties-la-suite` |
| 46 | Tests de mutation | **retirer** | rien ne montre que les tests actuels laissent passer | `garanties-la-suite` |
| 47 | Suivi de la CI et du contexte | **fusionner** | avec le chantier 5, qui a mesuré les deux | `suivi-ci-et-contexte` |
| 48 | GitLab : CI d'une MR | **retirer** | GitLab n'est plus dans la base | `essais-reels-en-attente` |
| 49 | Quitter la clôture sans CI verte | **fusionner** | avec « garanties, la suite » ; la forge refuse déjà la fusion | `cloture-et-attestations` |
| 50 | Contrats à aligner après la CI | **fusionner** | avec « garanties, la suite » | `garanties-la-suite` |
| 51 | Couverture des hooks intermittente | **retirer** | vue deux fois, jamais reproduite ; à rouvrir si elle revient | `couverture-paquet-100` |
| 52 | Couverture des hooks en root | **retirer** | ne touche que ce dépôt ; la CI joue ce contrôle | `couverture-hooks-sous-root` |
| 53 | Accord après un affaiblissement accepté | **fusionner** | avec la petite fiche « attestations et relecteur » | `accord-apres-affaiblissement-accepte` |
| 54 | Attestation de version 2 | **garder** | une preuve ancienne tient à tort sur un contrat (QUA-069) ; aucun projet neuf n'est touché | `attestation-v2-sans-couverture` |
| 55 | Un contrôle ne lit que ses fichiers déclarés | **garder** | une reprise à tort donnerait un faux vert ; le chantier 5 s'appuie davantage dessus | `reprise-par-controle-limites` |
| 56 | Tests qui laissent des fichiers | **retirer** | propreté interne ; le dossier de la passe est déjà effacé | `tests-qui-laissent-des-fichiers-temporaires` |
| 57 | Couverture à 100 % du paquet | **retirer** | seuils déjà élevés, et tout hook modifié est couvert à 100 % | `couverture-paquet-100` |
| 58 | Contrôle lent selon le chemin critique | **retirer** | remplacé par le chantier 5 | `controle-lent-chemin-critique` |

### Protection, garanties, contournements

| N° | Sujet | Proposition | Raison | Fiche |
|---|---|---|---|---|
| 59 | Premier commit du kit refusé | **garder** | **gêne le pilote** : reproduit le 2026-12-31 dans un dépôt vide déjà créé avec `git init` ; l'installation n'y commite pas, puis le commit est refusé | `premier-commit-du-kit-sous-barriere-bloquante` |
| 60 | Contrôle du kit qui masque « aucun contrôle » | **garder** | **gêne le pilote** : un projet neuf sans contrôle à lui n'est plus averti, vu dans le même essai | `controle-du-kit-masque-l-alerte-sans-controle` |
| 61 | Garanties, la suite | **garder** | reçoit quatre sujets sur la vérité des verdicts. Après le pilote | `garanties-la-suite` |
| 62 | Contournements restants | **garder** | sécurité ; une part est traitée par la petite fiche | `contournements-restants` |
| 63 | drwil_com : barrière de fusion vérifiée | **fusionner** | avec la protection de la forge dans le livrable, même fiche | `forge-dans-le-livrable` |

### Adoption, installation, documentation

| N° | Sujet | Proposition | Raison | Fiche |
|---|---|---|---|---|
| 64 | Montée de version avec pnpm et yarn | **garder** | décidé le 2026-12-27 (npm d'abord, eux ensuite) ; un refus clair existe déjà | `montee-de-version-pnpm-yarn` |
| 65 | Moins de demandes d'autorisation | **fusionner** | avec le chantier 5 : la demande avant chaque envoi | `installation-fluide` |
| 66 | Modifier un contrat par commande | **retirer** | se fait à la main, rarement | `modifier-ou-retirer-un-contrat` |
| 67 | Installation sur un projet existant | **garder** | premier contact d'une équipe avec drwil. Après le pilote | `adoption-et-init` |
| 68 | Suites de la séance de cadrage | **garder** | le pilote passera par là ; à traiter si elles gênent | `suites-de-la-seance-de-cadrage` |
| 69 | Documentation qui reste juste | **retirer** | les renvois morts sont déjà refusés ; le reste n'a pas de défaut précis | `coherence-de-la-doc` |
| 70 | Écart déclaré trop large | **retirer** | règle interne au dépôt drwil | `miroirs-ecart-declare-trop-large` |
| 71 | Détection de technologies élargie | **fusionner** | avec l'installation sur un projet existant : dire quand rien n'est reconnu | `detection-de-stack-elargie` |
| 72 | Alléger les fichiers de l'adoptant | **retirer** | outil de plus, sans demande depuis octobre | `alleger-les-fichiers-de-l-adoptant` |

### Release

| N° | Sujet | Proposition | Raison | Fiche |
|---|---|---|---|---|
| 73 | README des recettes | **fusionner** | avec l'entretien courant : un paragraphe à corriger | `recettes-readme-note-sans-verdict` |
| 74 | Copies du module de release | **solder** | le module a rejoint la base du gabarit : ses copies sont couvertes | `copies-create-release-dans-scope-mirrors` |
| 75 | Nom de test devenu faux | **retirer** | sans effet, un commentaire l'explique | `nom-de-test-fige-release` |
| 76 | Candidate et promotion sur GitLab | **retirer** | GitLab n'est plus dans la base | `candidate-et-promotion-sur-gitlab` |
| 77 | OS exigés sur GitLab | **retirer** | GitLab n'est plus dans la base | `os-exiges-sur-gitlab` |

### Clôture, file et chantiers en parallèle

| N° | Sujet | Proposition | Raison | Fiche |
|---|---|---|---|---|
| 78 | Lancer depuis un cadrage local | **retirer** | une séance unique de cadrage ne demande qu'une PR pour toute la suite | `lancer-depuis-un-cadrage-local` |
| 79 | Actions d'artefacts et Node.js 20 | **garder** | GitHub les retirera un jour : la CI livrée s'arrêterait. Après le pilote | `ci-github-actions-artefacts-node-20` |
| 80 | Audit de cohérence des garanties | **retirer** | rapport seul ; le pilote dira mieux ce qui manque | `audit-coherence-des-garanties-existantes` |
| 81 | Clôture et réouverture, défauts | **garder** | fausses alertes et refus peu clairs pendant un chantier ; reçoit la ligne suivante | `cloture-et-attestations` |
| 82 | Lancement intercalé qui efface la file | **fusionner** | avec la ligne précédente, même fiche | `cloture-et-attestations` |
| 83 | Se repositionner après une clôture | **retirer** | confort ; les branches fusionnées sont déjà supprimées au lancement suivant | `nettoyage-des-worktrees` |
| 84 | Conflits d'index et de journal | **fusionner** | avec « un fichier d'index par fiche » | `cloture-et-attestations` |
| 85 | Sondage parallèle dans Copilot CLI | **retirer** | outil hors du pilote | `sondage-worktree-copilot-cli` |
| 86 | Lots menés par des sous-agents neufs | **solder** | éprouvé sur trois chantiers à lots, consommation dans `.drwil/usage.jsonl` | `essais-reels-en-attente` |
| 87 | Commentaire de `merge_cancelled` | **fusionner** | avec l'entretien courant : une phrase | `commentaire-merge-cancelled-a-jour` |
| 88 | Trailer sur un message vide | **retirer** | cas rare, sans perte | `trailer-sur-message-vide` |
| 89 | Abandonner un détour | **garder** | l'état reste coincé quand un détour échoue ; la part GitLab sort | `support-gitlab-et-abandon-de-detour` |

### Fluidité et relecture

| N° | Sujet | Proposition | Raison | Fiche |
|---|---|---|---|---|
| 90 | Full IA sans perte | **garder** | restent les réouvertures évitables et les autorisations ; volets 2 et 3 livrés | `full-ia-sans-perte` |
| 91 | Lancer un thème | **solder** | remplacé par « Toutes les fiches prêtes » (2026-12-31) | `lancer-un-theme` |
| 92 | Fluidité sans perte de rigueur | **fusionner** | avec « Full IA sans perte », même but | `fluidite-sans-perte-de-rigueur` |
| 93 | Vue de relecture | **fusionner** | avec le ménage du kit : la PR de GitHub joue ce rôle pour une équipe | `vue-de-relecture` |
| 94 | Accueil drwil à l'ouverture | **retirer** | l'état du projet s'affiche déjà à l'ouverture | `accueil-drwil-a-l-ouverture` |

### Coût en tokens

| N° | Sujet | Proposition | Raison | Fiche |
|---|---|---|---|---|
| 95 | Tokens des autres outils | **retirer** | outils hors du pilote | `consommation-autres-outils` |

### Catalogue et profils (casse une compatibilité : avant la publication npm)

| N° | Sujet | Proposition | Raison | Fiche |
|---|---|---|---|---|
| 96 | Catalogue : format | **retirer** | décidé le 2026-12-30 : un projet neuf reçoit onze règles, rien ne le réclame | catalogue-cycle-de-vie |
| 97 | Catalogue : profils par risque | **retirer** | idem ; à rouvrir si le pilote trouve les règles trop lourdes | catalogue-cycle-de-vie |
| 98 | Catalogue : adoption ciblée | **retirer** | idem ; l'ajout d'une règle par commande existe déjà | catalogue-cycle-de-vie |

### Autres outils

| N° | Sujet | Proposition | Raison | Fiche |
|---|---|---|---|---|
| 99 | Attente des commandes longues, suites | **retirer** | aucun défaut sur les trois derniers chantiers | `attente-commandes-longues-suites` |
| 100 | Voies de sortie quand l'agent est bloqué | **fusionner** | avec « Full IA sans perte » ; l'arrêt au troisième échec est livré | `voies-de-sortie-quand-bloque` |
| 101 | Tests à dépendances déclarées | **retirer** | gain réel seulement pour drwil lui-même, travail long | `tests-a-dependances-declarees` |
| 102 | Codex | **retirer** | dit « non testé » ; à rouvrir si quelqu'un l'utilise | `compatibilite-des-outils` |
| 103 | Cursor | **retirer** | idem | `compatibilite-des-outils` |
| 104 | Les autres outils au niveau de Claude Code | **retirer** | idem | `compatibilite-des-outils` |

### Banc et fabrique (après le catalogue, décision du 2026-10-26)

| N° | Sujet | Proposition | Raison | Fiche |
|---|---|---|---|---|
| 105 | Banc : `verify` jamais vert | **retirer** | le pilote remplace le banc | `banc-verify-jamais-pass` |
| 106 | Campagne du mini-banc | **retirer** | le pilote remplace le banc ; le protocole reste dans la documentation | `campagne-mini-banc` |
| 107 | Fabrique autonome | **retirer** | la suite actuelle et le pilote en tiennent lieu | `fabrique-autonome` |
| 108 | Banc complet | **retirer** | le pilote remplace le banc | `bench-avec-sans-drwil` |

### Produit, quand tout est opérationnel

| N° | Sujet | Proposition | Raison | Fiche |
|---|---|---|---|---|
| 109 | Nouveau produit, en pause | **garder** | décision du 2026-12-30 ; porte aussi le ménage du kit après le pilote | `menage-du-kit` |
| 110 | Du cadrage à l'application : le pilote | **garder** | le but de la 0.12.0 | `du-cadrage-a-l-appli` |
| 111 | Doublons de tests vérifiés par une machine | **garder** | décidé : après le pilote | `controle-des-doublons-e2e` |
| 112 | Publication npm | **garder** | après le pilote ; reçoit les deux lignes suivantes | `packager-kit-ia-first` |
| 113 | Protection de la forge dans le livrable | **garder** | une équipe en a besoin dès qu'elle fusionne. Après le pilote | `forge-dans-le-livrable` |
| 114 | Validation commerciale | **fusionner** | avec la publication npm : publier ou vendre se décide ensemble | `validation-commerciale` |
| 115 | Community Ready | **fusionner** | avec la publication npm | `community-ready` |

### À faire au moment d'appliquer (lot 3 du chantier 5)

- **Le lancement groupé.** « Toutes les fiches prêtes » prendrait aujourd'hui aussi d'anciennes fiches : `state.mjs briefs --json` en compte 17 prêtes sur 21. Après
  le ménage, celles qu'on garde pour après le pilote (n° 5, 12, 13 et 18) ne sont plus dites prêtes.
- **Fichiers partagés.** `essais-reels-en-attente` porte sept sujets, tous soldés, retirés ou fusionnés : il est supprimé une fois le n° 38 recopié
  dans la fiche du pilote. `garanties-la-suite` et `cloture-et-attestations` portent plusieurs sujets : retirer la
  partie, pas le fichier, quand un sujet y reste.
- **Renvois.** Le registre des contrats, un test et plusieurs intentions citent des fichiers à supprimer : `check-docs` les nomme, à
  corriger dans le même commit.
- **Intentions déjà faites, hors de l'index** : `attestations-qui-tombent-pour-leur-objet`, `couverture-un-seul-run`,
  `retours-du-demandeur-0-11-2` et `scope-des-fiches-suit-les-fichiers-decoupes`, à supprimer après une dernière lecture. Celles dont la
  fiche sort partent avec elle : `cadrer-en-parallele-du-chantier`, `drwil-serve-comme-le-chat`, `ordre-du-sondage-chez-l-adoptant`,
  `priorisateur-urgence-et-valeur`, `tests-de-run-checks-sans-gitleaks`, `commit-msg-non-executable`, `pre-push-commit-pousse`.
  `cadrer-pendant-un-chantier` reste avec le n° 12.
- **Texte de l'index.** Les plans et ordres anciens occupent la plus grande part de ses 812 lignes : ils sortent aussi, git les garde.
- `docs/intentions/notes.md` (38 notes d'une ligne) n'est pas compté ici et ne bouge pas.

## Questions à trancher

Aucune : un sujet retiré peut toujours être redemandé.
