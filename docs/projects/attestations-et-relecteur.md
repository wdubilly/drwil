# Projet : attestations gardées, relecteur utile après un accord humain, tests de bout en bout revus, fusion retenue expliquée

**Statut** : cadré le 2026-12-31 — contenu tranché par le demandeur le même jour ; lots 1 à 4 réalisés, reste à vérifier et clore.
**Risque** : HIGH
**Maturité** : prêt
**Intention** : `docs/intentions/accord-apres-affaiblissement-accepte.md`

<!-- scope
files:
  - packages/drwil/templates/common/tools/claude/.claude/hooks/attestation-guard.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/attestation-shell.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/bash-guard.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/scope-reminder.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/accept-poll.mjs
  - packages/drwil/templates/common/tools/claude/.claude/settings.json
  - packages/drwil/templates/common/tools/claude/.claude/agents/drwil-reviewer.md
  - packages/drwil/templates/common/tools/gemini/.gemini/settings.json
  - .gemini/settings.json
  - packages/drwil/templates/common/tools/codex/.codex/hooks.json
  - packages/drwil/test/claude-hooks.test.mjs
  - packages/drwil/test/kit-consignes.test.mjs
  - packages/drwil/templates/common/base/.githooks/release-attestations.mjs
  - packages/drwil/templates/common/base/.githooks/release-attestations-list.mjs
  - packages/drwil/templates/common/base/.githooks/release-attestations-texts.mjs
  - .githooks/release-attestations.test.mjs
  - .github/workflows/ia-first.yml
  - packages/drwil/templates/common/ci/github/.github/workflows/ia-first.yml
  - packages/drwil/templates/common/ci/gitlab/.gitlab-ci.yml
  - packages/drwil/templates/common/base/.githooks/weakening-accord.mjs
  - packages/drwil/templates/common/base/.githooks/weakening-accord-except.mjs
  - packages/drwil/templates/common/base/.githooks/weakening-accord-texts.mjs
  - packages/drwil/templates/common/base/.githooks/weakening-bullets.mjs
  - packages/drwil/templates/common/base/.githooks/weakening-branch.mjs
  - packages/drwil/templates/common/base/.githooks/state-acceptance.mjs
  - packages/drwil/templates/common/base/.githooks/state-acceptance-bullets.mjs
  - .githooks/weakening-accord.test.mjs
  - .githooks/state.test.mjs
  - packages/drwil/templates/common/base/.githooks/pr-watch.mjs
  - packages/drwil/templates/common/base/.githooks/pr-watch-main.mjs
  - packages/drwil/templates/common/base/.githooks/pr-watch-held.mjs
  - packages/drwil/templates/common/base/.githooks/pr-watch-texts.mjs
  - .githooks/pr-watch.test.mjs
  - packages/drwil/templates/common/base/docs/recipes/add-an-e2e-test.md
  - packages/drwil/templates/common/base/docs/recipes/review-before-closing.md
  - packages/drwil/templates/common/base/docs/recipes/attest-a-contract.md
  - packages/drwil/templates/common/base/docs/projects/model-brief.md
  - docs/projects/model-brief.md
  - packages/drwil/test/e2e-sans-doublon.test.mjs
  - AGENTS.md
  - packages/drwil/templates/common/base/AGENTS.md
  - packages/drwil/templates/common/base/docs/ia-first/5-proving-the-work.md
  - packages/drwil/templates/common/base/docs/ia-first/6-limits-and-tool-compatibility.md
  - packages/drwil/templates/common/base/docs/ia-first/8-conduct-rules.md
  - packages/drwil/templates/common/base/docs/projects/kit-mechanics.md
  - docs/projects/kit-mechanics.md
  - docs/architecture.md
  - docs/contracts.md
  - .drwil/ia-first.json
  - packages/drwil/CHANGELOG.md
  - packages/drwil/src/release-module.ts
  - outils/tri-des-preuves-humaines.md
  - outils/releves-preuves.mjs
  - docs/features.md
  - README.md
  - packages/drwil/README.md
  - docs/recipes/create-a-release.md
  - packages/drwil/templates/common/base/docs/recipes/create-a-release.md
  - packages/drwil/templates/common/base/.githooks/state-acceptance-poll.mjs
  - packages/drwil/templates/common/base/.githooks/poll-size.mjs
  - packages/drwil/templates/common/base/.githooks/state-polls.mjs
  - packages/drwil/templates/common/base/.githooks/release-verdict-poll.mjs
  - packages/drwil/templates/common/base/.githooks/release-gesture-agreement.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/prepared-poll.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/copilot-polls.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/start-all.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/limit-poll.mjs
  - packages/drwil/src/cli-attest.ts
  - .githooks/release-verdict.test.mjs
  - .githooks/release-gesture-agreement.test.mjs
  - packages/drwil/test/cadrage-complet.test.mjs
-->

(Un fichier du gabarit couvre sa copie installée. `.claude/hooks/bash-guard.mjs`, `.githooks/weakening-accord.mjs` et `.githooks/state-acceptance.mjs` sont à moins de
quinze lignes du plafond de 200 : leurs découpes sont listées ci-dessus.)

## 1. Besoin

