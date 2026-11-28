# Projet : publier une release en un seul geste, livré dans le kit

**Statut** : cadré le 2026-11-28.
**Risque** : HIGH
**Maturité** : prêt

<!-- scope
files:
  - packages/drwil/templates/common/optional/create-release/*
  - packages/drwil/templates/common/base/.githooks/acceptance-sheet-texts.mjs
  - packages/drwil/templates/common/base/.githooks/acceptance-sheet-works.mjs
  - packages/drwil/templates/common/base/.githooks/acceptance-sheet.mjs
  - packages/drwil/templates/common/base/.githooks/create-release-texts.mjs
  - packages/drwil/templates/common/base/.githooks/create-release-version.mjs
  - packages/drwil/templates/common/base/.githooks/create-release.mjs
  - packages/drwil/templates/common/base/.githooks/promote-release.mjs
  - packages/drwil/templates/common/base/.githooks/recette-note-texts.mjs
  - packages/drwil/templates/common/base/.githooks/recette-note.mjs
  - packages/drwil/templates/common/base/.githooks/release-review.mjs
  - packages/drwil/templates/common/base/.githooks/release-verdict-poll.mjs
  - packages/drwil/templates/common/base/.githooks/release-verdict.mjs
  - packages/drwil/templates/common/base/.githooks/release-gesture.mjs
  - packages/drwil/templates/common/base/.githooks/release-gesture-forge.mjs
  - packages/drwil/templates/common/base/.githooks/release-gesture-texts.mjs
  - .githooks/acceptance-sheet-texts.mjs
  - .githooks/acceptance-sheet-works.mjs
  - .githooks/acceptance-sheet.mjs
  - .githooks/acceptance-sheet.test.mjs
  - .githooks/create-release-texts.mjs
  - .githooks/create-release-version.mjs
  - .githooks/create-release.mjs
  - .githooks/create-release.test.mjs
  - .githooks/promote-release.mjs
  - .githooks/promote-release.test.mjs
  - .githooks/recette-note-texts.mjs
  - .githooks/recette-note.mjs
  - .githooks/recette-note.test.mjs
  - .githooks/release-gesture-forge.mjs
  - .githooks/release-gesture-forge.test.mjs
  - .githooks/release-gesture-texts.mjs
  - .githooks/release-gesture-texts.test.mjs
  - .githooks/release-gesture.mjs
  - .githooks/release-gesture.test.mjs
  - .githooks/release-review.mjs
  - .githooks/release-review.test.mjs
  - .githooks/release-verdict-poll.mjs
  - .githooks/release-verdict.mjs
  - .githooks/release-verdict.test.mjs
  - packages/drwil/templates/common/base/.githooks/state.mjs
  - packages/drwil/templates/common/base/.githooks/state-texts.mjs
  - packages/drwil/templates/common/base/docs/recipes/create-a-release.md
  - packages/drwil/templates/common/tools/claude/.claude/skills/*
  - packages/drwil/templates/common/tools/claude/.claude/hooks/*
  - packages/drwil/templates/common/tools/claude/.claude/settings.json
  - .githooks/state.mjs
  - .githooks/state-texts.mjs
  - .githooks/state.test.mjs
  - docs/recipes/create-a-release.md
  - .claude/skills/*
  - .claude/hooks/*
  - .claude/settings.json
  - packages/drwil/src/*.ts
  - packages/drwil/test/*.mjs
  - outils/miroirs.json
  - AGENTS.md
  - README.md
  - docs/features.md
  - docs/architecture.md
  - docs/contracts.md
  - docs/projects/kit-mechanics.md
  - docs/projects/pending.md
  - docs/projects/journal.md
  - packages/drwil/CHANGELOG.md
  - .drwil/ia-first.json
  - packages/drwil/templates/common/base/.githooks/release-gesture-plan.mjs
  - packages/drwil/templates/common/base/.githooks/release-gesture-files.mjs
  - packages/drwil/templates/common/base/.githooks/scope-gate.mjs
  - packages/drwil/templates/common/base/.githooks/scope-gate-release.mjs
  - packages/drwil/templates/common/base/docs/ia-first/7-scope-barrier.md
  - docs/ia-first/7-scope-barrier.md
  - .githooks/release-gesture-plan.mjs
  - .githooks/release-gesture-files.mjs
  - .githooks/release-gesture-files.test.mjs
  - .githooks/release-gesture-plan.test.mjs
  - .githooks/scope-gate.mjs
  - .githooks/scope-gate-release.mjs
  - .githooks/scope-gate-release.test.mjs
  - packages/drwil/templates/common/base/.githooks/release-gesture-agreement.mjs
  - packages/drwil/templates/common/base/.githooks/state-validate.mjs
  - packages/drwil/templates/common/base/.githooks/state-messages-fr.mjs
  - packages/drwil/templates/common/base/.githooks/state-messages-en.mjs
  - .githooks/release-gesture-agreement.mjs
  - .githooks/release-gesture-agreement.test.mjs
  - .githooks/state-validate.mjs
  - .githooks/state-messages-fr.mjs
  - .githooks/state-messages-en.mjs
-->

## 1. Besoin

Demandeur, 2026-11-28 : « je voudrais faire des release en un geste », et « ça doit bénéficier aussi à l'adoptant dans
son kit ». Aujourd'hui, publier demande de préparer à part la version, le changelog, les documents et leur PR, puis
d'attendre la CI, de lancer l'essai à blanc, d'accorder la publication et de publier. La 0.11.2 est passée par une
fiche dédiée. Le module de release du kit n'est pas installé par défaut ; sa documentation décrit une copie manuelle,
et sur GitLab il ne pose que le tag.

Le tag est une commande Git ; la release (page, notes, fichiers joints) est un objet de la forge.

## Critères d'acceptation

(contrats à créer au lancement, avec leur champ **Origine**.)

- Une seule réponse humaine au lancement de `/drwil-release`, donnée en voyant la version proposée et son contenu, mène à la release publiée : version, changelog, documents, PR, fusion, CI, tag et release, sans autre geste — contrat à créer
- Rien n'est publié sans cette réponse ; l'agent ne peut ni la donner ni la remplacer — contrat à créer
- Au moindre échec (contrôle, CI, OS exigé, essai déclaré par le projet, version différente de celle annoncée, correctif de code nécessaire), rien n'est publié, l'accord est annulé et la cause est dite — `QUA-341`
- Une publication incomplète (tag posé sans release) n'est jamais annoncée comme réussie : code de sortie en échec et commande de rattrapage — `QUA-342`
- L'accord est enregistré par l'outil, lu par une session qui reprend, et effacé après la publication ou l'échec — contrat à créer
- Le parcours est installé par défaut, à l'installation comme à la mise à jour, sans rien publier ni écraser un fichier modifié par le projet — `QUA-340`
- Le parcours aboutit sur GitHub et sur GitLab, tag et release compris — contrat à créer
- Un vrai passage sur un projet d'essai de chaque forge publie une release en un geste [humain] — contrat `Manuel` à créer

## Contrats modifiés

- `QUA-098` — ancien critère : « Livré à tout projet avec le module de release (optionnel) » — raison : le module est installé par défaut ; l'examen exigé avant le tag ne change pas (validé le 2026-11-28)
- `QUA-200` — ancien critère : « Livré à tout projet avec le module de release (optionnel) » — raison : le module est installé par défaut ; la publication directe en solo ne change pas (validé le 2026-11-28)
- `QUA-268` — ancien critère : « Livré à tout projet avec le module de release (optionnel) » — raison : le module est installé par défaut ; la barrière des OS exigés ne change pas (validé le 2026-11-28)

## 2. Hors périmètre

- La publication npm.
- Le mode `team` : le verdict de recette reste un geste humain distinct ; le geste unique vaut pour `release.mode` à `solo`.
- La version d'une fiche fusionnée par squash dans la fiche de recette : `docs/projects/release-feu-vert-et-squash.md`.
- Un essai de montée qui joue la CI réelle d'un projet d'essai : ce chantier lance seulement la commande que le projet déclare, s'il en déclare une.

## 3. Contraintes

- Action visible de tous et difficile à reprendre : au moindre doute, ne pas publier (QUA-013) ; aucun contrôle sauté (QUA-019) ; jamais de commit direct sur la branche principale (QUA-017).
- Le sondage suit le socle des sondages préparés (QUA-235). Sans sondage dans l'outil, le geste se donne au terminal.
- Deux lectures de `.claude/hooks/prompt-hook.mjs` par une recherche ont été refusées le 2026-11-28, cause inconnue : l'éclaircir avec le demandeur avant de modifier ce fichier, sans contourner.
- Les essais réels publient sur des projets d'essai : les créer et y publier demande l'accord du demandeur, forge par forge.
- On édite le gabarit puis `npm run installer-depot` (QUA-018) ; textes en français et en anglais.

## 4. Décisions

(tranchées par le demandeur le 2026-11-28)

- La réponse au lancement vaut jusqu'à la publication, si tout est vert et si la version est celle annoncée.
- Le chantier passe avant les deux correctifs de la 0.11.3 et il est livré dans le kit.
- 1B : installé par défaut. 2B : GitHub et GitLab dès la première version.

## 5. Points à trancher

Aucun.

## 6. Increments

- **Lot 1 — module installé par défaut** [IA] : installation et mise à jour. Recette réelle : le tarball de la branche installé en mise à jour sur des copies d'adoptants (`outils/recette-adoptant.mjs`). Critère de sortie : tests verts.
- **Lot 2 — enchaînement et GitHub** [IA] : de la montée de version à la release, arrêts sûrs, publication incomplète signalée. Critère de sortie : tests verts avec une forge simulée.
- **Lot 3 — le geste** [IA] : sondage, accord enregistré, `/drwil-release`, recette. Critère de sortie : tests verts.
- **Lot 4 — GitLab** [IA] : même parcours, release comprise. Critère de sortie : tests verts avec une forge simulée.
- **Lot 5 — vrais passages** [humain] : une release en un geste sur un projet d'essai GitHub et un GitLab, puis attestation.

## 7. Reprise

- **Dernier état** (2026-11-28) : lots 1 et 2 faits ; **lot 3 incomplet** (`lot next` non lancé).
  - Lot 1 : le module est dans la base du gabarit, installé par défaut ; une version du projet retient tout le module (QUA-340). Recette réelle réussie sur des copies de marinade-poulet et drwil_walk.
  - Lot 2 : `.githooks/release-gesture.mjs` (`runGesture`, `outcome`) avec `-plan` (conditions et annonce), `-files` (version, changelog, branche `release/vX.Y.Z`), `-forge` (GitHub) et `-texts`. Contrats : QUA-341 (arrêts sûrs), QUA-342 (publication incomplète), QUA-343 (la barrière admet le commit de version, `.githooks/scope-gate-release.mjs`, jugé sur son contenu). `.githooks/create-release.mjs` : `--expect`, tarballs construits avant le tag, code 1 quand la release échoue après le tag, tag non poussé retiré. Tests avec une forge simulée et la vraie barrière au pre-commit ; aucune publication réelle.
  - Lot 3, **écrit dans l'arbre de travail, non commité** (le hook de commit le refuse, voir plus bas) : accord de release (nouveau module « release-gesture-agreement » dans le gabarit et sa copie, avec son test dans les hooks du dépôt) ; sondage `drwil-release` (nouveau module « release-poll » parmi les hooks du gabarit Claude Code et sa copie) ; commandes `poll`, `agree` (terminal), `run`, `cancel` ; champ `release_agreement` de l'état (validation et rappel de reprise) ; skill `/drwil-release` et deux recettes. Tests lancés : 233 réussis (geste, barrière de release, état), 61 réussis (paquet : installation du module, modules du kit, hooks Claude).
- **Ce qui bloque le lot 3** (décision ou geste du demandeur) :
  1. Une commande qui écrivait `docs/contracts.md` (QUA-341 complété, deux nouveaux contrats pour l'accord), `.drwil/ia-first.json` (leurs contrôles de tests) et la carte a été refusée par le classifieur du mode auto de Claude Code, motif « Destructive or Unwanted Actions » ; non retentée. Sans elle, le commit est refusé : carte (QUA-040) et tests qui citent les deux nouveaux contrats, absents du registre.
  2. Le sondage n'est lu par aucun hook : le routeur de Claude Code doit appeler `releaseHook`, et ce fichier ne se modifie qu'après l'avoir éclairci avec le demandeur (« Contraintes »). Cause probable des deux lectures refusées : une règle `deny` de `.claude/settings.json` refuse toute commande Bash qui contient le nom de ce routeur (fichier non ouvert au lot 3). Tant que le branchement manque, le geste se donne au terminal.
  - Le critère « une seule réponse » ne peut avoir son contrat qu'après le branchement.
- **Reste du lot 3 dans le cadre** : une session interrompue en cours de publication, avant le tag, laisse la branche de release courante ou sa PR ouverte ; la reprise s'arrête alors sans publier et efface l'accord, mais ne ferme pas la PR et ne remet pas l'arbre sur la branche principale. Le refus du classifieur laisse aussi à vérifier que la reprise est bien décrite par les nouveaux contrats.
- **Prochaine étape** : lever ces deux points, commiter le lot 3, `lot next`, puis lot 4.
- **Points d'accroche du lot 3** :
  - La ligne de commande de `.githooks/release-gesture.mjs` n'affiche que l'annonce : aucun chemin ne publie sans accord. Le lot 3 ajoute l'enregistrement de l'accord par l'outil et la commande qui le lit.
  - L'accord est `{ version, digest }`, tirés de `prepare(root).plan` ; le texte à montrer est `announcement(plan, textes)`. `runGesture` recalcule le plan et refuse une version ou un contenu différents (la date du changelog ne compte pas).
  - `onStop(résultat)` (statut `stopped` ou `incomplete`, avec la cause) et `onPublished(résultat)` : y annuler ou effacer l'accord. Le critère de QUA-341 « l'accord est annulé » n'est couvert que jusqu'à ce crochet : compléter QUA-341 et ses tests.
  - Les documents de la release (examen compris) se préparent avant le sondage, sans commit : ils entrent dans le commit de version et dans l'empreinte.
  - `runGesture` attend jusqu'à 60 minutes par étape : le lancer en appel de fond.
  - Le critère « une seule réponse » n'a pas encore son contrat.
- **Lot 4** : ajouter le client GitLab à `forgeFor` (mêmes méthodes), `gitlab` à `SUPPORTED_FORGES`, et la release GitLab dans `.githooks/create-release.mjs` et `outcome` (qui nomme encore `gh`).
- **À savoir pour la suite** :
  - Un script ajouté au module (`release-gesture*.mjs`) va dans `templates/common/base/.githooks/` et dans `RELEASE_MODULE` (un test de QUA-340 le vérifie) ; l'ajouter aussi aux blocs des deux `kit-mechanics.md` et à la carte. `.githooks/scope-gate-release.mjs` est hors du module : la barrière l'importe, il est toujours installé.
  - Le nom du test « module optionnel (pas copié par défaut) » de `packages/drwil/test/kit-modules.test.mjs` est gardé : l'inventaire de QUA-315 fige les noms.
  - Contrats au texte devenu faux (« module optionnel », ancien chemin, « jamais copié par défaut ») et non déclarés : QUA-051, QUA-053, QUA-054, QUA-078, QUA-079, QUA-080, QUA-199, QUA-201. Texte non touché, en attente du oui du demandeur sur leurs puces « Contrats modifiés ». QUA-343 ajoute une exception au rejeu décrit par QUA-172 : sa puce est à proposer aussi.
  - Limites hors cadre à soumettre à la fin de BUILD : `packages/drwil/README.md` classe encore `create-release` parmi les modules jamais installés par défaut ; la passation de `packages/drwil/templates/common/base/docs/projects/kit-mechanics.md` le dit encore optionnel.
  - Limites du geste, sûres (il s'arrête sans publier), à confirmer au lot 5 : il faut une CI qui tourne sur les envois vers la branche principale et des commits de fusion permis ; seuls les manifestes npm sont montés ; un « Unreleased » sans liste ni sous-section reste tel quel.
  - Ligne du changelog (module installé par défaut, version du projet jamais écrasée, geste de release, codes de sortie de `.githooks/create-release.mjs`) à écrire au dernier lot de BUILD.
