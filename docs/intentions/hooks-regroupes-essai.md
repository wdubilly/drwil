# Intention : l'essai qui fonde le regroupement des fichiers livrés dans `.githooks/`

**Statut** : essai du 2026-12-31, retenu par le demandeur le même jour ; à supprimer à la clôture de
`docs/projects/hooks-livres-regroupes.md`.

## Besoin

Garder les mesures et les pièges de l'essai, que le chantier doit reproduire et dépasser.

## Existant

Fait le 2026-12-31 sur des copies jetables (Linux, Node 22.24). Départ : commit 97f1d8e7. Paquet public v0.11.4 de la release GitHub
(sha256 `4482aa45…c260b`). Le code de l'essai n'est pas gardé : il n'est pas au niveau du dépôt (assembleur de
284 lignes, `packages/drwil/src/render.ts` à 204, 5 erreurs Biome, tests non adaptés).

### Le relevé

| | 0.11.4 | aujourd'hui | essai, forme (b) |
|---|---|---|---|
| Fichiers dans `.githooks/`, projet neuf | 132 | 147 | **30** (29 sans `commit-msg`) |
| Fichiers en tout, projet neuf (Claude, GitHub) | non relevé | 257 | 141 |

### Les deux formes

(a) un fichier complet par commande ; (b) un fichier commun « drwil.mjs » et des lanceurs. Même assembleur, sans minification.

| Mesure | Aujourd'hui | (a) | (b) |
|---|---|---|---|
| Fichiers dans `.githooks/` | 147 | **39** | **30** |
| Taille du dossier | 932 Ko | **11 455 Ko** | 984 Ko |
| `.githooks/state.mjs`, médiane de 15 | 77 ms | 77 ms | 84 ms |
| `glossary.mjs QUA-016` | 39 ms | 38 ms | 66 ms |
| `check-file-size.mjs .` | 34 ms | 34 ms | 59 ms |
| `.githooks/run-checks.mjs` | 544 ms | non comparable (1) | 635 ms |
| Un commit vide, hooks actifs | 756 ms | non comparable (1) | 886 ms (+17 %) |
| Le même, cache de compilation de Node | 737 ms | non comparable (1) | 751 ms |
| Commandes au même code et à la même sortie | référence | 49 sur 55 | 53 sur 55 (2) |
| Empreinte d'un contrôle, `run-checks` et moteur | identique | **différente** | identique |

(1) `check-docs` y refuse des documents qui citent des modules absents ; corrigeable, comme en (b).
(2) Les deux écarts : `create-release` affiche le nombre de fichiers du dépôt, qui a changé.

(a) dépasse 30 parce que des outils chargent aussi `engine`, `contracts`, le rapporteur de tests et des contrôles internes par leur nom. Son
empreinte différente empêcherait `drwil verify` de reprendre les verdicts de `run-checks`. **(a) est écartée.**

**Lisibilité de (b)** : le fichier commun a 17 000 lignes et 951 Ko. Chaque section garde le texte de sa source, commentaires compris ; seuls
`import`, `export` et le test « lancé directement » changent. Une erreur nomme la bonne fonction, à une ligne du fichier commun.

**Diff de mise à jour** :

- première montée : 170 fichiers, +17 902 / −15 031 lignes, quasi illisible, une seule fois ;
- montée suivante, simulée avec les vraies sources de 0.11.4 et d'aujourd'hui : 4 fichiers au lieu de 39, 1 711 lignes au lieu de 1 632.
  Le contenu à relire est le même, mais presque tout est dans un seul fichier.

### Qui lit ces fichiers par leur nom

- **CI livrée** : `run-checks`, `release-attestations`, et `base-checks`, extrait **seul** de la branche principale : il doit rester entier.
- **Hooks git** : `format-staged`, `scope-gate`, `run-checks`. **Moteur** : trois contrôles lancés par chemin.
- **Hooks d'agent** : 13 fichiers de `.claude/hooks/` importent des modules, dont neuf internes.
- **Paquet** : `verify`, `contracts`, `doctor`, `init` chargent ou lisent `engine`, `contracts`, `briefs`, `scope`, `state-validate`,
  `weakening-accord`, `fingerprints`, `scope-gate`, `scope-gate-kit`, `check-architecture`.
- **Documents livrés** : 9 citent un module interne. **Configuration du projet** : `check-kit-size`, souvent `check-file-size`.
- Manifeste, mise à jour et désinstallation suivent la liste des fichiers écrits : rien à changer dans leur principe.

