# Fonctionnalités

Ce que fait drwil, fonctionnalité par fonctionnalité, du point de vue de
la personne qui l'utilise sur son projet. Le détail des commandes est dans
`README.md` ; les invariants, dans `docs/contracts.md`.

## Installation et mise à jour (`drwil init`)

Équipe un dossier vide, un projet existant ou un projet déjà équipé, sans
jamais écraser un fichier du projet. `--dry-run` montre ce qui serait
écrit. Une mise à jour rafraîchit ce que le kit a installé et que le projet
n'a pas modifié ; sur un projet qui a déjà du code, `init` le rattache à une
fiche « code existant » pour que le premier commit passe. L'installation
sur un dossier vide et la mise à jour d'un projet équipé sont commitées par
`init` lui-même, sur leur propre branche ; une nouvelle installation pose la
barrière de périmètre en mode bloquant. Un fichier que la mise à jour
complète (ligne du `.gitignore`, bloc de la fiche de mécanique) garde son
empreinte, au manifeste s'il était intact, à part s'il a été retouché : le
commit de mise à jour passe la barrière. Un fichier du kit
modifié à la main est montré en diff par `init` lui-même, qui ne le remplace
que sur un oui, sans `.bak` (la branche de mise à jour garde l'ancienne
version) ; `AGENTS.md`, les recettes, l'index des intentions et le catalogue
des contrats modifiés ne sont jamais réécrits. Un projet reçoit moins de 30
fichiers dans `.githooks/` : le code du kit tient dans un fichier commun en
clair, et chaque commande dans un fichier de quelques lignes.
`drwil uninstall` ne retire que ce que le kit a installé et garde
l'historique de gouvernance (`.drwil/`).

## Adoption (`/drwil-adopt`)

Sur un dossier vide, mène une séance de cadrage : toutes les questions avant
de coder (utilisateurs, première version, règles métier, comptes et droits,
données personnelles, hébergement, charge, budget), un choix par défaut écrit
pour un point sans réponse, puis une suite ordonnée de fiches prêtes, lancée
en une réponse (« Toutes les fiches prêtes (N) ») ; sur un code existant, construit la carte
d'architecture et propose les contrats du catalogue un par un, chaque choix
restant une décision du demandeur.

## Garanties obligatoires (`drwil guarantees`)

Lancées par `/drwil-adopt` une fois la pile connue : couverture à 100 % par
couche (cliquet au niveau mesuré sur un projet existant en dette de tests,
100 % du code neuf ou modifié), contrôle `e2e` des parcours critiques,
forge protégée avec une CI qui rejoue le hook, README qui présente le
produit. Chaque garantie non tenue écrit une fiche bloquante `[P0]` et
`drwil verify` reste en FAIL tant qu'elle ne l'est pas. `--protect` pose la
protection de la branche principale, avec l'accord de l'humain seulement.

## Vérification (`drwil verify`)

Exécute les contrôles des contrats et rend un verdict de gouvernance, en
texte, en JSON (`--json`) ou pour un agent (`--agent`, seul
`GOVERNANCE: PASS` vaut validation). Un contrôle non exécuté n'est jamais
compté comme passé ; un critère de la fiche active sans preuve fait tomber
le verdict. Le verdict d'un contrôle est repris quand ce qu'il juge n'a pas
changé (`run-checks`, `drwil verify`, le pre-push, et en CI la passe d'une
PR qui le demande, sur les verdicts de la dernière CI de la branche
principale, dans la CI du dépôt comme dans celles livrées, GitHub et GitLab ; le push sur la branche principale saute ses contrôles quand la PR ou
MR fusionnée a prouvé le même arbre, et en garde les verdicts, sinon il
rejoue tout ; `--no-reuse` et `--replay-all` rejouent tout), et la sortie dit repris ou rejoué ;
`verify` peut jouer ses contrôles en parallèle, et chaque contrôle dit sa
durée. `drwil doctor` diagnostique l'installation, `drwil contracts`
valide le registre sans rien exécuter. `drwil verify --failed` ne rejoue
que les contrats en échec (verdict partiel, jamais une preuve de clôture) ;
`drwil doctor` dit le niveau de protection réellement tenu et signale après coup
ce qu'une montée a supprimé ou laissé (fichier du kit disparu, `.bak`, stack vide, CI sans zone du projet) ;
`drwil doctor --fix` réécrit dans `.drwil/ia-first.json` les seules déclarations à forme sûre (contrôle de contrat
groupé, `paths` manquant, paire de couverture fusionnée), le reste restant signalé.
`drwil contracts add` écrit un contrat propre au projet, `drwil contracts
adopt <ID>` reprend un contrat du catalogue. `drwil report` imprime un
rapport de défaut du kit sans donnée du projet. Un contrôle lent se découpe
en tranches parallèles en CI (`shards: N`), et le verdict d'une PR est repris
d'un push à l'autre.
`drwil serve [--host] [--port] [--detach]` sert en direct une vue du projet
courant, en lecture seule, sur `127.0.0.1` par défaut : un jeton est
obligatoire ailleurs, aucune réponse ne porte de donnée nominative, et chaque
projet ou worktree a son unique serveur. Les vues CI, PR et MR marchent à
parité sur GitHub (`gh`) et GitLab (`glab`), le journal d'événements est propre
à chaque projet et vit dans le cache de l'utilisateur, et une vue sans source
reste vide en disant ce qui manque. La page se lit sur un téléphone (360 px de
large), dans la langue du projet ; ses liens de PR et MR passent par une
redirection du serveur, aucune adresse de forge n'étant dans une réponse.
`drwil serve --welcome` (ou `/drwil-serve` dans le chat) le démarre au besoin et
donne le lien ; avec Tailscale et HTTPS actif, la vue est publiée sur le réseau
privé par `tailscale serve`, l'écoute restant sur `127.0.0.1` ; sans lui, le
message dit comment ouvrir l'accès au téléphone. Le démarrage à chaque session,
proposé par `drwil init` et inactif sans réponse de l'humain, donne le lien à
l'humain sans rien faire entrer dans le contexte du modèle.

