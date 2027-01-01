# Tri des preuves humaines de ce dépôt

**Statut** : jugé par le demandeur le 2026-12-31 (sondage du chat), et appliqué au registre (`docs/contracts.md`, `QUA-374`). Une ligne marquée
« Proposition » n'a pas été décidée : rien n'en est appliqué.

Une ligne par contrat dont la preuve est au moins en partie humaine. Un contrat de cette sorte ajouté au registre entre ici avec sa
décision ; un contrat qui ne l'est plus en sort. Le test de `QUA-374` le vérifie.

Décisions possibles :

- **gardé** : un jugement ou un essai réel que la machine ne remplace pas ; il s'atteste avant la release.
- **devenu test** : un test prouve la même exigence ; la part humaine tombe si le demandeur l'accepte.
- **part humaine à retirer** : les contrôles du contrat restent, l'attestation ferait doublon ou n'a plus d'objet.
- **à retirer** : le contrat entier n'a plus d'objet.

## Tableau

| Contrat | Décision | Raison | Suite |
|---|---|---|---|
| `QUA-018` Dépôt drwil ou livrable : dire lequel | gardé | Juger qu'un écart entre le dépôt et le gabarit est voulu demande un humain. L'attestation ne tombe que si un écart est déclaré ou retiré. | Rien. |
| `QUA-041` Le README et la doc d'entrée disent vrai | gardé | Seule une lecture voit qu'un texte est faux. La dernière a trouvé huit défauts. | Fait : `INSTALL.md` est couvert et nommé dans ce qui est à juger. |
| `QUA-063` La matrice dit ce qui est tenu, outil par outil | gardé | Un essai sur l'outil réel ne se simule pas. | Rien. |
| `QUA-064` Choisir Copilot installe ses hooks | gardé | Taper `/drwil-start` dans Copilot CLI interactif ne se simule pas. | Proposition, non demandée au demandeur : ne plus couvrir `packages/drwil/src/render.ts`, `packages/drwil/src/drift.ts` et `packages/drwil/src/essentials.ts`, communs à tous les outils. |
| `QUA-066` Choisir Gemini installe ses hooks | gardé | Approuver le dossier dans Gemini CLI interactif ne se simule pas. | Rien. |
| `QUA-069` Copilot CLI enchaîne deux chantiers d'un seul sondage | gardé | Essai réel de l'humain, sans équivalent simulé. | Rien. |
| `QUA-092` Sur un dossier vide, la couverture à 100 % se prouve | gardé | Un essai réel, mais que l'agent a déjà mené seul deux fois avec le paquet : une machine peut le faire. | Proposition, non décidée : le convertir en test, dans un chantier à part, car il installe des outils réels. |
| `QUA-150` Les tests qui mesurent une durée sont recensés | gardé | Juger qu'un test de durée est justifié demande un humain. Mais l'attestation tombe à chaque retouche de trois fichiers de tests, souvent sans rapport. | Proposition, non décidée : un test qui refuse une mesure de durée non inscrite dans une liste ; l'humain ne jugerait plus que la liste. |
| `QUA-234` Le rapport de défaut est lisible et reproductible | gardé | Lisibilité d'un texte. | Rien. |
| `QUA-236` Le sondage d'attestation ne demande que le jugement utile | gardé | Lisibilité d'un texte. | Fait : `packages/drwil/src/attest-texts.ts`, qui porte les phrases du sondage, est couvert. |
| `QUA-276` La page de `drwil serve` se lit sur un téléphone | gardé | Lisibilité sur un vrai téléphone ; la structure est testée. | Rien. |
| `QUA-326` drwil s'installe et se met à jour sur un vrai projet | gardé | Les tests passaient quand l'installation réelle a échoué : seul un vrai projet le montre. | Fait : la reprise des verdicts au commit suivant, venue de `QUA-332`, est dans son essai. |
| `QUA-339` Une PR en échec n'est jamais fusionnable sur GitHub | gardé | Seul GitHub montre comment il départage des contrôles de même nom ; seuls les noms, conditions et déclencheurs des jobs comptent. | Fait : l'attestation couvre `outils/releve-controles-ci.json`, tenu à jour par un test, au lieu des deux workflows entiers. |
| `QUA-348` Une release en un geste a réussi en réel sur GitHub | gardé | Seul GitHub montre qu'il accepte les appels ; seul un appel changé demande un nouvel essai. | Fait : plus d'essai réel demandé sur GitLab (demandeur, 2026-12-31), dit « non essayé en réel » ; l'attestation couvre `outils/releve-appels-forges.json`, tenu à jour par un test, au lieu de six scripts. |
| `QUA-357` En session cloud, une fusion programmée a abouti | gardé | La route de l'environnement n'est pas publique et peut changer sans qu'un test le voie. | Rien. |
| `QUA-374` Chaque preuve humaine porte sa décision de tri | gardé | Le demandeur confirme que le tri appliqué est celui qu'il a jugé. | Fait : jugé le 2026-12-31 au sondage ; son attestation reste due avant la release. |
| `QUA-394` L'index ne garde que les sujets choisis | gardé | Seul le demandeur sait si l'index est celui qu'il a choisi. | Nouveau (2027-01-01) : décision proposée avec le contrat, à confirmer par son attestation avant la release. |

## Appliqué le 2026-12-31

Contrats sortis du tableau : ils n'ont plus de preuve humaine. La raison complète est au registre.

- Retirés, leur identifiant n'est jamais réutilisé : `SEC-001` (droits d'accès décidés par le backend), `QUA-122` (durée du job `checks`),
  `QUA-151` (cinq passes sous charge), `QUA-186` (attestations redonnées en une séance), `QUA-218` (`INSTALL.md` et le piège fnm),
  `QUA-332` (mise à jour réelle, puis reprise des verdicts).
- Part humaine retirée, leurs contrôles restent : `QUA-015` (fiche reprise à froid), `QUA-019` (aucun contrôle contourné, devenu test),
  `QUA-048` (clore d'une commande), `QUA-060` (outil tenu seulement si prouvé par le banc), `QUA-067` (hooks de Gemini).
- À savoir : un changement de `.githooks/state-cli.mjs` ne fait plus tomber d'attestation pour Gemini, seuls les tests du format le voient.
