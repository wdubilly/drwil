// Acceptance of a brief's criteria by the human (split from state.mjs, which wires it): the start the human
// decides (poll read by the hook, interactive terminal) records the fingerprint of the « Acceptance criteria »
// section; the closing reads it back, says it in the closing proof and refuses a section modified since, until
// the human accepts again (`node .githooks/state.mjs accept` in an interactive terminal, or the `drwil-accept` poll of
// the chat, prepared by `node .githooks/state.mjs poll accept` and read by the hook, QUA-175). The record is local, in
// the evidence folder outside git, like the state: it holds a fingerprint, never the criteria. The start and the poll also
// record the « Modified contracts » bullets that say the human's yes (QUA-384); the terminal's `accept`, which does not show
// them, leaves those already accepted as they are.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { acceptanceCriteria, config } from "./briefs.mjs";
import { committedPrints, criteriaFingerprint, humanBullets } from "./state-acceptance-bullets.mjs";
import { readState } from "./state-validate.mjs";

export { criteriaFingerprint };

const FILE = [".drwil", "evidence", "acceptance.json"];

const TEXTS = {
  fr: {
    notTerminal:
      "acceptation refusée : seul un terminal interactif, tenu par l'humain, enregistre ici l'acceptation des critères ; depuis le chat, préparer le sondage (`node .githooks/state.mjs poll accept`) et le poser tel quel : seule la réponse de l'humain l'enregistre",
    noBrief: "acceptation impossible : aucun chantier actif (`node .githooks/state.mjs`)",
    noCriteria: (b) => `acceptation impossible : ${b} n'a aucun critère d'acceptation`,
    show: (b) => `Critères de ${b} :`,
    confirm: "Taper ACCEPT pour accepter ces critères tels quels : ",
    notConfirmed: "acceptation non confirmée : rien n'est enregistré",
    done: (b, f, n) => `critères de ${b} acceptés (empreinte ${f})${n ? `, et ${n} puce(s) « Contrats modifiés »` : ""}`,
    ask: "Accepter ces critères tels quels ?",
    bullets: "Puces « Contrats modifiés » qui disent ton oui, acceptées aussi, au mot près :",
    askBoth: "Accepter ces critères et ces puces tels quels ?",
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
    show: (b) => `Criteria of ${b}:`,
    confirm: "Type ACCEPT to accept these criteria as they are: ",
    notConfirmed: "acceptance not confirmed: nothing is recorded",
    done: (b, f, n) => `criteria of ${b} accepted (fingerprint ${f})${n ? `, and ${n} "Modified contracts" bullet(s)` : ""}`,
    ask: "Accept these criteria as they are?",
    bullets: '"Modified contracts" bullets that say your yes, accepted too, word for word:',
    askBoth: "Accept these criteria and these bullets as they are?",
    options: [
      { label: "Accept", description: "What is above is accepted as it is; the closing will compare the criteria." },
      { label: "Do not accept", description: "Nothing is recorded; the text is to be reviewed." },
    ],
  },
};
const texts = (root) => TEXTS[config(root).lang === "en" ? "en" : "fr"];

function readAll(root) {
  try {
    const all = JSON.parse(readFileSync(join(root, ...FILE), "utf8"));
    return all && typeof all === "object" && !Array.isArray(all) ? all : {};
  } catch {
    return {};
  }
}

function writeAll(root, all) {
  mkdirSync(dirname(join(root, ...FILE)), { recursive: true });
  writeFileSync(join(root, ...FILE), JSON.stringify(all, null, 2) + "\n");
}

/**
 * Records the acceptance of the criteria of `brief` as they are now, with the prints of its human bullets (a start: those of the
 * committed brief); null (nothing recorded) without a readable brief or criteria.
 */
export function recordAcceptance(root, brief, now = new Date(), bullets = committedPrints(root, brief)) {
  let print;
  try {
    print = criteriaFingerprint(readFileSync(join(root, brief), "utf8"));
  } catch {
    return null;
  }
  if (!print) return null;
  const record = { fingerprint: print, acceptedAt: now.toISOString(), ...(bullets.length ? { bullets } : {}) };
  writeAll(root, { ...readAll(root), [brief]: record });
  return record;
}

