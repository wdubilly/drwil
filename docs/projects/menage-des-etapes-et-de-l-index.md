# Projet : retirer les étapes en double et les sujets que personne ne réclame

**Statut** : à affiner, noté le 2026-12-30.
**Risque** : HIGH
**Maturité** : à affiner
**Intention** : `docs/intentions/menage-du-kit.md` (pistes 4 à 6)

## 1. Besoin

Un chantier de ce dépôt coûte trop cher : environ la moitié des tokens de la 0.11.4 est allée à la gouvernance. Les mêmes contrôles
sont rejoués au commit, avant l'envoi, par `verify`, à la clôture et en CI ; l'index garde environ 70 sujets ouverts.

## Critères d'acceptation

- Pour un même commit, un contrôle déjà vert n'est pas rejoué sans raison dite, et la CI reste complète — contrat à créer
- Le temps et les tokens d'un chantier type sont mesurés avant et après — contrat à créer
- L'index ne garde que ce que le demandeur veut encore ; le reste est supprimé, l'historique git le garde [humain] — contrat à créer

## 2. Hors périmètre

- Les fichiers livrés dans un projet : `docs/projects/hooks-livres-regroupes.md`.

## 3. Contraintes

- Un contrôle retiré ou regroupé reste prouvé ailleurs : un contrôle non exécuté n'a pas réussi (`QUA-013`), et rien n'est sauté
  (`QUA-019`).

## 4. Décisions

- 2026-12-30, demandeur : nettoyer ce qui ralentit et vider l'index avant le pilote.

## 5. Points à trancher

- [IA] Relever ce que chaque passage rejoue, sur un vrai chantier : les deux premières fiches de la suite serviront de mesure.
- [décision] Quelles étapes retirer, au vu de cette mesure : pour chacune, ce qu'elle couvrait et par quoi c'est encore couvert.
- [décision] Quels sujets de l'index garder : la liste sera proposée en une fois, avec une recommandation par sujet.

## 7. Reprise

Rien de commencé.
