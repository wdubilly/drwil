# Projet : `drwil doctor` guide le groupement des contrôles sans rien faire perdre en silence

**Statut** : cadré le 2026-11-29.
**Risque** : HIGH
**Maturité** : prêt

<!-- scope
files:
  - packages/drwil/src/doctor.ts
  - packages/drwil/src/doctor-checks.ts
  - packages/drwil/src/doctor-fix.ts
  - packages/drwil/src/doctor-attestations.ts
  - packages/drwil/src/doctor-test-names.ts
  - packages/drwil/test/doctor-checks.test.mjs
  - packages/drwil/test/doctor-fix.test.mjs
  - packages/drwil/test/doctor-attestations.test.mjs
  - docs/contracts.md
  - docs/architecture.md
  - docs/projects/kit-mechanics.md
  - docs/projects/pending.md
  - docs/projects/journal.md
  - packages/drwil/CHANGELOG.md
  - packages/drwil/README.md
  - .drwil/ia-first.json
  - packages/drwil/templates/common/base/docs/recipes/adopt-the-kit.md
  - docs/recipes/adopt-the-kit.md
-->

## 1. Besoin

Deux défauts vus le 2026-11-29 sur un projet adoptant en 0.11.2, au groupement de ses contrôles de contrats (QUA-316).

- **Ligne qui retire un contrôle.** Un de ses contrôles vaut
  `node scripts/check-design-tokens.mjs && npx vitest run -t "UI-022"`. `drwil doctor` propose de remplacer toute la
  commande par la forme groupée : la recopier supprime le premier contrôle, sans le dire. Vérifié le 2026-11-29 : sortie
  de `doctor` sans `--fix` sur le projet, commande lue sur sa branche principale. Cause lue dans le code :
  `groupedForm` (`packages/drwil/src/doctor-checks.ts`) reconstruit la ligne à partir du lanceur, de l'ID et des
  fichiers de tests seuls ; les options et les variables sont perdues de la même façon (déduit, non rejoué).
  `safeGrouped` (`--fix`) refuse ces formes (lu dans le code, non rejoué).
- **Attestations qui tombent sans avertissement.** La commande entre dans l'empreinte d'une attestation, et le passage de
  `vitest run -t` au lanceur groupé n'est pas une équivalence reconnue (QUA-183, QUA-184). `doctor` ne le dit ni avant
  ni après la réécriture. Rapporté par la session du projet, non revérifié ici : 28 contrôles groupés, 10 contrats
  passés en `MANUAL`.

Revérifié dans le code le 2026-12-31, au lot 1 : la cause du premier défaut tient (`packages/drwil/src/doctor-checks.ts`
et `packages/drwil/src/doctor-fix.ts` inchangés depuis le cadrage), et les pertes « déduites » sont rejouées par les
tests. Trois pertes de plus, même cause : un contrôle lancé dans un sous-dossier (`cwd`) recevait une ligne qui n'y
trouve pas `.githooks/` ; un kit sans `.githooks/contract-tests.mjs`, une ligne qui lance un module absent ; `npm test`, une ligne qui saute les options du script
`test`, ses `pretest` et `posttest` (ces deux derniers, `--fix` les perdait aussi).

Au lot 2, une perte de plus, reproduite avec un vrai Jest : `-t "APP-001"` joue aussi le test « cas de APP-001 » (en échec,
code 1), la forme groupée ne juge que les noms qui commencent par l'ID (code 0). `--fix` le faisait déjà. Deux chemins
ajoutés au cadrage : `packages/drwil/src/doctor-test-names.ts` (la lecture des noms de tests ferait passer
`packages/drwil/src/doctor-fix.ts` au-dessus de 200 lignes) et `packages/drwil/README.md` (il dit que le reste est signalé « avec la ligne
à poser », faux depuis le lot 1).

## Critères d'acceptation

- Pour un contrôle non groupé dont la forme groupée perdrait une partie de la commande (commande enchaînée, option,
  variable, filtre ou argument non repris), `drwil doctor` le nomme, dit de le regrouper à la main en gardant le reste,
  et ne propose aucune ligne de remplacement ; une ligne n'est proposée que lorsqu'elle garde tout ce que fait la
  commande — `QUA-318`
- Sans `--fix`, quand grouper un contrôle ferait tomber une attestation aujourd'hui valide, `drwil doctor` le dit avant
  toute réécriture et nomme les contrats concernés, y compris ceux dont l'ID diffère de celui que filtre le contrôle ; il
  n'écrit rien — `QUA-318`
- `drwil doctor --fix` réécrit la forme sûre comme aujourd'hui, puis nomme les contrats dont l'attestation est tombée du
  fait de ses réécritures et qui sont à réattester ; il n'écrit aucune attestation — `QUA-318`
- La règle qui fait tomber une attestation est inchangée : le passage à la forme groupée la rend toujours obsolète —
  `QUA-184`

## Contrats modifiés

- `QUA-318` — ancien critère : le contrôle non groupé est nommé et reçoit « sa forme groupée » ; « toute autre commande
  […] n'est jamais réécrite et reste signalée avec sa ligne » — raison : cette ligne peut retirer une partie de la
  commande ; elle n'est plus donnée que si elle garde tout, et `doctor` comme `--fix` disent les attestations concernées
  (validé par le demandeur le 2026-11-29)
