#!/usr/bin/env node
// Starting a workstream from the chat (`/drwil-start`, docs/ia-first.md, "Starting and closing"):
// the human decision is the answer to a poll, read by the tool, never by the model.
// - PreToolUse (poll): refuses a start poll that arrives with an answer already filled in or a
//   default value — the model does not answer in the human's place and preselects nothing (its
//   recommendation goes through the "(Recommended)" label).
// - PostToolUse (poll): reads the human's answer and starts the chosen brief
//   (`.githooks/state.mjs`, the only logic, valid for any tool). A multiple-choice poll queues the
//   chosen briefs, in the order of the poll's options, never in the order of the clicks: the agent
//   starts the next one after each closing (QUA-037). Under a tool that reads a single choice only, the human
//   builds the same queue by chained `drwil-file` polls, one brief per answer (queue-poll.mjs).
// « All ready briefs (N) » queues every ready brief, checked before the poll and at the answer: start-all.mjs (QUA-375).
// No merge poll at start nor at the end of a scoping: the automatic merge is the default (QUA-163, QUA-187).
// The same hooks serve Claude Code and Copilot CLI, which reads this settings file; only the poll
// formats differ. Gemini CLI and Codex call `prompt-hook.mjs <tool>`: portable-polls.mjs (QUA-266).
import { readFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { NOT_NOW_RE, humanAnswer, inPollOrder, parallelChosen, startPoll, worktreeChosen } from "./start-poll.mjs";
import { allRefusal, expandAll } from "./start-all.mjs";
import { queueHook } from "./queue-poll.mjs";
import { limitHook } from "./limit-poll.mjs";
import { attestationHook } from "./attest-poll.mjs";
import { acceptanceHook } from "./accept-poll.mjs";
import { verdictHook } from "./verdict-poll.mjs";
import { moveHook } from "./move-poll.mjs";
import { detourHook } from "./detour-poll.mjs";
import { releaseHook } from "./release-poll.mjs";
import { portableMain } from "./portable-polls.mjs";

export { humanAnswer, inPollOrder, parallelChosen, startPoll, worktreeChosen };
export { acceptanceHook, attestationHook, detourHook, moveHook, releaseHook, verdictHook };

// The folder holding this hook's .claude/, never the current folder: it follows the agent's `cd`.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

const TEXTS = {
  fr: {
    refused: "drwil : sondage de lancement refusé — il ne doit contenir ni réponse ni valeur par défaut ; c'est l'humain qui choisit.",
    noWorktree:
      "drwil : sondage de lancement refusé — il manque la question `drwil-worktree` (« Nouveau worktree » ou « Ce dossier ») ; elle est toujours posée, c'est l'humain qui choisit.",
    notNow: "rien n'est lancé (réponse « Pas maintenant ») : l'état est inchangé.",
    noAnswer:
      "aucune réponse lue dans le sondage de lancement : rien n'est lancé, l'état est inchangé. Repli : `node .githooks/state.mjs start` dans un terminal interactif.",
    error: (m) =>
      `erreur au lancement (${m}) : rien n'est lancé, l'état est inchangé. Repli : \`node .githooks/state.mjs start\` dans un terminal interactif.`,
  },
  en: {
    refused: "drwil: start poll refused — it must contain neither an answer nor a default value; the human chooses.",
    noWorktree:
      "drwil: start poll refused — the `drwil-worktree` question is missing (« New worktree » or « This folder »); it is always asked, the human chooses.",
    notNow: "nothing started (answer « Not now »): the state is unchanged.",
    noAnswer:
      "no answer read in the start poll: nothing started, the state is unchanged. Fallback: `node .githooks/state.mjs start` in an interactive terminal.",
    error: (m) =>
      `error while starting (${m}): nothing started, the state is unchanged. Fallback: \`node .githooks/state.mjs start\` in an interactive terminal.`,
  },
};

/**
 * What the agent reads after the poll: never silent on a drwil start poll. A refusal (✗) is also shown to the
 * human (`systemMessage`): the agent's context alone may never reach them (QUA-179). Copilot CLI, which runs this hook
 * from .claude/settings.json, reads only a top-level `additionalContext` after a tool (its native format, QUA-065):
 * without it, its agent saw no `[drwil]` line, a refused « This folder » start looked like nothing (2026-11-22).
 */
function say(text, copilot) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        additionalContext: `[drwil] ${text}`,
      },
      ...(copilot ? { additionalContext: `[drwil] ${text}` } : {}),
      ...(text.startsWith("✗") ? { systemMessage: `[drwil] ${text}` } : {}),
    }),
  );
}