### Preuve que l'assemblé vaut les sources

- Tests des hooks joués sur le fichier commun : **1 036 réussis sur 1 040**, 2 sautés comme sur les sources, 2 échecs qui lisent le texte
  d'une source. Un test de plus, `QUA-212`, relance la suite du paquet et n'a pas été rejoué. Deux tests qui copient un hook isolé ont été
  adaptés. Référence sur les sources : 1 041 tests, 0 échec.
- Tests du paquet : 634, 0 échec sur la référence. Sur l'essai : 55 échecs, un dû à une ligne que l'assembleur affichait (corrigé), les
  autres à des noms de modules. Avec un fichier rendu à chaque nom : **621 réussis**, 13 échecs, le même et 12 qui lisent, modifient ou
  attendent un fichier précis. Ces tests restent à adapter ; tant qu'ils ne le sont pas, ils ne prouvent rien.

### Mise à jour 0.11.4 vers l'essai

| Vérification | Projet neuf avec ses fichiers | Copie de l'adoptant |
|---|---|---|
| Fichiers supprimés | 103, tous intacts selon le manifeste | 106, tous intacts |
| Fichiers du projet perdus ou écrasés | aucun | aucun |
| Fichiers dans `.githooks/` après | 34 (30, 2 du projet, 2 lanceurs rendus) | 30 |
| Commit de mise à jour, hooks actifs | fait | fait, 3,5 s |
| CI simulée, première passe | verte | 2 échecs dus à la machine (3) |
| CI simulée, hooks de l'ancienne version | verte | les deux mêmes échecs (3) |
| `drwil verify` | aucun FAIL | mêmes contrats qu'avant (4) |
| `drwil doctor` | « Installation saine » | « Installation saine » |

(3) Navigateur de test et `diff-cover` absents de cette machine. (4) Un seul FAIL, la couverture du diff, déjà là avant pour la même raison.
L'adoptant était en 0.11.1 : porté d'abord en 0.11.4 par le paquet public.

- **Modifié par le projet** : `check-code-rules`, `note`, `state-texts`, le fichier des plafonds et un contrôle à lui sont restés à l'octet.
  Un ancien `.githooks/note.mjs` modifié appelle d'autres modules : leurs lanceurs reviennent (43 fichiers dans ce cas). `.githooks/state-texts.mjs` modifié ne
  sert plus : `init` le dit.
- **Retour en arrière** : `git revert` du commit rend le projet d'avant à l'identique, contrôles verts. `init --allow-older` en 0.11.4 aussi.
- **Vieille branche** contre une branche principale déjà montée : verte.
- **Tentative de triche** : un fichier commun affaibli passe chez lui et **échoue au rejeu** avec les hooks de la branche principale.

### Pièges trouvés, tous repris dans la fiche

1. **La barrière de périmètre se taisait au rejeu** : elle cherche l'ancien nom `.githooks/scope-gate.mjs` dans le commit parent. Vérifié : un commit
   hors fiche n'était plus refusé par elle. Le contrôle d'affaiblissement a le même défaut, vu dans le code.
2. Un simple collage échoue : 33 sources s'importent en rond (constantes lues trop tôt, 70 tests en échec au premier essai).
3. Un document livré qui cite un module neuf par son chemin fait échouer la CI de la mise à jour.
4. Un fichier commun modifié à la main : `init` a pris 2,5 Go et 5,6 s pour en montrer le diff.
5. `npm run installer-depot` remplacerait les sources de ce dépôt par l'assemblé (143 fichiers, en simulation).
6. Une ancienne CLI (0.11.4) sur un projet monté répond `VERIFY ERROR` ; la nouvelle CLI lit bien un projet en 0.11.4.
7. Pendant la seule PR de mise à jour, un commit ajouté après celui du kit n'est pas jugé par l'ancienne barrière au rejeu (déduit du code,
   non joué) ; la première passe, avec la nouvelle, le juge.
8. Avec un seul fichier commun, un projet qui le déclare dans « Contrats modifiés » exempte tout l'outil du rejeu, au lieu d'un module.

### Non prouvé

- Windows et macOS : rien n'y a tourné. À surveiller : chemins, liens symboliques, mode exécutable, fins de ligne.
- GitLab en vrai, et les outils autres que Claude Code, hors tests du paquet.
- L'affichage par GitHub d'un fichier de 951 Ko et de son diff.
- Les formes (a) et (b) ont été chronométrées sur une seule machine : seuls les écarts comptent.

## Questions à trancher

Aucune : la forme (b) est retenue.
