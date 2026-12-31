# Intention : `drwil doctor` annonce toute attestation que `--fix` ferait tomber

**Statut** : notée le 2026-12-31, limite périphérique du chantier `doctor-groupement-sans-perte`, sans question posée.

## Besoin

Sans `--fix`, `drwil doctor` nomme les attestations que grouper un contrôle ferait tomber (`QUA-318`). Ses autres
réécritures en font tomber aussi : les `paths` posés sur un contrôle, la commande du contrôle `e2e` découpé. Celles-là ne
sont nommées qu'après `--fix`, une fois tombées.

## Existant

- `packages/drwil/src/doctor-attestations.ts` : `riskPoints` ne simule que le groupement ; `fallenPoints` compare l'état
  avant et après toutes les réécritures.
- `packages/drwil/src/doctor-fix.ts` (`fixChecks`) et `packages/drwil/src/doctor-shards.ts` (`shardsProposal`) donnent les
  réécritures à simuler.

## Questions à trancher

- [décision] Annoncer aussi ces attestations sans `--fix`, ou s'en tenir au compte rendu après réécriture ?