- `QUA-318` — ancien critère : `--fix` n'exigeait que le lanceur, ses fichiers présents, un filtre sur un seul ID et la
  racine — raison : il refuse aussi une commande de plusieurs lignes, un `pretest` ou un `posttest`, et un fichier de
  tests illisible ou qui porte l'ID ailleurs qu'en tête d'un nom de test, formes qui perdaient une partie du contrôle
  (validé par la preuve et le relecteur)
- `QUA-318` — ancien critère : un contrôle confié à la CI sans `paths` reçoit `"paths": ["**"]` — raison : texte en retard
  sur QUA-303, le code pose déjà les chemins que le kit calcule ; code inchangé (validé par la preuve et le relecteur)

## 2. Hors périmètre

- Garder valides les attestations après un groupement (nouvelle équivalence de lanceurs, QUA-183).
- Proposer une réécriture qui conserve préfixe ou options d'une commande.
- Le découpage de l'e2e que `--fix` pose sur un runner qui joue un job à la fois, et les autres points de `doctor`.

## 3. Contraintes

- Au moindre doute sur une forme, aucune ligne n'est proposée (QUA-019).
- Une attestation se juge avec la même fonction que `drwil verify` (`packages/drwil/src/fingerprint.ts`), jamais une
  seconde règle ; `drwil attest` reste un geste humain.
- Textes en français et en anglais ; ligne au changelog du paquet.
- Un fichier de code reste sous le plafond de 200 lignes.

## 4. Décisions

Tranchées par le demandeur le 2026-11-29, au sondage de cadrage :

- **D1 — Commandes non groupables sans perte** : signaler sans ligne. *Écartée* : une ligne qui garde le reste.
- **D2 — `--fix` et attestations** : réécrire et prévenir. *Écartée* : ne pas réécrire un contrôle attesté.
- **D3 — Version et priorité** : 0.11.4, P0 ; la file de la 0.11.3 ne change pas.

## 5. Points à trancher

Aucun.

## 6. Increments

- **Lot 1 — aucune ligne qui fait perdre** [IA] : tests en échec d'abord (commande enchaînée, option, variable), puis
  le signal sans ligne. Rejouer `doctor` sans `--fix` sur une copie d'un projet adoptant, jamais son dépôt d'origine.
  Critère de sortie : tests verts.
- **Lot 2 — attestations dites** [IA] : tests en échec d'abord (attestation valide, déjà obsolète, absente, contrat
  citant un contrôle d'un autre ID, second `--fix`), puis l'avertissement et le compte rendu de `--fix` ; `QUA-318`,
  carte et changelog. Critère de sortie : `drwil verify --agent` en `GOVERNANCE: PASS`.

## 7. Reprise

- **Dernier état** (2026-12-31) : lots 1 et 2 faits.
  - Lot 1 : `doctor` ne propose que la ligne que `--fix` écrirait (`groupedLine`), sinon le contrôle est à regrouper à la
    main en gardant le reste.
  - Lot 2 : `packages/drwil/src/doctor-attestations.ts` nomme les attestations valides que grouper ferait tomber, puis
    celles que `--fix` a fait tomber, jugées par `covers` ; `packages/drwil/src/doctor-test-names.ts` refuse la ligne quand
    l'ID est écrit ailleurs qu'en tête d'un nom de test. Tests vus en échec puis verts.
- **Essai** (projet neuf jetable, vrai Vitest) : attestations valides `APP-001` et `APP-009` (contrat d'un autre ID)
  annoncées sans `--fix`, configuration inchangée ; `APP-002` déjà obsolète et `APP-003` absente non nommées ; `--fix`
  groupe trois contrôles et nomme `APP-001` et `APP-009`, que `verify` rend `MANUAL` ; `APP-004` (« cas de APP-004 ») et
  `APP-005` (commande enchaînée) laissés à la main, toujours attestés ; un second `--fix` n'écrit rien et ne nomme
  aucune attestation tombée ; 5 attestations avant et après.
- **Relecture du diff** : première passe, corrigés : `MAJOR` un texte du module livré (« test(s) ») faisait refuser toute
  ligne sur un projet neuf ; `MAJOR` un dossier illisible aurait fait échouer `doctor` ; `MINOR` les fichiers de tests lus
  deux fois ; `MINOR` un contrat sans contrôle ni champ Manuel, attestable, était oublié ; `MINOR` « rien n'est écrit
  sans `--fix` » affiché aussi avec `--fix`. Seconde passe : `MINOR` un test renommé au lot 1
  avait perdu deux cas (`npm run test`, `go test`) ; titre et cas rétablis.
- **Limites restantes** :
  - Lié, dit dans `QUA-318` : un nom de test composé sans que l'ID soit écrit dans un fichier de tests (importé, ou
    assemblé) n'est pas vu ; fait : le texte lu ne porte pas l'ID, seul un lancement le montrerait.
  - Périphérique, `docs/intentions/doctor-annonce-toutes-les-attestations.md` : sans `--fix`, seul le groupement est
    annoncé ; une attestation que feraient tomber les `paths` ou le découpage de l'e2e n'est nommée qu'après `--fix` ;
    fait : la section 2 met les autres points de `doctor` hors périmètre.
- **Travail non commité** : aucun.
- **Prochaine étape** : la session principale lance le relecteur sur ce diff exact, puis `lot next`, VERIFY et clôture.
