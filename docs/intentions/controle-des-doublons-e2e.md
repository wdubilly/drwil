# Intention : une machine vérifie qu'un nouveau test de bout en bout n'est pas un doublon non dit

**Statut** : cadrée le 2026-12-28, puis reportée après le pilote par le demandeur : à faire seulement s'il montre de vrais doublons.

## Besoin

La recette `docs/recipes/add-an-e2e-test.md` (`QUA-363`) est une consigne, qui peut ne pas être lue. Une machine doit poser la
question au bon moment, puis vérifier qu'elle a reçu une réponse, sans attendre un accord humain.

## Existant

Relevé le 2026-12-28 : aucun contrôle ne lit les tests de bout en bout ; `packages/drwil/src/guarantees-e2e-tools.ts` reconnaît
Playwright, Vitest et Jest par leur fichier de configuration.

## Décidé (demandeur, 2026-12-28)

- Le choix (nouveau ou complété), le test le plus proche et la raison s'écrivent dans un commentaire au-dessus du test.
- Un nouveau test sans ce commentaire est refusé au commit sur un projet neuf ; un test déjà présent n'est jamais concerné. Une
  ressemblance est signalée, jamais bloquante.
- Playwright reconnu seul, tout autre outil par un réglage. Sous Claude Code, les tests proches s'affichent dès l'écriture.

## Questions à trancher

- [décision] Le pilote a-t-il montré de vrais doublons malgré la recette ?