## Attestation humaine (`drwil attest`)

Un contrat `MANUAL` se valide par l'humain, d'abord par le sondage
d'attestation dans le chat, sinon dans son propre terminal (`drwil attest`) ;
l'attestation est versionnée et tombe quand un fichier qu'elle couvre
change. Un agent ne l'atteste jamais : là où l'outil a un hook, son écriture
du fichier est refusée, ce qui arrête l'erreur et le raccourci, pas un
contournement (QUA-379). La CI d'une version liste les attestations qu'elle
apporte (QUA-382). `drwil attest-poll` prépare le
sondage dans l'outil de l'agent (recette `docs/recipes/attest-a-contract.md`) :
seule la réponse de l'humain, lue par le hook, l'enregistre ; hors Claude Code (Copilot, Gemini,
Codex, Cursor par `drwil cursor-acp`), ce n'est prouvé que par des tests.

## Cycle de chantier

État de gouvernance (cadrage, réalisation, clôture) lu par chaque agent et
rappelé par les hooks ; lancement par un sondage dont l'humain choisit la
réponse (`/drwil-start`), file de chantiers, barrière de périmètre au
commit, détour pour un défaut préalable, clôture en un geste
(`.githooks/close.mjs`) avec preuve versionnée et consommation de tokens
mesurée ; un hook modifié sans être déclaré est signalé avant la clôture,
qui le refuse. Un chantier peut se lancer dans son propre worktree, et une
file de chantiers en parallèle, un worktree par fiche (au plus
`maxParallel` à la fois, fiches dont les périmètres se recoupent
refusées). La fusion automatique est le comportement par défaut, sans sondage :
toute PR, de chantier ou de cadrage (`/drwil-scope`), est programmée par
`.githooks/merge-auto.mjs`, et le retour au cadrage comme la suite de la file
attendent la fusion de la PR.
Une fiche à plusieurs lots se mène lot par lot (`node .githooks/state.mjs
lot`). Un chantier dont la PR révèle un défaut après la clôture se
rouvre d'une commande (`node .githooks/state.mjs reopen`). Sur un autre clone
ou une autre machine, placé sur la branche du chantier, `node .githooks/state.mjs
resume` reconstruit l'état local d'après l'historique Git (BUILD, ou CLOSING
si la clôture est commitée, lot courant compris), sans jamais reprendre une
décision humaine ; la fusion automatique, comportement par défaut, n'a rien à
redonner. Une limite dans le cadre de la fiche se traite sur le champ ;
une limite hors cadre est soumise à l'humain, à la fin de la réalisation, par
un sondage `drwil-limite` (« Traiter maintenant » ou « Noter en intention »),
et la clôture refuse une fiche d'intention née sur la branche sans ce choix ;
ce sondage est lu par le hook sous Claude Code, Copilot CLI, Gemini CLI,
Codex et le client ACP de Cursor.
Une idée se note
à tout moment sans changer d'activité (`/drwil-note`).

## Garde-fous contre le contournement

Sur une PR, la CI rejoue les contrôles avec les hooks de la branche
principale : un hook affaibli ou un contrôle retiré échoue. Avec Claude
Code, la garde shell refuse le saut des hooks (`--no-verify`, écriture de
`core.hooksPath`) ; `drwil guarantees` et `drwil doctor` vérifient la liste
de contournement (`bypass_actors`) des règles de la branche principale.

## Contexte de l'agent

