import { LIMIT_CATEGORIES } from "./state-limits-texts.mjs";

// Messages of the reviewer's agreement (QUA-365 to QUA-367) and of the replay on the branch (QUA-368), in French and in English.
export const ACCORD_TEXTS = {
  fr: {
    usage:
      "usage : node .githooks/weakening-accord.mjs diff | record <accord|désaccord|doute> --digest <empreinte lue> --fact <fait> | limit <docs/intentions/nom.md> --category <bloquant|lié|périphérique> --fact <fait>",
    toRead: "diff à relire, de la branche principale à l'index, empreinte {0} :\n  git diff {1} {2}",
    others: "fichiers changés que le contrôle ne nomme pas, non jugés, à lire aussi : {0}",
    noBrief: "aucune fiche active : rien à accorder",
    noReviewer: "relecteur `.claude/agents/drwil-reviewer.md` absent : les sondages à l'humain restent la règle",
    unreadable: "lecture impossible, jamais un accord : {0}",
    noMain: "aucune branche principale (origin/HEAD, master, main, ou DRWIL_BASE)",
    weakened: "le diff affaiblit ce qui protège le projet, seul l'humain peut l'accepter : {0}",
    leaveAside:
      " ; le reste ne peut être relu que si une puce « validé par le demandeur » de la fiche le désigne et que l'humain en a accepté le texte exact, au lancement ou par le sondage `drwil-accept` (`node .githooks/state.mjs poll accept`) ; une lecture impossible, un registre ou une configuration retirés, jamais",
    aside: "mis de côté, accepté par l'humain, hors de l'accord : {0}\n  texte accepté (il va plus loin que ce texte : désaccord) :\n{1}",
    acceptedTexts:
      "autres puces de la fiche dont l'humain a accepté le texte exact, par une réponse lue par l'outil ; un changement qui exige moins et que l'une d'elles décrit exactement n'est pas une cause de désaccord ; s'il va plus loin qu'elle, désaccord ; une puce absente d'ici ne prouve rien :\n{0}",
    notCovered: "cet accord ne couvre pas, accepté par l'humain : {0}",
    claimAside: "élément mis de côté parce que l'humain en a accepté l'affaiblissement : l'accord du relecteur ne le couvre pas",
    against: "{0} du relecteur sur ce diff : « {1} » ; l'humain tranche",
    stale: "le diff a changé depuis l'accord du relecteur, qui ne vaut plus : le faire relire, ou demander l'humain",
    none: "aucun accord du relecteur sur ce diff (`node .githooks/weakening-accord.mjs diff`, puis le sous-agent `drwil-reviewer`), sinon l'humain",
    unstaged: "des modifications hors de l'index ne sont couvertes par aucun accord",
    otherDiff: "l'empreinte donnée n'est pas celle du diff présent ({0}) : le diff a changé depuis la relecture, le faire relire",
    already: "verdict déjà rendu sur ce diff ({0}, « {1} ») : corriger le diff, ou demander l'humain",
    recorded:
      "verdict du relecteur enregistré : {0}, diff {1}. C'est un fichier local que l'agent principal pourrait écrire : une aide, pas une preuve d'identité ; la vraie barrière est le contrôle mécanique, rejoué en CI.",
    journalLine: "ligne à écrire dans l'entrée du journal :\n{0}",
    limitNoted:
      "limite périphérique notée sans question : {0}. Écrire cette fiche d'intention et la commiter seule (commit de cadrage), jamais une fiche de chantier.",
    limitHandled: "limite {1} traitée sans question : {0}. L'accord est revérifié à la clôture, sur le diff commité.",
    limitAsks: "limite {0} : à soumettre au sondage `drwil-limite` — {1}",
    limitsUncovered: "{0} : limite(s) traitée(s) sans l'humain — {1}",
    journalSilent: "{0} : l'entrée du journal ne dit pas l'accord donné sans l'humain, diff {1}",
    verdicts: { agree: "accord", disagree: "désaccord", doubt: "doute" },
    refused:
      "{0} — affaiblissement non accepté par l'humain : le corriger, ou, sur son oui, le déclarer dans « Contrats modifiés » de la fiche (« - `<fichier ou ID>` — raison (validé par le demandeur le <date>) »)",
    accepted: "{0} — accepté d'après la fiche ; ce texte dit le oui de l'humain, il ne prouve pas qui l'a écrit",
    toJudge: "{0} changement(s) à faire juger : l'accord du relecteur est un fichier local, la CI ne le voit pas",
    notRun:
      "« rien n'est affaibli » : non exécuté — la branche principale n'a pas encore .githooks/weakening-branch.mjs, ses règles ne peuvent pas juger cette branche",
    broken: "« rien n'est affaibli » : non exécuté — verdict illisible des règles de la branche principale ({0})",
  },
  en: {
    usage:
      "usage: node .githooks/weakening-accord.mjs diff | record <agree|disagree|doubt> --digest <digest read> --fact <fact> | limit <docs/intentions/name.md> --category <blocking|related|peripheral> --fact <fact>",
    toRead: "diff to review, from the main branch to the index, digest {0}:\n  git diff {1} {2}",
    others: "changed files the check does not name, not judged, to be read too: {0}",
    noBrief: "no active brief: nothing to agree on",
    noReviewer: "reviewer `.claude/agents/drwil-reviewer.md` missing: the polls to the human stay the rule",
    unreadable: "cannot be read, never an agreement: {0}",
    noMain: "no main branch (origin/HEAD, master, main, or DRWIL_BASE)",
    weakened: "the diff weakens what protects the project, only the human can accept it: {0}",
    leaveAside:
      '; the rest can be reviewed only if an "approved by the requester" bullet of the brief designates it and the human accepted its exact text, at the start or by the `drwil-accept` poll (`node .githooks/state.mjs poll accept`); a failed reading, a registry or a configuration removed, never',
    aside: "set aside, accepted by the human, outside the agreement: {0}\n  accepted text (going further than this text: disagree):\n{1}",
    acceptedTexts:
      "other bullets of the brief whose exact text the human accepted, by an answer the tool read; a change that demands less and that one of them describes exactly is no cause to disagree; if it goes further than that bullet, disagree; a bullet not printed here proves nothing:\n{0}",
    notCovered: "this agreement does not cover, accepted by the human: {0}",
    claimAside: "left aside because the human accepted its weakening: the reviewer's agreement does not cover it",
    against: '{0} of the reviewer on this diff: "{1}"; the human decides',
    stale: "the diff changed since the reviewer's agreement, which no longer holds: have it reviewed, or ask the human",
    none: "no agreement of the reviewer on this diff (`node .githooks/weakening-accord.mjs diff`, then the `drwil-reviewer` subagent), else the human",
    unstaged: "changes outside the index are covered by no agreement",
    otherDiff: "the digest given is not the one of the present diff ({0}): the diff changed since the review, have it reviewed",
    already: 'verdict already given on this diff ({0}, "{1}"): fix the diff, or ask the human',
    recorded:
      "reviewer's verdict recorded: {0}, diff {1}. It is a local file the main agent could write: a help, not a proof of identity; the real barrier is the mechanical check, replayed in CI.",
    journalLine: "line to write in the journal entry:\n{0}",
    limitNoted:
      "peripheral limit recorded without a question: {0}. Write this intent brief and commit it alone (scoping commit), never a workstream brief.",
    limitHandled: "{1} limit handled without a question: {0}. The agreement is checked again at the closing, on the committed diff.",
    limitAsks: "{0} limit: to be put to the `drwil-limite` poll — {1}",
    limitsUncovered: "{0}: limit(s) handled without the human — {1}",
    journalSilent: "{0}: the journal entry does not say the agreement given without the human, diff {1}",
    verdicts: { agree: "agreement", disagree: "disagreement", doubt: "doubt" },
    refused:
      '{0} — weakening not accepted by the human: fix it, or, on their yes, declare it in "Modified contracts" of the brief ("- `<file or ID>` — reason (approved by the requester on <date>)")',
    accepted: "{0} — accepted according to the brief; this text says the human's yes, it does not prove who wrote it",
    toJudge: "{0} change(s) to be judged: the reviewer's agreement is a local file, the CI does not see it",
    notRun:
      '"nothing is weakened": not run — the main branch does not have .githooks/weakening-branch.mjs yet, its rules cannot judge this branch',
    broken: '"nothing is weakened": not run — unreadable verdict of the main branch\'s rules ({0})',
  },
};

