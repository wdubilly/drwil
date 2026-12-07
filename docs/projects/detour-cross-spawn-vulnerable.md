# Détour : dépendance de développement cross-spawn vulnérable (faille critique, SEC-006) (détour de docs/projects/montee-tranches-refusees.md)

**Statut** : ouvert le 2026-12-07 (détour de docs/projects/montee-tranches-refusees.md, branche detour/cross-spawn-vulnerable).
**Risque** : MEDIUM
**Maturité** : en cours

<!-- scope
files:
  - package-lock.json
-->

## 1. Besoin

`npm audit` signale `cross-spawn` 7.0.6, dépendance de développement (c8 → foreground-child), avec trois avis dont un
critique (GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f, injections de commande sous Windows). Le contrôle
`audit-dependances` (SEC-006) échoue donc, hors du cadrage de docs/projects/montee-tranches-refusees.md.

Cause : le verrou fige 7.0.6, publiée avant les correctifs ; la plage `^7.0.6` de foreground-child admet déjà la version
corrigée. Correctif : le seul verrou, `cross-spawn` porté à une version 7.x d'au moins 7.1.1.

## Critères d'acceptation

- L'audit des dépendances ne signale plus de faille high ou critical, vu échouer avant la correction — `SEC-006`

## 4. Décisions

- 2026-12-07 : pas de test ajouté ; la garde de non-régression est le contrôle `audit-dependances`, vu échouer avant.
- 2026-12-07 : écarté, `npm audit fix --force` (changement majeur de c8) ; les failles moderate restantes ne bloquent pas.
- Un détour s'ouvre sans demander : le contrôle est à la fusion de sa PR. Contrats concernés : QUA-017 (pas de travail direct sur la branche principale), QUA-019 (pas de contournement).

## 7. Reprise

- PR intitulée « Détour de docs/projects/montee-tranches-refusees.md : dépendance de développement cross-spawn vulnérable (faille critique, SEC-006) » ; avant le push, entrée de journal citant la branche detour/cross-spawn-vulnerable et suppression de cette fiche ; PR fusionnée : `node .githooks/detour.mjs resume`.
