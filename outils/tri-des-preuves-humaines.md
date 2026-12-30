# Tri des preuves humaines de ce dépôt

**Statut** : proposé le 2026-12-30, à juger par le demandeur avant la prochaine release (`QUA-374`). Rien n'est retiré ni réduit : chaque
contrat garde sa part humaine et ses fichiers couverts au registre (`docs/contracts.md`) tant que le demandeur n'a pas répondu.

Une ligne par contrat dont la preuve est au moins en partie humaine. Un contrat de cette sorte ajouté au registre entre ici avec sa
décision ; un contrat qui ne l'est plus en sort. Le test de `QUA-374` le vérifie.

Décisions possibles :

- **gardé** : un jugement ou un essai réel que la machine ne remplace pas ; il s'atteste avant la release.
- **devenu test** : un test prouve la même exigence ; la part humaine tombe si le demandeur l'accepte.
- **part humaine à retirer** : les contrôles du contrat restent, l'attestation ferait doublon ou n'a plus d'objet.
- **à retirer** : le contrat entier n'a plus d'objet.

## Tableau

| Contrat | Décision | Raison | À faire si le demandeur est d'accord |
|---|---|---|---|
| `SEC-001` Les droits d'accès sont décidés par le backend | à retirer | Sans objet : drwil n'a pas de backend et l'attestation ne couvre aucun fichier. L'accès à `drwil serve` a ses propres tests (`QUA-271`, `QUA-280`, `QUA-281`). | Le marquer retiré. |
| `QUA-015` Une fiche de chantier se reprend à froid | part humaine à retirer | La forme des fiches est testée. Leur contenu est jugé par le demandeur quand il lance le chantier ; l'attestation, elle, ne tombe que si `.githooks/briefs.mjs` change, ce qui ne dit rien du contenu. | Retirer « Manuel » et « Couvre ». |
| `QUA-018` Dépôt drwil ou livrable : dire lequel | gardé | Juger qu'un écart entre le dépôt et le gabarit est voulu demande un humain. L'attestation ne tombe que si un écart est déclaré ou retiré. | Rien. |
| `QUA-019` Aucun contrôle désactivé, sauté ni contourné | devenu test | `outils/pas-de-contournement.test.mjs` prouve que les hooks et la CI arrêtent sur un contrôle en échec et que les options qui sautent les hooks sont refusées ; `QUA-364` et `QUA-368` nomment et refusent tout contrôle retiré ou affaibli. Reste non prouvé : signaler un contrôle mal calibré, et un hook vidé sous une forme que ces tests ne voient pas, que lit le relecteur. | Retirer « Manuel » et « Couvre ». |
| `QUA-041` Le README et la doc d'entrée disent vrai | gardé | Seule une lecture voit qu'un texte est faux. La dernière a trouvé huit défauts. | Ajouter `INSTALL.md` aux fichiers couverts : sa règle le cite déjà. |
| `QUA-048` Clore un chantier d'une commande | part humaine à retirer | Chaque clôture de ce dépôt est cet essai réel, et les tests jouent la clôture sur de vrais dépôts temporaires. Les deux dernières attestations disent « clôture non rejouée ». | Retirer « Manuel » et « Couvre ». |
| `QUA-060` Un outil n'est dit tenu que prouvé par le banc | part humaine à retirer | Doublon de `QUA-063` : même geste (lancer le banc), même colonne de la matrice. Le banc lui-même est testé. | Retirer « Manuel » et « Couvre ». |
| `QUA-063` La matrice dit ce qui est tenu, outil par outil | gardé | Un essai sur l'outil réel ne se simule pas. | Rien. |
| `QUA-064` Choisir Copilot installe ses hooks | gardé | Taper `/drwil-start` dans Copilot CLI interactif ne se simule pas. | Ne plus couvrir `packages/drwil/src/render.ts`, `packages/drwil/src/drift.ts` et `packages/drwil/src/essentials.ts`, communs à tous les outils : l'installation est testée, l'essai porte sur les hooks de Copilot. |
| `QUA-066` Choisir Gemini installe ses hooks | gardé | Approuver le dossier dans Gemini CLI interactif ne se simule pas. | Rien. |
| `QUA-067` Les hooks de Gemini parlent son format | part humaine à retirer | Doublon de `QUA-063` : attester la ligne Gemini de la matrice. À savoir : un changement de `.githooks/state-cli.mjs` ne ferait plus tomber d'attestation pour Gemini ; seuls les tests du format le verraient. | Retirer « Manuel » et « Couvre ». |
| `QUA-069` Copilot CLI enchaîne deux chantiers d'un seul sondage | gardé | Essai réel de l'humain, sans équivalent simulé. | Rien. |
| `QUA-092` Sur un dossier vide, la couverture à 100 % se prouve | gardé | Un essai réel, mais que l'agent a déjà mené seul deux fois avec le paquet : une machine peut le faire. | Le convertir : un test qui installe le paquet, joue le contrôle avec puis sans le test, puis la pile hors table. Un chantier à part, car il installe des outils réels. |
| `QUA-122` Le job `checks` est nettement plus court | à retirer | Mesure historique d'un chantier clos (2026-10-24), gardée dans `docs/mesures-ci-reference.md`. La durée est depuis un indicateur non bloquant. | Le marquer retiré ; le document reste. |
| `QUA-150` Les tests qui mesurent une durée sont recensés | gardé | Juger qu'un test de durée est justifié demande un humain. Mais l'attestation tombe à chaque retouche de trois fichiers de tests, souvent sans rapport. | Le convertir : un test qui refuse une mesure de durée non inscrite dans une liste ; l'humain ne juge plus que la liste. |
| `QUA-151` Cinq passes sous charge ne refusent aucun push | à retirer | Essai ponctuel d'un chantier clos, que l'agent rejoue seul (cinq passes de six à sept minutes). La cause, un test qui dépend de la durée, est tenue par `QUA-150`. | Le marquer retiré. |
| `QUA-186` Les attestations tombées sont redonnées en une séance | à retirer | Séance du 2026-10-29, passée. La règle générale est tenue par `QUA-370` et `QUA-371`. | Le marquer retiré. |
| `QUA-218` `INSTALL.md` décrit `node` dans le PATH et le piège fnm | à retirer | Doublon de `QUA-041`, dont la règle couvre déjà `INSTALL.md`. | Le marquer retiré, une fois `INSTALL.md` couvert par `QUA-041`. |
| `QUA-234` Le rapport de défaut est lisible et reproductible | gardé | Lisibilité d'un texte. | Rien. |
| `QUA-236` Le sondage d'attestation ne demande que le jugement utile | gardé | Lisibilité d'un texte. | Ajouter `packages/drwil/src/attest-texts.ts` aux fichiers couverts : les phrases du sondage y sont, et ce chantier en a changé deux sans faire tomber l'attestation. |
| `QUA-276` La page de `drwil serve` se lit sur un téléphone | gardé | Lisibilité sur un vrai téléphone ; la structure est testée. | Rien. |
| `QUA-326` drwil s'installe et se met à jour sur un vrai projet | gardé | Les tests passaient quand l'installation réelle a échoué : seul un vrai projet le montre. | Y reprendre la fin de `QUA-332` : le commit suivant reprend les verdicts non concernés. |
| `QUA-332` Une mise à jour réelle, puis un commit qui reprend les verdicts | à retirer | Écrit pour un chantier clos ; son essai de mise à jour est celui de `QUA-326`. | Le marquer retiré, une fois `QUA-326` complété. |
| `QUA-339` Une PR en échec n'est jamais fusionnable sur GitHub | gardé | Seul GitHub montre comment il départage des contrôles de même nom. Mais les noms, conditions et déclencheurs sont testés (`QUA-121`), et eux seuls comptent : les deux dernières attestations disent « essai non rejoué ». | Couvrir un relevé des noms, conditions et déclencheurs des jobs, tenu à jour par un test, au lieu des deux workflows entiers. |
| `QUA-348` Une release en un geste a réussi en réel | gardé | Seule la forge montre qu'elle accepte les appels. Mais l'attestation tombe à chaque retouche de six scripts, et les deux dernières disent « aucune release réelle refaite ». | Couvrir un relevé des appels à GitHub et à GitLab, tenu à jour par un test, au lieu des six scripts : l'essai réel n'est redemandé que si un appel change. |
| `QUA-357` En session cloud, une fusion programmée a abouti | gardé | La route de l'environnement n'est pas publique et peut changer sans qu'un test le voie. | Rien. |
| `QUA-374` Chaque preuve humaine porte sa décision de tri | gardé | Ce tri est une proposition : le demandeur la juge. | Rien. |