Lecture ciblée du registre et du journal (`node .githooks/glossary.mjs
--contract <ID>`, `--contracts`, `--journal <fiche>`) ; avec Claude Code,
leur lecture entière est refusée. `run-checks` n'affiche que les contrôles
en échec ; un sous-agent `drwil-checks` lance les contrôles longs et ne rend
que le verdict. L'`AGENTS.md` installé est un aiguillage court : il renvoie
vers le détail (contrats, recettes, fichier de la couche touchée) au lieu de
le recopier, pour que l'agent ne relise que ce dont il a besoin.

## Ce qu'apporte la 0.11.2

Tout geste humain se fait aussi depuis le chat par un sondage préparé ; le
cadrage reste permis pendant un chantier ; `drwil init` s'installe et se met à
jour dans un dépôt existant sans commit refusé ni CI perdue ; le verdict d'un
contrôle est repris tant que ses fichiers et sa configuration ne changent pas ;
les contrôles lents sont découpés en tranches dès le départ. La première mise
à jour d'un adoptant rejoue tous ses contrôles une fois.

## Ce qu'apporte la 0.11.4

`npm install -D drwil` puis `npx drwil init` commite tout en un geste ;
relancé avant la fusion, `init` garde les réglages et continue sur la même
branche ; une mise à jour replace les étapes ajoutées par le projet dans les
jobs de CI du kit, et la désinstallation garde un fichier de CI qui porte des
jobs du projet. La fusion automatique se programme et se suit depuis une
session cloud de Claude Code. Avant de clore, l'agent relit son propre travail
et corrige ce qu'il trouve dans le cadre ; avant d'écrire un test de bout en
bout, il cherche celui à compléter ; chaque limite soumise à l'humain
dit son lien avec le problème du chantier. Une mise à jour depuis la 0.11.3 ou
avant laisse une dernière fois `package.json` et son verrou à commiter.

## Outils d'IA pris en charge

Claude Code, Copilot CLI, Gemini CLI et Codex : consignes, hooks et
commandes adaptés à chaque outil ; la matrice de compatibilité dit ce qui
est tenu, outil par outil, avec sa date d'essai.

## Release

- Module de release (`/drwil-release`), installé par défaut à l'installation
  comme à la mise à jour, sans rien publier ; une version du projet n'est
  jamais écrasée, `init` laisse alors tout le module et le dit (QUA-340). Il
  couvre : examen du README, des fonctionnalités et de
  la carte avant le tag, tag et release avec le tarball sur GitHub ou GitLab,
  ou (GitHub seulement) candidate avec sa fiche de recette, verdict humain
  puis promotion, la note de recette arrivant alors par une PR dédiée (en
  publication directe, elle est le corps de la release) ; `release.mode` choisit
  `solo` (publication directe, par défaut) ou `team` (candidate exigée) ;
  `release.requiredOs` (absent par défaut) refuse la release et la promotion
  tant qu'un OS exigé n'a pas sa CI verte sur le commit (QUA-268).
- Release en un geste (`release.mode` à `solo`), sur GitHub et GitLab : une
  seule réponse humaine, donnée sur la version et son contenu, mène de la
  montée de version à la release publiée ; au moindre doute rien n'est publié
  et la cause est dite, et un tag sans release n'est jamais un succès
  (QUA-341, QUA-342, QUA-344, QUA-346, QUA-347). Éprouvé avec des forges
  simulées seulement ; sur GitLab, non essayé en réel (QUA-348). Sur GitLab, `release.requiredOs` fait refuser le geste ;
  la candidate, le verdict et la promotion, propres à GitHub, le disent et
  s'arrêtent avant tout appel `gh`.

## Modules optionnels

- Tableau de bord HTML statique de l'avancement (`/drwil-progress`).
- Suivi de la CI d'une PR (`.githooks/pr-watch.mjs`) : verte, fusionnée ou
  rouge avec le contrôle en échec ; une fusion programmée que la forge retient,
  avec sa cause quand elle se lit et le geste suivant.

## Vérifié en conditions réelles

Confirmé par un essai réel attesté par l'humain (`.drwil/evidence/attestations/`),
à distinguer de ce qui n'est prouvé que par les tests et la CI :

- QUA-092 (sur un dossier vide, la garantie de couverture se prouve en
  vrai) — 2026-10-22.
- Copilot CLI enchaîne deux chantiers d'un seul sondage — 2026-10-20, sur
  la 0.6.8. Les sondages livrés depuis n'y sont pas essayés en réel.
- Aucun essai réel d'un autre outil que Claude Code n'est plus demandé à
  l'humain ; ce que le banc et lui ont essayé, avec sa date, est dans la
  matrice (`docs/ia-first/6-limits-and-tool-compatibility.md`, QUA-063), qui
  dit le reste non essayé en réel.
- La release directe : v0.6.10 publiée par `.githooks/create-release.mjs`
  avec sa note de recette, 2026-10-22.
