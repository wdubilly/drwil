# Intention : la couverture des hooks atteint 100 % aussi quand la machine tourne en root

**Statut** : proposée le 2026-12-30 — limite périphérique du chantier « accord sans affaiblissement », notée sans question.

## Besoin

Sur une machine qui tourne en root (conteneur, session cloud), `npm run test:hooks:coverage` échoue alors que rien n'est cassé : la
couverture des hooks (QUA-004, seuil de couverture de test) n'y atteint pas 100 %. L'agent perd du temps à en chercher la cause et ne peut
pas jouer ce contrôle avant l'envoi. La CI, sous un compte ordinaire, n'est pas touchée.

## Existant

Relevé le 2026-12-30 :

- Deux tests se sautent quand `process.getuid() === 0`, car un dossier protégé reste modifiable par root : « QUA-134 : une racine temporaire
  qu'on ne parvient pas à supprimer… » dans `.githooks/run-checks.test.mjs` et « QUA-133 : sans dossier temporaire utilisable… » dans
  `.githooks/engine.test.mjs`. Ils sont antérieurs au chantier.
- Sans eux, la ligne 154 de `.githooks/run-checks.mjs` et une partie de `.githooks/engine-pass.mjs` ne sont pas couvertes.
- Joués sous un compte ordinaire : 97 tests sur 97, aucun sauté, ces lignes couvertes.

## Questions à trancher

- [décision] Provoquer l'échec de suppression autrement que par les droits (suppression simulée), pour que les deux tests tournent aussi en
  root, ou seulement dire dans la sortie du contrôle que root en est la cause ?
