# Projet : ne plus rejouer pour rien les mêmes tests, et un index réduit à ce qui sert

**Statut** : cadré le 2026-12-31 — mesuré sur trois chantiers ; lots 1 à 3 et 5 réalisés, le lot 4 est un jugement humain.
**Risque** : HIGH
**Maturité** : prêt
**Intention** : `docs/intentions/menage-du-kit.md` (pistes 4 à 6)

<!-- scope
files:
  - packages/drwil/templates/common/base/.githooks/engine.mjs
  - packages/drwil/templates/common/base/.githooks/engine-selftest.mjs
  - packages/drwil/templates/common/base/.githooks/run-checks.mjs
  - packages/drwil/templates/common/base/.githooks/engine-order.mjs
  - packages/drwil/templates/common/base/.githooks/run-checks-texts.mjs
  - .githooks/engine.test.mjs
  - .githooks/run-checks.test.mjs
  - packages/drwil/templates/common/base/.githooks/state-context-texts.mjs
  - .githooks/state.test.mjs
  - packages/drwil/templates/common/tools/claude/.claude/agents/drwil-checks.md
  - packages/drwil/templates/common/tools/claude/.claude/skills/start-a-workstream/SKILL.md
  - packages/drwil/templates/common/tools/claude/.claude/settings.json
  - packages/drwil/test/kit-consignes.test.mjs
  - packages/drwil/templates/common/base/docs/ia-first/7-starting-and-closing.md
  - packages/drwil/templates/common/base/docs/ia-first/8-conduct-rules.md
  - packages/drwil/templates/common/base/docs/recipes/working-with-branches.md
  - docs/recipes/working-with-branches.md
  - AGENTS.md
  - packages/drwil/templates/common/base/AGENTS.md
  - packages/drwil/templates/common/base/docs/projects/kit-mechanics.md
  - docs/projects/kit-mechanics.md
  - docs/architecture.md
  - docs/contracts.md
  - .drwil/ia-first.json
  - packages/drwil/CHANGELOG.md
  - packages/drwil/templates/common/base/docs/ia-first/6-limits-and-tool-compatibility.md
  - outils/banc-agents.test.mjs
  - outils/tri-des-preuves-humaines.md
  - docs/features.md
  - packages/drwil/templates/common/base/.githooks/briefs-criteria.mjs
  - .githooks/close.test.mjs
  - .githooks/acceptance-sheet.test.mjs
  - .githooks/weakening-accord.test.mjs
  - packages/drwil/templates/common/base/.githooks/run-checks-lock.mjs
  - packages/drwil/templates/common/base/.githooks/contract-tests.mjs
  - .githooks/contract-tests.test.mjs
  - packages/drwil/src/verify-checks.ts
  - packages/drwil/src/verify.ts
  - packages/drwil/src/config-tools.ts
  - packages/drwil/templates/common/base/.githooks/state-limits-texts.mjs
  - packages/drwil/templates/common/base/docs/recipes/review-before-closing.md
  - packages/drwil/test/kit-verify-reprise.test.mjs
  - packages/drwil/templates/common/base/docs/ia-first/4-checks-in-git.md
  - packages/drwil/test/kit-hooks.test.mjs
  - INSTALL.md
  - outils/index-des-chantiers.test.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/bash-guard.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/push-guard.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/attestation-shell.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/shell-split.mjs
  - packages/drwil/test/claude-hooks.test.mjs
  - packages/drwil/templates/common/base/docs/ia-first/7-scoping-reminder.md
-->

(Un fichier du gabarit couvre sa copie installée. L'index, le journal, les fiches et les intentions retirées sont de la documentation :
hors du bloc. `.githooks/engine.mjs` et `.githooks/run-checks.mjs` sont à moins de dix lignes du plafond de 200 : le changement va dans
`.githooks/engine-selftest.mjs` et dans un module neuf, `.githooks/engine-order.mjs` (si présent).)

## 1. Besoin

Un chantier de ce dépôt attend trop : les mêmes tests y sont rejoués sur un code inchangé, surtout à la fin. Et l'index garde
115 sujets ouverts, que l'agent relit et que le sondage « Toutes les fiches prêtes » proposerait en bloc.

### Mesure (2026-12-30 et 31)

Sources : heures des appels et des réponses dans les transcriptions des sous-agents, dates des commits, fichiers de preuve de `verify`,
journaux de la CI des PR #512, #513 et #514. Une passe longue joue les tests des hooks ou ceux des contrats en entier : plus de 4 min.

