// « All ready briefs (N) », the option of the start poll that queues every ready brief (QUA-375), for prompt-hook.mjs:
// the question lists the briefs that would start, in order; the hook compares that list and N with the ready briefs it
// reads itself, before the poll is shown and again when the human's answer arrives. Any difference: refused, nothing started.
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const ALL_RE = /^(?:toutes les fiches prêtes|all ready briefs)\b(?:\s*\((\d+)\))?/i;
const BRIEF_RE = /docs\/projects\/.+?\.md/g;

const LIST_MAX = 1800;

const LABEL = { fr: (n) => `Toutes les fiches prêtes (${n})`, en: (n) => `All ready briefs (${n})` };
const numbered = (briefs) => briefs.map((b, i) => `${i + 1}. ${b}`).join("\n") || "—";

const TEXTS = {
  fr: {
    refused: "drwil : sondage de lancement refusé — ",
    none: "aucune fiche n'est prête (maturité « prêt », aucune [décision] ouverte, critères d'acceptation) : retirer cette option.",
    unreadable: (m) => `les fiches prêtes n'ont pas pu être lues (${m}) : retirer l'option de toute la suite.`,
    wrong: (label, list) =>
      `l'option de toute la suite et la question doivent dire à l'humain les fiches qui partent, et elles seules. Option exacte : « ${label} » ; dans le texte de la question, cette liste, dans cet ordre :\n${list}`,
    long: (n, max) =>
      `la liste des fiches prêtes fait ${n} caractères, trop pour une question de l'outil (${max} au plus) : retirer l'option de toute la suite et proposer les fiches une par une, la suite se relance ensuite.`,
    notOffered: "l'option de toute la suite n'était pas proposée telle quelle dans le sondage : rien n'est lancé, l'état est inchangé.",
    mixed: (brief, label) =>
      `« ${brief} » est coché avec « ${label} » sans faire partie des fiches prêtes : rien n'est lancé, l'état est inchangé.`,
    changed: (label, shown, list) =>
      `la liste des fiches prêtes a changé depuis l'affichage : rien n'est lancé, l'état est inchangé ; reposer le sondage. Affichée avec « ${label} » :\n${shown}\nPrêtes maintenant :\n${list}`,
  },
  en: {
    refused: "drwil: start poll refused — ",
    none: "no brief is ready (maturity « ready », no open [decision], acceptance criteria): remove this option.",
    unreadable: (m) => `the ready briefs could not be read (${m}): remove the option for the whole series.`,
    wrong: (label, list) =>
      `the option for the whole series and the question must tell the human which briefs start, and only those. Exact option: « ${label} »; in the question's text, this list, in this order:\n${list}`,
    long: (n, max) =>
      `the list of ready briefs is ${n} characters long, too much for one question of the tool (${max} at most): remove the option for the whole series and offer the briefs one by one, the rest is started later.`,
    notOffered: "the option for the whole series was not offered as such in the poll: nothing started, the state is unchanged.",
    mixed: (brief, label) =>
      `« ${brief} » is ticked with « ${label} » without being one of the ready briefs: nothing started, the state is unchanged.`,
    changed: (label, shown, list) =>
      `the list of ready briefs has changed since the poll was shown: nothing started, the state is unchanged; ask the poll again. Shown with « ${label} »:\n${shown}\nReady now:\n${list}`,
  },
};

/** The ready briefs, in the order of the index, read by the governance itself (`.githooks/`). */
async function readyNow(root) {
  const load = (name) => import(pathToFileURL(join(root, ".githooks", name)).href);
  const [{ scopedBriefs }, { readyBriefs }] = [await load("briefs.mjs"), await load("briefs-order.mjs")];
  return readyBriefs(root, scopedBriefs(root));
}

/** What the human reads above the options: the question (Claude Code), the message (Copilot CLI). */
const shownText = (input, poll) => String(poll.form === "claude" ? poll.question : input.tool_input.message);
const matches = (label, shown, ready) => Number(ALL_RE.exec(label)[1]) === ready.length && shown.join("\n") === ready.join("\n");

/** Before the poll is shown: why it is refused, null when it offers no such option or offers it right. */
export async function allRefusal(input, poll, { root, lang }) {
  const offered = poll.options.filter((o) => ALL_RE.test(String(o)));
  if (!offered.length) return null;
  const T = TEXTS[lang];
  let ready;
  try {
    ready = await readyNow(root);
  } catch (e) {
    return T.refused + T.unreadable(e.message);
  }
  if (!ready.length) return T.refused + T.none;
  const shown = shownText(input, poll).match(BRIEF_RE) ?? [];
  if (offered.every((o) => matches(o, shown, ready))) return null;
  // Asking the agent for a list the tool refuses to show would send it round in circles (QUA-386).
  const list = numbered(ready);
  if (list.length > LIST_MAX) return T.refused + T.long(list.length, LIST_MAX);
  return T.refused + T.wrong(LABEL[lang](ready.length), list);
}

/** The human's choices with « all ready briefs » replaced by those briefs, in order: `{ briefs }`, or `{ refusal }`. */
export async function expandAll(chosen, input, poll, { root, lang }) {
  const all = chosen.find((c) => ALL_RE.test(c));
  if (!all) return { briefs: chosen };
  const T = TEXTS[lang];
  if (!poll.options.includes(all)) return { refusal: T.notOffered };
  const ready = await readyNow(root);
  const shown = shownText(input, poll).match(BRIEF_RE) ?? [];
  if (!ready.length || !matches(all, shown, ready)) return { refusal: T.changed(all, numbered(shown), numbered(ready)) };
  const other = chosen.find((c) => c !== all && !ready.includes(c));
  return other ? { refusal: T.mixed(other, all) } : { briefs: ready };
}