Quatre défauts relevés pendant les trois premiers chantiers de la 0.12.0, à corriger avant la release.

- **Attestations.** Rien n'empêche l'agent d'écrire lui-même un fichier d'attestation, et la PR de version ne montre pas ce qui a été
  attesté : seule une lecture fichier par fichier le dirait.
- **Relecteur.** Dès que le demandeur a accepté un affaiblissement, le relecteur ne peut plus donner d'accord sur le reste de la
  branche. Mesuré sur le chantier `attestations-avant-release` : huit puces sont revenues au demandeur pour cette seule raison.
- **Tests de bout en bout.** La recette ne parle que d'ajouter un test. Quand une fonctionnalité change un parcours, rien ne demande ce
  que deviennent les tests existants : ils s'accumulent ou vérifient un parcours disparu.
- **Fusion retenue.** Le 2026-12-31, la PR #514 avait une CI verte et une fusion programmée, mais un fil CodeQL non résolu la retenait.
  `pr-watch` répétait « CI verte, attente de la fusion » sans le dire : une file attendrait pour rien. Le 2026-11-15, sur la PR #441, une
  fusion programmée puis désactivée n'a pas été dite non plus (repris de la fiche `fusion-auto-perdue-signalee`, retirée).

## Critères d'acceptation

- Une écriture de l'agent dans le dossier des attestations est refusée, par l'outil d'édition comme par une commande qui nomme ce
  dossier ; quand c'est le hook de drwil qui refuse, il dit la raison — `QUA-379`
- Le sondage lu par le hook après la réponse humaine et `drwil attest` dans un terminal écrivent toujours une attestation ; lire,
  indexer et commiter les attestations restent permis — `QUA-380`
- Pour chaque outil, la page de compatibilité dit si cette écriture est refusée, et dit que ce refus arrête l'erreur et le raccourci,
  pas un contournement délibéré — `QUA-381`
- La CI d'une PR de version liste les attestations données, renouvelées ou retirées depuis la dernière version : contrat en clair, date,
  ce qui était à juger et ce qui a été essayé, sans droit d'écriture de plus — `QUA-382`
- Le relecteur peut donner son accord sur une branche dont un affaiblissement a été accepté par une réponse de l'humain ; l'accord
  nomme ce qu'il ne couvre pas — `QUA-383`
- Une puce d'acceptation écrite ou modifiée par l'agent, sans réponse de l'humain lue par l'outil, n'ouvre aucun accord — `QUA-384`
- Quand un chantier change un parcours, la recette fait lister les tests de bout en bout touchés et décider pour chacun garder, adapter,
  compléter ou retirer, avec la raison ; un retrait est soumis à l'humain — `QUA-363`
- Cette consigne est lue au cadrage, par le modèle de fiche, et avant la clôture, par la relecture — `QUA-385`
- Une PR à la CI verte que la forge retient encore : `pr-watch` dit pourquoi dès qu'il peut le lire (fil de discussion non résolu, avec
  son fichier ; approbation manquante ; branche en retard ou en conflit ; contrôle exigé absent), sinon « retenue, cause non lue », jamais
  une cause supposée ; il cesse alors d'attendre et donne le geste suivant — `QUA-100`
- Une fusion automatique non programmée, ou désactivée pendant l'attente, est dite avec la commande qui la relance ; `pr-watch` ne
  relance, ne résout et ne fusionne jamais rien lui-même — `QUA-100`
- La release en un geste n'attend plus d'essai réel que sur GitHub ; sur GitLab, le code et ses tests restent, et les documents qui
  l'annoncent disent « non essayé en réel » [humain] — `QUA-348`

## Contrats modifiés

- `QUA-365` — ancien critère : « `node .githooks/weakening-accord.mjs record` enregistre son verdict et refuse si un affaiblissement est
  nommé » — raison : il refuse tout affaiblissement que l'humain n'a pas accepté par une réponse lue par l'outil ; le reste de la branche
  peut être relu. Correction demandée le 2026-12-31 ; règle exacte en section 4, validée par le demandeur le 2026-12-31, sondage du chat
- `QUA-174` — ancien critère : l'acceptation au lancement ne porte que sur les critères — raison : elle porte aussi sur les puces
  « validé par le demandeur » de la fiche ; la règle des critères ne change pas. (validé par le demandeur le 2026-12-31, avec la règle du
  relecteur)
- `QUA-175` — ancien critère : le sondage `drwil-accept` montre la fiche active et ses critères — raison : il montre aussi ces puces.
  (validé par le demandeur le 2026-12-31, avec la règle du relecteur)
- `QUA-175` — précision du lot 2 : le sondage ne montre, et n'accepte, que les puces qui désignent un affaiblissement présent sur la branche
  et pas encore acceptées, au lieu de toutes ; les autres restent sans effet (validé par la preuve et le relecteur)
- `QUA-363` — ancien critère : la recette ne traite que l'ajout d'un test — raison : elle traite aussi les tests d'un parcours qui
  change ; ses exigences actuelles restent toutes (validé par le demandeur le 2026-12-31)
