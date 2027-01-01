// The pushes a shell command runs, for bash-guard.mjs (QUA-204): the plain push of a workstream/ or cadrage/ branch goes
// through alone in its command; surrounded by anything else, it is refused with the command to run again, which the agent
// does by itself; any other push is asked, in every permission mode. The rules of .claude/settings.json only name some
// forms: what none of them names follows the mode the person chose. A pure reading of the command: a push hidden in a
// script file, an alias already set or another program is not seen. In doubt, it is another push.
import { parse } from "./attestation-shell.mjs";

/** The only push that is not asked. */
const PLAIN = /^git push (?:-u )?origin (?:workstream|cadrage)\/[A-Za-z0-9][\w.-]*$/;
/** A push of any other form; a plain one is kept as its text. */
const OTHER = "";

const SENDS = new Set(["push", "send-pack", "http-push"]);
// Global options of git whose value is the next word.
const VALUED = new Set(["-C", "-c", "--git-dir", "--work-tree", "--namespace", "--config-env", "--super-prefix", "--attr-source"]);
// Subcommands that run another command, or keep one for later (an alias).
const CARRIERS = new Set(["submodule", "bisect", "rebase", "subtree", "lfs", "config", "for-each-repo", "filter-branch"]);
// Subcommands whose words may quote a push without running it (a message, a search, a patch).
const QUOTING = new Set(["commit", "tag", "notes", "merge", "stash", "log", "grep", "apply"]);
// Programs that only print or search their words; then those that may follow them in a pipe without running what they read.
const READERS = new Set(["grep", "egrep", "fgrep", "rg", "echo", "printf", "cat", "head", "tail", "less", "more", "gh"]);
const FILTERS = new Set([...READERS, "git", "sort", "uniq", "wc", "cut", "tr", "sed", "jq", "tee", "nl"]);
// « git » then « push » with only signs between them: `"git", ["push"`, `{git,push}`, `git${IFS}push`.
const SIDE_BY_SIDE = /\bgit(?:\.exe)?(?:\$\{?IFS\}?|[^\n;|&\w/.-])+push\b/i;

const program = (word) =>
  word
    .replace(/^.*[\\/]/, "")
    .replace(/\.exe$/i, "")
    .toLowerCase();

const flat = (items) => items.flatMap((item) => (Array.isArray(item) ? flat(item) : [item]));

/** The pushes of a git command, from its arguments; null when its other words are only quoted text. */
function gitPushes(args) {
  const command = `git ${args.join(" ")}`;
  if (PLAIN.test(command)) return [command];
  let i = 0;
  while (args[i]?.startsWith("-")) i += VALUED.has(args[i]) ? 2 : 1;
  const sub = args[i] ?? "";
  // A variable, a substitution or a pattern in its place: nobody knows, so it is a push.
  if (SENDS.has(sub) || /[$*?[{]/.test(sub)) return [OTHER];
  if (CARRIERS.has(sub) && args.slice(i + 1).some((word) => /(?:^|[\s!])push(?:\s|$)/.test(word))) return [OTHER];
  return QUOTING.has(sub) ? null : [];
}

/** The pushes of a word, or of a text given to a program, once read as a command or a script. */
function textPushes(text, depth) {
  const inner = /\s/.test(text) ? pushes(text, depth + 1) : [];
  return inner.length || !SIDE_BY_SIDE.test(text) ? inner : [OTHER];
}

function wordsPushes(words, depth) {
  const found = [];
  for (let k = 0; k < words.length; k++) {
    const word = words[k];
    const name = program(word);
    if (name === "git") {
      const sent = gitPushes(words.slice(k + 1));
      if (sent === null) return found;
      found.push(...sent);
    } else if (/^git-(?:push|send-pack|http-push)$/.test(name)) found.push(OTHER);
    else if (word.startsWith("$") && SENDS.has(words[k + 1])) found.push(OTHER);
    else found.push(...textPushes(word.replace(/^\w+=/, ""), depth));
  }
  return found;
}

/** The program of a command, its leading assignments left out. */
const head = ({ words }) => program(words.find((word) => !/^\w+=/.test(word)) ?? "");

/** Whether what command `i` prints only goes through filters. */
function onlyRead(commands, i) {
  for (let j = i + 1; commands[j]?.piped; j++) if (!FILTERS.has(head(commands[j]))) return false;
  return true;
}

function pushes(text, depth) {
  if (depth > 4) return /push/.test(text) ? [OTHER] : [];
  const commands = flat(parse(text));
  // The shell runs the substitutions of a heredoc whose mark is not quoted, whoever reads it.
  if (/<<-?\s*\w/.test(text))
    for (const { input } of [...commands]) commands.push(...flat(parse(`"${input.replaceAll('"', "")}"`).filter(Array.isArray)));
  return commands.flatMap((command, i) => {
    if (READERS.has(head(command)) && onlyRead(commands, i)) return [];
    // The text it receives comes last: a message given to `git commit -F -` is a quoted text like its words.
    return wordsPushes(command.input ? [...command.words, command.input] : command.words, depth);
  });
}

/**
 * What to do with the pushes of a command: null (none, or the plain push alone), `{ ask: true }` (a push of another form),
 * or `{ alone }`, the plain pushes to run again, each one alone.
 */
export function judgePush(command) {
  if (PLAIN.test(command.trim())) return null;
  let found;
  try {
    found = pushes(command, 0);
  } catch {
    // Nested too deep to be read.
    found = /push/.test(command) ? [OTHER] : [];
  }
  if (!found.length) return null;
  return found.includes(OTHER) ? { ask: true } : { alone: [...new Set(found)] };
}