| Chantier | Passes longues en local | Leur durée | Requêtes passées à attendre | CI de la PR |
|---|---|---|---|---|
| `accord-sans-affaiblissement` | 7 (5 commits, 1 preuve, 1 envoi) | 56 min | 30 sur 234, 12 % des tokens | 17 min 32 |
| `attestations-avant-release` | 17 (13 commits dont 2 refusés, 3 passes dont 1 refusée, 1 preuve) | 2 h 02, sans la passe refusée | 16 sur 246, 10 % des tokens | 12 min 36 |
| `du-cadrage-au-lancement-unique` | 9 (8 commits dont 1 refusé, 1 passe) | 57 min | 7 sur 172, 4 % des tokens | 13 min 40 |

Total : 33 passes longues, 3 h 55 (la passe refusée, 11 min au plus, n'est pas comptée faute d'heure de départ sûre). Les tests des hooks
durent à eux seuls de 4 à 7 min par passe.

Quatre de ces passes ont été refusées. Une seule pour des tests en échec. Les trois autres pour un contrôle qui dure moins de deux
secondes : une recette trop longue d'une ligne (deux fois), un test sans le nom de son contrat, un fichier non déclaré. L'agent ne l'a
appris qu'après 6 à 11 min, à la fin des tests longs.

Fin de chantier, dans l'ordre joué (durées en min:s) :

| Chantier | Dernier commit de code | Passe complète | Preuve (`verify --evidence`) | Commit de clôture | Contrôles de l'envoi |
|---|---|---|---|---|---|
| `accord-sans-affaiblissement` | 9:18 | — | 8:38, 342 contrôles rejoués | 6:46 | 7:22, 312 rejoués |
| `attestations-avant-release` | 8:00 | 7:47 | 9:07, 351 rejoués | 7:28 | quelques secondes, 15 rejoués |
| `du-cadrage-au-lancement-unique` | 7:15 | 7:19 | 0:11, 353 repris | 6:21 | quelques secondes, 13 rejoués |

## Critères d'acceptation

- Un commit qui ne touche aucun fichier lu par les tests des hooks ne les joue pas, et les dit « non exécutés » ; le commit de clôture en
  fait partie — `QUA-391`
- Quand un contrôle court déclaré « d'abord » échoue, les contrôles longs ne démarrent pas : la passe est refusée tout de suite, et ce qui
  n'a pas tourné est dit « non exécuté » ; s'il réussit, tout est joué comme avant — `QUA-392`
- Avant la clôture, une seule passe complète, puis la preuve qui la reprend sur l'arbre identique : la consigne donne cet ordre, avant
  tout changement d'activité — `QUA-393`
- La CI d'une PR joue les mêmes contrôles qu'avant, y compris ceux qui ne tournent qu'en CI — `QUA-013`
- L'agent envoie une branche de chantier ou de cadrage sans attendre une autorisation ; un envoi forcé, vers la branche principale, d'un
  tag ou d'une suppression la demande toujours — `QUA-204`
- L'index ne garde que les sujets que le demandeur a gardés ; chaque sujet retiré a sa raison au journal [humain] — `QUA-394`
- Les contrats sur Copilot CLI et Gemini CLI ne demandent plus d'essai réel à l'humain ; la matrice dit « non essayé en réel » de ce qui
  ne l'a pas été, et chaque essai fait garde sa date — `QUA-063`
- La preuve de clôture et la feuille de recette montrent chaque critère en entier, noms de code compris ; une acceptation déjà donnée
  reste valable — `QUA-395`
- Les règles qui demandent que rien ne soit affaibli nomment la même exception partout : l'affaiblissement dont l'humain a accepté la
  puce exacte — `QUA-383`
- Deux passes de contrôles lancées en même temps dans le même dossier ne se font pas échouer : la seconde attend, ou s'arrête aussitôt en
  le disant, et ne détruit aucun fichier de la première — `QUA-396`

## Contrats modifiés

- `QUA-035` — ancien critère : « Un commit qui n'indexe que de la documentation (`docs/`, Markdown) ne rejoue ni les tests des contrôles
  ni les contrôles du projet » — raison : cette règle reste ; les tests des contrôles sont aussi laissés de côté quand aucun fichier
  indexé n'est dans la liste de ceux qu'ils lisent (validé par le demandeur le 2026-12-31)
- `QUA-204` — ancien critère : « `git push`, `git merge` et `git rebase` restent en `ask`, jamais en `allow` » — raison : l'envoi d'une
  branche `workstream/` ou `cadrage/` passe ; tout autre envoi, `merge` et `rebase` restent en `ask` (validé par le demandeur le 2026-12-31)
