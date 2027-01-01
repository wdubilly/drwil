// What to do with a shell command that speaks of a push, for bash-guard.mjs (QUA-204). Refusal by default, so that safety
// never rests on a fine reading of the shell: the plain push of a workstream/ or cadrage/ branch goes through, alone; a
// push of another form, alone, is asked; a command simple enough to be read for sure, that does not push, goes through;
// everything else where git and push both appear is refused, for the agent to run the push alone. Not seen: a push that
// the text does not spell (script file, alias already set, variable, another program).
import { ansi } from "./attestation-shell.mjs";

/** The only push that goes through. */
const PLAIN = /^git push (?:-u )?origin (?:workstream|cadrage)\/[A-Za-z0-9][\w.-]*$/;
/** The same one inside a command: only to name it in the refusal. */
const PLAIN_INSIDE = /\bgit push (?:-u )?origin (?:workstream|cadrage)\/[A-Za-z0-9][\w.-]*(?=\s*(?:$|[\n;&|>)'"`]|\d>))/;

// « git » and « push » as words: `.githooks`, `pre-push`, `push-guard.mjs` or `docs/git/push.md` are not.
const GIT = /(?<![\w.])git(?:\.exe|\.cmd)?(?![\w./-])/i;
const PUSH = /(?<![\w./-])(?:push|send-pack|http-push)(?![\w./-])/i;
// The programs git runs for a push, called by their own name.
const DIRECT = /(?<![\w.-])git-(?:push|send-pack|http-push)(?![\w.-])/i;
// A variable, a substitution or a pattern in the place of the program or of the subcommand.
const UNKNOWN =
  /(?<![\w.])git(?:\.exe)?(?:[${]|(?:\s+(?:(?:-c|--git-dir|--work-tree)\s+\S+|(?!-c\s|--git-dir\s|--work-tree\s)-\S+))*\s+(?:\w*[$`{]|\w+[*?[]))|\$\S{0,100}\s+push(?![\w./-])/i;

/** Whether a text speaks of a push. Wide on purpose: a quote, an escape or a cut line hides nothing. */
function mentions(text) {
  // A backslash at the end of a line joins it to the next one, except in a comment, simple quotes or a quoted heredoc.
  return [text.replace(/\\\r?\n/g, ""), text.replace(/\\\r?\n/g, "\n"), ansi(text)].some((read) => {
    const bare = read.replace(/[\\'"]/g, "");
    return (GIT.test(bare) && PUSH.test(bare)) || DIRECT.test(bare) || UNKNOWN.test(bare);
  });
}

/**
 * The words of a command made only of plain words and ordinary quotes, or null: an operator, a redirection, a substitution, a
 * variable, an escape, a comment or a line break outside quotes is not simple.
 */
function simpleWords(text) {
  const piece = /([ \t]+)|([^\s'"\\$`;&|<>()]+)|'([^']*)'|"([^"$`\\]*)"/y;
  const words = [];
  let open = false;
  while (piece.lastIndex < text.length) {
    const [found, space, bare, simple, double] = piece.exec(text) ?? [];
    if (found === undefined || (!open && bare?.startsWith("#"))) return null;
    if (space === undefined) {
      if (!open) words.push("");
      words[words.length - 1] += bare ?? simple ?? double;
    }
    open = space === undefined;
  }
  return words;
}

// Programs that run none of their words.
const READERS = new Set(["grep", "egrep", "fgrep", "cat", "head", "tail", "wc", "ls", "echo", "printf", "diff"]);
// The same for git. Left out: those with an option that runs a command (rebase, fetch, pull, submodule, config…).
const QUIET = new Set(
  "commit log grep show diff status add rm mv stash tag notes branch checkout switch restore reset merge blame ls-files".split(" "),
);
const SENDS = new Set(["push", "send-pack", "http-push"]);
const VALUED = new Set(["-C", "-c", "--git-dir", "--work-tree", "--namespace", "--config-env", "--super-prefix", "--attr-source"]);

/** "push", "quiet" (runs nothing of its words) or null (not known). */
function kind([program, ...args]) {
  if (READERS.has(program)) return "quiet";
  // `rg --pre` runs a program on each file.
  if (program === "rg") return args.some((word) => /^--(?:pre|hostname)/.test(word)) ? null : "quiet";
  if (program === "gh") return ["pr", "issue", "run", "release"].includes(args[0]) ? "quiet" : null;
  if (!/^(?:.*\/)?git(?:\.exe)?$/.test(program)) return null;
  let i = 0;
  while (args[i]?.startsWith("-")) i += VALUED.has(args[i]) ? 2 : 1;
  if (SENDS.has(args[i])) return "push";
  // `-c` can set a program git runs; `git grep -O` opens its results in one.
  if (args.slice(0, i).some((word) => /^-(?:c|-config-env|-exec-path)/.test(word))) return null;
  if (args[i] === "grep" && args.some((word) => /^-(?:-o|[^-]*O)/.test(word))) return null;
  return QUIET.has(args[i]) ? "quiet" : null;
}

/**
 * What to do with a command: null (nothing to say), `{ ask: true }` (a push of another form, alone), or `{ alone }` (refused:
 * the push is to be run alone; the plain push it holds, if any, else "").
 */
export function judgePush(command) {
  try {
    const text = command.trim();
    if (PLAIN.test(text) || !mentions(text)) return null;
    const words = simpleWords(text);
    const said = words && kind(words);
    if (said === "quiet") return null;
    // Written with quotes or spaces of its own, the plain push is given back as it must be run.
    if (said === "push" && !PLAIN.test(words.join(" "))) return { ask: true };
    return { alone: PLAIN_INSIDE.exec(text)?.[0] ?? (words && PLAIN.test(words.join(" ")) ? words.join(" ") : "") };
  } catch {
    return { alone: "" };
  }
}
