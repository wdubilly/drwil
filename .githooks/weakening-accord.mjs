#!/usr/bin/env node
// What passes without the human (QUA-365): a change of the rules that weakens nothing (weakening.mjs) and on which the reviewer, a
// subagent with a fresh context, agreed. The agreement holds for the exact diff it read, from the main branch to the index (QUA-366).
//   diff                                             what the reviewer reads, and its digest
//   record <verdict> --digest <digest> --fact <fact>  the reviewer's verdict, on the digest it read
//   limit <intent> --category <word> --fact <fact>    a limit outside the scope, settled without the poll
// The register is a local file the main agent could write: a help, not a proof of identity.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { config } from "./briefs.mjs";
import { git, reference } from "./scope-gate-merge.mjs";
import { intentPath } from "./state-limits.mjs";
import { LIMIT_CATEGORIES } from "./state-limits-texts.mjs";
import { fill } from "./state-messages.mjs";
import { readState } from "./state-validate.mjs";
import { accordTexts } from "./weakening-accord-texts.mjs";
import { declaredBullets } from "./weakening-bullets.mjs";
import { addEntry, hasReviewer, readRegister, settledAlone } from "./weakening-register.mjs";
import { finding, weakenings } from "./weakening.mjs";

const texts = (root) => accordTexts(config(root));
const LANG = (root) => (config(root).lang === "en" ? "en" : "fr");
const short = (digest) => digest.slice(0, 12);

/** The diff from the main branch to `rev` (the index by default): `{ base, tree, digest, files }`; throws when it cannot be read. */
function readDiff(root, rev) {
  const run = (...args) => {
    const r = spawnSync("git", args, { cwd: root, maxBuffer: 256 * 1024 * 1024 });
    if (r.status !== 0) throw new Error(`git ${args[0]} : ${String(r.stderr).trim()}`);
    return r.stdout;
  };
  const base = reference(root, process.env);
  if (!base) throw new Error(texts(root).noMain);
  const tree = String(rev ? run("rev-parse", "--verify", `${rev}^{tree}`) : run("write-tree")).trim();
  // Path, modes and content of both sides of each changed file: any byte changed changes it.
  const raw = run("diff-tree", "-r", "-z", "--raw", "--no-renames", base, tree);
  const files = String(raw)
    .split("\0")
    .filter((_, i) => i % 2);
  return { base, tree, digest: createHash("sha256").update(raw).digest("hex"), files };
}

const named = (root, list) => list.map((f) => finding(f, LANG(root))).join(" ; ");

/** Null when nothing is weakened and the reviewer agreed on exactly this diff; otherwise the reason, for the human. */
export function accordProblem(root, { rev } = {}) {
  const T = texts(root);
  if (!hasReviewer(root)) return T.noReviewer;
  try {
    const diff = readDiff(root, rev);
    const { weakened } = weakenings(root, diff.base, diff.tree);
    if (weakened.length) return fill(T.weakened, named(root, weakened));
    const verdicts = readRegister(root).filter((e) => e.kind === "verdict");
    const own = verdicts.filter((v) => v.digest === diff.digest);
    const against = own.find((v) => v.verdict !== "agree");
    if (against) return fill(T.against, T.verdicts[against.verdict], against.fact);
    if (own.length) return null;
    const { active_brief: brief } = readState(root).state;
    return verdicts.some((v) => v.brief === brief && v.verdict === "agree") ? T.stale : T.none;
  } catch (e) {
    return fill(T.unreadable, e.message);
  }
}

/** Bullets of the brief `text` that claim the proof and the reviewer's yes while the diff is not covered, as `<token> (<reason>)`. */
export function unprovenClaims(root, text) {
  const claims = declaredBullets(text).filter((b) => b.by === "proof");
  if (!claims.length) return [];
  const reason = git(root, ["diff", "--quiet"]) === null ? texts(root).unstaged : accordProblem(root);
  return reason === null ? [] : claims.map((b) => `${b.token} (${reason})`);
}

/** The journal's line on what passed without the human for `brief`; "" when nothing did. */
export function accordLine(root, brief) {
  const { accords, limits } = settledAlone(root, brief);
  if (!accords.length && !limits.length) return "";
  const said = accords.map((a) => ({ date: a.at.slice(0, 10), diff: short(a.digest), fact: a.fact }));
  return journalText(LANG(root), said, limits);
}

const JOURNAL = {
  fr: { head: "- **Accords sans l'humain** : ", limits: "limites réglées sans question : ", open: "« ", close: " »", colon: " : " },
  en: { head: "- **Agreements without the human**: ", limits: "limits settled without a question: ", open: '"', close: '"', colon: ": " },
};
function journalText(lang, accords, limits) {
  const J = JOURNAL[lang];
  const quote = (s) => `${J.open}${s}${J.close}`;
  const parts = [
    `${accords.length}${accords.length ? " — " : ""}${accords.map((a) => `${a.date}, diff ${a.diff}${J.colon}${quote(a.fact)}`).join(" ; ")}`,
  ];
  if (limits.length)
    parts.push(
      `${J.limits}${limits.length} — ${limits.map((l) => `${l.intent} (${LIMIT_CATEGORIES[lang][l.category]}, ${quote(l.fact)})`).join(" ; ")}`,
    );
  return `${J.head}${parts.join(" ; ")}.`;
}