- `.githooks/engine.mjs` — les tests des hooks reçoivent au commit les fichiers indexés, comme les contrôles du projet ; l'ordre des
  lancements passe dans son module (validé par le demandeur le 2026-12-31)
- `.githooks/engine-selftest.mjs` — « non exécuté » quand aucun fichier indexé n'est lu par ces tests ; la liste n'est pas réduite
  (validé par le demandeur le 2026-12-31)
- `.githooks/engine-order.mjs` (si présent) — fichier neuf : les contrôles déclarés « d'abord », puis les autres s'ils ont réussi
  (validé par le demandeur le 2026-12-31)
- `.githooks/run-checks.mjs` — suit cet ordre ; une passe arrêtée reste refusée, jamais verte (validé par le demandeur le 2026-12-31)
- `.githooks/run-checks-texts.mjs` — la sortie dit ce qui n'a pas démarré, et pourquoi (validé par le demandeur le 2026-12-31)
- `.githooks/state-context-texts.mjs` — l'ordre de la fin de chantier : passe complète, preuve, puis changement d'activité
  (validé par le demandeur le 2026-12-31)
- `.claude/agents/drwil-checks.md` — le même ordre (validé par le demandeur le 2026-12-31)
- `.claude/skills/start-a-workstream/SKILL.md` — le même ordre (validé par le demandeur le 2026-12-31)
- `.claude/settings.json` — l'envoi d'une branche de chantier ou de cadrage autorisé ; les autres envois en demande, cités un par un
  (validé par le demandeur le 2026-12-31)
- `docs/ia-first/7-starting-and-closing.md` — le même ordre (validé par le demandeur le 2026-12-31)
- `docs/ia-first/8-conduct-rules.md` — le même ordre ; « la CI reste complète » inchangé (validé par le demandeur le 2026-12-31)
- `AGENTS.md` — la ligne des contrôles longs suit cet ordre (validé par le demandeur le 2026-12-31)
- `packages/drwil/templates/common/base/AGENTS.md` — la même ligne, dans le gabarit (validé par le demandeur le 2026-12-31)
- `.drwil/ia-first.json` — un contrôle par contrat créé ; aucun retiré ni réduit (validé par le demandeur le 2026-12-31)
- `taille-kit` — déclaré « d'abord » ; commande et fichiers inchangés (validé par le demandeur le 2026-12-31)
- `miroirs-gabarit` — déclaré « d'abord » ; commande et fichiers inchangés (validé par le demandeur le 2026-12-31)
- `tests-contrats` — déclaré « d'abord » ; commande et fichiers inchangés (validé par le demandeur le 2026-12-31)
- `lint` — déclaré « d'abord » ; commande et fichiers inchangés (validé par le demandeur le 2026-12-31)
- `taille-fichiers` — déclaré « d'abord » ; commande et fichiers inchangés (validé par le demandeur le 2026-12-31)
- `packages/drwil/test/kit-consignes.test.mjs` — le test de QUA-204 juge chaque forme d'envoi, autorisée, demandée ou refusée, au lieu de
  la seule règle générale ; aucun test retiré (validé par la preuve et le relecteur le 2027-01-01)
- `packages/drwil/test/kit-hooks.test.mjs` — `merge` et `rebase` toujours en demande ; les envois sont jugés par le test de QUA-204 ;
  aucun test retiré (validé par la preuve et le relecteur le 2027-01-01)
- `QUA-119` — ancien critère : « Source de vérité : `.githooks/engine.mjs` (`startParallel`) » — raison : la fonction passe telle quelle
  dans `.githooks/engine-order.mjs` (si présent) ; la règle ne change pas (validé par la preuve et le relecteur le 2027-01-01)
- `.githooks/state.test.mjs` — tests du nouvel ordre de fin de chantier et du critère montré en entier ; aucun test retiré
  (validé par la preuve et le relecteur le 2027-01-01)
- `QUA-063` — ancien critère : « Manuel : l'attestation de chaque ligne par l'humain (colonne « Attested by the human »), après un essai
  du banc sur son poste » — raison : part humaine retirée ; la matrice et son test restent, elle dit « non essayé en réel » de ce qui ne
  l'a pas été, et les essais faits gardent leur date (validé par le demandeur le 2026-12-31)
- `QUA-064` — ancien critère : « Manuel : un `/drwil-start` tapé dans Copilot CLI interactif lance un chantier » — raison : même
  décision ; code et test d'installation gardés (validé par le demandeur le 2026-12-31)
- `QUA-066` — ancien critère : « Manuel : approuver le dossier dans une session Gemini CLI interactive » — raison : même décision ; code
  et test d'installation gardés (validé par le demandeur le 2026-12-31)
