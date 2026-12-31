# Projet : titre court

**Statut** : cadré le AAAA-MM-JJ — lot 1 en cours.
**Risque** : MEDIUM
**Maturité** : à affiner | prêt | en cours
**Intention** : `docs/intentions/<intention>.md` (quand le chantier en vient)

(maturité : « prêt » = entièrement tranchée, peut être lancée ; « à
affiner » = points encore ouverts ; « en cours » = en construction.
Facultative : une fiche sans ce champ est « non renseignée », proposée sans
avertissement de maturité.)

(statut : « cadré le … », « lot 1 en cours »… ; une fiche qui n'est pas un
chantier (mécanique du kit) : « référence — … », jamais proposée au
lancement ; « terminé le AAAA-MM-JJ » seulement au moment de la condenser :
une fiche qui le porte ne peut pas rester — `docs/projects/journal.md`, puis
suppression.)

(niveau de risque, DRWIL-012 : LOW n'a pas de fiche — se rattacher à
`docs/projects/routine-maintenance.md` ; MEDIUM : fiche + cadrage ; HIGH : en
plus une section Décisions et les contrats concernés cités. Un cadrage qui
touche `.githooks/`, la CI ou `.drwil/` impose HIGH ; on peut toujours
monter, jamais descendre.)

<!-- scope
files:
  - backend/app/routers/exemple.py
  - frontend/src/components/Exemple*
-->

(bloc `scope` : un chemin ou un motif par ligne, sous `files:` ; couvre
les fichiers de code que ce chantier touche, pour le rappel de cadrage —
`docs/ia-first/7-scoping-reminder.md`. Un motif trop large, `**` ou `scripts/*`, est
refusé : nommer le fichier ou un motif d'au moins deux dossiers. Lister
dès le cadrage tout ce que le chantier touchera : le code, **ses tests**,
et `.drwil/ia-first.json` quand un critère crée un contrat (son contrôle
propre s'y déclare) — check-docs avertit sinon ; élargir en cours de
chantier coûte un commit séparé. Dans ce dépôt, un fichier du gabarit
couvre sa copie (`scopeMirrors`). Un fichier de code à 180 lignes ou plus
(le plafond est 200) sera découpé : lister les fichiers que sa découpe crée.
Admis d'office sans être listés (quatre cas,
`docs/ia-first/7-scoping-reminder.md`) : un test qui cite un module listé,
un fichier du champ Périmètre ou Tests d'un contrat que la fiche cite, la
découpe neuve d'un fichier listé qui l'importe, la source de gabarit d'une
copie listée — jamais un fichier de règles (hooks, registre, consignes et
réglages des assistants), qui reste à lister.
Ajouter un fichier de code ou un hook touche aussi la carte d'architecture
et `docs/projects/kit-mechanics.md` : les lister aussi.)

## 1. Besoin

(ce que le projet doit produire, pour qui, et pourquoi maintenant)

## Critères d'acceptation

(obligatoire pour toute fiche de chantier : sans aucun critère, le
lancement et la clôture sont refusés — hors entretien courant. Une ligne par
critère de la demande, liée à sa preuve : l'ID d'un **contrat** entre
accents graves, jamais un contrôle seul, par exemple `- Un export vide est
refusé — `CTR-012``, ou le marqueur `[humain]` pour un jugement humain, qui
renvoie à un contrat `Manuel` attesté par `drwil attest`. Le contrat est
créé par le chantier, ou réutilisé tel quel (un refactor réutilise les
existants) ; un contrat créé porte le champ **Origine** (`<chantier> —
« <critère> »`). La preuve est durable, un contrat avec `Contrôle` rejoué à
chaque chantier : elle devient la non-régression métier. Un critère de
niveau métier, pas un par détail technique. C'est l'outil qui évalue,
jamais l'agent.)

- Critère vérifiable — `ID-DU-CONTRAT`
- Critère de jugement humain [humain] — `ID-DU-CONTRAT-MANUEL`

## Contrats modifiés

(seulement si ce chantier change exprès un contrat existant : une puce par
contrat, son ID entre accents graves en tête, puis l'ancien critère et la
raison, validés par le demandeur au cadrage, jamais par l'agent en cours de
route ; ou « validé par la preuve et le relecteur le AAAA-MM-JJ », si rien n'est
affaibli et si le sous-agent `drwil-reviewer` est d'accord sur le diff exact. Un contrat modifié dans la branche sans ligne ici est une
régression : `drwil verify` le signale et la clôture est refusée.)

- `ID-DU-CONTRAT` — ancien critère : « ... » — raison : ... (validé le AAAA-MM-JJ)

## 2. Hors périmètre

(ce que ce projet ne traite pas, pour éviter qu'un agent l'étende de lui-même)

## 3. Contraintes

(techniques, métier, de calendrier)

- **Parcours changés et tests de bout en bout touchés** : aucun, ou chaque test
  où passe le parcours changé : garder, adapter, compléter ou retirer, et
  pourquoi (`docs/recipes/add-an-e2e-test.md` ; un retrait revient à l'humain).

## 4. Décisions

(tranchées par le demandeur, datées)

## 5. Points à trancher

- [décision] ...

## 6. Increments

(un chantier qui change ce que l'utilisateur installe ou met à jour — le
paquet, `drwil init`, la migration, les fichiers du gabarit : prévoir une
recette réelle dès le lot 1 — le tarball de la branche installé en mise à
jour sur des copies d'adoptants, jamais leurs dépôts d'origine
(`outils/recette-adoptant.mjs`), rejouée à chaque lot qui y touche — plutôt
que découvrir les défauts d'installation à la fin ; `outils/verifier-recette-reelle.mjs`
le rappelle, sans jamais refuser.)

- **Lot 1 — titre** [IA|humain] : contenu. Critère de sortie : ce qui prouve
  que le lot est fini (tests verts, contrôle qui passe...).

## 7. Reprise

- **Dernier état** (AAAA-MM-JJ) : ...
- **Travail non commité** : ...
- **Prochaine étape** : [IA|humain|décision] ...
