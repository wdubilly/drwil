# Intention : un test du module de release garde un nom devenu faux

**Statut** : proposée le 2026-11-28 — limite du chantier « publier une release en un seul geste, livré dans le kit » (journal du 2026-11-28), répondue « Noter en intention » au sondage des limites.

## Besoin

Le test du paquet nommé « créer une release : module optionnel (pas copié par défaut), recette/skill livrés en FR et EN, --dry-run sans réseau » vérifie désormais l'inverse de son nom : le module de release est installé par défaut (QUA-340). Un nom de test devrait dire ce qu'il prouve.

## Existant

Relevé le 2026-11-28 : le test est dans `packages/drwil/test/kit-modules.test.mjs`, avec un commentaire qui dit pourquoi le nom est gardé. L'inventaire `packages/drwil/test/decoupe-kit.inventaire.json` fige les noms des tests du kit, et QUA-315 (la découpe des tests du kit ne perd ni ne change aucun test) interdit tout renommage. Décision du demandeur pendant le chantier (2026-11-28) : le nom est gardé ; ni le test ni l'inventaire ne changent.

## Questions à trancher

- [décision] QUA-315 doit-il permettre un renommage déclaré quand le comportement prouvé change, ou le nom reste-t-il figé avec son commentaire ?
