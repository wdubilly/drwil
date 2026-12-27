# Intention : full IA sans perte de qualité, en retirant d'abord les arrêts mesurés

**Statut** : proposée le 2026-12-08 par le demandeur. Promue de la note du 2026-12-07 (`docs/intentions/notes.md`),
avec ce qu'elle laissait de côté : le comptage des arrêts réels du journal. Le demandeur veut d'abord vérifier que les
points de friction sont levés.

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
- Fiches prêtes qui vont dans ce sens : `docs/projects/relecture-critique-avant-cloture.md` (P0, consultative),
  `docs/projects/release-feu-vert-et-squash.md` (P3). La catégorie des limites, P0, est livrée le 2026-12-27 (`QUA-358`).
- Intentions voisines : `docs/intentions/voies-de-sortie-quand-bloque.md`, `docs/intentions/fabrique-autonome.md`,
  `docs/intentions/fluidite-sans-perte-de-rigueur.md`.

## Volets, dans l'ordre du gain mesuré

1. **Aucune réouverture évitable** : la couverture des hooks, le code modifié couvert à 100 % et CodeQL sont joués
   avant l'envoi (dans la passe de clôture ou dans un pré-envoi), et les écarts entre la CI et le poste sont relevés.
   C'est le premier arrêt en nombre, et il ne demande aucune décision humaine.
2. **Un contrôle « rien n'est affaibli »** : aucun test retiré, pas moins d'assertions, seuils inchangés, et un second
   agent qui relit. Il vaudrait accord pour les puces « Contrats modifiés », pour les détours et pour les
   élargissements liés au problème (à rapprocher de la catégorie des limites, `QUA-358`).
3. **Trier les 25 contrats « Manuel »** : ceux dont la preuve est mécanique deviennent des tests ; ceux qui jugent la
   lisibilité ou un essai réel ne bloquent plus la clôture et se traitent en lot plus tard.
4. **Le reste** : voies de sortie quand l'agent se croit bloqué ; relecture critique et feu vert de release placés
   en tête de file.

## Questions à trancher

- [décision] Volet 1 : jouer couverture et CodeQL dans la passe de clôture (plus lente, sur le poste), ou attendre la
  CI d'une PR brouillon avant la clôture (rien sur le poste, mais une attente) ?
- [décision] Volet 2 : le contrôle « rien n'est affaibli » plus le second agent suffisent-ils à remplacer votre oui
  pour un contrat modifié, ou seulement pour un détour et un élargissement ?
- [décision] Volet 3 : une attestation devenue non bloquante, à quel moment est-elle due (à la release, chaque
  semaine, avant une version) et que se passe-t-il si elle est refusée après coup ?
- [IA] Avant de cadrer les volets 2 et 3 : compter, chantier par chantier, les arrêts qui ont vraiment attendu
  l'humain (horodatages des transitions, QUA-305), pour départager les arrêts décidés au cadrage de ceux subis.
- [décision] Réglage `transitions: agent` pour ce dépôt, une fois les volets 1 et 2 livrés ?
