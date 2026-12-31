// The human agreement of the release gesture (QUA-344, QUA-345). Only two things record it: the human's answer to the
// `drwil-release` poll, read by the tool's hook (.claude/hooks/release-poll.mjs), and a version typed in an
// interactive terminal. No option, argument or piped text gives it. It is kept in the governance state, which the
// agent cannot write, so that a resuming session reads it; it is cleared once published or failed.
// Usage: node .githooks/release-gesture.mjs poll | agree | run | cancel
import { publicPackages } from "./create-release-version.mjs";
import { shownPoll } from "./poll-size.mjs";
import { afterInterruption, gitRun } from "./release-gesture-files.mjs";
import { forgeFor, forgeTexts } from "./release-gesture-forge.mjs";
import { announcement, prepare } from "./release-gesture-plan.mjs";
import { fill, gestureTexts } from "./release-gesture-texts.mjs";
import { createRelease, outcome, runGesture } from "./release-gesture.mjs";
import { changeForge } from "./close-checks.mjs";
import { readState, writeState } from "./state.mjs";

const HEADER = "drwil-release";

/** The release scripts read the repository from the current folder: the hook's may be anywhere in it. */
function within(root, work) {
  const cwd = process.cwd();
  process.chdir(root);
  try {
    return work();
  } finally {
    process.chdir(cwd);
  }
}

export const readAgreement = (root) => readState(root).state.release_agreement ?? null;

function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === "EPERM";
  }
}
/** A publication of this agreement still runs: nothing replaces it nor starts a second one. */
const running = (agreement) => Boolean(agreement?.pid && alive(agreement.pid));

export function clearAgreement(root) {
  const { state, problems } = readState(root);
  if (problems.length || !state.release_agreement) return false;
  const rest = { ...state };
  delete rest.release_agreement;
  writeState(root, rest);
  return true;
}

/** The human said no: an agreement not being published falls with that answer. */
export const withdrawIdle = (root) => !running(readAgreement(root)) && clearAgreement(root);

/** An invalid state is never overwritten (QUA-013). */
function record(root, { version, digest, source }, now = new Date()) {
  const T = gestureTexts(root);
  const { state, problems } = readState(root);
  if (problems.length || state.activity !== "SCOPING")
    return { code: 1, message: fill(T.notRecordable, problems.length ? problems.join(" ; ") : state.activity) };
  const held = state.release_agreement;
  if (running(held)) return { code: 1, message: fill(T.running, held.version, held.pid) };
  writeState(root, { ...state, release_agreement: { version, digest, source, at: now.toISOString() } });
  return { code: 0, message: fill(T.recorded, version) };
}

/**
 * The `drwil-release` poll, writing nothing; its first line carries the version and the fingerprint of what is shown.
 * `{ code, message, poll, data }`, `data` being what the hook keeps tied to the call.
 */
export function releasePoll(root, deps = {}) {
  const T = forgeTexts(root, changeForge(root));
  const held = readAgreement(root);
  if (running(held)) return { code: 1, message: fill(T.running, held.version, held.pid) };
  const found = within(root, () => prepare(root, deps));
  if (!found.ok) return { code: 1, message: fill(T.refused, found.cause) };
  const { version, digest } = found.plan;
  const question = [`${HEADER} ${version} ${digest}`, announcement(found.plan, T), "", fill(T.ask, version)].join("\n");
  const options = [
    { label: fill(T.yes, version), description: T.yesDescription },
    { label: T.no, description: T.noDescription },
  ];
  return { code: 0, message: "", poll: { questions: [{ header: HEADER, question, options }] }, data: { version, digest } };
}

/**
 * Records the agreement the human gave by answering the poll, called by the hook only: what would be published must
 * still be what was shown. `{ code, message }`, or null (changed since the question: nothing recorded).
 */
export function agreementFromPoll(root, data, { source = "claude-poll", ...deps } = {}) {
  const found = within(root, () => prepare(root, deps));
  if (!found.ok) return { code: 1, message: fill(gestureTexts(root).refused, found.cause) };
  const { version, digest } = found.plan;
  if (version !== data?.version || digest !== data.digest) return null;
  return record(root, { version, digest, source });
}

