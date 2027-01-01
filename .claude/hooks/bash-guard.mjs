#!/usr/bin/env node
import { readFileSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import { skipsHooks, split } from "./shell-split.mjs";

// Guard of Claude Code's shell commands (PreToolUse hook, Bash matcher).
//
// A net specific to the tool, on top of the git checks (docs/ia-first.md, section 4): the hook
// sees the raw command, which permission rules only see split. On a risky command, it makes
// Claude ask the person for approval ("ask") with the reason, then they decide.
//
// Deliberately narrow, so as not to wear people out: secret file names (SEC-007), not words
// (`process.env` passes), and piping into a shell.
//
// One family is refused outright, never asked (QUA-114): skipping the git hooks or writing,
// removing or overriding core.hooksPath (--no-verify, commit -n, -c core.hooksPath=,
// git config core.hooksPath …, GIT_CONFIG_*), also inside a compound command or a `sh -c "…"`.
// A blocking check is fixed, never bypassed (QUA-019); reading the setting stays allowed.
//
// Also refused (QUA-337): a `while` or `until` loop whose condition runs `pgrep`, the wait that never ends (the
// loop sees itself); the reply points to `node .githooks/wait-command.mjs`, which waits within a bound.
//
// Also refused: `cat`, `less` or `more` of the contract registry or the journal, read whole (QUA-132,
// the shell side of .claude/hooks/read-guard.mjs). Judged on the text of the command, like the rest:
// `sed -n`, `grep`, `head` stay allowed, and a reading hidden behind a variable is not seen.
//
// Also refused: writing a human attestation (QUA-379, attestation-guard.mjs).
// A push (QUA-204, push-guard.mjs): asked when it is alone, refused when anything surrounds it, for the agent to correct.

// The folder holding this hook's .claude/, never the current folder (an agent's `cd`, QUA-044).
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
// Optional: without one of these guards (a partial copy), this one keeps its other refusals.
let readGuard = null;
let attestationGuard = null;
try {
  readGuard = await import("./read-guard.mjs");
} catch {}
try {
  attestationGuard = await import("./attestation-guard.mjs");
} catch {}
let judgePush = (command) => (/p\W*u\W*s\W*h/i.test(command) ? { ask: true } : null); // without push-guard.mjs
try {
  ({ judgePush } = await import("./push-guard.mjs"));
} catch {}

// Left edge: no letter, no `$`, no `\` (a `\.env` regex is not a file).
const BEFORE = "(?<![\\w$\\\\])";
const RISKS = [
  // .env and .env.<suffix>, but not .env.example nor .env.template (versioned), nor the JavaScript spread `...env`.
  [new RegExp(`${BEFORE}(?<!(?<!\\.)\\.\\.)\\.env(?:\\.(?!example\\b|template\\b)[\\w-]+)?(?![\\w.-])`), "env"],
  // Private SSH key, full name (id_rsa_x included), not the public key.
  [/\bid_(?:rsa|ed25519|ecdsa|dsa)[\w-]*(?![\w-]|\.pub)/, "ssh"],
  [/[\w-]\.(?:pem|p12|pfx|jks)(?![\w.])/, "key"],
  [new RegExp(`${BEFORE}\\.(?:netrc|pgpass)(?![\\w.])`), "credentials"],
  [/\|\s*(?:sudo\s+)?(?:ba|z|da)?sh(?:\s|$)/, "pipe"],
];

/**
 * Whether a shell command holds a `while` or `until` loop whose condition (up to `do`) runs `pgrep`
 * (QUA-337): any command of the text, quoted strings included (`bash -c "…"`).
 */
export function waitsOnPgrep(command, depth = 0) {
  if (depth > 3) return false;
  const { commands, quoted } = split(String(command));
  const runs = (w) => /(?:^|[\s/$(`])pgrep(?:\s|$)/.test(w);
  let after = false;
  for (const words of commands) {
    // The command right after a `$(…)` or backtick cut of a loop head (`while test -n $(pgrep x)`).
    if (after && /(?:^|\/)pgrep$/.test(words[0])) return true;
    after = false;
    let i = 0;
    while (i < words.length && /^\w+=/.test(words[i])) i++;
    const head = words[i];
    // A lone `while` is a word cited in a text (`while`/`until`), not a loop head.
    if ((head !== "while" && head !== "until") || words.length - i < 2) continue;
    const stop = words.indexOf("do", i);
    if (words.slice(i + 1, stop < 0 ? undefined : stop).some(runs)) return true;
    after = true;
  }
  return quoted.some((q) => waitsOnPgrep(q, depth + 1));
}

const WHOLE_READERS = new Set(["cat", "less", "more"]);

/**
 * The guarded file (registry or journal, QUA-132) that a shell command reads whole with `cat`, `less`
 * or `more`, or null. A relative path matches by its end (the agent may have `cd`'d), an absolute
 * one must be the project's file. The words are read twice, `\` as an escape (POSIX shell) and as
 * a character: an unquoted Windows path (`C:\Users\…`) would otherwise lose its separators.
 */
export function wholeRead(command, root = ROOT) {
  if (!readGuard) return null;
  const files = readGuard.guardedFiles(root);
  const target = (arg) => {
    if (isAbsolute(arg)) return readGuard.guardedTarget(arg, root);
    const a = arg.replace(/\\/g, "/").replace(/^\.\//, "");
    return files.find((rel) => a === rel || a.endsWith(`/${rel}`)) ?? null;
  };
  const text = String(command);
  for (const words of [...split(text).commands, ...split(text, true).commands]) {
    let i = 0;
    while (i < words.length && /^\w+=/.test(words[i])) i++;
    if (!WHOLE_READERS.has((words[i] ?? "").split("/").pop())) continue;
    for (const arg of words.slice(i + 1)) {
      const found = arg.startsWith("-") ? null : target(arg);
      if (found) return found;
    }
  }
  return null;
}

const TEXTS = {
  fr: {
    env: "fichier .env (secrets) : utiliser .env.example, versionné et sans secret",
    ssh: "clé SSH privée",
    key: "fichier de clé ou de certificat",
    credentials: "fichier d'identifiants",
    pipe: "pipe vers un shell (| sh, | bash)",
    push: "envoi autre que l'envoi simple d'une branche workstream/ ou cadrage/ vers origin (QUA-204)",
    alone: (c) =>
      `garde-fou : refusé (QUA-204) — un envoi se lance seul dans sa commande, sans rien autour ni wait-command${c && ` : \`${c}\``}. Le reste va dans un autre appel (\`cd\` avant ; contrôles longs : run_in_background). Ce n'est qu'un texte qui cite un envoi : le mettre dans un fichier (git commit -F, gh --body-file) ou lancer cette seule commande, sans opérateur.`,
    reason: (r) => `garde-fou : accord demandé — ${r}`,
    refused:
      "garde-fou : refusé (QUA-114) — saut des hooks git ou écriture de core.hooksPath (--no-verify, commit -n, -c core.hooksPath=, git config core.hooksPath, GIT_CONFIG_*). Un contrôle qui bloque se corrige, il ne se contourne pas (QUA-019) ; lire le réglage reste permis.",
    waiting:
      "garde-fou : refusé (QUA-337) — boucle while/until sur pgrep : elle se voit elle-même et ne finit jamais. Lancer la commande par `node .githooks/wait-command.mjs <commande>`, en appel de fond (run_in_background), qui attend au plus 100 s et rend le verdict.",
  },
  en: {
    env: ".env file (secrets): use .env.example, versioned and secret-free",
    ssh: "private SSH key",
    key: "key or certificate file",
    credentials: "credentials file",
    pipe: "pipe into a shell (| sh, | bash)",
    push: "push other than the plain push of a workstream/ or cadrage/ branch to origin (QUA-204)",
    alone: (c) =>
      `guard: refused (QUA-204) — a push is run alone in its command, with nothing around it nor wait-command${c && `: \`${c}\``}. The rest goes into another call (\`cd\` before; long checks: run_in_background). Only a text that quotes a push: put it in a file (git commit -F, gh --body-file) or run that single command, without operator.`,
    reason: (r) => `guard: approval requested — ${r}`,
    refused:
      "guard: refused (QUA-114) — skipping the git hooks or writing core.hooksPath (--no-verify, commit -n, -c core.hooksPath=, git config core.hooksPath, GIT_CONFIG_*). A blocking check is fixed, never bypassed (QUA-019); reading the setting stays allowed.",
    waiting:
      "guard: refused (QUA-337) — while/until loop on pgrep: it sees itself and never ends. Run the command through `node .githooks/wait-command.mjs <command>`, as a background call (run_in_background), which waits at most 100 s and returns the verdict.",
  },
};

// The project's language; Claude Code runs the hook with the project folder as cwd.
function texts() {
  try {
    return TEXTS[JSON.parse(readFileSync(join(".drwil", "ia-first.json"), "utf8")).lang === "en" ? "en" : "fr"];
  } catch {
    return TEXTS.fr;
  }
}

function reason(command, T = texts()) {
  const found = RISKS.filter(([pattern]) => pattern.test(command)).map(([, key]) => T[key]);
  return found.length ? found.join(" ; ") : null;
}

const answer = (permissionDecision, permissionDecisionReason) =>
  JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision, permissionDecisionReason } });

/** JSON answer of the hook, or an empty string to let permissions decide. */
function main(input) {
  let event;
  try {
    event = JSON.parse(input);
  } catch {
    return "";
  }
  if (typeof event !== "object" || event === null || event.tool_name !== "Bash") return "";
  const T = texts();
  const command = String(event.tool_input?.command ?? "");
  if (skipsHooks(command)) return answer("deny", T.refused);
  if (waitsOnPgrep(command)) return answer("deny", T.waiting);
  const attested = attestationGuard?.shellRefusal(command, { cwd: event.cwd });
  if (attested) return answer("deny", attested);
  let whole = null;
  try {
    whole = wholeRead(command);
  } catch {}
  if (whole) return answer("deny", readGuard.refusal(whole, ROOT));
  const push = judgePush(command);
  if (push && !push.ask) return answer("deny", T.alone(push.alone));
  const found = [reason(command, T), push && T.push].filter(Boolean);
  return found.length ? answer("ask", T.reason(found.join(" ; "))) : "";
}

export { reason, main, skipsHooks };

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  let input = "";
  process.stdin.on("data", (d) => {
    input += d;
  });
  process.stdin.on("end", () => {
    const out = main(input);
    if (out) console.log(out);
  });
}
