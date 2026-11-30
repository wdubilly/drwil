# Intention : actions d'artefacts de la CI GitHub hors de Node.js 20

**Statut** : proposée le 2026-11-30 par le demandeur (sondage des limites).

## Besoin

La CI GitHub emploie des actions d'artefacts qui tournent en Node.js 20, que GitHub signale comme déprécié. L'alerte
n'a pas fait échouer la CI observée. La mise à jour doit se faire avec son propre essai, sans retarder la release en un
geste.

## Existant

Relevé le 2026-11-30 :

- `actions/upload-artifact@v4` et `actions/download-artifact@v4` dans `.github/workflows/ia-first.yml`,
  `.github/workflows/banc.yml` et le workflow GitHub livré par le gabarit
  (`packages/drwil/templates/common/ci/github/.github/workflows/ia-first.yml`) ;
- les premières versions en Node.js 24 identifiées sont `upload-artifact@v6` et `download-artifact@v7` ; un runner
  auto-hébergé doit alors être en version 2.327.1 ou plus ; aucun téléchargement par identifiant d'artefact n'a été
  relevé dans ces trois fichiers ;
- la mise à jour a été commitée sur la branche de la release en un geste puis retirée avant tout envoi : ces nouvelles
  versions n'ont jamais tourné en CI ;
- modifier le workflow du dépôt ou celui du gabarit, cités ci-dessus, fait retomber les attestations de `QUA-019` (pas de contournement d'un
  contrôle) et de `QUA-339` (sur un vrai dépôt GitHub protégé, une PR au contrôle en échec reste non fusionnable) ; la
  seconde demande un essai réel avec la CI livrée puis celle du dépôt.

## Questions à trancher

- [décision] Où faire l'essai de `QUA-339` : la protection de branche d'un dépôt privé peut demander une offre payante ;
  dépôt public ou autre solution, à choisir avant de lancer.
- [décision] La traiter seule, ou avec le prochain chantier qui modifie la CI GitHub (un seul essai réel).
- [décision] Priorité et version.
