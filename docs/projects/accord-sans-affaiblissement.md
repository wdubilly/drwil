# Projet : l'agent continue seul quand une preuve et un relecteur disent que rien n'est affaibli

**Statut** : cadré le 2026-12-30, tranché par le demandeur le même jour.
**Risque** : HIGH
**Maturité** : prêt
**Intention** : `docs/intentions/full-ia-sans-perte.md` (volet 2)

<!-- scope
files:
  - packages/drwil/templates/common/base/.githooks/weakening.mjs
  - packages/drwil/templates/common/base/.githooks/weakening-texts.mjs
  - packages/drwil/templates/common/base/.githooks/weakening-tests.mjs
  - packages/drwil/templates/common/base/.githooks/weakening-checks.mjs
  - packages/drwil/templates/common/base/.githooks/weakening-contracts.mjs
  - packages/drwil/templates/common/base/.githooks/weakening-ci.mjs
  - packages/drwil/templates/common/base/.githooks/weakening-accord.mjs
  - packages/drwil/templates/common/base/.githooks/weakening-accord-texts.mjs
  - packages/drwil/templates/common/base/.githooks/weakening-register.mjs
  - packages/drwil/templates/common/base/.githooks/weakening-bullets.mjs
  - packages/drwil/templates/common/base/.githooks/weakening-branch.mjs
  - .githooks/weakening.test.mjs
  - .githooks/weakening-accord.test.mjs
  - .githooks/weakening-branch.test.mjs
  - packages/drwil/templates/common/base/.githooks/scope-gate.mjs
  - packages/drwil/templates/common/base/.githooks/scope-gate-texts.mjs
  - packages/drwil/templates/common/base/.githooks/scope-gate-trailer.mjs
  - .githooks/scope-gate.test.mjs
  - packages/drwil/templates/common/base/.githooks/detour.mjs
  - packages/drwil/templates/common/base/.githooks/detour-rules.mjs
  - packages/drwil/templates/common/base/.githooks/detour-texts.mjs
  - .githooks/detour.test.mjs
  - packages/drwil/templates/common/base/.githooks/state-limits.mjs
  - packages/drwil/templates/common/base/.githooks/state-limits-texts.mjs
  - .githooks/close-limits.test.mjs
  - packages/drwil/templates/common/base/.githooks/close-journal.mjs
  - packages/drwil/templates/common/base/.githooks/close-texts.mjs
  - packages/drwil/templates/common/base/.githooks/state-messages-fr.mjs
  - packages/drwil/templates/common/base/.githooks/state-messages-en.mjs
  - .githooks/state.test.mjs
  - packages/drwil/templates/common/tools/claude/.claude/hooks/limit-poll.mjs
  - packages/drwil/templates/common/tools/claude/.claude/agents/drwil-reviewer.md
  - packages/drwil/templates/common/tools/claude/.claude/skills/start-a-workstream/SKILL.md
  - packages/drwil/src/criteria.ts
  - packages/drwil/src/criteria-texts.ts
  - packages/drwil/test/kit-verify.test.mjs
  - packages/drwil/test/kit-consignes.test.mjs
  - .drwil/ia-first.json
  - docs/contracts.md
  - docs/architecture.md
  - packages/drwil/templates/common/base/docs/projects/kit-mechanics.md
  - packages/drwil/templates/common/base/docs/ia-first/7-governance-state.md
  - packages/drwil/templates/common/base/docs/ia-first/7-starting-and-closing.md
  - packages/drwil/templates/common/base/docs/ia-first/8-conduct-rules.md
  - packages/drwil/templates/common/base/docs/recipes/corriger-un-defaut.md
  - packages/drwil/CHANGELOG.md
  - AGENTS.md
  - packages/drwil/templates/common/base/AGENTS.md
  - packages/drwil/templates/common/base/.githooks/state-context-texts.mjs
  - packages/drwil/templates/common/base/docs/projects/model-brief.md
  - packages/drwil/templates/common/base/docs/recipes/review-before-closing.md
  - packages/drwil/templates/common/base/docs/recipes/working-with-branches.md
-->

(Un fichier du gabarit couvre sa copie installée. Les découpes au plafond de 200 lignes se listent au lot qui les crée.)

## 1. Besoin

Un contrat modifié, un périmètre élargi ou un détour arrêtent l'agent jusqu'au oui du demandeur : 14 chantiers, 24 en partie et
10 détours sur 65 (relevé du 2026-12-08). Le plus souvent, rien n'est affaibli et la réponse est oui. L'agent doit continuer seul dans
ce cas, et ne s'arrêter que sur un affaiblissement ou un doute.

