# Intention : Packager drwil sur npm

**Statut** (2026-10-04) : en attente — questions à trancher non encore tranchées par le demandeur. Audit du paquet fait le 2026-10-04 (voir « Constat vérifié » ci-dessous) : le paquet ne fonctionne pas en l'état, bloquant confirmé en conditions réelles.

**Revu le 2026-10-16** : le constat du 2026-10-04 est dépassé. Le paquet
fonctionne (champ `files`, construction avant empaquetage, test du
tarball installé comme un utilisateur : contrôle `tarball`), une release
v0.5.1 existe (GitHub, 2026-10-13) et les questions 3 à 5 sont réglées
par les faits. Restent la publication sur npm elle-même : questions 1 et 6
(public ou privé, registre), après le pilote.

**Revu le 2027-01-01** : reçoit la validation commerciale et l'accueil des
contributeurs (ménage de l'index) : publier ou vendre se décide ensemble.

## Besoin
Rendre drwil facilement distribuable pour un usage en équipe et/ou hors environnement local, afin de pouvoir l'initialiser avec `npx drwil init` sans dépendre d'un chemin absolu.

## Existant
- Monorepo `drwil/` avec `packages/drwil/` fonctionnel (CLI, templates, bin)
- Build TypeScript fonctionne (`tsc --build`)
- Templates complets (AGENTS.md, .githooks, docs IA-first)
- Modes `minimal/full`, config `.drwil/ia-first.json`, CLI `init/apply`

## Questions à trancher
1. Scope de publication : privé (npm private org) ou public ?
2. ~~Nom du package~~ : tranché — `drwil`, voir
   `docs/projects/journal.md` (2026-10-10, fiches condensées).
3. Version initiale : 0.1.0 ou 1.0.0 ?
4. Inclure `dist/` et `templates/` dans le paquet (files field) ?
5. Automatiser build avant publish (prepublishOnly) ?
6. Registry : npmjs.com ou registre interne (GitLab, Verdaccio...) ?
7. Porte avant `npm publish` : laquelle, et rend-elle bloquants des contrats du catalogue (question reportée ici le 2026-10-13) ?
8. Validation commerciale : quelle cible (équipe, personne seule, les deux) ; quel signal vaut validation (installation, usage
   répété, engagement à payer) et sur quelle durée ; quels pilotes, quels retours, quel modèle de tarification ?
9. Accueil des contributeurs : langue des fichiers communautaires et des contributions (le README est en anglais, le dépôt en
   français) ; un gabarit de PR adapté à un externe, avec ou sans fiche `docs/projects/` ; signalement d'une vulnérabilité par le canal
   privé de GitHub ou une adresse ; code de conduite reconnu (Contributor Covenant) ou court ; contrats `COM` ou vérification humaine ;
   ce dépôt seul ou aussi le gabarit (`QUA-018`) ; où rejouer le parcours d'installation documenté ?

## Validation commerciale (demandeur, 2026-10-14)

Vérifier que des équipes veulent réellement utiliser drwil et payer pour cela, une fois le paquet publié. Existant :
`docs/decouverte-valeur.md` et `docs/benchmark-protocole.md` ; aucun retour d'un utilisateur externe n'est consigné.

## Accueil des contributeurs, « Community Ready » (demandeur, 2026-10-06)

Une personne extérieure doit pouvoir découvrir drwil, comprendre son modèle (contrat, contrôle, verify), l'installer, lancer les
tests, proposer une contribution et signaler un défaut ou une vulnérabilité, sans demander au mainteneur comment commencer.

- **Présents** (2026-10-06) : `README.md`, `LICENSE`, `.github/pull_request_template.md` (en français, pensé pour l'interne).
- **À écrire, courts** : CONTRIBUTING.md, CODE_OF_CONDUCT.md, SECURITY.md, deux modèles d'issue (défaut, demande).
- **Principes** : une petite contribution sans connaître toute l'architecture ; des commandes documentées qui marchent réellement ;
  un processus proportionné ; une vulnérabilité jamais traitée en issue publique ; la responsabilité humaine reste humaine.
- **Réussite** : aucune étape importante ne dépend d'une connaissance implicite du mainteneur, et les commandes de test documentées
  s'exécutent. Contrôles envisagés : présence et cohérence de ces fichiers, commandes du README rejouées.
- **Hors périmètre** : plateforme communautaire, support dédié, bot de triage, gouvernance lourde ; observer d'abord les premiers usages.

## Périmètre
- Configurer `package.json` (files, main/types, bin, engines, license, repository)
- Ajouter scripts (prepublishOnly/build/clean)
- Vérifier que `templates/` et `bin/` sont inclus dans le tarball
- Générer premier build propre
- Publier en dry-run (`npm publish --dry-run`)
- Documenter usage (`npx drwil init`)
- Mettre à jour README/DOC_TECHNICO_COMMERCIAL si nécessaire

## Hors périmètre
- CI/CD de publication automatique (GitHub Actions/GitLab) pour l'instant
- Changement de logique du kit (fonctionnel tel quel)

## Contraintes / risques
- `templates/` doivent être présents dans `dist` ou copiés ? Actuellement lus depuis `../templates` relatif à `dist`/`bin` → vérifier chemin dans build
- Bin ESM (`type: module`) OK
- Taille paquet raisonnable

## Constat vérifié (2026-10-04)
Simulation réelle : `npm pack` puis extraction dans un dossier propre, `npm
install`, exécution de `node bin/drwil.js`.

- **🔴 Bloquant — le paquet ne fonctionne pas** : sans champ `files`, `npm
  pack` respecte `.gitignore`, qui exclut `dist/`. Preuve : après
  installation du tarball, `node bin/drwil.js` échoue avec
  `Cannot find module '.../dist/index.js'`. Le paquet inclut en revanche
  `packages/drwil/src/` et `packages/drwil/test/kit.test.mjs`
  (28 Ko), inutiles une fois publié.
- **🟡 Nécessaire avant publication** : `README.md` à la racine du paquet
  (absent — c'est la page affichée sur npm), `LICENSE` (absent de tout le
  dépôt), champs `package.json` manquants (`license`, `repository`,
  `description`, `engines`).
- **🔵 Geste humain** : authentification npm — vérifié, ce poste n'est pas
  connecté (`npm whoami` → `ENEEDAUTH`). La publication elle-même reste un
  geste humain, jamais fait par un agent sans accord explicite.

## Décisions à prendre
- Publier en 0.1.0 (beta)
- Inclure `dist/`, `templates/`, `bin/` via `files: ["dist", "templates", "bin", "README.md"]`
- `prepublishOnly`: `pnpm build`

## Critères de sortie
- `npm publish --dry-run` OK (contenu attendu)
- Peut être initialisé depuis dossier vierge avec `npx drwil init --mode full`
- Documentation usage mise à jour
