// What the `drwil-accept` poll asks (split from state-acceptance.mjs, QUA-175): the criteria whose exact text the human has not
// accepted yet, those removed since, the number of the others, and the bullets to accept. Cut into several questions of the same poll
// when one would be too long for the tool (QUA-386), at the exact text, never truncated.
import { POLL_MAX, POLL_QUESTIONS } from "./poll-size.mjs";
import { git } from "./scope-gate-merge.mjs";
import { criteria, criteriaFingerprint } from "./state-acceptance-bullets.mjs";

/**
 * The criteria the human accepted, read in the version of the brief that has the recorded `fingerprint`: the acceptance keeps no text,
 * and this fingerprint is the proof, whatever the commit. Null when no version has it (accepted before being committed, history cut).
 */
function acceptedCriteria(root, brief, fingerprint) {
  const revisions = (git(root, ["log", "--format=%H", "--", brief]) ?? "").split("\n").filter(Boolean);
  for (const rev of revisions) {
    const text = git(root, ["show", `${rev}:${brief}`]) ?? "";
    if ([false, true].some((legacy) => criteriaFingerprint(text, legacy) === fingerprint)) return criteria(text);
  }
  return null;
}

/** The criteria as blocks `{ head, text }`; all of them unless the accepted ones are known and what changed can be shown. */
function criteriaBlocks(root, { brief, text, bullets, check }, T) {
  const now = criteria(text);
  const same = check.kind === "same";
  const known = same ? now : check.record && acceptedCriteria(root, brief, check.record.fingerprint);
  const missing = (from, all) => from.filter((c) => !all.some((other) => other.key === c.key));
  const fresh = missing(now, known || []);
  const gone = missing(known || [], now);
  const section = (head, list) => list.map((c) => ({ head, text: `- ${c.shown}` }));
  // Nothing new nor removed: accepted again as a whole, or their order alone changed.
  if (!known || (!fresh.length && !gone.length && !(same && bullets.length))) return section(T.show(brief), now);
  const kept = { head: T.kept(now.length - fresh.length, String(check.record.acceptedAt).slice(0, 10)) };
  return [kept, ...section(T.fresh(brief), fresh), ...section(T.gone, gone)];
}

/** One question: the brief on its first line, which the hook reads, then the blocks under their headings. */
function render(brief, blocks, T, part) {
  const lines = [`drwil-accept ${brief}`, ...(part ? [part] : [])];
  let head = null;
  for (const b of blocks) {
    if (b.head !== head) lines.push(...(head === null ? [] : [""]), b.head);
    head = b.head;
    if (b.text) lines.push(b.text);
  }
  const bullets = blocks.filter((b) => b.head === T.bullets).length;
  const ask = !bullets ? T.ask : bullets < blocks.length ? T.askBoth : T.askBullets;
  return [...lines, "", ask].join("\n");
}

/** The texts of the poll's questions, `POLL_MAX` characters each at most; null when they do not fit in one poll. */
export function acceptanceQuestions(root, content, T) {
  const { brief, bullets } = content;
  const blocks = [...criteriaBlocks(root, content, T), ...bullets.map((b) => ({ head: T.bullets, text: b.text }))];
  const whole = render(brief, blocks, T);
  if (whole.length <= POLL_MAX) return [whole];
  const groups = [[]];
  for (const b of blocks) {
    const last = groups.at(-1);
    const fits = render(brief, [...last, b], T, T.part(POLL_QUESTIONS, POLL_QUESTIONS)).length <= POLL_MAX;
    if (fits || !last.length) last.push(b);
    else groups.push([b]);
  }
  const questions = groups.map((g, i) => render(brief, g, T, T.part(i + 1, groups.length)));
  return questions.length <= POLL_QUESTIONS && questions.every((q) => q.length <= POLL_MAX) ? questions : null;
}