## Critères d'acceptation

- Un contrôle dit « rien n'est affaibli » ou nomme chaque affaiblissement : test de contrat retiré, sauté ou à moins d'assertions,
  seuil baissé, contrôle retiré ou à chemins réduits, contrat retiré, preuve automatique devenue manuelle, étape de CI retirée ou
  rendue facultative ; une lecture impossible compte comme un affaiblissement — `QUA-364`
- Sans affaiblissement et avec l'accord du relecteur, un contrat modifié, un élargissement lié au problème et un détour passent sans
  attendre l'humain ; sinon l'humain est demandé comme aujourd'hui — `QUA-365`
- L'accord du relecteur porte sur le diff exact qu'il a lu : un octet changé ensuite le fait tomber — `QUA-366`
- L'entrée du journal dit chaque accord donné sans l'humain et sur quel fait — `QUA-367`
- La CI rejoue le contrôle avec les règles de la branche principale : une PR ne peut pas l'assouplir pour elle-même — `QUA-113`

## Contrats modifiés

- `QUA-023` — ancien critère : un contrat modifié est « validé par le demandeur au cadrage » — raison : la preuve et le relecteur
  valent accord si rien n'est affaibli (validé le 2026-12-30)
- `QUA-050` — ancien critère : un détour qui change les règles attend le oui de l'humain — raison : même règle (validé le 2026-12-30)
- `QUA-117` — ancien critère : un correctif de réouverture qui change les règles attend ce oui — raison : même règle (validé le
  2026-12-30)
- `QUA-253` — ancien critère : toute limite hors cadre est soumise à l'humain — raison : une limite bloquante ou liée se traite
  seule sous la même preuve ; une périphérique devient une intention sans question (validé le 2026-12-30)
- `.githooks/weakening.mjs` — module neuf : dit « rien n'est affaibli » ou nomme chaque affaiblissement (validé par le demandeur
  le 2026-12-30)
- `.githooks/weakening-texts.mjs` — module neuf : ses messages, en français et en anglais (validé par le demandeur le 2026-12-30)
- `.githooks/weakening-tests.mjs` — découpe du module neuf : tests retirés, sautés, à moins d'assertions (validé par le demandeur le 2026-12-30)
- `.githooks/weakening-checks.mjs` — découpe du module neuf : contrôles, seuils et réglages (validé par le demandeur le 2026-12-30)
- `.githooks/weakening-contracts.mjs` — découpe du module neuf : contrats du registre (validé par le demandeur le 2026-12-30)
- `.githooks/weakening-ci.mjs` — découpe du module neuf : jobs et étapes de la CI (validé par le demandeur le 2026-12-30)
- `.githooks/weakening.test.mjs` — tests neufs du module (validé par le demandeur le 2026-12-30)
- `.githooks/weakening-accord.mjs` — découpe du module neuf : l'accord du relecteur, lié au diff exact (validé par le demandeur
  le 2026-12-30)
- `.githooks/weakening-accord-texts.mjs` — découpe du module neuf : messages de l'accord et de la CI (validé par le demandeur
  le 2026-12-30)
- `.githooks/weakening-register.mjs` — découpe du module neuf : fichier local des accords et des limites réglées seules (validé par le demandeur
  le 2026-12-30)
- `.githooks/weakening-bullets.mjs` — découpe du module neuf : lecture des puces de « Contrats modifiés » (validé par le demandeur
  le 2026-12-30)
- `.githooks/weakening-branch.mjs` — découpe du module neuf : le contrôle rejoué avec les règles de la branche principale (validé par le demandeur
  le 2026-12-30)
- `.githooks/weakening-accord.test.mjs` — tests neufs de l'accord (validé par le demandeur
  le 2026-12-30)
- `.githooks/weakening-branch.test.mjs` — tests neufs du rejeu (validé par le demandeur
  le 2026-12-30)
- `.githooks/scope-gate.mjs` — la preuve et l'accord du relecteur valent le oui attendu si rien n'est affaibli (validé par le
  demandeur le 2026-12-30)
- `.githooks/scope-gate-trailer.mjs` — découpe de la barrière au plafond de 200 lignes : `addTrailer` déplacée telle quelle
  (validé par le demandeur le 2026-12-30)
- `.githooks/scope-gate-texts.mjs` — messages de ce refus et de cet accord (validé par le demandeur le 2026-12-30)
- `.githooks/scope-gate.test.mjs` — cas ajoutés sur cet accord ; aucun retiré (validé par le demandeur le 2026-12-30)
- `.githooks/detour.mjs` — un détour ou une réouverture sans affaiblissement passe sans attendre l'humain (validé par le
  demandeur le 2026-12-30)