/** Prints of the bullets of `brief` the human accepted; none without a readable record. */
export function acceptedPrints(root, brief) {
  const prints = readAll(root)[brief]?.bullets;
  return Array.isArray(prints) ? prints : [];
}

/** Forgets the acceptance of `brief` (back in SCOPING, a start that is not the human's). */
export function forgetAcceptance(root, brief) {
  const { [brief]: forgotten, ...rest } = readAll(root);
  if (forgotten !== undefined) writeAll(root, rest);
}

/**
 * Where the criteria of `brief` (its `text`) stand against what the human accepted: `none` (no acceptance
 * recorded: a start that was not the human's), `same`, or `changed` (a criterion modified since).
 */
export function acceptanceCheck(root, brief, text) {
  const record = readAll(root)[brief];
  if (typeof record?.fingerprint !== "string") return { kind: "none" };
  const current = criteriaFingerprint(text);
  const same = current === record.fingerprint || criteriaFingerprint(text, true) === record.fingerprint;
  return { kind: same ? "same" : "changed", record, current };
}

/** The active brief, its criteria and their fingerprint; `message` (nothing to accept) without a brief or criteria. */
function activeCriteria(root, T) {
  const brief = readState(root).state.active_brief;
  if (!brief) return { message: T.noBrief };
  let text = "";
  try {
    text = readFileSync(join(root, brief), "utf8");
  } catch {
    // brief unreadable: reported as without criteria
  }
  const labels = acceptanceCriteria(text);
  if (!labels.length) return { message: T.noCriteria(brief) };
  return {
    brief,
    bullets: humanBullets(text),
    print: criteriaFingerprint(text),
    shown: [T.show(brief), ...labels.map((c) => `- ${c.text}`)],
  };
}

/**
 * The `drwil-accept` poll of the active brief, to ask as is in the chat (QUA-175); writes nothing. `data` is what the
 * hook keeps tied to the call and gives back to `acceptFromPoll` with the human's answer.
 */
export function acceptancePoll(root) {
  const T = texts(root);
  const c = activeCriteria(root, T);
  if (c.message) return { code: 1, message: c.message };
  const bullets = c.bullets.length ? ["", T.bullets, ...c.bullets.map((b) => b.text)] : [];
  const question = [`drwil-accept ${c.brief}`, ...c.shown, ...bullets, "", bullets.length ? T.askBoth : T.ask].join("\n");
  const options = T.options.map((o) => ({ ...o }));
  const poll = { questions: [{ header: "drwil-accept", question, options }] };
  return { code: 0, message: "", poll, data: { brief: c.brief, fingerprint: c.print, bullets: c.bullets.map((b) => b.print) } };
}

/**
 * Records the acceptance the human gave by answering the poll, called by the hook only (QUA-175): the brief must
 * still be the active one, its criteria and its human bullets those of the poll. Done message, or null (nothing recorded).
 */
export function acceptFromPoll(root, data) {
  const T = texts(root);
  const c = activeCriteria(root, T);
  if (c.message || c.brief !== data?.brief || c.print !== data.fingerprint) return null;
  const prints = c.bullets.map((b) => b.print);
  if (JSON.stringify(prints) !== JSON.stringify(data.bullets)) return null;
  return T.done(c.brief, recordAcceptance(root, c.brief, new Date(), prints).fingerprint, prints.length);
}

/** `accept` command: records the acceptance of the active brief's criteria, from an interactive terminal only. Exit code. */
export async function accept(root) {
  const T = texts(root);
  if (!(process.stdin.isTTY && process.stdout.isTTY)) {
    console.error(`✗ ${T.notTerminal}`);
    return 1;
  }
  const c = activeCriteria(root, T);
  if (c.message) {
    console.error(`✗ ${c.message}`);
    return 1;
  }
  console.log(c.shown.join("\n"));
  const { createInterface } = await import("node:readline/promises");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  let answer;
  try {
    answer = (await rl.question(T.confirm)).trim();
  } finally {
    rl.close();
  }
  if (answer !== "ACCEPT") {
    console.error(`✗ ${T.notConfirmed}`);
    return 1;
  }
  console.log(`✓ ${T.done(c.brief, recordAcceptance(root, c.brief, new Date(), acceptedPrints(root, c.brief)).fingerprint)}`);
  return 0;
}
