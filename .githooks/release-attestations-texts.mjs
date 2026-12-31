// Messages of release-attestations.mjs, in the project's language, the intent a refused attestation opens (QUA-371, QUA-372) and the
// list the CI shows (QUA-382).
export const TEXTS = {
  fr: {
    due: "{0} attestation(s) due(s) avant la release :",
    title: "{0} — {1}",
    how: "Suite : seul l'humain atteste. Essayer ce que chaque contrat demande, puis lui poser tel quel chaque sondage préparé (Claude Code, quatre contrats au plus) :",
    poll: '  npx drwil attest-poll {0} --tried "<essai>"',
    after:
      "Autre outil : un contrat par sondage, avec `--tool <copilot|gemini|codex|cursor>` ; sans sondage, l'humain lance `npx drwil attest <ID>` dans un terminal. Commiter ensuite `.drwil/evidence/attestations/` (le geste de release l'emporte dans son commit de version). Un refus au sondage ouvre l'intention qui retient la release ; au terminal : `node .githooks/release-attestations.mjs refused <ID> --fact \"<sa raison>\"`.",
    refused: "{0} attestation(s) refusée(s) par l'humain : corriger, puis retirer l'intention, avant toute release :",
    unknown: "liste des attestations dues non établie : {0}",
    noDrwil: "drwil n'est pas installé dans ce projet (`node_modules/drwil`)",
    mute: "réponse illisible de `npx drwil due` (paquet non construit, ou antérieur à cette commande)",
    verdict:
      "le verdict de `drwil verify` est {0}{1} : un contrôle en échec, en erreur ou sans résultat ici, ou un critère sans preuve, refuse la release",
    noVerdict: "verdict de `drwil verify` illisible : le lancer pour en voir la cause",
    notHuman: "{0} : aucun contrat à preuve humaine de ce nom au registre, rien n'est écrit",
    open: "intention déjà ouverte : {0}",
    opened: "intention ouverte : {0} ; elle refuse la release jusqu'à son retrait, une fois la correction faite. La commiter seule.",
    atPoll: "refus donné au sondage, qui n'en demande pas la raison : la demander à l'humain et l'écrire ici.",
    usage: 'utilisation : node .githooks/release-attestations.mjs list | ci | refused <ID> --fact "<raison>"',
    off: "[release] attestations non jugées par cette CI (`release.attestationsInCi` absent) : la commande de release les exige.",
    team: "[release] mode « team » : les attestations relèvent de la fiche de recette, non jugées ici.",
    ordinary: "[release] ni PR de version ni tag de version : les attestations dues ne sont pas jugées.",
    ok: "[release] {0} : aucune attestation due.",
    barred: "[release] ✗ {0} refusé(e) : {1}",
    tagged: "Cette version est déjà étiquetée : attester, commiter, puis publier une nouvelle version.",
    noBase: "origin/{0} illisible : impossible de savoir si cette PR change la version ou le mode de release",
    list: {
      heading: "Attestations humaines de {0}, {1}",
      since: "depuis {0}",
      first: "première version : toutes celles du dépôt",
      given: "Données",
      renewed: "Renouvelées",
      rewritten: "Réécrites sous le même nom",
      removed: "Retirées",
      entry: "{0} — {1}, le {2}",
      judged: "à juger : {0}",
      tried: "essayé : {0}",
      noContract: "contrat absent du registre",
      noManual: "non dit par le registre",
      noNote: "rien de noté",
      unreadable: "fichier illisible",
      nothing: "Aucune attestation donnée, renouvelée ni retirée.",
      display: "Affichage seul : il ne refuse rien et ne dit pas si ces attestations sont encore valables.",
      ordinary: "[release] ni PR de version ni tag de version : pas de liste des attestations.",
      failed: "## Attestations humaines de {0}\n\nListe non établie : {1}",
      shallow: "historique tronqué par la CI (clone superficiel) : la dernière version n'y est pas lisible",
      unfetched: "la forge a des versions ({0}) dont ce clone n'a pas le tag, ou qui ne précèdent pas ce commit",
    },
    file: "attestation-refusee",
    intent: (k, fact, day) => `# Intention : corriger ce que l'attestation de ${k.id} a refusé

**Statut** : ouverte le ${day}, bloque la release.
**Attestation refusée** : \`${k.id}\`

## Besoin

L'humain a refusé d'attester \`${k.id}\` (${k.title}). Sa raison : ${fact}

## Existant

Relevé le ${day} : la release est refusée tant que ce fichier existe. Le retirer une fois la correction faite, puis reproposer l'attestation.

## Questions à trancher

- [décision] La correction à faire.
`,
  },
  en: {
    due: "{0} attestation(s) due before the release:",
    title: "{0} — {1}",
    how: "Next: only the human attests. Try what each contract asks, then ask each prepared poll unchanged (Claude Code, four contracts at most):",
    poll: '  npx drwil attest-poll {0} --tried "<trial>"',
    after:
      'Other tool: one contract per poll, with `--tool <copilot|gemini|codex|cursor>`; without a poll, the human runs `npx drwil attest <ID>` in a terminal. Then commit `.drwil/evidence/attestations/` (the release gesture takes it into its version commit). A refusal at the poll opens the intent that holds the release; in a terminal: `node .githooks/release-attestations.mjs refused <ID> --fact "<their reason>"`.',
    refused: "{0} refused attestation(s): correct, then remove the intent, before any release:",
    unknown: "list of due attestations not established: {0}",
    noDrwil: "drwil is not installed in this project (`node_modules/drwil`)",
    mute: "unreadable answer of `npx drwil due` (package not built, or older than that command)",
    verdict:
      "the verdict of `drwil verify` is {0}{1}: a check that failed, is in error or has no result here, or a criterion without proof, refuses the release",
    noVerdict: "verdict of `drwil verify` unreadable: run it to see why",
    notHuman: "{0}: no contract with a human proof by that name in the registry, nothing written",
    open: "intent already open: {0}",
    opened: "intent opened: {0}; it refuses the release until it is removed, once the correction is made. Commit it alone.",
    atPoll: "refused at the poll, which does not ask why: ask the human and write it here.",
    usage: 'usage: node .githooks/release-attestations.mjs list | ci | refused <ID> --fact "<reason>"',
    off: "[release] attestations not judged by this CI (no `release.attestationsInCi`): the release command requires them.",
    team: '[release] mode "team": attestations belong to the acceptance sheet, not judged here.',
    ordinary: "[release] neither a version pull request nor a version tag: due attestations are not judged.",
    ok: "[release] {0}: no attestation due.",
    barred: "[release] ✗ {0} refused: {1}",
    tagged: "This version is already tagged: attest, commit, then publish a new version.",
    noBase: "origin/{0} unreadable: cannot tell whether this pull request changes the version or the release mode",
    list: {
      heading: "Human attestations of {0}, {1}",
      since: "since {0}",
      first: "first version: all those of the repository",
      given: "Given",
      renewed: "Renewed",
      rewritten: "Rewritten under the same name",
      removed: "Removed",
      entry: "{0} — {1}, on {2}",
      judged: "to judge: {0}",
      tried: "tried: {0}",
      noContract: "contract absent from the registry",
      noManual: "not said by the registry",
      noNote: "nothing noted",
      unreadable: "unreadable file",
      nothing: "No attestation given, renewed or removed.",
      display: "Display only: it refuses nothing and does not say whether these attestations are still valid.",
      ordinary: "[release] neither a version pull request nor a version tag: no list of attestations.",
      failed: "## Human attestations of {0}\n\nList not established: {1}",
      shallow: "history truncated by the CI (shallow clone): the last version cannot be read in it",
      unfetched: "the forge has versions ({0}) whose tag this clone lacks, or that do not precede this commit",
    },
    file: "refused-attestation",
    intent: (k, fact, day) => `# Intent: correct what the attestation of ${k.id} refused

**Status**: opened on ${day}, holds the release.
**Refused attestation**: \`${k.id}\`

## Need

The human refused to attest \`${k.id}\` (${k.title}). Their reason: ${fact}

## Current state

Read on ${day}: the release is refused while this file exists. Remove it once corrected, then propose the attestation again.

## Open questions

- [decision] The correction to make.
`,
  },
};