- `QUA-069` — ancien critère : « Un essai sous Copilot CLI réel, fait par l'humain, enchaîne deux fiches prêtes lancées d'un seul
  sondage » — raison : même décision ; ce contrat n'est que cet essai et n'a aucun contrôle : il est retiré (champ « Retiré »), son texte
  condensé au journal, et la matrice dit l'enchaînement « non essayé en réel » (validé par le demandeur le 2026-12-31)
- `QUA-023` — ancien critère : « elle ne vaut que si rien n'est affaibli (QUA-364) » — raison : accordé à QUA-365 et QUA-383, sauf
  l'affaiblissement dont l'humain a accepté la puce exacte ; aucun code changé (validé par la preuve et le relecteur le 2027-01-01)
- `QUA-253` — ancien critère : « une limite bloquante ou liée se traite dans le chantier si rien n'est affaibli (QUA-364) » — raison :
  même exception ; aucun code changé (validé par la preuve et le relecteur le 2027-01-01)
- `.githooks/state-limits-texts.mjs` — la même exception dans le rappel sur les limites, en français et en anglais ; aucun code changé
  (validé par la preuve et le relecteur le 2027-01-01)
- `docs/recipes/review-before-closing.md` — la même exception pour une limite bloquante ou liée (validé par la preuve et le relecteur le
  2027-01-01)
- `QUA-060` — ancien critère : « l'essai sur l'outil réel est un geste du poste, attesté par QUA-063 » — raison : QUA-063 ne s'atteste
  plus, la matrice date l'essai ; règle inchangée (validé par la preuve et le relecteur le 2027-01-01)
- `QUA-067` — ancien critère : « l'essai réel du banc sur Gemini est attesté par QUA-063 » — raison : la même ; règle inchangée (validé
  par la preuve et le relecteur le 2027-01-01)
- `.githooks/briefs-criteria.mjs` — le libellé d'un critère garde tous ses mots ; seule la preuve en fin de critère en est ôtée ; la
  preuve lue et l'empreinte d'acceptation ne changent pas (validé par la preuve et le relecteur le 2027-01-01)
- `.githooks/close.test.mjs` — test du critère entier dans la preuve de clôture ; aucun test retiré (validé par la preuve et le
  relecteur le 2027-01-01)
- `.githooks/acceptance-sheet.test.mjs` — le même dans la feuille de recette ; aucun test retiré (validé par la preuve et le relecteur
  le 2027-01-01)
- `.githooks/weakening-accord.test.mjs` — un test de QUA-383 lit l'exception dans les deux règles ; aucun test retiré (validé par la
  preuve et le relecteur le 2027-01-01)
- `.githooks/run-checks-lock.mjs` (si présent) — fichier neuf : une seule passe à la fois par dossier ; appelé par
  `.githooks/run-checks.mjs`, et par `drwil verify` à travers `.githooks/engine.mjs` (validé par la preuve et le relecteur le 2027-01-01)
- `.githooks/contract-tests.mjs` — n'efface plus les fichiers d'une passe encore en cours (validé par la preuve et le relecteur le
  2027-01-01)
- `QUA-004` — ancien critère : « cible 100 % — voir » suivi du renvoi à l'intention de couverture — raison : intention retirée avec
  l'index ; le renvoi mène au journal, la cible et les seuils ne changent pas (validé par la preuve et le relecteur le 2027-01-01)
- `QUA-077` — ancien critère : sa raison citait une intention retirée — raison : renvoi corrigé, règle inchangée (validé par la preuve et
  le relecteur le 2027-01-01)
- `QUA-106` — ancien critère : sa preuve citait l'intention de la campagne, retirée — raison : renvoi corrigé, règle inchangée (validé par
  la preuve et le relecteur le 2027-01-01)
- `QUA-165` — ancien critère : sa preuve citait une intention retirée — raison : renvoi corrigé, règle inchangée (validé par la preuve et
  le relecteur le 2027-01-01)
- `QUA-194` — ancien critère : sa limite connue citait l'intention de couverture, retirée — raison : renvoi corrigé, règle inchangée
  (validé par la preuve et le relecteur le 2027-01-01)
- `.claude/hooks/bash-guard.mjs` — demande aussi l'accord pour tout envoi autre que l'envoi simple d'une branche `workstream/` ou
  `cadrage/` ; ses refus et ses autres demandes ne changent pas (validé par la preuve et le relecteur le 2027-01-01)
