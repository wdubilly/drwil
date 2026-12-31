// What an acceptance fingerprints in a brief (split from state-acceptance.mjs, the only writer): its criteria (QUA-174), and the
// bullets of « Modified contracts » that say the human's yes, whose exact text must have been accepted before the reviewer may leave
// a weakening aside (QUA-384). Its messages are here too.
import { createHash } from "node:crypto";
import { git } from "./scope-gate-merge.mjs";
import { declaredBullets } from "./weakening-bullets.mjs";

const HEADING = /^##\s*(\d+\.\s*)?(Critères d'acceptation|Acceptance criteria)\b/i;
// What follows a criterion's text: its proof (a contract ID, or the contract to create), written as the work
// goes on without the criterion changing.
const PROOF_TAIL = /\s+[—–]\s+(?:contrat à créer|contract to create|`[A-Za-z][\w.:-]*`).*$/;
// QUA-174 : la classification ne change pas le sens ; une marque citée en code reste du texte.
const HUMAN_MARK = /(`+).*?\1|\[(?:humain|human)\]/gi;

const sha256 = (text) => createHash("sha256").update(text).digest("hex");

/**
 * The criteria of `text` as the fingerprint reads them: one line each, proofs and human marks left out.
 * QUA-174 : avant la 0.11.2, la preuve était retirée avant la marque ; une marque entre le tiret et la preuve laissait la preuve
 * dans le texte. Ce calcul (`legacy`) reste relu en repli pour un chantier accepté avant la mise à jour.
 */
export function criteriaTexts(text, legacy = false) {
  const items = [];
  let inside = false;
  let open = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^##\s/.test(line)) {
      inside = HEADING.test(line);
      open = false;
      continue;
    }
    const item = inside ? /^\s*-\s+(.+)$/.exec(line) : null;
    if (item) items.push(item[1]);
    else if (open && /^\s+\S/.test(line)) items[items.length - 1] += ` ${line.trim()}`;
    open = Boolean(item) || (open && /^\s+\S/.test(line));
  }
  const unmark = (i) => i.replace(HUMAN_MARK, (m) => (m.startsWith("`") ? m : ""));
  return items.map((i) => (legacy ? unmark(i.replace(PROOF_TAIL, "")) : unmark(i).replace(PROOF_TAIL, "")).replace(/\s+/g, " ").trim());
}

/** `sha256:<16 hex>` of the criteria of `text`, or null without any. */
export function criteriaFingerprint(text, legacy = false) {
  const criteria = criteriaTexts(text, legacy);
  return criteria.length ? `sha256:${sha256(JSON.stringify(criteria)).slice(0, 16)}` : null;
}

/** The bullets of `text` that say the human's yes, `{ token, text, print }`: any byte of the text changed changes the print. */
export const humanBullets = (text) =>
  declaredBullets(text)
    .filter((b) => b.by === "human")
    .map(({ token, text: said }) => ({ token, text: said, print: `sha256:${sha256(said)}` }));

/** Prints of these bullets in the committed `brief`: what a start accepts, never a bullet written in the folder just before it. */
export const committedPrints = (root, brief) => humanBullets(git(root, ["show", `HEAD:${brief}`]) ?? "").map((b) => b.print);

/** Messages of the acceptance, in French and in English. */
export const ACCEPTANCE_TEXTS = {
  fr: {
    notTerminal:
      "acceptation refusée : seul un terminal interactif, tenu par l'humain, enregistre ici l'acceptation des critères ; depuis le chat, préparer le sondage (`node .githooks/state.mjs poll accept`) et le poser tel quel : seule la réponse de l'humain l'enregistre",
    noBrief: "acceptation impossible : aucun chantier actif (`node .githooks/state.mjs`)",
    noCriteria: (b) => `acceptation impossible : ${b} n'a aucun critère d'acceptation`,
    unreadable: (why) =>
      `acceptation impossible : affaiblissements de la branche illisibles, les puces à accepter ne sont pas connues (${why})`,
    show: (b) => `Critères de ${b} :`,
    confirm: "Taper ACCEPT pour accepter ces critères tels quels : ",
    notConfirmed: "acceptation non confirmée : rien n'est enregistré",
    done: (b, f, n) => `critères de ${b} acceptés (empreinte ${f})${n ? `, et ${n} puce(s) « Contrats modifiés »` : ""}`,
    ask: "Accepter ces critères tels quels ?",
    kept: (n, date) => `Déjà acceptés et inchangés, non repris ici : ${n} critère(s) (acceptation du ${date}).`,
    fresh: (b) => `Critères nouveaux ou modifiés de ${b} :`,
    gone: "Critères retirés, ou leur ancien texte :",
    bullets: "Puces « Contrats modifiés » sur un contrat changé ou un affaiblissement de la branche, acceptées aussi, au mot près :",
    askBoth: "Accepter ces critères et ces puces tels quels ?",
    askBullets: "Accepter ces puces telles quelles ?",
    part: (i, n) => `Partie ${i} sur ${n} : rien n'est enregistré si une seule partie n'est pas acceptée.`,
    tooLong:
      "acceptation impossible par le sondage : il faudrait plus de 4 questions, ou un seul texte dépasse la longueur que l'outil affiche ; l'humain accepte les critères dans un terminal (`node .githooks/state.mjs accept`), puis ce sondage ne montre plus que les puces « Contrats modifiés » en attente ; si elles ne tiennent toujours pas, les raccourcir",
    options: [
      { label: "Accepter", description: "Ce qui est ci-dessus est accepté tel quel ; la clôture comparera les critères." },
      { label: "Ne pas accepter", description: "Rien n'est enregistré ; le texte est à revoir." },
    ],
  },
  en: {
    notTerminal:
      "acceptance refused: only an interactive terminal, held by the human, records the acceptance of the criteria here; from the chat, prepare the poll (`node .githooks/state.mjs poll accept`) and ask it as is: only the human's answer records it",
    noBrief: "acceptance impossible: no active workstream (`node .githooks/state.mjs`)",
    noCriteria: (b) => `acceptance impossible: ${b} has no acceptance criteria`,
    unreadable: (why) => `acceptance impossible: the branch's weakenings cannot be read, the bullets to accept are not known (${why})`,
    show: (b) => `Criteria of ${b}:`,
    confirm: "Type ACCEPT to accept these criteria as they are: ",
    notConfirmed: "acceptance not confirmed: nothing is recorded",
    done: (b, f, n) => `criteria of ${b} accepted (fingerprint ${f})${n ? `, and ${n} "Modified contracts" bullet(s)` : ""}`,
    ask: "Accept these criteria as they are?",
    kept: (n, date) => `Already accepted and unchanged, not repeated here: ${n} criteria (accepted on ${date}).`,
    fresh: (b) => `New or changed criteria of ${b}:`,
    gone: "Criteria removed, or their former text:",
    bullets: '"Modified contracts" bullets on a changed contract or a weakening of the branch, accepted too, word for word:',
    askBoth: "Accept these criteria and these bullets as they are?",
    askBullets: "Accept these bullets as they are?",
    part: (i, n) => `Part ${i} of ${n}: nothing is recorded if a single part is not accepted.`,
    tooLong:
      'acceptance impossible by the poll: it would take more than 4 questions, or a single text is longer than the tool shows; the human accepts the criteria in a terminal (`node .githooks/state.mjs accept`), then this poll shows only the "Modified contracts" bullets still waiting; if they still do not fit, shorten them',
    options: [
      { label: "Accept", description: "What is above is accepted as it is; the closing will compare the criteria." },
      { label: "Do not accept", description: "Nothing is recorded; the text is to be reviewed." },
    ],
  },
};
