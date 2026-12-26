# Preuve de clôture — paquet-joint-a-la-release

**Clos le** : 2026-12-26
**Commit vérifié** : `794815d187` — verdict `drwil verify` : PASS
**Critères acceptés** : empreinte `sha256:9e60f12c16239af1`, acceptés par l'humain au lancement le 2026-12-26

critères de ce chantier, et ce qui les prouve aujourd'hui encore (rejoués par `drwil verify` après la clôture) :

| Critère | Contrat | Contrôle | Empreinte des fichiers couverts |
|---|---|---|---|
| Une release vX.Y.Z publiée sans paquet reçoit drwil-X.Y.Z.tgz, construit par la CI sur le commit de son tag | `QUA-350` | `tests-qua-350` | — |
| Une release qui porte déjà ce paquet n'est jamais modifiée : le paquet n'est ni remplacé ni doublé | `QUA-351` | `tests-qua-351` | — |
| Un tag dont la version n'est pas celle de packages/drwil/package.json ne reçoit rien, et le job échoue en disant pourquoi | `QUA-352` | `tests-qua-352` | — |
| Tant que la suite du kit n'est pas verte sur les trois systèmes exigés pour le commit du tag, rien n'est joint : le job attend la CI du tag, puis joint le paquet ou échoue en le disant | `QUA-353` | `tests-qua-353` | — |
| Le job se relance à la main pour un tag donné, pour rattraper une release déjà publiée | `QUA-354` | `tests-qua-354` | — |
| Seul ce job a le droit d'écrire sur les releases ; les autres workflows gardent leurs droits | `QUA-355` | `tests-qua-355` | — |