export const accordTexts = (cfg) => ACCORD_TEXTS[cfg.lang === "en" ? "en" : "fr"];

const JOURNAL = {
  fr: {
    head: "- **Accords sans l'humain** : ",
    limits: "limites réglées sans question : ",
    open: "« ",
    close: " »",
    colon: " : ",
    except: " (ne couvre pas, accepté par l'humain : {0})",
  },
  en: {
    head: "- **Agreements without the human**: ",
    limits: "limits settled without a question: ",
    open: '"',
    close: '"',
    colon: ": ",
    except: " (does not cover, accepted by the human: {0})",
  },
};
/** The journal's line: each agreement with its date, diff, fact and what it does not cover, then each limit settled alone. */
export function journalText(lang, accords, limits) {
  const J = JOURNAL[lang];
  const quote = (s) => `${J.open}${s}${J.close}`;
  const except = (a) => (a.except ? J.except.replace("{0}", () => a.except.join(", ")) : "");
  const said = accords.map((a) => `${a.date}, diff ${a.diff}${J.colon}${quote(a.fact)}${except(a)}`);
  const parts = [`${accords.length}${accords.length ? " — " : ""}${said.join(" ; ")}`];
  if (limits.length)
    parts.push(
      `${J.limits}${limits.length} — ${limits.map((l) => `${l.intent} (${LIMIT_CATEGORIES[lang][l.category]}, ${quote(l.fact)})`).join(" ; ")}`,
    );
  return `${J.head}${parts.join(" ; ")}.`;
}