- `.githooks/detour-rules.mjs` — fonctions lues par le module neuf (validé par le demandeur le 2026-12-30)
- `.githooks/detour-texts.mjs` — messages de cet accord (validé par le demandeur le 2026-12-30)
- `.githooks/detour.test.mjs` — cas ajoutés sur cet accord ; aucun retiré (validé par le demandeur le 2026-12-30)
- `.githooks/state-limits.mjs` — une limite bloquante ou liée se traite seule sous la même preuve (validé par le demandeur le
  2026-12-30)
- `.githooks/state-limits-texts.mjs` — la consigne correspondante (validé par le demandeur le 2026-12-30)
- `.githooks/close-limits.test.mjs` — cas ajoutés sur les limites traitées seules et les périphériques ; aucun retiré (validé par
  le demandeur le 2026-12-30)
- `.githooks/close-journal.mjs` — l'entrée du journal dit chaque accord donné sans l'humain et sur quel fait (validé par le
  demandeur le 2026-12-30)
- `.githooks/close-texts.mjs` — messages de cette entrée (validé par le demandeur le 2026-12-30)
- `.githooks/state-messages-fr.mjs` — rappels de BUILD et du sondage des limites (validé par le demandeur le 2026-12-30)
- `.githooks/state-messages-en.mjs` — les mêmes rappels, en anglais (validé par le demandeur le 2026-12-30)
- `.githooks/state.test.mjs` — cas ajoutés sur ces rappels ; aucun retiré (validé par le demandeur le 2026-12-30)
- `AGENTS.md` — phrases sur les limites, les détours et les réouvertures, alignées sur `QUA-364` à `QUA-368` ; ancien critère : l'humain
  est toujours demandé (validé par le demandeur le 2026-12-30, réponse transmise par la session principale)
- `packages/drwil/templates/common/base/AGENTS.md` — les mêmes phrases, en anglais (validé par le demandeur le 2026-12-30, même réponse)
- `.githooks/state-context-texts.mjs` — rappel d'un chantier rouvert : même règle (validé par le demandeur le 2026-12-30, même réponse)

## 2. Hors périmètre

- Un relecteur d'un autre modèle ou d'un autre outil ; les tests de mutation.
- Le lancement d'un chantier, la mise en production, la publication : gestes humains.

## 3. Contraintes

- Le relecteur est un sous-agent au contexte neuf : il reçoit le diff et la fiche, jamais le raisonnement de l'auteur, et n'écrit rien.
- **Limite à dire telle quelle** : l'agent principal peut écrire lui-même l'accord du relecteur, qui est un fichier local. Le contrôle
  mécanique, rejoué en CI, est donc la seule vraie barrière ; l'accord du relecteur est une aide, pas une preuve d'identité.
- Un outil sans sous-agent garde les sondages d'aujourd'hui.
- `.githooks/scope-gate.mjs` et `packages/drwil/src/criteria.ts` sont à 200 lignes : la logique va dans le module neuf.

## 4. Décisions

- 2026-12-30, demandeur : « preuve + relecteur IA » remplace son oui, contrats compris ; un affaiblissement ou un doute lui revient.
- 2026-12-28, demandeur : après trois échecs sur le même problème, l'IA s'arrête et explique.

## 5. Points à trancher

Aucun.

## 6. Increments

- **Lot 1 — le contrôle « rien n'est affaibli »** [IA] : module neuf, tests d'abord, essayé sur les PR #499 à #509 pour voir ce qu'il
  aurait laissé passer. Critère de sortie : chaque cas du premier critère a un test qui échoue sans lui.
- **Lot 2 — le relecteur et l'accord** [IA] : sous-agent, accord lié au diff, branché sur les contrats modifiés, détours,
  réouvertures et limites. Critère de sortie : un vrai détour passe sans question, un détour qui affaiblit s'arrête.
- **Lot 3 — livraison** [IA] : gabarit, consignes, essai en mise à jour sur une copie d'un vrai projet.

## 7. Reprise

**Lot 1 fait** (2026-12-30) : `.githooks/weakening.mjs` et ses cinq modules, contrat `QUA-364`. Aucune barrière ne le lit encore.

Essai sur les PR fusionnées #499 à #509 (`node .githooks/weakening.mjs <fusion>^1..<fusion>`) :