- `QUA-100` — ancien critère : `pr-watch` dit « verte », « fusionnée » ou « rouge » — raison : une PR verte que la forge retient, ou dont
  la fusion n'est plus programmée, dit pourquoi et s'arrête (validé par le demandeur le 2026-12-31)
- `.githooks/pr-watch.mjs` — dit ce qui retient une PR verte et cesse d'attendre (validé par le demandeur le 2026-12-31)
- `.githooks/pr-watch-main.mjs` — reçoit une partie de cette lecture au besoin (validé par le demandeur le 2026-12-31)
- `.githooks/pr-watch-held.mjs` (si présent) — fichier neuf : la lecture de ce qui retient la PR (validé par le demandeur le 2026-12-31)
- `.githooks/pr-watch-texts.mjs` (si présent) — fichier neuf, découpe de `.githooks/pr-watch.mjs` arrivé au plafond de 200 lignes : ses
  messages, sans autre règle (validé par la preuve et le relecteur)
- `.claude/hooks/attestation-guard.mjs` (si présent) — fichier neuf : le refus d'écrire une attestation, commun aux outils (validé par
  le demandeur le 2026-12-31)
- `.claude/hooks/attestation-shell.mjs` (si présent) — fichier neuf, découpe du précédent : la lecture d'une commande shell (mots,
  redirections, heredocs, sous-shells) ; il ne décide d'aucun refus (validé par la preuve et le relecteur)
- `.claude/hooks/bash-guard.mjs` — appelle ce refus pour une commande shell ; aucun refus existant retiré (validé par le demandeur le
  2026-12-31)
- `.claude/hooks/bash-guard.mjs` — « trois points collés à env » (décomposition JavaScript) n'est plus pris pour un fichier de secrets ;
  un vrai fichier de secrets demande toujours l'accord (validé par le demandeur le 2026-12-31, sondage du chat)
- `.claude/hooks/scope-reminder.mjs` — appelle ce refus avant une édition, quel que soit le réglage `scopeReminder` ; aucun refus retiré
  (validé par le demandeur le 2026-12-31)
- `.claude/settings.json` — deux refus `Edit` et `Write` ajoutés sur le dossier des attestations ; rien d'autre (validé par le demandeur
  le 2026-12-31)
- `.gemini/settings.json` — la garde ajoutée à l'outil shell de Gemini (validé par le demandeur le 2026-12-31)
- `packages/drwil/templates/common/tools/codex/.codex/hooks.json` — la garde ajoutée à l'outil `Bash` de Codex (validé par le demandeur
  le 2026-12-31)
- `.githooks/release-attestations.mjs` — sous-commande `list` ; les refus de version inchangés (validé par le demandeur le 2026-12-31)
- `.githooks/release-attestations-list.mjs` (si présent) — fichier neuf : la liste des attestations d'une version (validé par le
  demandeur le 2026-12-31)
- `.githooks/release-attestations-texts.mjs` — textes de cette liste (validé par le demandeur le 2026-12-31)
- `outils/releves-preuves.mjs` — écarte `.githooks/release-attestations-list.mjs` (si présent) du relevé des appels aux forges, avec sa
  raison : le geste de release importe ce module mais seule la CI l'appelle ; `.githooks/pr-watch-held.mjs` (si présent) de même : il ne
  lit que ce qui retient une fusion programmée, que le geste ne programme jamais (validé par la preuve et le relecteur)
- `.github/workflows/ia-first.yml` — une étape ajoutée au job `checks`, aucune retirée, aucun droit ajouté (validé par le demandeur le
  2026-12-31)
- `packages/drwil/templates/common/ci/github/.github/workflows/ia-first.yml` — la même étape livrée (validé par le demandeur le
  2026-12-31)
- `packages/drwil/templates/common/ci/gitlab/.gitlab-ci.yml` — la même liste, dans la sortie du job (validé par le demandeur le
  2026-12-31)
- `.githooks/weakening-accord.mjs` — applique la règle de la section 4. (validé par le demandeur le 2026-12-31, avec la règle du relecteur)
- `.githooks/weakening-accord-except.mjs` (si présent) — fichier neuf : ce qu'un accord ne couvre pas. (validé par le demandeur le
  2026-12-31, avec la règle du relecteur)
- `.githooks/weakening-accord-texts.mjs` — messages correspondants. (validé par le demandeur le 2026-12-31, avec la règle du relecteur)
- `.githooks/weakening-bullets.mjs` — rend aussi le texte de chaque puce ; lecture inchangée. (validé par le demandeur le 2026-12-31,
  avec la règle du relecteur)
- `.githooks/weakening-branch.mjs` — partage sa correspondance entre une puce et un affaiblissement ; le rejeu en CI ne change pas.
  (validé par le demandeur le 2026-12-31, avec la règle du relecteur)
- `.githooks/state-acceptance.mjs` — enregistre l'empreinte de ces puces avec celle des critères. (validé par le demandeur le 2026-12-31,
  avec la règle du relecteur)
- `.githooks/state-acceptance-bullets.mjs` (si présent) — fichier neuf, découpe du précédent. (validé par le demandeur le 2026-12-31,
  avec la règle du relecteur)
- `.claude/agents/drwil-reviewer.md` — le relecteur reçoit la liste acceptée et vérifie qu'elle n'est pas dépassée. (validé par le
  demandeur le
  2026-12-31, avec la règle du relecteur)
