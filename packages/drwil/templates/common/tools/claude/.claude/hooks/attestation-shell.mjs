// Reading of a shell text for attestation-guard.mjs: its commands, with their redirections, heredocs and subshells, which
// shell-split.mjs flattens. A pure function; it decides no refusal.

/** What a command substitution leaves in the word that holds it: a variable the guard knows, or a value nobody knows. */
const KNOWN = { "git rev-parse --show-toplevel": "$DRWIL_ROOT", pwd: "$PWD" };
const UNKNOWN = "$()";

const CODES = { a: "\x07", b: "\b", e: "\x1b", E: "\x1b", f: "\f", n: "\n", r: "\r", t: "\t", v: "\v" };
const ESCAPE = /\\(?:x([\dA-Fa-f]{1,2})|u([\dA-Fa-f]{1,4})|U([\dA-Fa-f]{1,8})|([0-7]{1,3})|([abeEfnrtv\\'"?]))/g;

/** The text of a `$'…'` string once its escapes are read (`\n`, `\'`, `\x41`…). */
export const ansi = (text) =>
  text.replace(ESCAPE, (_, x, u, U, octal, letter) => {
    if (letter) return CODES[letter] ?? letter;
    const code = octal ? Number.parseInt(octal, 8) : Number.parseInt(x ?? u ?? U, 16);
    return code > 0x10ffff ? "" : String.fromCodePoint(code);
  });

/**
 * The commands of `text`, in order: `{ words, out, input, piped }` (`out`: the files it writes by redirection, `input`: the
 * text it receives by heredoc or `<<<`), a nested list being a subshell or a substitution, placed before the command it feeds.
 */
export function parse(text) {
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
      } else if (ch === "$" && text[i] === "'") {
        // `$'…'`: a `\'` does not close it.
        let end = i + 1;
        while (end < text.length && text[end] !== "'") end += text[end] === "\\" ? 2 : 1;
        add(ansi(text.slice(i + 1, end)));
        i = end + 1;
      } else if (ch === '"') quoted();
      // `$"…"` is the same string as `"…"`.
      else if (ch === "$" && text[i] === '"') continue;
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