- `.claude/hooks/push-guard.mjs` (si présent) — fichier neuf : reconnaît un envoi dans une commande (validé par la preuve et le relecteur
  le 2027-01-01)
- `.claude/hooks/attestation-shell.mjs` — lit les chaînes `$'…'` et `$"…"` comme le shell : mal fermées, elles cachaient la suite de la
  commande à la garde des attestations (validé par la preuve et le relecteur le 2027-01-01)
- `.claude/hooks/shell-split.mjs` — même défaut pour le saut des hooks : lit aussi `$'…'`, `$"…"`, les commentaires, les heredocs et les
  lignes coupées comme le shell ; aucun refus retiré (validé par la preuve et le relecteur le 2027-01-01)
- `packages/drwil/test/claude-hooks.test.mjs` — tests de cette demande ; aucun test retiré (validé par la preuve et le relecteur le
  2027-01-01)
- `docs/ia-first/7-scoping-reminder.md` — la garde décrite demande aussi ces envois (validé par la preuve et le relecteur le 2027-01-01)

## 2. Hors périmètre

- Les fichiers livrés dans un projet : `docs/projects/hooks-livres-regroupes.md`.
- Toucher à la CI, au nombre de tests, ou à la liste des fichiers que lit chaque contrôle.
- Mesurer en continu les durées dans l'outil : la mesure avant et après se fait à la main, avec la méthode ci-dessus.

## 3. Contraintes

- Un contrôle non exécuté n'a pas réussi (`QUA-013`) et rien n'est sauté (`QUA-019`) : ce qui n'est pas joué au commit est dit, et a été
  ou sera joué par la passe complète, l'envoi et la CI.
- La preuve de clôture garde sa règle : elle ne reprend un verdict que sur un arbre identique (`QUA-140`).
- Laisser les tests des hooks de côté au commit s'appuie sur la liste des fichiers qu'ils lisent (`SELF_TEST_PATHS`). Un test qui lirait
  un fichier absent de cette liste ne serait joué qu'à la passe complète suivante ou en CI. Le sujet
  `docs/intentions/reprise-par-controle-limites.md` reste donc ouvert.
- Arrêter la passe au premier échec court montre moins d'échecs à la fois : un second échec peut n'apparaître qu'au passage suivant.

## 4. Décisions

- 2026-12-30, demandeur : nettoyer ce qui ralentit et vider l'index avant le pilote.
- 2026-12-31, demandeur, sondage du chat : « Oui, les trois » (tests rejoués), « Oui, ses branches seules » (envoi), « Oui, garder 27
  sujets » (index) ; puis trois sujets gardés sont repris ailleurs : le 13 par le chantier
  « attestations et relecteur », clos le 2026-12-31 (au journal), les 59 et 60 par le chantier « installation dans un dépôt vide »,
  clos le 2027-01-01 (au journal), leurs deux intentions retirées.
- 2026-12-31, demandeur, dans le chat, sur les autres outils que Claude Code : « oui, retire ces essais mais reste compatible ». Repris
  par le lot 5 pour QUA-063 et QUA-066, et du même genre QUA-064 et QUA-069.

### Étapes retirées (acceptées le 2026-12-31)

| Étape | Fait mesuré | Ce que perd l'utilisateur | Toujours couvert par | Gain attendu | Risque |
|---|---|---|---|---|---|
| Tests des hooks au commit de clôture | 6:46, 7:28 et 6:21 ; ces trois commits ne changent que des documents et la ligne de consommation, qu'aucun de ces tests ne lit | rien : ils sont dits « non exécutés » | dernier commit de code, contrôles de l'envoi, CI | environ 7 min par chantier | faible : la liste des fichiers lus existe déjà et n'est pas réduite |
| Tests longs joués alors qu'un contrôle court a déjà échoué | 8:21 et 6:33 (deux commits), 11 min au plus (une passe) ; tous sur `attestations-avant-release` | les autres échecs ne sont pas montrés du même coup | rien n'est accepté : la passe reste refusée, et tout est joué à la suivante | 7 min par échec court | faible |
| Preuve qui rejoue tout après la passe complète | 9:07 contre 0:11 : dans le premier cas, l'activité avait changé entre la passe et la preuve | rien | la passe complète, reprise sur l'arbre identique | environ 9 min quand l'ordre était mauvais | faible : consigne d'ordre, la règle de reprise ne change pas |
| Envoi qui rejoue tout quand aucune passe complète n'a précédé la preuve | 7:22, 312 contrôles, juste après une preuve verte | rien | la passe complète, dont l'envoi reprend les verdicts | environ 7 min quand elle manquait | aucun : même consigne d'ordre |