- `AGENTS.md` — la ligne sur l'accord sans l'humain et celle du tableau sur les tests de bout en bout suivent ces règles. (validé par le
  demandeur le 2026-12-31, avec la règle du relecteur)
- `packages/drwil/templates/common/base/AGENTS.md` — les mêmes lignes, dans le gabarit. (validé par le demandeur le 2026-12-31, avec la
  règle du relecteur)
- `docs/ia-first/5-proving-the-work.md` — qui peut écrire une attestation, et ce que la liste de la CI montre (validé par le demandeur
  le 2026-12-31)
- `docs/ia-first/6-limits-and-tool-compatibility.md` — le tableau du refus par outil (validé par le demandeur le 2026-12-31)
- `docs/ia-first/6-limits-and-tool-compatibility.md` — lot 4 : dit que la double barrière d'une édition est gardée sous Claude Code, et qui
  donne la raison (validé par la preuve et le relecteur)
- `docs/ia-first/8-conduct-rules.md` — « Accord sans l'humain » suit la règle de la section 4. (validé par le demandeur le 2026-12-31,
  avec la règle du relecteur)
- `docs/ia-first/8-conduct-rules.md` — lot 3 : le suivi d'une PR dit pourquoi une fusion programmée est retenue, règle de `QUA-100` (validé
  par la preuve et le relecteur)
- `outils/tri-des-preuves-humaines.md` — la ligne de `QUA-348` suit la décision sur GitLab ; aucune autre changée (validé par la preuve et le
  relecteur)
- `.claude/hooks/accept-poll.mjs` — lot 2 : la raison du refus « changés pendant la question » nomme aussi les puces ; rien d'autre
  (validé par la preuve et le relecteur)
- `.githooks/state.test.mjs` — lot 2 : cas ajoutés sur les puces acceptées au lancement et au sondage, aucun retiré (validé par la
  preuve et le relecteur)
- `.githooks/release-verdict.test.mjs` — un cas ajouté : un verdict trop long pour le sondage est refusé (`QUA-386`) ; aucun retiré
  (validé par la preuve et le relecteur)
- `QUA-348` — ancien critère : « n'est tenu en réel qu'après un vrai passage sur un projet d'essai de chaque forge, GitHub et GitLab »
  — raison : le vrai passage n'est plus demandé que sur GitHub ; sur GitLab, le code, ses tests et la parité restent, dits « non essayé
  en réel ». « Pour GitLab, pas la peine de l'essai, mais essayons d'être compatible » (validé par le demandeur le 2026-12-31)
- `QUA-175` — correction avant clôture : le sondage ne répète plus un critère dont le texte accepté se retrouve dans l'historique de la fiche,
  il en dit le nombre et montre les critères retirés ; il se découpe en 4 questions au plus, toutes à accepter ; il montre aussi la puce d'un
  contrat dont la branche change le texte — raison : l'outil a refusé la question de 2 165 caractères (validé par la preuve et le relecteur)
- `QUA-174` — correction avant clôture : dit où se relit le texte accepté ; l'empreinte ne change pas (validé par la preuve et le relecteur)
- `QUA-235` — ancien critère : un sondage préparé porte une seule question — raison : celui de l'acceptation en porte jusqu'à 4, toutes
  préparées, toutes lues ; les autres restent à une (validé par la preuve et le relecteur)
- `.claude/hooks/prepared-poll.mjs` — lit plusieurs questions quand le sondage le déclare ; aucun refus retiré (validé par la preuve et le
  relecteur)
- `.claude/hooks/accept-poll.mjs` — n'enregistre que si chaque question a reçu « Accepter » (validé par la preuve et le relecteur)
- `.claude/hooks/copilot-polls.mjs` — sous Copilot CLI, les questions de l'acceptation restent un seul message à un choix, comme avant (validé
  par la preuve et le relecteur)
- `.claude/hooks/start-all.mjs` — refuse une liste de fiches trop longue pour une question, avec la voie de repli (validé par la preuve et le
  relecteur)
- `.claude/hooks/limit-poll.mjs` — refuse une question trop longue et le dit (validé par la preuve et le relecteur)
- `.githooks/state-acceptance-poll.mjs` (si présent) — fichier neuf, découpe de `.githooks/state-acceptance.mjs` : ce que le sondage montre
  (validé par la preuve et le relecteur)
- `QUA-174` — ancien critère : tout ce qui suit la preuve d'un critère est exclu de l'empreinte — raison : une exception écrite après la preuve
  n'était ni montrée ni comptée ; des mots à cet endroit, ou à la suite du critère, comptent désormais, la preuve seule reste exclue ; une
  acceptation donnée sur une telle fin est redemandée (validé par la preuve et le relecteur)
- `.githooks/state-acceptance-bullets.mjs` (si présent) — lit chaque critère jusqu'à sa vraie fin, même correction (validé par la preuve et le
  relecteur)
- `.githooks/state-acceptance.mjs` — le terminal montre chaque critère tel qu'il est écrit, preuve comprise (validé par la preuve et le
  relecteur)
