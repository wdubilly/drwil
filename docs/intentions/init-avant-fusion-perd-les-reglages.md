# Intention : relancer `init` avant la fusion de l'installation garde les réglages choisis

**Statut** : cadrée le 2026-12-27 — `docs/projects/installer-et-mettre-a-jour-sans-contournement.md` ; notée le 2026-12-27, limite hors cadre du chantier `relecture-critique-avant-cloture` (sondage `drwil-limite`). Priorité proposée : P2.

## Besoin

Un adoptant installe drwil dans un dépôt qui a déjà des commits, puis relance `init` pour ajouter une CI ou changer une
option, sans avoir encore fusionné la branche d'installation. Il s'attend à retrouver ses choix. Il obtient une seconde
installation, avec les réglages par défaut, sur une branche concurrente de la première.

## Constat (reproduit le 2026-12-27, paquet construit depuis ce dépôt)

Dans un dépôt avec un commit sur `main` : `npx drwil init --lang fr --tools codex`, puis, sur la branche
`workstream/kit-installation` non fusionnée, `npx drwil init` ou `npx drwil init --ci github`.

- La langue passe de `fr` à `en` et les outils de `codex` à `claude,codex,cursor,gemini,copilot`, dans
  `.drwil/ia-first.json` ; les fichiers des cinq outils sont installés (skills de Claude Code, règles de Cursor…).
- Le tout est commité sur `workstream/kit-update`, coupée de `main`, à côté de `workstream/kit-installation`, sous le
  titre « Update the drwil kit: ? → 0.11.3 ». Aucun message ne dit que des réglages sont perdus.
- La branche d'installation reste intacte : rien n'est perdu si l'adoptant le remarque.

## Existant

- `packages/drwil/src/kit-update.ts` : `prepareUpdate` voit le manifeste de la branche courante, donc un projet équipé,
  puis `cutBranch` coupe la branche de mise à jour depuis la branche principale, où le kit n'est pas encore.
- `packages/drwil/src/config.ts` : `resolve` relit les réglages après ce changement de branche ; faute de configuration,
  il prend les valeurs par défaut (les cinq outils, l'anglais).
- L'installation refuse déjà, avant d'écrire, une branche d'installation déjà là (QUA-206) ; ce cas-ci passe par la mise à
  jour (QUA-237), qui ne la regarde pas.
- `README.md` dit de fusionner la branche d'installation avant de relancer `init`.

## Questions à trancher

- [décision] Que doit faire `init` relancé sur une installation non fusionnée : refuser en disant de fusionner d'abord,
  continuer sur la branche d'installation, ou repartir de la branche principale en gardant les réglages ?
- La même question se pose-t-elle pour une branche de mise à jour non fusionnée, que `init` refuse aujourd'hui ?
