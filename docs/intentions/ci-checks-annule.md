# Intention : un run de CI annulé ne compte jamais comme un `checks` réussi

**Statut** : proposée le 2026-12-08 par le demandeur (sondage des limites, chantier `ci-concurrency-gardee`).
Reportée en 0.11.4 le 2026-12-10 par le demandeur : risque étroit, la 0.11.3 se publie sans elle.

## Besoin

Une PR dont les contrôles n'ont pas abouti doit rester non fusionnable (QUA-339). Un cas n'est pas prouvé : un run
annulé alors que le job `checks`, lancé par `if: always()` sans tranches (`count` à 0), n'a pas encore commencé. Ses pas
seraient sautés, et on ne sait pas si le job sort en « cancelled » ou en « success ». Le risque est étroit, puisqu'un run
annulé porte en général sur un commit dépassé, mais il faut le trancher.

## Existant

Relevé le 2026-12-08, par lecture seulement :

- Le gabarit `packages/drwil/templates/common/ci/github/.github/workflows/ia-first.yml` refuse, au premier pas du job
  `checks`, un `plan` ou des tranches annulés.
- Le cas sans tranches n'est couvert ni par un test ni par l'essai réel de QUA-339.

## Questions à trancher

- [IA] Reproduire sur un dépôt GitHub d'essai : annuler un run avant le démarrage de `checks` et lire sa conclusion.
- [décision] Si le job peut sortir en « success », comment le garder : condition `!cancelled()`, pas de garde explicite
  ou autre. Toucher ce gabarit demande une nouvelle attestation de QUA-339.