/** A poll in Copilot CLI's `ask_user` form (`message`), the only one whose answer comes as `tool_result`. */
const fromCopilot = (input) => typeof input?.tool_input?.message === "string";

function language() {
  try {
    return JSON.parse(readFileSync(join(ROOT, ".drwil", "ia-first.json"), "utf8")).lang === "en" ? "en" : "fr";
  } catch {
    return "fr";
  }
}

async function main() {
  let input;
  try {
    input = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return 0;
  }
  const copilot = fromCopilot(input);
  const tell = (text) => say(text, copilot);
  // Sondages préparés (QUA-235) : attestation, acceptation des critères (QUA-175), verdict de recette (QUA-053),
  // transition réservée à l'humain, oui au détour (QUA-117) et accord de release (QUA-344).
  for (const hook of [attestationHook, acceptanceHook, verdictHook, moveHook, detourHook, releaseHook]) {
    const code = await hook(input, { root: ROOT, tell });
    if (code !== null) return code;
  }
  const poll = startPoll(input);
  const ctx = { root: ROOT, lang: language(), tell };
  if (!poll) return (await queueHook(input, ctx)) ?? (await limitHook(input, ctx)) ?? 0;
  const event = input.hook_event_name;
  if (event === "PreToolUse") {
    if (poll.prefilled) {
      // Exit code 2: the tool blocks the call and gives this message back to the model.
      console.error(TEXTS[language()].refused);
      return 2;
    }
    // The worktree question is the human's choice and is always asked ("This folder" when no sibling folder is possible).
    if (poll.worktreeMissing) {
      console.error(TEXTS[language()].noWorktree);
      return 2;
    }
    const refusal = await allRefusal(input, poll, ctx);
    if (refusal) console.error(refusal);
    return refusal ? 2 : 0;
  }
  if (event !== "PostToolUse") return 0;
  const T = TEXTS[language()];
  const choice = humanAnswer(input, poll);
  if (!choice) {
    tell(`✗ ${T.noAnswer}`);
    return 0;
  }
  // Several briefs (multiple choice, labels separated by commas; a brief path never holds one): a queue.
  const chosen = String(choice)
    .split(/,\s*/)
    .map((c) => c.trim())
    .filter(Boolean);
  if (chosen.some((c) => NOT_NOW_RE.test(c))) {
    tell(T.notNow);
    return 0;
  }
  try {
    const { refusal, briefs } = await expandAll(inPollOrder(chosen, poll.options), input, poll, ctx);
    if (refusal) {
      tell(`✗ ${refusal}`);
      return 0;
    }
    const [first, ...queue] = briefs;
    // The new folder's state is written by its own start; this folder's state does not change.
    const worktree = async () => await import(pathToFileURL(join(ROOT, ".githooks", "worktree.mjs")).href);
    const r = parallelChosen(input, poll)
      ? await (await worktree()).launchParallel(ROOT, [first, ...queue])
      : worktreeChosen(input, poll)
        ? await (await worktree()).launchInWorktree(ROOT, first, { queue })
        : (await import(pathToFileURL(join(ROOT, ".githooks", "state.mjs")).href)).start(ROOT, first, { human: true, queue });
    tell(`${r.code === 0 ? "✓" : "✗"} ${r.message}`);
  } catch (e) {
    // Never blocks the tool: the state stays unchanged, the Git gate remains; the agent is told why.
    tell(`✗ ${T.error(e?.message ?? String(e))}`);
  }
  return 0;
}

// Real paths on both sides: a project path through a symbolic link (macOS /var → /private/var) must
// still run the hook, not leave it silently idle.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  try {
    process.exitCode = ["copilot", "gemini", "codex", "cursor"].includes(process.argv[2]) ? await portableMain() : await main();
  } catch {
    // An error never blocks the tool: the state stays unchanged, the Git gate remains.
    process.exitCode = 0;
  }
}