| PR | Verdict | Juste ? |
|---|---|---|
| #500, #503 | rien n'est affaibli | oui : cadrage seul, aucune garde touchée |
| #499, #505, #506, #507, #508, #509 | à faire juger | oui : hooks, consignes, règles ou tests modifiés ; aucun test ni contrôle perdu |
| #501 | 2 affaiblissements | doute fondé : la machine de `kit-tests` et une ligne de la CI changent |
| #502 | 1 affaiblissement | faux, gardé : `release.testJobs` ajouté, réglage que le contrôle ne sait pas juger |
| #504 | 1 affaiblissement | faux, gardé : option `skip` écrite hors d'un test, lue par un seul test nouveau |

Corrigé pendant l'essai : un test nouveau qui se saute lui-même, `x.skip != …` et les fichiers de données ne sont plus pris pour des
tests sautés ; un fichier du gabarit et sa copie identique ne comptent qu'une fois. Aucun faux « propre » trouvé, ni sur ces PR ni
sur 19 modifications simulées de ce dépôt (18 affaiblissements ou doutes, tous nommés ou à juger ; un JSON reformaté, propre).

**Lot 2 fait** (2026-12-30) : `QUA-365` (accord), `QUA-366` (diff exact), `QUA-367` (journal), `QUA-368` (rejeu sur la branche) ;
`QUA-023`, `QUA-050`, `QUA-117` et `QUA-253` modifiés, avec leur ancien critère.

- Commande : `node .githooks/weakening-accord.mjs diff | record | limit`. Registre local : `.drwil/evidence/accords.json` (si présent).
- Essai dans un projet neuf, hooks actifs : un détour qui change un hook est refusé sans accord, passe avec, retombe pour un octet ;
  un détour qui baisse `newRequirements` est arrêté, comme le même changement sur une branche ordinaire.
- La CI n'a pas changé : `.githooks/scope-gate.mjs`, déjà rejoué par le job `checks`, appelle `.githooks/weakening-branch.mjs`, qui lit
  les modules de la branche principale. Sur la PR de ce chantier il dit « non exécuté » : la branche principale n'a pas encore le module.

**Lot 3, première étape faite** (2026-12-30) ; ni VERIFY, ni clôture, ni push. `lot next` n'est pas lancé.

- Consignes, recettes, modèle de fiche et rappel de réouverture disent la nouvelle règle. `AGENTS.md`, celui du gabarit et
  `.githooks/state-context-texts.mjs` : sur le oui du demandeur, transmis par la session principale, pour les seules phrases des
  limites, des détours et des réouvertures.
- Chemins ajoutés au bloc scope : ces trois fichiers, `docs/projects/model-brief.md` (il interdisait toute validation en cours de
  route), `docs/recipes/review-before-closing.md` et `docs/recipes/working-with-branches.md`, dans le gabarit.
- Essai de livraison sur une copie de drwil_walk, passée de 0.11.4 à ce paquet (numéroté 0.11.5 pour l'essai) : 13 fichiers ajoutés,
  18 modifiés, aucun supprimé, aucun fichier du projet touché. Hooks actifs : règle changée refusée sans accord, acceptée avec ;
  refusée après un octet, sur un désaccord et sur un affaiblissement ; fin de détour refusée tant que le journal tait l'accord. Le
  rejeu par les règles de la branche principale refuse le même affaiblissement. Les verdicts du relecteur y sont écrits à la main.
- Couverture des hooks : les deux tests sautés le sont parce que cette machine tourne en root (`process.getuid() === 0`), où un dossier
  protégé reste modifiable. Joués sous un compte ordinaire : 97 tests sur 97, aucun sauté, `.githooks/engine-pass.mjs` à 100 %, la ligne 154
  de `.githooks/run-checks.mjs` couverte. Rien ne vient de ce chantier, rien n'a été changé.

Relecture avant clôture, passe 1 : deux constats MINOR, corrigés (la recette ne disait pas que toucher la fiche fait tomber l'accord ;
le changelog taisait qu'un projet installé garde son `AGENTS.md`). Passe 2, sur les corrections : rien.

Reste à faire :

- Lancer le vrai sous-agent `drwil-reviewer`, jamais essayé (session principale), puis `lot next`, VERIFY et la clôture.
- Limites connues : une puce « validé par le demandeur » qui nomme un fichier accepte tout affaiblissement de ce fichier, même si son
  texte dit « aucun retiré » (`QUA-368`) ; un affaiblissement que le demandeur a accepté dans la fiche empêche tout accord sur la même
  branche (le contrôle le nomme toujours) ; une étape de CI ou un réglage inconnu changés sont nommés dans le doute, donc demandent sa
  puce ; une branche qui déclare `.githooks/scope-gate.mjs` et n'y appelle plus le rejeu garde sa version en CI (`QUA-113`) : seule la
  relecture de la PR le voit.