- `.githooks/weakening-bullets.mjs` — le texte d'une puce, montré et accepté, va jusqu'à sa vraie fin ; qui dit oui se lit comme avant (validé
  par la preuve et le relecteur)
- `.githooks/state.test.mjs` — cas ajoutés sur la fin des critères, aucun retiré ; trois attendus corrigés : deux admettaient la perte de
  « (contrat modifié) », le troisième raccourcit ses textes, que ces mots allongent (validé par la preuve et le relecteur)
- `.githooks/poll-size.mjs` (si présent) — fichier neuf : la longueur qu'une question ne dépasse pas (validé par la preuve et le relecteur)
- `docs/ia-first/6-limits-and-tool-compatibility.md` — correction avant clôture : la longueur d'un sondage sous Claude Code et sous Copilot
  CLI (validé par la preuve et le relecteur)
- `docs/ia-first/8-conduct-rules.md` — correction avant clôture : puces montrées au sondage et données au relecteur, sondage trop long (validé
  par la preuve et le relecteur)
- `.githooks/state-polls.mjs` — dit qu'un sondage est trop long pour Claude Code, avec la voie de repli (validé par la preuve et le relecteur)
- `.githooks/release-verdict-poll.mjs` — même garde pour le verdict de recette (validé par la preuve et le relecteur)
- `.githooks/release-gesture-agreement.mjs` — même garde pour l'accord de release (validé par la preuve et le relecteur)
- `.drwil/ia-first.json` — un contrôle par contrat créé ; aucun retiré ni réduit (validé par le demandeur le 2026-12-31)

## 2. Hors périmètre

- Relancer une fusion ou résoudre un fil à la place de l'humain ou de l'agent qui corrige.
- Une identité réelle de celui qui atteste (approbation de la PR par un membre) : `docs/intentions/garanties-la-suite.md`.
- Refuser au commit une attestation dont l'origine n'est pas un sondage : l'agent peut aussi écrire ce champ, ce ne serait pas une preuve.
- Protéger de même les autres fichiers locaux de preuve (accords, acceptation, preuve de CI) :
  `docs/projects/durcissements-audit-2026-11-12.md`.
- Contrôler les doublons de tests par une machine : reporté après le pilote, `docs/intentions/controle-des-doublons-e2e.md`.

## 3. Contraintes

- **Ce que le refus ne voit pas** : un script qui construit le chemin, un programme lancé par l'agent, un autre terminal. Les textes
  disent « arrête l'erreur et le raccourci », jamais « impossible » ni « garanti ».
