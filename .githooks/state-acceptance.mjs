// Acceptance of a brief's criteria by the human (split from state.mjs, which wires it): the start the human
// decides (poll read by the hook, interactive terminal) records the fingerprint of the « Acceptance criteria »
// section; the closing reads it back, says it in the closing proof and refuses a section modified since, until
// the human accepts again (`node .githooks/state.mjs accept` in an interactive terminal, or the `drwil-accept` poll of
// the chat, prepared by `node .githooks/state.mjs poll accept` and read by the hook, QUA-175). The record is local, in
// the evidence folder outside git, like the state: it holds a fingerprint, never the criteria. The start and the poll also
// record the « Modified contracts » bullets that say the human's yes (QUA-384); the terminal's `accept`, which does not show
// them, leaves those already accepted as they are. What the poll shows: state-acceptance-poll.mjs; a bullet it does not show keeps
// its state.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { acceptanceCriteria, config } from "./briefs.mjs";
import { ACCEPTANCE_TEXTS, committedPrints, criteriaFingerprint } from "./state-acceptance-bullets.mjs";
import { acceptanceQuestions } from "./state-acceptance-poll.mjs";
import { readState } from "./state-validate.mjs";
import { bulletsToAccept } from "./weakening-accord-except.mjs";

export { criteriaFingerprint };

const FILE = [".drwil", "evidence", "acceptance.json"];

const texts = (root) => ACCEPTANCE_TEXTS[config(root).lang === "en" ? "en" : "fr"];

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
    text,
    print: criteriaFingerprint(text),
    shown: [T.show(brief), ...labels.map((c) => `- ${c.text}`)],
  };
}

/**
 * What the poll shows: `activeCriteria`, the `bullets` to accept with them and the `check` against what was accepted; `message` too
 * when the bullets cannot be known.
 */
function pollContent(root, T) {
  const c = activeCriteria(root, T);
  if (c.message) return c;
  try {
    const bullets = bulletsToAccept(root, c.text, acceptedPrints(root, c.brief));
    return { ...c, bullets, check: acceptanceCheck(root, c.brief, c.text) };
  } catch (e) {
    return { message: T.unreadable(e.message) };
  }
}

/**
 * The `drwil-accept` poll of the active brief, to ask as is in the chat (QUA-175); writes nothing. `data` is what the
 * hook keeps tied to the call and gives back to `acceptFromPoll` with the human's answer.
 */
export function acceptancePoll(root) {
  const T = texts(root);
  const c = pollContent(root, T);
  if (c.message) return { code: 1, message: c.message };
  const questions = acceptanceQuestions(root, c, T);
  if (!questions) return { code: 1, message: T.tooLong };
  const options = () => T.options.map((o) => ({ ...o }));
  const poll = { questions: questions.map((question) => ({ header: "drwil-accept", question, options: options() })) };
  // `known`: the acceptance that what is not repeated rests on.
  const data = { brief: c.brief, fingerprint: c.print, known: c.check.record?.fingerprint ?? null, bullets: c.bullets.map((b) => b.print) };
  return { code: 0, message: "", poll, data };
}

/**
 * Records the acceptance the human gave by answering the poll, called by the hook only (QUA-175): the brief must
 * still be the active one, its criteria, what was accepted before and the bullets to accept, read again, those of the poll.
 * Done message, or null (nothing recorded). Bullets accepted before stay accepted.
 */
export function acceptFromPoll(root, data) {
  const { data: now } = acceptancePoll(root);
  if (!now || JSON.stringify(now) !== JSON.stringify(data)) return null;
  const all = [...acceptedPrints(root, now.brief), ...now.bullets];
  return texts(root).done(now.brief, recordAcceptance(root, now.brief, new Date(), all).fingerprint, now.bullets.length);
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