Avec ces changements, les trois chantiers auraient gagné environ 15, 31 et 6 min, soit 52 min sur 3 h 55 (22 %). C'est un calcul sur les
durées ci-dessus, pas un essai.

Écarté : reprendre au commit les verdicts de la passe qui vient de finir. Le seul cas qui y ressemblait (`cc165216`, 7:54) avait changé
le registre des contrats entre les deux, donc rejouer était justifié.

### Attente à l'envoi (envoi autorisé, accepté le 2026-12-31)

Trois envois ont attendu 5 h 33 (`attestations-avant-release`), 52 min puis 1 h 01 (`du-cadrage-au-lancement-unique`), alors que leurs
contrôles durent quelques secondes. Tous ont repris au retour du demandeur. Cause probable, non prouvée : la demande d'autorisation avant
chaque `git push`, restée sans réponse. C'est le plus gros retard mesuré. Ce qui protège encore : les contrôles de l'envoi, la branche
principale protégée par la forge, la PR et sa CI. Un projet sans protection de branche garde la demande pour sa branche principale.

### Étapes gardées, et pourquoi

- **Contrôles touchés à chaque commit de code** : trois commits refusés à raison sur ces chantiers.
- **Une passe complète et la preuve avant la clôture** : seule preuve de la clôture.
- **CI complète** : seule à jouer les couvertures et le paquet installé.
- **Rejeu avec les hooks de la branche principale** : 7 à 11 s, seule protection contre une PR qui affaiblit ses propres contrôles.
- **Couverture du code modifié en CI** : elle relance les tests des hooks déjà joués pour la couverture (119 à 147 s), en parallèle du
  reste. Gain réel sur la durée non établi : non retenu.
- **CI lancée deux fois quand la PR s'ouvre plus de quelques secondes après l'envoi** (PR #514) : coûte des machines, pas d'attente.

### Index

La liste acceptée couvrait chacun des 115 sujets ouverts, avec sa raison ; le lot 3 l'a condensée au journal (2027-01-01, « l'index ne
garde que les sujets choisis ») puis supprimée.

## 5. Points à trancher

Aucun.

## 6. Increments

- **Lot 1 — les tests joués pour rien** [IA] : tests en échec d'abord : commit de clôture type, commit qui touche un fichier lu par les
  tests des hooks, contrôle court en échec, contrôle court non exécuté, aucun contrôle déclaré « d'abord », passe en série et en
  parallèle, CI ; puis le code. Critère de sortie : sur une copie de ce dépôt, un commit de clôture type passe en moins de 30 s, un
  commit au fichier trop long est refusé en moins de 30 s, et l'envoi qui suit joue ou reprend chaque contrôle.
- **Lot 2 — l'ordre de fin et l'envoi** [IA] : consignes, sous-agent, rappel d'état, autorisation d'envoi et ses refus testés sur le
  réglage livré ; recette réelle : paquet de la branche en mise à jour sur une copie d'adoptant (`outils/recette-adoptant.mjs`). Critère
  de sortie : la clôture de ce chantier suit l'ordre, et ses durées sont comparées au tableau de la section 1, dans le journal.
- **Lot 3 — l'index** [IA] : appliquer la liste confirmée ; supprimer les fiches et intentions retirées, leurs renvois et l'historique de
  l'index ; raisons au journal ; les sujets gardés pour après le pilote ne sont plus dits « prêts », pour que « Toutes les fiches
  prêtes » ne lance que la suite. Critère de sortie : `node .githooks/check-docs.mjs` sans erreur, et la liste des fiches prêtes ne
  contient que la suite en cours.
- **Lot 4 — jugement** [humain] : le demandeur confirme que l'index est celui qu'il a choisi (attestation due avant la release).
- **Lot 5 — ce qui reste à accorder** [IA] : tests en échec d'abord, puis quatre points indépendants.
  (a) Essais des autres outils : part humaine retirée de QUA-063, QUA-064 et QUA-066 ; QUA-069 retiré par le champ « Retiré » (jamais
  effacé du registre : des preuves de clôture le citent) ; matrice, tableau de tri (`outils/tri-des-preuves-humaines.md`, lu par le test de
  QUA-374) et `docs/features.md` accordés ; code et tests automatiques gardés.
  (b) Critère entier : `acceptanceCriteria` ôte du libellé le dernier nom de code, même au milieu d'une phrase (« par `foo` et la suite »
  devient « par et la suite »). L'empreinte d'acceptation est calculée ailleurs (`.githooks/state-acceptance-bullets.mjs`) : elle ne doit
  pas changer, un test compare une acceptation d'avant.
  (c) QUA-023 et QUA-253 accordés à QUA-365 et QUA-383.
  (d) Passes simultanées, constaté le 2027-01-01 : `.githooks/run-checks.mjs` efface `.drwil/evidence/passe` (si présent) en finissant, et
  `.githooks/contract-tests.mjs` les dossiers des autres passes en démarrant ; l'autre passe perd ses fichiers (ENOENT). Vaut aussi pour
  `drwil verify`, qui joue par le même moteur. Un verrou laissé par une passe tuée ne bloque pas la suivante.
  Critère de sortie : les tests des quatre points passent ; en réel, deux passes lancées ensemble sur une copie de ce dépôt ne perdent
  aucun fichier ; `node .githooks/state.mjs poll accept` ne dit modifié aucun critère accepté avant ce lot et resté identique.