/** What an interrupted run left published: null when `origin` holds no tag of that version (the gesture starts over). */
function left(root, version, deps, T) {
  const tags = gitRun(root, ["ls-remote", "--tags", "origin", `refs/tags/${version}`]);
  if (tags.status === 0 && !tags.stdout) return null;
  const forge = deps.forge ?? forgeFor(changeForge(root), { ...deps, root });
  const seen = within(root, () => outcome(root, { plan: { version, packages: publicPackages() }, forge, result: { output: "" }, T }));
  if (seen.state === "published") return { code: 0, status: "published", message: fill(T.published, version, seen.url) };
  const message = `${fill(T.incomplete, version, seen.why)}\n${fill(T.catchUp, seen.catchUp)}`;
  return { code: 3, status: "incomplete", message };
}

/**
 * Publishes the recorded agreement, from the start or after an interrupted session, and clears it once published or
 * failed. An agreement cancelled while it runs publishes nothing. `deps` as for runGesture.
 */
export async function runAgreed(root, deps = {}) {
  const T = forgeTexts(root, changeForge(root));
  const held = readAgreement(root);
  if (!held) return { code: 1, status: "stopped", message: fill(T.stopped, T.noAgreement) };
  if (running(held)) return { code: 1, status: "running", message: fill(T.running, held.version, held.pid) };
  writeState(root, { ...readState(root).state, release_agreement: { ...held, pid: process.pid } });
  const mine = () => {
    const now = readAgreement(root);
    return now?.pid === process.pid && now.digest === held.digest;
  };
  let publishing = false;
  const publish = (where, version) => {
    if (!mine()) return { status: 1, output: T.withdrawn };
    publishing = true;
    return (deps.publish ?? createRelease)(where, version);
  };
  const clear = () => clearAgreement(root);
  const options = { ...deps, agreement: { version: held.version, digest: held.digest }, publish, onStop: clear, onPublished: clear };
  try {
    // A `pid` already there: a previous run was interrupted, maybe after the tag. « Nothing published » must be true.
    const before = held.pid && left(root, held.version, deps, T);
    if (before) {
      clear();
      return before;
    }
    return afterInterruption(root, await runGesture(root, options), held, T.interrupted);
  } catch (e) {
    clear();
    const cause = fill(T.unexpected, e.message);
    if (!publishing && !held.pid) return { code: 1, status: "stopped", message: fill(T.stopped, cause) };
    return { code: 3, status: "incomplete", message: fill(T.incomplete, held.version, cause) };
  }
}

/** The terminal's gesture, without a poll in the tool: the human types the announced version, then it publishes. */
export async function agreeAtTerminal(root, { tty = false, ask, log = console.log, ...deps } = {}) {
  const T = forgeTexts(root, changeForge(root));
  const no = (message) => ({ code: 1, status: "stopped", message });
  if (!tty || typeof ask !== "function") return no(T.notTerminal);
  const held = readAgreement(root);
  if (running(held)) return no(fill(T.running, held.version, held.pid));
  const found = within(root, () => prepare(root, deps));
  if (!found.ok) return no(fill(T.refused, found.cause));
  const { version, digest } = found.plan;
  log(announcement(found.plan, T));
  if (String(await ask(fill(T.terminalAsk, version))).trim() !== version) {
    withdrawIdle(root);
    return no(T.declined);
  }
  const done = record(root, { version, digest, source: "terminal" });
  return done.code === 0 ? runAgreed(root, { ...deps, log }) : no(done.message);
}

export function cancel(root) {
  const T = gestureTexts(root);
  const held = readAgreement(root);
  if (!clearAgreement(root)) return { code: 1, message: T.nothingToCancel };
  return { code: 0, message: fill(running(held) ? T.cancelledRunning : T.cancelled, held.version) };
}

async function question(text) {
  const { createInterface } = await import("node:readline/promises");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return await rl.question(`${text} `);
  } finally {
    rl.close();
  }
}

/** The command line's sub-commands; none takes an option. Returns the exit code. */
export async function command(root, args, { log = console.log, error = console.error, ...deps } = {}) {
  const tty = Boolean(process.stdin.isTTY && process.stdout.isTTY);
  const actions = {
    poll: () => shownPoll(root, releasePoll(root, deps), "node .githooks/release-gesture.mjs agree", log),
    agree: () => agreeAtTerminal(root, { tty, ask: question, log, ...deps }),
    run: () => runAgreed(root, { log, ...deps }),
    cancel: () => cancel(root),
  };
  if (args.length !== 1 || !Object.hasOwn(actions, args[0])) {
    error(gestureTexts(root).usage);
    return 2;
  }
  const r = await actions[args[0]]();
  (r.code === 0 ? log : error)(r.message);
  return r.code;
}