- **Aucun faux refus** (relevé du 2026-12-31) : un seul endroit écrit une attestation en service, `packages/drwil/src/attest.ts`, appelé
  par la commande du terminal et par les hooks des sondages ; ces deux chemins ne passent pas par les outils de l'agent. Les tests
  écrivent dans des projets temporaires, par `node --test`, sans nommer le dossier dans la commande. Restent à laisser passer : `git add`,
  `git commit`, `git diff`, `git show`, `git log`, `git status`, `ls`, `cat`, `grep`, un message de commit ou un document qui cite le
  chemin, et un chemin absolu hors du projet (projet d'essai).
- **Par outil**, d'après les réglages livrés et `docs/ia-first/6-limits-and-tool-compatibility.md` :

  | Outil | Édition | Commande shell |
  |---|---|---|
  | Claude Code | refusée, par le réglage et par le hook | refusée si elle nomme le dossier |
  | Copilot CLI | refusée par le même hook, qu'il lit déjà ; à essayer | même garde ; à essayer |
  | Gemini CLI | refusée par le hook d'écriture déjà livré ; à essayer | garde à ajouter ; à essayer |
  | Codex | non tenue : aucun hook d'écriture livré, format non vérifié | garde à ajouter ; jamais essayée |
  | Cursor | non tenue : seulement une consigne | non tenue |

  Un outil non essayé reste dit « non testé », jamais « tenu ».
- La liste de la CI n'est qu'un affichage : elle ne refuse rien et ne remplace pas le refus de `QUA-373`. Si elle ne peut pas être
  établie, elle le dit, elle n'affiche pas « aucune ».

## 4. Décisions

- 2026-12-31, demandeur : « Ok pour les 2 » (écriture refusée à l'agent, liste dans la PR de version) ; « Oui » (tests de bout en bout
  d'un parcours changé) ; correction du relecteur demandée, à condition de ne pas ouvrir de trou.
- **Forme de la liste** : une étape écrit dans le résumé du job (`GITHUB_STEP_SUMMARY`), lisible depuis l'onglet des contrôles de la PR,
  et dans la sortie du job. Pas de commentaire de PR : il demanderait un droit d'écriture. GitLab n'a pas de résumé : la sortie du job.
- **Point de comparaison** : le dernier tag de version, pas la branche principale. Une attestation fusionnée par une PR ordinaire depuis
  la dernière version serait sinon absente de la liste.
- **Cause du blocage du relecteur**, lue dans `.githooks/weakening-accord.mjs` : `accordProblem` et `record` s'arrêtent dès que la liste
  des affaiblissements n'est pas vide, sans lire la fiche. Le rejeu de la CI (`.githooks/weakening-branch.mjs`), lui, lit les puces.
- **Règle du relecteur** (oui du demandeur le 2026-12-31, « il juge le reste », seulement ce que sa réponse lue par l'outil a accepté) :
  1. Un affaiblissement est mis de côté si, et seulement si, une puce « validé par le demandeur » de la fiche active le désigne, avec la
     correspondance déjà utilisée en CI, et si le texte exact de cette puce a été accepté par l'humain.
  2. Cette acceptation est l'empreinte de la puce, enregistrée avec celle des critères par les deux seules réponses déjà lues par
     l'outil : le lancement du chantier sur la fiche commitée, ou le sondage `drwil-accept`. Ce sondage n'affiche et n'accepte que les
     puces qui désignent un affaiblissement nommé aujourd'hui sur la branche et dont le texte exact n'est pas déjà accepté ; une puce non
     affichée garde son état d'avant (ce tri des puces affichées, ajouté au lot 2, relève de la preuve et du relecteur, pas du
     demandeur). Une puce ajoutée ou retouchée ensuite ne compte plus tant que l'humain n'a pas répondu.
  3. Une lecture impossible, un registre ou une configuration retirés ne sont jamais mis de côté.
  4. Le relecteur reçoit chaque affaiblissement mis de côté avec le texte de sa puce ; s'il va plus loin que la puce, il rend un
     désaccord.
  5. L'accord enregistré, et la ligne du journal, nomment ce qu'ils ne couvrent pas. Une puce « validé par la preuve et le relecteur »
     sur un élément mis de côté est refusée.
  6. Le rejeu en CI et la barrière au commit ne changent pas. Règle retenue : la barrière au commit reste stricte ; dans un détour ou un
     chantier rouvert, un affaiblissement déjà accepté y demande encore le oui de l'humain, comme avant.
- **Le sondage d'acceptation, après le refus de l'outil** (2026-12-31, relève de la preuve et du relecteur) : l'outil refuse, avant affichage
  et avant tout hook, une question de plus de 2 000 caractères environ. Trois règles, contrats `QUA-175` et `QUA-386` :
  1. Un critère dont le texte est déjà accepté est compté, pas répété. L'enregistrement ne garde qu'une empreinte de l'ensemble : le texte
     accepté se relit dans la version commitée de la fiche qui a cette empreinte. C'est sûr quel que soit le commit, et cela vaut pour une
     fiche lancée avant ce changement ; sans version de cette empreinte, tout est montré.
  2. Le sondage se découpe en 4 questions au plus, de 1 800 caractères chacune, au texte exact ; toutes doivent être acceptées. Au-delà : le
     terminal. Les autres sondages préparés ne se découpent pas : refus clair, avec la commande du terminal.
  3. La puce d'un contrat dont la branche change le texte est montrée aussi, tant qu'elle n'est pas acceptée.
- **Contrat adouci et relecteur** (même date) : la machine ne nomme pas un contrat dont seul le texte exige moins, donc rien n'était montré
  au relecteur, qui a refusé `QUA-348` (diff 3909b36479da). `diff` lui donne désormais les autres puces acceptées, dites comme telles ; un
  changement que l'une d'elles décrit exactement n'est plus une cause de désaccord. Aucune règle mécanique n'est assouplie (`QUA-383`).
- **Double barrière sur les attestations, gardée** : sous Claude Code, les refus `Edit` et `Write` du réglage répondent d'abord, avec le
  message de l'outil ; le hook de drwil reste derrière et dit la raison quand c'est lui qui refuse. Comportement inchangé, textes corrigés.
- **Ce que cette règle ne prouve pas** : l'acceptation est un fichier local, que l'agent pourrait écrire ; même limite que pour les
  critères aujourd'hui (`QUA-175`). Au lancement, l'humain accepte la fiche commitée ; la question ne récite pas ses puces.
- **Où lire la consigne sur les tests** : dans le modèle de fiche au cadrage (« parcours changés et tests touchés »), puis dans
  `docs/recipes/review-before-closing.md`, avant la clôture. La décision par test s'écrit dans la fiche, puis au journal. Un test retiré
  ou renommé est déjà nommé comme affaiblissement par `.githooks/weakening.mjs` : il revient donc à l'humain, sans mécanisme nouveau.
- **Retrait d'un test** : seulement si le parcours n'existe plus, ou si un autre test, nommé, vérifie la même chose.

- 2026-12-31, demandeur, dans le chat : « Pour GitLab, pas la peine de l'essai, mais essayons d'être compatible ». `QUA-348` ne demande
  plus d'essai réel sur GitLab ; rien d'autre ne change pour GitLab. Le critère d'acceptation correspondant est ajouté après le
  lancement : la clôture demandera au demandeur d'accepter de nouveau les critères.

## 5. Points à trancher

Aucun.

## 6. Increments

- **Lot 1 — les attestations** [IA] : tests en échec d'abord (édition, redirection, `tee`, `cp`, `mv`, `rm`, `sed -i`, commande qui entre
  dans le dossier ; et les faux refus de la section 3) ; la garde, ses appels par outil, la page de compatibilité ; puis la liste de la
  CI, éprouvée sur un dépôt temporaire avec un tag, une attestation neuve, une renouvelée et une retirée, sans tag, et liste impossible.
  Critère de sortie : chaque écriture essayée est refusée sous Claude Code dans une vraie session, un sondage d'essai et `drwil attest`
  écrivent encore, sur un projet temporaire.
- **Lot 2 — le relecteur** [IA] : tests en échec d'abord sur un vrai dépôt temporaire : puce acceptée au lancement, puce ajoutée après,
  puce retouchée, affaiblissement non désigné à côté d'un accepté, registre retiré, puce « relecteur » sur un élément mis de côté, file
  de fiches, chantier rouvert ; en français et en anglais. Critère de sortie : le cas du chantier `attestations-avant-release`, rejoué en
  réduit, obtient un accord sur le reste ; une puce écrite par l'agent seul n'en obtient aucun.
- **Lot 3 — la fusion retenue** [IA] : tests en échec d'abord, `gh` et `glab` simulés : fil non résolu, approbation manquante, retard,
  conflit, contrôle absent, fusion non programmée puis désactivée, forge muette ; en français et en anglais. En session cloud, GraphQL est
  refusé : les fils se lisent par la route REST de l'environnement si elle répond, sinon « cause non lue ». Critère de sortie : le cas de
  la PR #514, rejoué en simulé, est dit au premier tour après la CI verte.
- **Lot 4 — les tests de bout en bout et la livraison** [IA] : recette, modèle de fiche, relecture, `AGENTS.md`, changelog ; recette
  réelle :
  paquet de la branche installé en mise à jour sur une copie d'adoptant (`outils/recette-adoptant.mjs`), puis les gardes et la liste y
  sont essayées. Critère de sortie : `drwil verify --agent` sans échec ni erreur.

## 7. Reprise

- **Dernier état** (2026-12-31) : lots 1 à 4 faits et commités. Lot 1 : la garde contre l'écriture d'une attestation (`QUA-379`, `QUA-380`, `QUA-381`) :
  `.claude/hooks/attestation-guard.mjs` et `.claude/hooks/attestation-shell.mjs`, appelés par la garde shell et par le hook d'écriture.
  La liste des attestations d'une version en CI (`QUA-382`) : `.githooks/release-attestations-list.mjs`. `QUA-348` ne demande plus
  d'essai réel sur GitLab. La garde shell ne prend plus la décomposition JavaScript pour un fichier de secrets (oui du demandeur).
- **Lot 2, le relecteur** (`QUA-383`, `QUA-384`) : `.githooks/weakening-accord-except.mjs` met de côté l'affaiblissement accepté,
  `.githooks/state-acceptance-bullets.mjs` donne l'empreinte des puces. Critère de sortie tenu sur un vrai dépôt temporaire, par les tests
  (lancement réel, réponse au sondage simulée) ; ni le sondage avec puces, ni le relecteur devant un affaiblissement mis de côté n'ont été
  essayés en réel.
- **Lot 3, la fusion retenue** (`QUA-100`) : `.githooks/pr-watch-held.mjs` lit ce qui retient une fusion programmée, les messages sont dans
  `.githooks/pr-watch-texts.mjs`. Critère de sortie tenu en simulé : la PR #514 rejouée est dite au premier tour. Fil, approbation, retard
  et conflit sont dits tout de suite ; contrôle absent et « cause non lue » après deux minutes (fusion en 3 à 4 s sur les PR #512 à #517).
- **Lot 3, non essayé en réel** : aucune PR vraiment retenue n'a été vue ; les routes de la session cloud (état, règles de la branche, fils,
  contrôles) ont été lues sur trois PR fusionnées. Jamais essayés : la lecture par GraphQL hors session cloud, GitLab, une file de fusion.
- **Lot 3, ce qu'il ne voit pas** : en session cloud, l'ancienne protection de branche et la relecture exigée d'un propriétaire de code
  (exigée sur ce dépôt) ne se lisent pas : « cause non lue ». Le premier refus de GraphQL y affiche une longue ligne, une fois par suivi.
- **Puces de cette fiche** : ce chantier a été lancé avant la règle, aucune n'est enregistrée comme acceptée. Le sondage `drwil-accept` en
  montre 6, celles des contrats que la branche change (`QUA-365`, `QUA-174`, `QUA-175`, `QUA-363`, `QUA-100`, `QUA-348`), avec 2 critères
  nouveaux ou modifiés, 1 ancien texte, et 9 critères comptés sans être répétés : 2 questions, de 1 728 et 1 350 caractères.
- **Corrections avant clôture** (`QUA-175`, `QUA-386`, `QUA-383`) : la première forme, une question de 2 165 caractères, a été refusée par
  l'outil ; le relecteur a refusé `QUA-348` faute de texte accepté à lire. Voir la section 4. Jamais posé en réel sous la nouvelle forme.
- **Longueur des autres sondages** (2026-12-31, 1 800 au plus) : attestation, 980 caractères environ en médiane sur les 16 contrats humains,
  1 500 au plus, avant l'essai de l'agent (500 au plus) : 4 contrats peuvent dépasser, plusieurs par sondage presque toujours ; détour, 300 ;
  liste des 17 fiches prêtes, 807 ; transition et verdict, selon le texte donné ; release, plus de 10 000 avec le changelog de la 0.12.0.
- **Limite, liée** : l'accord de release ne peut donc pas se donner dans le chat pour la 0.12.0, l'outil refuserait la question ; la commande
  le dit et donne `node .githooks/release-gesture.mjs agree`. Montrer moins que le contenu publié changerait `QUA-344` : à décider.
- **Essayé en réel, lot 1** (Claude Code 2.1.358, sessions non interactives, projets temporaires) : `Write`, `Edit` et huit commandes refusés ;
  `cat`, `ls`, `git add`, `git diff`, `git commit`, `git log` permis.
- **Non essayé en réel, critère de sortie du lot 1 resté ouvert sur ce point** : un sondage répondu par un humain et `drwil attest` dans un
  terminal, la garde installée. Un agent ne doit pas simuler ce geste ; les tests, eux, simulent la réponse. À faire par le demandeur :
  la première attestation due donnée dans ce dépôt suffit. Copilot CLI, Gemini CLI et Codex : jamais essayés. La liste de la CI : jamais
  vue sur une vraie PR de version ; la PR de la 0.12.0 la montrera.
- **Attestations retombées par ce lot** : `QUA-063` (matrice de compatibilité) et `QUA-066` (réglage de Gemini), dues avant la release.
- **Lot 4, les tests de bout en bout** (`QUA-363`, `QUA-385`) : la recette traite le parcours qui change ; le modèle de fiche le demande au
  cadrage, la relecture le vérifie. Changelog, présentation du paquet et liste des fonctionnalités à jour. Ce chantier ne change aucun
  parcours couvert par un test de bout en bout : aucun à décider.
- **Recette réelle** (2026-12-31) : copie de drwil_walk, installée en 0.11.1, passée en 0.11.4 puis au paquet de la branche par
  `outils/recette-adoptant.mjs` : mise à jour commitée, arbre propre. Dans la copie : trois écritures shell et une édition refusées, lecture
  et `git add` permis, décomposition JavaScript permise, vrai fichier de secrets toujours soumis à l'accord (événements donnés aux hooks
  installés, pas une session) ; liste réelle entre deux tags d'essai : 1 donnée, 3 renouvelées ; clone superficiel : « liste non établie » ;
  fusion retenue par un fil, forge simulée : code 1 et fichier nommé. Le modèle de fiche, retouché dans ce projet, n'y est pas réécrit :
  la ligne sur les tests touchés s'y reprend à la main, comme pour tout fichier retouché ; la recette et la relecture, elles, y sont.
