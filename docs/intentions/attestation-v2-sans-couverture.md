# Intention : une ancienne attestation, sans fichiers couverts, ne tient plus un contrat qui en déclare

**Statut** : proposée le 2026-12-31 — limite périphérique du chantier « attestations avant release », notée sans question.

## Besoin

Un contrat qui déclare des fichiers couverts doit voir son attestation tomber quand l'un d'eux change (QUA-081). Une attestation donnée
avant l'existence de ces fichiers couverts tient encore, sans les regarder : la release ne redemande alors rien.

## Existant

Relevé le 2026-12-31, revu le 2027-01-01 :

- `packages/drwil/src/fingerprint.ts` (`covers`) juge une attestation de version 2 sur la seule part humaine, sans la couverture, et une
  seule attestation valable suffit, même plus ancienne qu'une autre devenue obsolète.
- Plus aucun contrat de ce dépôt n'est dans ce cas. Le dernier, QUA-069 (deux chantiers enchaînés sous Copilot CLI, attesté le 2026-10-20
  en version 2), est retiré depuis le 2027-01-01 : plus d'essai réel demandé pour les autres outils que Claude Code.
- `QUA-041` (la documentation d'entrée dit vrai) y était aussi ; son jugement demandé a changé le 2026-12-31, il est de nouveau dû.
- Reste possible chez un projet équipé de longue date, dont les attestations datent d'avant la version 3.

## Questions à trancher

- [décision] Une attestation de version 2 cesse-t-elle de valoir dès que le contrat déclare des fichiers couverts ? Chez un projet qui met
  drwil à jour, des attestations tomberaient d'un coup.
