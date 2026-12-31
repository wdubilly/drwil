# Intention : le relecteur peut encore donner son accord quand le demandeur a déjà accepté un affaiblissement sur la branche

**Statut** : proposée le 2026-12-31 — limite périphérique du chantier « attestations avant release », notée sans question. À traiter avant
la 0.12.0 si possible : elle fait revenir l'humain inutilement.

## Besoin

Dès qu'un affaiblissement est nommé sur une branche, le relecteur ne peut plus donner d'accord, même si le demandeur a accepté cet
affaiblissement-là. Tous les autres changements de règles de la branche reviennent alors à l'humain, alors que rien d'autre n'est affaibli.

## Existant

Relevé le 2026-12-31 :

- `node .githooks/weakening-accord.mjs record` refuse tout verdict tant que `node .githooks/weakening.mjs` nomme un affaiblissement entre la
  branche principale et le diff ; il ne lit pas les puces « validé par le demandeur » de la fiche (QUA-365, accord sans l'humain).
- Constaté dans le chantier « attestations avant release » : le demandeur avait validé l'étape de CI et le réglage
  `release.attestationsInCi` ; ce réglage a empêché d'enregistrer un accord, et huit autres puces, sur sept fichiers et un contrat, lui ont
  été soumises.
- L'avis du relecteur n'a servi que de lecture : il ne vaut pas un accord.

## Questions à trancher

- [décision] Écarter du jugement un affaiblissement que la fiche déclare « validé par le demandeur », ou exiger une trace de sa réponse lue
  par un hook, puisque l'agent écrit la fiche ?
- [décision] L'accord vaut-il alors pour tout le diff, ou seulement pour ce qui n'est pas affaibli ?