## 7. Reprise

- **Lot 1 fait** (2027-01-01 ; QUA-391, QUA-392). Essai réel sur une copie de ce dépôt, hooks
  lancés à la main (le garde-fou refuse de les activer dans une copie) : commit de clôture type 1,5 s, contre 393 s avec le code d'avant ;
  recette trop longue d'une ligne avec du code, refusée en 1,8 s, 368 contrôles dits non exécutés ; envoi suivant 449 s, tout joué sauf
  les cinq contrôles confiés à la CI, dits tels. Les 367 contrôles d'avant sont inchangés, `first` à part.
- **Lot 2 fait** (2027-01-01 ; QUA-393, QUA-204) : ordre de fin écrit à un seul endroit (`docs/ia-first/7-starting-and-closing.md`,
  « Order of the end »), les autres consignes y renvoient ; envoi d'une branche `workstream/` ou `cadrage/` sans demande, 92 formes
  d'envoi jugées par le vrai Claude Code (11 passées, 78 demandées, 3 refusées) ; `taille-fichiers` déclaré « d'abord » (0,14 s).
  Recette réelle : paquet de la branche en mise à jour sur une copie d'adoptant, commitée en 2,5 s, arbre propre, `doctor` sain,
  aucun contrat en échec de plus qu'avant la mise à jour (les 16 échecs de la copie y étaient déjà).
- **Lot 3 fait** (2027-01-01 ; QUA-394) : index de 110 à 24 lignes ouvertes, 15 fiches et 63 intentions supprimées, raisons au journal
  (« l'index ne garde que les sujets choisis »). Fiches prêtes : celle-ci et `docs/projects/hooks-livres-regroupes.md`, un test le garde.
  Hors de la liste acceptée, à juger par le demandeur : la ligne de `docs/intentions/doctor-annonce-toutes-les-attestations.md`, notée
  après l'accord, et `docs/intentions/fichiers-charges-courts.md`, sans ligne, dont les points sont livrés.
- **Lot 5 fait** (2027-01-01 ; QUA-063, QUA-383, QUA-395, QUA-396). Critère entier : QUA-395 ; une passe à la fois : QUA-396. Essai réel
  sur une copie de ce dépôt : une passe complète lancée, puis une autre, `drwil verify` et un commit, tous trois refusés dans la seconde ;
  la première a fini en 8 min 40 sans perdre un fichier (un seul échec, réel : un nom de test abîmé par ce lot, rétabli). Une passe tuée, ses tests encore vivants, n'a pas bloqué la suivante.
  Windows et macOS : par les tests, à la release. Le rappel sur les limites et la recette de relecture portent la même exception que
  QUA-253 ; QUA-060 et QUA-067 ne disent plus leur essai attesté par QUA-063.
- **Relecture du diff** (2027-01-01, deux passes) : trois défauts mineurs, corrigés : aucun test ne lisait au registre que les contrats
  des autres outils sont sans part humaine ; QUA-396 disait que la passe refusée n'écrit rien, alors que `verify --evidence` laisse une
  évidence en erreur ; un cas de test faux sous Windows. Seconde passe : rien.
- **Désaccord du relecteur, corrigé** (2027-01-01 ; QUA-204) : un envoi qu'aucune règle de demande ne nommait (autre branche, autre
  distant, `-qf`…) suivait le mode d'autorisation choisi. La garde des commandes shell le demande dans tous les modes. Second
  désaccord : une chaîne `$'…\'…'` mal fermée cachait l'envoi qui suivait ; la garde ne lit plus finement le shell, elle refuse toute
  commande composée où un envoi figure, et l'agent relance l'envoi seul. La garde des attestations avait le même défaut, corrigé.
  La garde du saut des hooks (QUA-114, `.claude/hooks/shell-split.mjs`) aussi, corrigé : une seule lecture de `$'…'` pour les trois.
  Cette lecture prenait `$$'` pour `$'` : corrigé, et l'ancienne lecture est gardée en plus, un refus de l'une suffit. Jugé par bash sur
  120 000 commandes tirées au hasard : aucune de celles qu'il lance et que `master` refusait ne passe. Essai réel : 117 commandes, mêmes décisions en `default`,
  `acceptEdits` et `auto`, et avec `Bash` entier autorisé. Non essayé : `bypassPermissions`, refusé à l'utilisateur root. L'envoi d'une
  branche `detour/` ou `release/` reste demandé : la puce acceptée ne nomme que `workstream/` et `cadrage/`.