/** Why the closing is refused: a limit handled without the human while no agreement covers the committed diff; null otherwise. */
export function limitProblem(root, brief) {
  const handled = settledAlone(root, brief).limits.filter((l) => l.category !== "peripheral");
  const reason = handled.length ? accordProblem(root, { rev: "HEAD" }) : null;
  return reason === null ? null : fill(texts(root).limitsUncovered, handled.map((l) => l.intent).join(", "), reason);
}

/** Agreements that the commit deleting the detour's brief leaves out of its journal (QUA-367), as messages. */
export function journalSilence(root, state, files) {
  if (!state.detour || !files.includes(state.active_brief) || git(root, ["cat-file", "-e", `:${state.active_brief}`]) !== null) return [];
  const file = `${config(root).dirs?.projects ?? "docs/projects"}/journal.md`;
  const journal = git(root, ["show", `:${file}`]) ?? "";
  const T = texts(root);
  try {
    const missing = settledAlone(root, state.active_brief).accords.filter((a) => !journal.includes(short(a.digest)));
    return missing.map((a) => fill(T.journalSilent, file, short(a.digest)));
  } catch (e) {
    return [fill(T.unreadable, e.message)];
  }
}

const VERDICTS = { accord: "agree", désaccord: "disagree", doute: "doubt", agree: "agree", disagree: "disagree", doubt: "doubt" };
const CATEGORIES = new Map(Object.values(LIMIT_CATEGORIES).flatMap((words) => Object.entries(words).map(([k, word]) => [word, k])));
const refused = (message) => ({ code: 1, message });

function record(root, brief, { verdict, digest, fact }) {
  const T = texts(root);
  const diff = readDiff(root);
  if (digest !== diff.digest) return refused(fill(T.otherDiff, diff.digest));
  const { weakened } = weakenings(root, diff.base, diff.tree);
  if (weakened.length) return refused(fill(T.weakened, named(root, weakened)));
  const given = readRegister(root).find((e) => e.digest === digest);
  if (given) return refused(fill(T.already, T.verdicts[given.verdict], given.fact));
  addEntry(root, { kind: "verdict", digest, verdict, fact, at: new Date().toISOString(), brief });
  const said = fill(T.recorded, T.verdicts[verdict], short(digest));
  return { code: 0, message: verdict === "agree" ? `${said}\n${fill(T.journalLine, accordLine(root, brief))}` : said };
}

function limit(root, brief, { intent, category, fact }) {
  const T = texts(root);
  const word = LIMIT_CATEGORIES[LANG(root)][category];
  const alone = category === "peripheral";
  const reason = alone ? null : accordProblem(root);
  if (reason !== null) return refused(fill(T.limitAsks, word, reason));
  addEntry(root, { kind: "limit", intent, category, fact, at: new Date().toISOString(), brief });
  return { code: 0, message: fill(alone ? T.limitNoted : T.limitHandled, intent, word) };
}

function show(root) {
  const T = texts(root);
  const { base, tree, digest, files } = readDiff(root);
  const { weakened, toJudge } = weakenings(root, base, tree);
  const lines = [fill(T.toRead, digest, base, tree)];
  if (weakened.length) lines.push(fill(T.weakened, named(root, weakened)));
  lines.push(...toJudge.map((f) => `? ${finding(f, LANG(root))}`));
  const others = files.filter((f) => ![...weakened, ...toJudge].some((x) => x.file === f));
  if (others.length) lines.push(fill(T.others, others.join(", ")));
  return { code: weakened.length ? 1 : 0, message: lines.join("\n") };
}

/** Command line; returns the exit code (0 done, 1 refused, 2 usage). */
export function main(args, root) {
  const T = texts(root);
  const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  // One line, without backticks: quoted as is in the journal, whose backticked paths are checked.
  const fact = (option("--fact") ?? "").replaceAll("`", "").replace(/\s+/g, " ").trim();
  const [verdict, digest, category] = [VERDICTS[args[1]], option("--digest"), CATEGORIES.get(option("--category"))];
  const intent = args[0] === "limit" ? intentPath(root, args[1]) : null;
  const known = args[0] === "diff" || (/\p{L}/u.test(fact) && ((args[0] === "record" && verdict && digest) || (intent && category)));
  if (!known) {
    console.error(T.usage);
    return 2;
  }
  const brief = readState(root).state.active_brief;
  let r;
  try {
    if (args[0] === "diff") r = show(root);
    else if (!brief) r = refused(T.noBrief);
    else if (!hasReviewer(root)) r = refused(T.noReviewer);
    else r = intent ? limit(root, brief, { intent, category, fact }) : record(root, brief, { verdict, digest, fact });
  } catch (e) {
    r = refused(fill(T.unreadable, e.message));
  }
  (r.code === 0 || args[0] === "diff" ? console.log : console.error)(r.message);
  return r.code;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)))
  process.exitCode = main(process.argv.slice(2), process.cwd());