- **Relecture avant clôture** (deux passes) : corrigés, la création d'un dossier parent refusée à tort (MINOR) ; `curl -o`, `wget -O`,
  `unzip -d` et `dd of=` vers le dossier non vus (MAJOR) ; les affaiblissements lus deux fois par `diff` (MINOR) ; le critère et les
  textes de `QUA-379` sur la raison (MAJOR) ; dans la fiche, une puce et sept chemins sans objet retirés, quatre puces ajoutées, le tri des
  puces du sondage dit « validé par la preuve et le relecteur » (MAJOR). Écartés sur un fait : `find .drwil -name '*.log' -delete` reste
  refusé, la garde ne lit pas le filtre de `find` et le réglage de Claude Code refuse déjà `find -delete` ; `tar -x` n'est pas vu, la page de
  compatibilité le dit. Deuxième passe : rien de neuf à corriger.
- **Relecture des corrections avant clôture** (une passe sur le diff ajouté) : corrigés, les deux tests de la découpe ne comptaient pas dans le
  contrôle de `QUA-386`, leur titre commençait par un autre contrat (MAJOR) ; sous Copilot CLI, la découpe aurait fermé le sondage
  d'acceptation, elle y reste un seul message (MAJOR).
- **Couverture remesurée** : 100 % des lignes et des branches sur les modules de l'affaiblissement, de l'acceptation, du suivi de PR et des
  attestations de release, ainsi que sur `.claude/hooks/attestation-guard.mjs` et `.claude/hooks/attestation-shell.mjs`.
- **Critères et puces** : acceptés par le demandeur le 2026-12-31, par le sondage `drwil-accept` en deux questions : la nouvelle forme a donc
  été posée en réel.
- **Fin des critères** (`QUA-174`, `QUA-386`, défaut trouvé par le relecteur) : ce qui suivait la preuve d'un critère n'était ni montré ni
  compté. Corrigé, avec le même défaut pour une suite collée ou écrite après une ligne vide, critères et puces, et au terminal, qui ôtait le
  dernier nom de code. L'acceptation ci-dessus reste reconnue, celles des trois fiches en file aussi. Limites : l'identifiant suivi d'une
  ponctuation puis de mots peut changer sans nouvel accord ; la preuve de clôture et la feuille de recette ôtent encore ce nom de code
  (`.githooks/briefs-criteria.mjs`, hors cadre).
- **Travail non commité** : aucun.
- **Prochaine étape** : [IA] le relecteur sur le diff exact, le lot marqué fait, VERIFY et la clôture, qui retire aussi l'intention et sa
  ligne d'index.
