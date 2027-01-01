# Intention : simplifier drwil et ne garder que ce qui sert

**Statut** : proposée le 2026-12-28 par le demandeur. Revu le 2026-12-30 : le ménage se fait
dans drwil, avant le pilote, en deux chantiers : « ménage des étapes et de l'index », clos le 2027-01-01 (au journal), puis
`docs/projects/hooks-livres-regroupes.md` ; le nouveau produit décidé le 2026-12-28 est en pause.

## Besoin

drwil est devenu lourd au regard de son objectif : faire travailler l'IA vite, avec des preuves. Le demandeur veut simplifier et
faire le ménage. Il ne tient pas à la compatibilité avec les projets déjà équipés : on peut casser et réinstaller.

## Existant

Relevé le 2026-12-28 (0.11.4 en préparation) :

- Projet neuf avec Claude Code : 236 fichiers posés, dont 132 dans `.githooks/`. Git n'y lance que 4 hooks ; les 127 scripts à
  côté sont l'outil lui-même, environ 15 000 lignes.
- Répartition approximative, d'après les noms : contrôles 39 fichiers ; état, fiches et périmètre 37 ; clôture et détours 18 ;
  release et recette 18 ; PR et forge 5 ; divers 10. 19 ne contiennent que des textes en deux langues.
- Ce dépôt : 346 contrats, 337 contrôles, 81 intentions, environ 45 000 lignes de tests pour 29 000 de code.
- Le dernier chantier a coûté 16,3 M de tokens pondérés. La 0.11.4, surtout documentaire, a demandé des attestations, deux
  clôtures refusées et plusieurs passes complètes.
- Corrigé le 2026-12-30 : ces 346 contrats sont ceux de drwil lui-même ; un projet neuf en reçoit 11, dont un exemple à remplacer.
- Causes : tout est copié dans le projet, pour marcher sans rien installer et rejouer en CI les hooks de la branche principale
  (`QUA-113`) ; plafond de 200 lignes par fichier ; aucun module au choix ; chaque ajout crée un contrat et un contrôle.

## Pistes

1. Livrer quelques fichiers assemblés au lieu de 127, dans un dossier qui dit ce qu'il contient ; le code reste découpé ici.
2. Ne garder dans le projet que ce qui protège (contrôles, barrière) ; le reste dans le paquet npm.
3. Une base minimale, puis des modules à la demande : GitLab, recette par une équipe, release, tableau de bord, autres outils.
4. Un accord humain par chantier au lieu de plusieurs sondages ; un circuit court pour la documentation et les versions.
5. Regrouper les contrats qui protègent la même chose ; aucun nouveau mécanisme sans défaut constaté, aucun contrat pour un
   simple texte.
6. Supprimer les intentions anciennes que personne ne réclame.

### Cible : une petite équipe sur GitHub (demandeur, 2026-12-28)

- GitHub porte ce qu'il sait faire : la PR dit qui travaille et où en est le chantier ; l'approbation d'un membre vaut accord,
  avec une identité réelle (aujourd'hui le nom git, déclaratif) ; CODEOWNERS désigne qui relit les règles et la sécurité.
- Un fichier par chantier au lieu d'un index et d'un journal communs (`docs/projects/index-par-fiche.md`) ; des identifiants de
  contrat sans numéro commun, que deux branches peuvent créer ensemble.
- Seul sur un projet, personne ne peut approuver sa propre PR : l'accord depuis le chat reste nécessaire dans ce cas.
- GitLab et la recette par une équipe séparée deviennent des modules, pas la base.
- Décidé (demandeur, 2026-12-28) : la relecture par un autre membre n'est exigée que pour les changements à risque (règles,
  sécurité, droits d'accès, données, mise en production) ; les autres PR passent sur les preuves de la CI.

Garde-fou du ménage (demandeur, 2026-12-28) : drwil continue de couvrir toute l'ingénierie logicielle menée par l'IA, du besoin à
l'exploitation. Avant de retirer un mécanisme, dire quelle étape il couvrait et par quoi elle l'est encore ; une étape sans
preuve ne se retire pas en silence. Le contrôle des doublons de tests de bout en bout vient après le pilote.

À garder : la fiche courte avec ses critères, des contrôles que l'agent ne contourne pas, une vérification qui dit vrai, la CI
et la fusion automatique.

## Après le pilote : deux sujets repris de l'index le 2027-01-01

### Retirer `drwil-progress`, `drwil serve` montrant tout ce qu'il montrait

À retirer : le module `optional/dashboard`, le skill `view-progress` (`/drwil-progress`), sa recette et leurs références ; faire
passer `QUA-198` (tendance de la durée de la CI et du cache lu) sur `drwil serve` ; migrer les projets déjà équipés.

Décidé par le demandeur le 2026-11-08 :

- Une table `RETIRED` dans `packages/drwil/src/migration-table.ts` et une boucle à part dans `packages/drwil/src/migration.ts`, qui ne
  déclenche pas `oldFormat`, visible dans `--dry-run` et le commit de mise à jour.
- `.githooks/dashboard.mjs`, `.githooks/dashboard-read.mjs` et `.githooks/dashboard-texts.mjs`, copiés à la main et absents du
  manifeste, sont toujours retirés à la mise à jour, même modifiés ; le message de migration le dit.
- Pas d'exception à `QUA-027` : `docs/recipes/view-progress.md` reste chez un projet déjà équipé, signalée par ce message.

Reste à dire : la page HTML générée, ignorée par Git (proposé : la laisser et la signaler). Le retrait modifie des hooks : puces
« Contrats modifiés » sur le oui du demandeur.

### Une vue de relecture : ce qui demande le jugement de l'humain

Besoin (2026-10-09) : répondre à « qu'est-ce que je dois valider dans cette PR ? » en 5 à 10 points plutôt qu'un diff : décisions
ajoutées aux fiches, élargissements du cadrage, règles changées (hooks, `deny`, réglages, contrats, seuils), preuves attestées ou non
testées, exceptions. Calculée depuis Git et les fichiers versionnés, sans token ni affirmation d'un agent, sans serveur imposé, pour
tout outil. Pour une équipe, la PR de GitHub joue ce rôle ; la relecture par un agent avant la clôture est livrée (`QUA-361`).

## Questions à trancher

- [décision] Quel mécanisme est repris, abandonné ou en option ? Chaque contrat d'ici est passé en revue, avec sa raison ; au vu du pilote : combien de fois il a arrêté l'agent, combien
  de vrais défauts il a trouvés.
- [décision] Que devient ce dépôt public une fois le nouveau produit éprouvé : archivé, ou laissé avec un renvoi ?
- [décision] Sans compatibilité, quel chemin pour `drwil_walk` et marinade-poulet : désinstaller puis réinstaller ?
- [décision] Vue de relecture : page, commentaire sur la PR ou sortie de `drwil` ; par PR ou par chantier ; pour lire seulement, ou pour
  valider point par point ; faut-il aussi une relecture avant fusion choisie au lancement (aucune, agent, humain) ?
- [IA] Comment reconnaître un changement à risque sans dépendre de l'agent : par les fichiers touchés (CODEOWNERS), jamais par sa
  seule déclaration.
