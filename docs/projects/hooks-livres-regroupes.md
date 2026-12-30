# Projet : quelques fichiers livrés dans `.githooks/`, au lieu de 132

**Statut** : à affiner, noté le 2026-12-30.
**Risque** : HIGH
**Maturité** : à affiner
**Intention** : `docs/intentions/menage-du-kit.md` (pistes 1 et 2)

## 1. Besoin

Un projet neuf reçoit 242 fichiers, dont 132 dans `.githooks/`. Ce sont les morceaux de l'outil, pas des fichiers utiles au
développeur. Le demandeur veut une application propre avant le pilote.

## Critères d'acceptation

- Un projet neuf reçoit moins de 30 fichiers dans `.githooks/`, lisibles, chacun disant ce qu'il contient — contrat à créer
- Chaque commande citée par les consignes, les hooks git, les hooks d'agent et la CI marche comme avant — contrat à créer
- Le code reste découpé dans ce dépôt, et un fichier livré qui ne correspond pas à sa source est refusé — contrat à créer
- Une mise à jour depuis la 0.11.4 retire les anciens fichiers du kit et aucun fichier du projet — contrat à créer

## 2. Hors périmètre

- Déplacer l'outil dans le paquet npm : la CI rejoue les hooks de la branche principale (`QUA-113`) sans rien installer.

## 3. Contraintes

- Ne pas livrer de code illisible : pas de minification.
- Touche presque tous les tests d'installation : à faire seul, après les autres fiches de la suite.

## 4. Décisions

- 2026-12-30, demandeur : les fichiers livrés sont nettoyés avant le pilote ; il a été prévenu que ce chantier est gros et le retarde.

## 5. Points à trancher

- [IA] Essayer deux formes sur une copie : un fichier assemblé par commande, ou un seul fichier et de petits lanceurs ; comparer le
  nombre de fichiers, la taille, la vitesse et la lisibilité d'une erreur.
- [IA] Relever ce qui lit ces fichiers par leur nom : manifeste, empreintes des attestations, copies, contrôles du registre.
- [décision] La forme retenue, au vu de cet essai.

## 7. Reprise

Rien de commencé.
