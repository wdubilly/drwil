// Reading of a shell text for attestation-guard.mjs: its commands, with their redirections, heredocs and subshells, which
// shell-split.mjs flattens. A pure function; it decides no refusal.
import { dollar } from "./shell-split.mjs";

/** What a command substitution leaves in the word that holds it: a variable the guard knows, or a value nobody knows. */
const KNOWN = { "git rev-parse --show-toplevel": "$DRWIL_ROOT", pwd: "$PWD" };
const UNKNOWN = "$()";

/**
 * The commands of `text`, in order: `{ words, out, input, piped }` (`out`: the files it writes by redirection, `input`: the
 * text it receives by heredoc or `<<<`), a nested list being a subshell or a substitution, placed before the command it feeds.
 * A text with `$'` or `$"` is read twice: first as if they did not exist, in a nested list (its `cd` and its variables stay
 * there), then precisely. What one reading loses, the other may see, and the guard refuses on either.
 */
export function parse(text) {
  const items = read(text, true);
  return /\$['"]/.test(text) ? [read(text, false), ...items] : items;
}

function read(text, precise) {
  let i = 0;
  const heredocs = [];

  // The bodies announced on the line that just ended: a text the command receives, never commands of this shell.
  const bodies = () => {
    for (const { command, mark } of heredocs.splice(0)) {
      const lines = [];
      while (i < text.length) {
        const end = text.indexOf("\n", i) < 0 ? text.length : text.indexOf("\n", i);
        const line = text.slice(i, end);
        i = end + 1;
        if (line.trim() === mark) break;
        lines.push(line);
      }
      command.input = lines.join("\n");
    }
  };

  const list = (closer) => {
    const items = [];
    let command;
    let word = null;
    let into = "words";
    const open = (piped) => {
      command = { words: [], out: [], input: "", piped };
    };
    const add = (part) => {
      word = (word ?? "") + part;
    };
    const endWord = () => {
      if (word === null) return;
      if (into === "mark") heredocs.push({ command, mark: word });
      else if (into === "input") command.input = word;
      // `>&2`, `2>&-`: a descriptor, not a file.
      else if (into === "words" || (into === "out" && !/^(?:\d+|-)$/.test(word))) command[into].push(word);
      word = null;
      into = "words";
    };
    const endCommand = (piped = false) => {
      endWord();
      if (command.words.length || command.out.length) items.push(command);
      open(piped);
    };
    const substitution = (end) => {
      const inner = list(end);
      items.push(inner);
      add((inner.length === 1 && KNOWN[inner[0].words?.join(" ")]) || UNKNOWN);
    };
    const redirection = (ch) => {
      // The digits glued before it are the descriptor, not a word.
      if (word !== null && /^\d+$/.test(word)) word = null;
      endWord();
      into = ch === ">" ? "out" : "in";
      if (ch === "<" && text[i] === "<") {
        i++;
        into = text[i] === "<" ? "input" : "mark";
        if ("<-".includes(text[i] ?? " ")) i++;
      } else if (text[i] === ">") into = "out";
      while (into === "out" && ">|&".includes(text[i] ?? " ")) i++;
    };
    const quoted = () => {
      add("");
      while (i < text.length && text[i] !== '"') {
        const ch = text[i++];
        if (ch === "\\" && '"\\$`'.includes(text[i] ?? " ")) add(text[i++]);
        else if (ch === "`") substitution("`");
        else if (ch === "$" && text[i] === "(") {
          i++;
          substitution(")");
        } else add(ch);
      }
      i++;
    };

    open(false);
    while (i < text.length) {
      const ch = text[i++];
      if (ch === closer) break;
      if (ch === "'") {
        const end = text.indexOf("'", i) < 0 ? text.length : text.indexOf("'", i);
        add(text.slice(i, end));
        i = end + 1;
      } else if (precise && ch === "$" && dollar(text, i - 1)) {
        const { value, next } = dollar(text, i - 1);
        add(value);
        i = next;
      } else if (ch === '"') quoted();
      else if (ch === "\\") {
        if (text[i] !== "\n") add(text[i] ?? "");
        i++;
      } else if (ch === "`") substitution("`");
      else if (ch === "$" && text[i] === "(") {
        i++;
        substitution(")");
      } else if (ch === "#" && word === null) while (i < text.length && text[i] !== "\n") i++;
      else if (ch === "(") {
        endCommand();
        items.push(list(")"));
      } else if (ch === ">" || ch === "<") redirection(ch);
      else if (ch === "&" && text[i] === ">") endWord();
      else if (ch === "|") {
        const either = text[i] === "|";
        if (either || text[i] === "&") i++;
        endCommand(!either);
      } else if (";&)\n".includes(ch)) {
        endCommand();
        if (ch === "\n") bodies();
      } else if (" \t\r".includes(ch)) endWord();
      else add(ch);
    }
    endCommand();
    return items;
  };
  return list(null);
}