- **Preuve qui rejoue, consigne corrigée** (2027-01-01 ; QUA-393) : après la passe de 15 h 08, la preuve a rejoué 131 contrôles (5 min 04)
  au lieu de 2. La passe avait elle-même repris ces verdicts d'une passe plus ancienne (« fichiers du contrôle inchangés », QUA-141), et la
  preuve de clôture n'accepte que ceux joués sur l'arbre identique (QUA-140). Au lot 5, le moteur venait de changer : la passe avait
  tout joué, en 8 min 40. La passe de la fin se lance donc par `node .githooks/run-checks.mjs --tout-rejouer` ; les règles de reprise ne
  changent pas. Gain à mesurer à la clôture de cette fiche.
- **Défaut de la PR #520, corrigé** (2027-01-01 ; QUA-396) : le verrou créait `.drwil/evidence` et le laissait, alors que
  `verify --agent` n'écrit rien. Il retire à sa fin les dossiers qu'il a créés, s'ils sont vides. Le test d'origine, sans ID de contrat,
  n'est joué qu'en CI ; la même vérification est maintenant aussi dans un test de QUA-396, joué au commit. La réouverture rend la fiche, pas sa ligne dans
  l'index : rétablie à la main (QUA-394), à retirer de nouveau à la clôture.
- **Limites** : une passe tuée laisse le dossier créé pour son verrou ; une réponse à un sondage d'attestation lue pendant qu'une passe tourne est refusée, à redonner ensuite ; deux conteneurs
  qui partagent un dossier ne se voient pas.
- **Renvois laissés** : `outils/miroirs.json` (ligne « kit-tests ») cite une fiche retirée ; le corriger ferait tomber l'attestation de
  QUA-018, encore valable. Une ancienne preuve (`docs/preuves/drwil-serve.md`) et deux anciennes notes aussi, non réécrites.
- **Relecteur, à faire avant VERIFY** : les puces « validé par la preuve et le relecteur » (dont QUA-004, QUA-077, QUA-106, QUA-165 et
  QUA-194, simples renvois corrigés) n'ont pas encore son accord.
- **Travail non commité** : aucun.
- **À savoir** : un commit de documentation seule ne joue toujours pas `taille-kit` (QUA-035), l'envoi le dit alors en premier. Les
  tests des fichiers `packages/drwil/test/kit-*.test.mjs` sont un inventaire figé (QUA-315) : un cas de plus entre dans un test existant.
  Après un commit en échec, `.githooks/wait-command.mjs` peut rendre d'abord l'ancien verdict : vérifier `git log`, puis relancer.
- **Durées de la clôture, à comparer au tableau de la section 1** : suivre l'ordre, puis relever en min:s (1) le dernier commit de code et
  le commit de clôture, du lancement à la date du commit ; (2) la passe complète, du lancement à la fin de
  `.drwil/evidence/run-checks.log` (si présent) ; (3) la preuve, de même, avec le nombre de contrôles « repris » et « rejoués » que dit
  `verify --agent` ; (4) les contrôles de l'envoi et le temps entre la demande d'envoi et son départ (attendu : aucune attente). Une
  ligne de plus au tableau, recopiée au journal ; dire à part toute passe refaite et pourquoi.
- **Prochaine étape** : sondage d'acceptation (`node .githooks/state.mjs poll accept`), posé par la session principale : les quatre critères
  du lot 5, et les puces « validé par le demandeur » que l'acceptation du lancement n'a pas enregistrées (`QUA-035`, `QUA-204`, les cinq
  contrôles déclarés « d'abord », `QUA-063`, `QUA-064`, `QUA-066`, `QUA-069`). Puis le relecteur, la preuve reprise et la clôture, dans
  l'ordre de `docs/ia-first/7-starting-and-closing.md`. Le lot 4 est humain : attester QUA-394 avant la release.
