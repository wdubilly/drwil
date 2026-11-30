# Intention : lancer un chantier depuis un cadrage resté en local

**Statut** : proposée le 2026-11-29 par le demandeur.

## Besoin

Sur le même poste, cadrer une fiche, la commiter en local et la lancer sans PR de cadrage préalable ni mise à jour de
la branche principale à la main. La fiche et le code partent dans une seule PR. Gain attendu : le cycle de CI et
l'attente de fusion de la PR de cadrage, sensibles sur un runner qui joue un job à la fois. Gain non mesuré ; la durée
de la CI du chantier ne change pas.

Parcours visé : la branche du chantier part de la branche principale distante, puis reprend uniquement les commits de
cadrage. Contreparties : tant que la PR du chantier n'est pas fusionnée, la fiche n'est pas sur la branche principale ;
jamais poussée, aucun autre poste ne peut la reprendre.

## Existant

Lu dans `.githooks/state-transitions.mjs`, `.githooks/briefs.mjs` et `.githooks/worktree.mjs` le 2026-11-29, non essayé :

- la liste des fiches à lancer se lit dans le dernier commit de la branche courante (`HEAD`) : une fiche commitée sans
  être poussée y figure ;
- la branche du chantier part de la branche principale distante quand `origin` répond et que la principale locale n'a
  pas de commit propre : une principale locale en retard ne bloque pas, en principe ;
- depuis une autre branche non fusionnée (par exemple `cadrage/…`), le lancement est refusé ;
- depuis la branche `workstream/<nom-de-la-fiche>`, la branche courante est gardée telle quelle, sans exiger de fusion
  ni la mettre à jour : contournement possible, à essayer sur un dépôt jetable avant de le conseiller.

Voisine, sans la remplacer : `docs/projects/cadrer-en-parallele-du-chantier.md` (cadrer dans un worktree avec sa propre
PR, pour fusionner le cadrage sans attendre le chantier).

Contraintes déjà vues : au moindre doute (conflit, commit qui contient autre chose que du cadrage), refuser sans rien
perdre ; si la branche principale distante n'a pas pu être actualisée, le dire ; la fiche lancée est exactement celle
montrée à l'humain au sondage de lancement.

## Questions à trancher

- [décision] Une branche de cadrage qui porte plusieurs fiches : tout reprendre, ou les seuls commits de la fiche lancée ?
- [décision] La branche de cadrage après le lancement : gardée, ou supprimée une fois la PR du chantier fusionnée ?
- [décision] Une PR de cadrage déjà ouverte, avec ou sans fusion programmée : refuser, ou la fermer, sans jamais laisser
  deux chemins de fusion ?
- [décision] Priorité et version.
