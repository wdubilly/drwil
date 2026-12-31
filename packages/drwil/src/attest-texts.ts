// Texts of `drwil attest` and of its poll (QUA-235), apart so that attest.ts stays under the cap (QUA-001).
export const TEXTS = {
  fr: {
    rule: "Règle : {0}",
    automated: "Preuve automatisée :",
    noAutomated: "Preuve automatisée : aucune",
    human: "Partie humaine à attester : {0}",
    legacy: "contrat historique sans contrôle : toute la preuve",
    unknown: "contrat inconnu : {0}",
    alreadyPass: "{0} est déjà prouvé automatiquement (PASS) : rien à attester",
    alreadyAttested:
      "{0} a déjà une attestation valide ({1}) : rien à attester (la renouveler volontairement : `drwil attest {0} --renew`)",
    renewing: "Renouvellement : l'attestation du {0} est encore valide, elle sera remplacée par une nouvelle (l'historique est conservé).",
    renewUseless: "{0} n'a pas d'attestation valide : rien à renouveler, `drwil attest {0}` suffit",
    covered: "Fichiers couverts : {0}",
    notAttestable:
      "{0} n'est pas attestable ({1}) : seule une partie humaine restante s'atteste, jamais un contrôle en échec, non exécuté ou non applicable — {2}",
    refused: "attestation refusée : rien n'a été enregistré",
    declarative: "git config user.name, déclaratif",
    done: "{0} attesté",
    checkRun: "relance de {0}…",
    checkDone: "  {0} : {1}",
    tried: "décrire l'essai de l'agent (1 à 500 caractères)",
    pollIds: "un sondage porte de 1 à {0} contrats (limite d'options de l'outil) : en préparer plusieurs",
    trial: "Essai de l'agent",
    single: [
      { label: "Attester", description: "Je confirme la partie humaine du contrat." },
      { label: "Refuser", description: "Je ne l'atteste pas : une intention retient la release jusqu'à sa correction." },
    ],
    batch:
      "Cocher chaque contrat dont je confirme la partie humaine ; un contrat non coché n'est pas attesté, et une intention retient la release jusqu'à sa correction. Pour décider plus tard, fermer le sondage sans répondre.",
  },
  en: {
    rule: "Rule: {0}",
    automated: "Automated proof:",
    noAutomated: "Automated proof: none",
    human: "Human part to attest: {0}",
    legacy: "legacy contract without a check: the whole proof",
    unknown: "unknown contract: {0}",
    alreadyPass: "{0} is already proven automatically (PASS): nothing to attest",
    alreadyAttested: "{0} already has a valid attestation ({1}): nothing to attest (renew it on purpose: `drwil attest {0} --renew`)",
    renewing: "Renewal: the attestation of {0} is still valid, it will be replaced by a new one (the history is kept).",
    renewUseless: "{0} has no valid attestation: nothing to renew, `drwil attest {0}` is enough",
    covered: "Covered files: {0}",
    notAttestable:
      "{0} is not attestable ({1}): only a remaining human part can be attested, never a failing, not run or not applicable check — {2}",
    refused: "attestation refused: nothing was recorded",
    declarative: "git config user.name, declarative",
    done: "{0} attested",
    checkRun: "re-running {0}…",
    checkDone: "  {0}: {1}",
    tried: "describe the agent's trial (1 to 500 characters)",
    pollIds: "a poll holds 1 to {0} contracts (the tool's option limit): prepare several",
    trial: "Agent trial",
    single: [
      { label: "Attest", description: "I confirm the human part of the contract." },
      { label: "Decline", description: "I do not attest it: an intent holds the release until it is corrected." },
    ],
    batch:
      "Tick each contract whose human part I confirm; a contract left unticked is not attested, and an intent holds the release until it is corrected. To decide later, close the poll without answering.",
  },
};
