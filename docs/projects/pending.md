# Chantiers en attente — index

Une ligne par sujet. Le détail et le **statut** vivent dans la fiche liée,
seule source : cet index ne recopie aucun état.

Marqueur obligatoire sur chaque case ouverte : `[IA]` faisable par un agent
dans le dépôt ; `[humain]` geste hors du dépôt ; `[décision]` à trancher par
le demandeur avant tout travail. Un agent ne tente pas un geste `[humain]` et
ne tranche pas une `[décision]` : il la pose.

Priorité facultative, non vérifiée par check-docs.mjs (simple convention) :
`[P0]` le plus urgent, `[P1]` élevée, `[P2]` normale, `[P3]` le moins urgent.
Sans tag, un sujet est considéré `[P2]`.

Un chantier terminé est condensé dans `docs/projects/journal.md` puis retiré
d'ici, pas coché : voir `docs/recipes/working-with-branches.md`, section
« Clôturer ». Les anciens plans et ordres sont dans l'historique git de ce
fichier.

Cet index ne garde que les sujets choisis par le demandeur le 2026-12-31
(`QUA-394`) ; les sujets sortis, avec leur raison, sont au journal du
2027-01-01. Les sujets gardés sont à régler avant la V1.0 ; ses critères et
l'ordre voulu, non cadré, sont dans `docs/intentions/notes.md` (notes du
2027-01-01). Les petites tâches sont dans `docs/projects/routine-maintenance.md`.

## Fiches cadrées, dans l'ordre de réalisation

### La suite en cours

Les seules fiches prêtes, donc les seules que « Toutes les fiches prêtes »
lance (`QUA-394`). Ensuite viennent la release 0.12.0, puis le pilote.

- [ ] [IA] [P0] Ne plus rejouer pour rien les mêmes tests, et un index réduit à ce qui sert —
  `docs/projects/menage-des-etapes-et-de-l-index.md`.
- [ ] [IA] [P0] Moins de 30 fichiers livrés dans `.githooks/`, au lieu de 147, sans rien perdre ; en dernier —
  `docs/projects/hooks-livres-regroupes.md`.

### Cadrées, à relire avant de les lancer

- [ ] [IA] [P0] La clôture ne supprime jamais la fiche permanente d'entretien courant —
  `docs/projects/cloture-fiche-permanente.md`.
- [ ] [IA] [P0] Un fichier d'index par fiche, sans conflit sur l'index commun — `docs/projects/index-par-fiche.md`.
- [ ] [IA] [P1] Durcissements de l'audit du 2026-11-12 : code non reconnu, preuve de file non protégée, recette d'audit —
  `docs/projects/durcissements-audit-2026-11-12.md`.

## Intentions par thème

### Produit

- [ ] [décision] [P0] Du cadrage complet à une application qui marche, d'un seul lancement : le pilote, après la 0.12.0 —
  `docs/intentions/du-cadrage-a-l-appli.md`.
- [ ] [décision] [P2] Après le pilote : une machine vérifie qu'un nouveau test de bout en bout n'est pas un doublon non dit —
  `docs/intentions/controle-des-doublons-e2e.md`.
- [ ] [décision] [P2] Publication npm du kit, et avec elle la validation commerciale et l'accueil des contributeurs —
  `docs/intentions/packager-kit-ia-first.md`.
- [ ] [décision] [P2] Protection de la forge dans le livrable, et vérification de la barrière de fusion —
  `docs/intentions/forge-dans-le-livrable.md`.
- [ ] [décision] [P3] En pause depuis le 2026-12-30 : un nouveau produit inspiré de drwil ; porte aussi le ménage du kit après le
  pilote — `docs/intentions/menage-du-kit.md`.

### Fluidité, clôture et détours

- [ ] [décision] [P0] Full IA sans perte de qualité : restent les réouvertures évitables, les autorisations et les voies de sortie
  quand l'agent se croit bloqué — `docs/intentions/full-ia-sans-perte.md`.
- [ ] [décision] [P2] Clôture, réouverture et reprise sans fausse alerte ni refus peu clair, et un lancement intercalé qui n'efface
  pas la file — `docs/intentions/cloture-et-attestations.md`.
- [ ] [décision] Abandonner un détour par une commande — `docs/intentions/support-gitlab-et-abandon-de-detour.md`.

### Garanties, preuves et contrôles

- [ ] [décision] [P1] Les garanties obligatoires, la suite, et la vérité des verdicts — `docs/intentions/garanties-la-suite.md`.
- [ ] [décision] [P1] Les contournements encore ouverts : juger l'effet, pas le texte —
  `docs/intentions/contournements-restants.md`.
- [ ] [décision] [P1] Un gain fait pour le dépôt est pesé pour le livrable — `docs/intentions/qua-018-gain-non-reporte.md`.
- [ ] [décision] [P2] Une attestation de version 2 tient encore un contrat sans regarder ses fichiers couverts —
  `docs/intentions/attestation-v2-sans-couverture.md`.
- [ ] [décision] Surveiller qu'un contrôle ne lit que ses `paths` — `docs/intentions/reprise-par-controle-limites.md`.
- [ ] [décision] Un run de CI annulé ne compte jamais comme un `checks` réussi, cas sans tranches à trancher —
  `docs/intentions/ci-checks-annule.md`.
- [ ] [décision] CI GitHub : sortir les actions d'artefacts de Node.js 20, avec l'essai réel sur un dépôt protégé —
  `docs/intentions/ci-github-actions-artefacts-node-20.md`.

### Adoption et installation

- [ ] [décision] L'adoption et `init` sur un projet existant, technologies non reconnues comprises —
  `docs/intentions/adoption-et-init.md`.
- [ ] [décision] [P2] La montée de version de drwil se commite aussi avec pnpm et yarn —
  `docs/intentions/montee-de-version-pnpm-yarn.md`.
- [ ] [décision] Suites de l'essai de la séance de cadrage — `docs/intentions/suites-de-la-seance-de-cadrage.md`.
- [ ] [décision] `drwil doctor` annonce toute attestation que `--fix` ferait tomber ; noté après l'accord du 2026-12-31, à garder ou
  non — `docs/intentions/doctor-annonce-toutes-les-attestations.md`.
