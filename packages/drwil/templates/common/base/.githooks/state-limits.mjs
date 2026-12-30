// The human's answers to the limits poll (`drwil-limite`, QUA-253): a limit outside the brief's scope goes to the
// human, once, at the end of BUILD and before VERIFY; each answer, « Handle now » or « Record as intent », is read by
// the poll hook (.claude/hooks/limit-poll.mjs) and recorded here in the state (`limits`), never by the agent, which
// has no command for it: a limit settled without the human goes to another register (weakening-accord.mjs, QUA-365). Each keeps the category its question carried (QUA-359). The answers fall when the state goes back to SCOPING (neutral state).
import { posix } from "node:path";
import { config } from "./briefs.mjs";
import { LIMIT_CATEGORIES, LIMIT_TEXTS } from "./state-limits-texts.mjs";
import { fill } from "./state-messages.mjs";
import { readState, texts } from "./state-validate.mjs";

/** The two answers of each question, in both languages: the poll's labels, and what the reminders say. */
export const LIMIT_LABELS = {
  fr: { now: "Traiter maintenant", note: "Noter en intention" },
  en: { now: "Handle now", note: "Record as intent" },
};

const ACTIVE = ["BUILD", "EVIDENCE", "VERIFY", "CLOSING"];

/** The intent briefs' folder, `dirs.intentions` of the configuration, else `docs/intentions`. */
export const intentsDir = (root) => posix.normalize(String(config(root).dirs?.intentions ?? "docs/intentions")).replace(/\/+$/, "");

/** "now", "note", or null: the choice an answer label means, in either language. */
export function limitChoice(label) {
  const text = String(label ?? "").trim();
  for (const labels of Object.values(LIMIT_LABELS))
    for (const [choice, l] of Object.entries(labels)) if (text.toLowerCase() === l.toLowerCase()) return choice;
  return null;
}

const CATEGORY_WORDS = Object.values(LIMIT_CATEGORIES).flatMap((words) => Object.entries(words).map(([category, w]) => [w, category]));
const WORD = CATEGORY_WORDS.map(([w]) => w).join("|");
const LABEL = "(?:catégorie|category)\\s*:";
const LABELLED = new RegExp(`^${LABEL}`, "iu");
const NAMED = new RegExp(`(?<!\\p{L})${LABEL}\\s*(?:${WORD})(?!\\p{L})`, "giu");
const CATEGORY_LINE = new RegExp(`^${LABEL}\\s*(${WORD})\\s+[—–-]\\s+(.+)$`, "iu");
// Not a fact: no letter at all, the form's placeholder left as is, or a second category.
const NO_FACT = new RegExp(`^(?:\\P{L}*|<[^>]*>|(?:${WORD})(?:\\P{L}.*)?)$`, "iu");

/**
 * "blocking", "related", "peripheral", or null: the category a question carries, read only from one labelled line,
 * `Catégorie : <word> — <fact>`; the same word in an ordinary sentence is no category, and two categories are none.
 */
export function limitCategory(text) {
  const plain = String(text ?? "").normalize("NFC");
  const lines = plain.split("\n").map((l) => l.trim());
  if (lines.filter((l) => LABELLED.test(l)).length !== 1 || plain.match(NAMED)?.length !== 1) return null;
  const m = lines.map((l) => CATEGORY_LINE.exec(l)).find(Boolean);
  if (!m || NO_FACT.test(m[2])) return null;
  return CATEGORY_WORDS.find(([w]) => w === m[1].toLowerCase())[1];
}

/** The single intent path (`<intents folder>/<name>.md`) a question names; null if none, or several different ones. */
export function intentPath(root, text) {
  const dir = intentsDir(root);
  const found = new Set(
    [...String(text ?? "").matchAll(/[\w./-]+\.md\b/g)].map((m) => posix.normalize(m[0])).filter((p) => posix.dirname(p) === dir),
  );
  return found.size === 1 ? [...found][0] : null;
}

/** Lines of the full context: the limits rule in BUILD, and the answers already recorded. */
export function limitLines(state, T, lang) {
  const lines = state.activity === "BUILD" ? [T.limitsRule, LIMIT_TEXTS[lang].categoryRule, LIMIT_TEXTS[lang].aloneRule] : [];
  if (state.limits?.length) lines.push(fill(T.limitsAnswers, describe(state.limits, lang)));
  return lines;
}

// An answer recorded before the categories has none.
const describe = (limits, lang) =>
  limits
    .map((l) => `${l.intent} → « ${LIMIT_LABELS[lang][l.choice]} »${l.category ? ` (${LIMIT_CATEGORIES[lang][l.category]})` : ""}`)
    .join(" ; ");

/**
 * Records the human's answers (`[{ intent, choice, category }]`), read by the poll hook: an answer replaces an earlier one for
 * the same intent path. From BUILD to CLOSING only; an invalid state is never overwritten. `{ code, message }`.
 */
export async function recordLimits(root, answers) {
  const T = texts(root);
  const { state, problems } = readState(root);
  if (problems.length || !ACTIVE.includes(state.activity))
    return { code: 1, message: fill(T.limitsNotActive, problems.length ? problems.join(" ; ") : state.activity) };
  const given = answers.map(({ intent, choice, category }) => ({ intent, choice, ...(category ? { category } : {}) }));
  const limits = [...(state.limits ?? []).filter((l) => !given.some((a) => a.intent === l.intent)), ...given];
  // Imported on demand: state.mjs imports state-texts.mjs, which imports this file.
  (await import("./state.mjs")).writeState(root, { ...state, limits });
  const lang = config(root).lang === "en" ? "en" : "fr";
  return { code: 0, message: fill(T.limitsRecorded, describe(given, lang)) };
}
