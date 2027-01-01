# Intention : full IA sans perte de qualité, en retirant d'abord les arrêts mesurés

**Statut** : proposée le 2026-12-08 par le demandeur. Promue de la note du 2026-12-07 (`docs/intentions/notes.md`),
avec ce qu'elle laissait de côté : le comptage des arrêts réels du journal. Le demandeur veut d'abord vérifier que les
points de friction sont levés. Tranché le 2026-12-30 ; volets 2 et 3 livrés (`docs/projects/journal.md`, entrées « l'agent continue
seul quand rien n'est affaibli » et « les attestations se donnent en lot avant la release »).

**Revu le 2026-12-31** : le volet 2 (`QUA-364` à `QUA-368`) et le volet 3 (`QUA-369` à `QUA-374`) sont livrés ; restent vivants le volet 1
et le volet 4. Le besoin et l'existant ci-dessous décrivent l'état d'avant.

**Projet** : DRWIL — **Niveau de risque** : HIGH (touche à ce que l'humain garde : accords, attestations, transitions).

## Besoin

Enchaîner des chantiers sans humain, sans rien perdre en rigueur. Principe de la note : l'agent fait seul tout ce
qu'un autre que lui peut vérifier, et l'humain ne garde que ce qui affaiblit un garde-fou ou sort du dépôt. Pour
juger chaque volet, on regarde combien d'arrêts réels il retire, comptés dans le journal, et non l'idée qu'on s'en fait.

## Existant

### Arrêts relevés dans le journal (2026-12-08)

Relevé sur les 65 chantiers clos depuis le 2026-11-01, par mots-clés, hors 10 détours : ce sont des ordres de
grandeur. Les réouvertures ont été vérifiées à la main.

| Arrêt | Chantiers | Geste humain |
|---|---|---|
| Réouverture après clôture, sur CI rouge | 16 | non, mais une CI, un `reopen` et une clôture de plus |
| Élargissement du bloc scope | 24 | en partie (commit de cadrage, réponse au sondage des limites) |
| Attestation humaine | 18 | oui |
| Lot [humain] ou essai réel | 16 | oui |
| Puces « Contrats modifiés » validées par le demandeur | 14 | oui |
| Détours | 10 | oui quand le détour change les règles (QUA-117) |
| Sondage des limites hors cadre | 7 | oui (QUA-253) |
| Décision du demandeur en cours de chantier | 7 | oui |

Les causes des 16 réouvertures : 6 sur la couverture des hooks à 100 % des branches (QUA-004), 5 sur des alertes
CodeQL, 2 sur Windows, macOS ou `CI=true`, 1 sur un test instable et 2 sur d'autres causes. Chacune vient d'un
contrôle que la CI joue mais que la passe locale laisse de côté. Le hook de commit le dit lui-même : « confié à la CI,
non exécuté ici : … seuil de couverture … code modifié couvert à 100 % ». Le journal ne dit pas toujours si un
élargissement ou un détour a vraiment attendu l'humain, ou s'il avait été décidé au cadrage.

### Ce qui existe déjà

- Transitions par l'agent : réglage `transitions: agent` (ce dépôt est réglé sur `human`). File de chantiers décidée
  d'un seul sondage (QUA-037), séquentielle ou parallèle (QUA-147).
- Une modification de contrat non déclarée est refusée. Sa déclaration dans « Contrats modifiés » est validée par
  le demandeur.
- La barrière d'un détour ou d'une réouverture refuse déjà un « test de contrat retiré ou affaibli (moins d'assert) ».
  Elle ne regarde pas encore les seuils, et aucun second agent ne relit.
- Attestation proposée par sondage dans le chat (QUA-267). Pratique du « test en dur plutôt qu'attestation ».
  25 contrats ont encore une preuve « Manuel ».
- Livrées le 2026-12-27 : la catégorie des limites (`QUA-358`) et la relecture avant la clôture (`QUA-361`). Le feu vert de
  publication est enregistré par l'outil depuis la release en un geste (0.11.3).

### Autorisations : ce qui reste (repris de l'index le 2027-01-01)

L'envoi d'une branche `workstream/` ou `cadrage/` ne demande plus d'autorisation (`QUA-204`, 2027-01-01). `git merge`, `git rebase` et
tout autre envoi la demandent toujours, par choix du demandeur (2026-12-31).

### Solliciter l'humain moins souvent et au bon moment (repris de l'index le 2027-01-01)

Constat du 2026-10-09 : la rigueur tient à quelques décisions humaines bien placées, pas au nombre de gestes. Contraintes gardées :
aucune transition qui ouvre des droits ne devient décidable par l'agent seul ; un accélérateur propre à un outil n'est jamais la seule
voie ; `transitions` et `scopeGate` restent les points de réglage, sans mode caché. Le lancement en un geste, la décision lue par un
hook, le rappel d'état, une PR par chantier et les attestations en lot sont livrés. Restent :

- afficher qui décide chaque transition, agent ou humain ;
- afficher l'activité (SCOPING, BUILD, VERIFY, CLOSING) en continu dans le terminal : réglage `statusLine` de Claude Code et un script
  qui lit l'état, réutilisable dans l'invite du shell ; équivalent Copilot CLI non vérifié (note du 2026-10-21) ;
- des chantiers plus petits, une fiche par lot vérifiable seul, dit dans la recette de cadrage (note du 2026-10-21).

### Voies de sortie quand l'agent se croit bloqué (repris de l'index le 2027-01-01)

Besoin (2026-11-23) : au moment d'un refus, l'agent reçoit d'un coup toutes les voies licites, avec la condition de chacune, et jamais
un contournement (`QUA-019`). L'arrêt au troisième échec est livré (`QUA-378`). Relevé le 2026-11-23 : `verify --agent` ne donne qu'une
consigne (attester) sans dire les autres issues, et chaque barrière refuse avec son seul message. Trois cas, dont un seul vrai blocage :

1. CI rouge attribuée à un signalement voisin, alors que le journal montrait des tests instables. Voie manquante : lire le journal
   d'abord, puis rejouer.
2. Commit de clôture refusé (vrai blocage, cause restée une hypothèse) : un test vu hors de toute fiche, la suppression de la fiche
   n'étant qu'indexée, alors que `close.mjs --check` n'annonçait rien. Voie manquante : le détour et le geste humain qui l'autorise.
3. « Aucun geste ne marche depuis CLOSING », à tort : `reopen` demandait un arbre propre. Voie manquante : chaque refus dit sa
   condition exacte et ce qui la lève.

## Volets, dans l'ordre du gain mesuré

1. **Aucune réouverture évitable** : la couverture des hooks, le code modifié couvert à 100 % et CodeQL sont joués
   avant l'envoi (dans la passe de clôture ou dans un pré-envoi), et les écarts entre la CI et le poste sont relevés.
   C'est le premier arrêt en nombre, et il ne demande aucune décision humaine.
2. **Un contrôle « rien n'est affaibli »** : aucun test retiré, pas moins d'assertions, seuils inchangés, et un second
   agent qui relit. Il vaudrait accord pour les puces « Contrats modifiés », pour les détours et pour les
   élargissements liés au problème (à rapprocher de la catégorie des limites, `QUA-358`).
3. **Trier les 25 contrats « Manuel »** : ceux dont la preuve est mécanique deviennent des tests ; ceux qui jugent la
   lisibilité ou un essai réel ne bloquent plus la clôture et se traitent en lot plus tard.
4. **Le reste** : voies de sortie quand l'agent se croit bloqué ; qui décide chaque transition, affiché.

## Questions à trancher

- [décision] Volet 1, après le pilote (il coûte du temps, aucun geste humain) : jouer couverture et CodeQL dans la passe de clôture (plus lente, sur le poste), ou attendre la
  CI d'une PR brouillon avant la clôture (rien sur le poste, mais une attente) ?
- [décision] Réglage `transitions: agent` pour ce dépôt, une fois les volets 1 et 2 livrés ?
- [décision] Voies de sortie : un bloc « voies possibles » à la fin de chaque refus, ou un outil que l'agent lance quand il se croit
  bloqué ?
- [IA] Par type de blocage, quelles voies, lesquelles à l'agent et lesquelles à l'humain (corriger, relier un critère, noter une
  intention, ouvrir un détour, poser un sondage) ; et comment garantir que la liste ne propose jamais un contournement ?
