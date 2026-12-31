// How long a prepared poll may be (QUA-386). Claude Code refuses a question, a label or a description over about 2,000 characters
// before it shows the poll and before any hook runs: only the preparation can prevent it. No such limit is known for the other tools.
import { config } from "./briefs.mjs";
import { fill } from "./state-messages.mjs";

export const POLL_MAX = 1800;
/** Questions one call of the tool may hold. */
export const POLL_QUESTIONS = 4;

const TEXTS = {
  fr: "sondage trop long pour Claude Code : {0} caractères, {1} au plus ; ne pas le poser ni le raccourcir, la voie du terminal reste : {2} (Copilot CLI : limite inconnue, .claude/hooks/copilot-polls.mjs le lit quand même)",
  en: "poll too long for Claude Code: {0} characters, {1} at most; neither ask it nor shorten it, the terminal stays: {2} (Copilot CLI: no known limit, .claude/hooks/copilot-polls.mjs still reads it)",
};

/** Length of the longest text the tool measures in `poll`. */
export const pollLength = (poll) =>
  Math.max(...poll.questions.flatMap((q) => [q.question, ...q.options.flatMap((o) => [o.label, o.description])]).map((t) => t.length));

/**
 * What a poll command says of the preparation `r`, `{ code, message }`: the poll in JSON, or why there is none. Too long, it is still
 * logged, for the converter of Copilot CLI at the other end of the pipe, but the command fails and names the terminal `fallback`.
 */
export function shownPoll(root, r, fallback, log = console.log) {
  if (!r.poll) return r;
  const json = JSON.stringify(r.poll, null, 2);
  const length = pollLength(r.poll);
  if (length <= POLL_MAX) return { code: 0, message: json };
  log(json);
  return { code: 1, message: fill(TEXTS[config(root).lang === "en" ? "en" : "fr"], length, POLL_MAX, fallback) };
}
