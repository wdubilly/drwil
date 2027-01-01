// Reading of a shell text for bash-guard.mjs: split into commands, then detection of a skip of the
// git hooks (QUA-114). Pure functions, no file read.

// git options that take the next word as their value (before the subcommand, then for commit).
const GIT_VALUED = new Set(["-C", "-c", "--git-dir", "--work-tree", "--namespace", "--config-env", "--super-prefix"]);
const COMMIT_VALUED = new Set(["-m", "-F", "-c", "-C", "-t", "--message", "--file", "--author", "--date", "--fixup", "--squash"]);
const CONFIG_WRITE =
  /^(?:--unset|--unset-all|--add|--replace-all|--remove-section|--rename-section|--edit|-e|set|unset|edit|remove-section|rename-section)$/;
const CONFIG_READ = new Set(["--get", "--get-all", "--get-regexp", "--get-urlmatch", "--list", "-l", "get", "list"]);
const CONFIG_VALUED = new Set(["--file", "-f", "--blob", "--type", "--default", "--comment"]);
const HOOKS_KEY = /^core\.hookspath$/i;
const HOOKS_OVERRIDE = /^(?:--config-env=)?core\.hookspath=/i;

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
 * What the `$` at `i`, outside quotes, opens: `{ value, next }` (`next`: the index after it), or null when it is an
 * ordinary character. `$$` is the process number: its second `$` opens nothing. In `$'…'`, a `\'` closes nothing.
 */
export function dollar(text, i) {
  const next = text[i + 1];
  if (next === "$") return { value: "$$", next: i + 2 };
  // `$"…"` is the same string as `"…"`.
  if (next === '"') return { value: "", next: i + 1 };
  if (next !== "'") return null;
  let close = i + 2;
  while (close < text.length && text[close] !== "'") close += text[close] === "\\" ? 2 : 1;
  const value = ansi(text.slice(i + 2, close));
  return { value, string: value, next: close + 1 };
}

const HEREDOC = /<<(-?)[ \t]*((?:'[^'\n]*'|"[^"\n]*"|\\.|[^\s;&|<>()'"\\])+)/y;

/**
 * Commands of a shell text, each one a list of words (quotes removed), and the quoted strings, comments and heredoc
 * bodies, analysed again as commands (`sh -c "…"`): whoever reads them, nothing of the text is left out. A linear scan.
 * `literal`: a `\` stays in the word, quoted or not (a Windows path, `C:\Users\…`).
 * Read twice: precisely, then as if `$'`, comments and heredocs did not exist. No reading of a shell is sure: what one of
 * them loses, the other may see, and the guards refuse on either.
 */
export function split(text, literal = false) {
  const precise = read(text, literal, true, 0);
  const coarse = read(text, literal, false, 0);
  if (JSON.stringify(precise) === JSON.stringify(coarse)) return precise;
  return { commands: [...precise.commands, ...coarse.commands], quoted: [...new Set([...precise.quoted, ...coarse.quoted])] };
}

function read(text, literal, precise, depth) {
  const commands = [[]];
  const quoted = [];
  const marks = [];
  // The bodies of the heredocs of the line that just ended; `at`: where they start. Returns where they end.
  const bodies = (at) => {
    for (const mark of marks.splice(0)) {
      const start = at;
      let stop = at;
      while (at < text.length) {
        const eol = text.indexOf("\n", at) < 0 ? text.length : text.indexOf("\n", at);
        const last = text.slice(at, eol).trim() === mark;
        at = eol + 1;
        if (last) break;
        stop = eol;
      }
      const body = text.slice(start, stop);
      quoted.push(body);
      if (depth < 3) for (const command of read(body, literal, true, depth + 1).commands) commands.push(command);
    }
    return at;
  };
  let word = null;
  let quote = null;
  let inner = "";
  const end = () => {
    if (word !== null) commands[commands.length - 1].push(word);
    word = null;
  };
  // What only the precise reading knows, outside quotes, at `i`: the index after it, or -1.
  const known = (i) => {
    const ch = text[i];
    const opened = ch === "$" ? dollar(text, i) : null;
    if (opened) {
      word = (word ?? "") + opened.value;
      if (opened.string !== undefined) quoted.push(opened.string);
      return opened.next;
    }
    // A `\` at the end of a line joins it to the next one.
    if (ch === "\\" && !literal && text[i + 1] === "\n") return i + 2;
    if (ch === "#" && word === null) {
      const eol = text.indexOf("\n", i) < 0 ? text.length : text.indexOf("\n", i);
      quoted.push(text.slice(i + 1, eol));
      return eol;
    }
    // A redirection glued to a word ends it (`-n>log`), its descriptor apart (`2>`).
    if ("<>".includes(ch) && !/^\d*[<>]*$/.test(word ?? "")) end();
    if (ch !== "<" || text[i + 1] !== "<" || text[i + 2] === "<" || text[i - 1] === "<") return -1;
    HEREDOC.lastIndex = i;
    const [found, dash, raw] = HEREDOC.exec(text) ?? ["<<", "", ""];
    const mark = raw.replace(/\\(.)|['"]/g, "$1");
    if (raw) marks.push(mark);
    word = `${word ?? ""}<<${dash}${mark}`;
    return i + found.length;
  };
  for (let i = 0; i < text.length; i++) {
    const after = precise && quote === null ? known(i) : -1;
    if (after >= 0) {
      i = after - 1;
      continue;
    }
    const ch = text[i];
    if (quote !== null) {
      if (ch === quote) {
        quote = null;
        quoted.push(inner);
        continue;
      }
      const escaped = ch === "\\" && !literal && quote === '"' && i + 1 < text.length;
      const next = escaped ? text[++i] : ch;
      const add = precise && escaped && next === "\n" ? "" : next;
      word += add;
      inner += add;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      inner = "";
      word = word ?? "";
    } else if (ch === "\\" && !literal && i + 1 < text.length) word = (word ?? "") + text[++i];
    else if (" \t\r".includes(ch)) end();
    else if (";&|\n()`".includes(ch)) {
      end();
      if (ch === "\n") i = bodies(i + 1) - 1;
      commands.push([]);
    } else word = (word ?? "") + ch;
  }
  // Never closed: what it swallowed is analysed like any other string.
  if (quote !== null) quoted.push(inner);
  end();
  return { commands: commands.filter((c) => c.length), quoted };
}

/** A `git commit` short-flag cluster that holds -n (--no-verify), before any flag taking a value. */
function clusterSkips(arg) {
  if (!/^-[a-zA-Z]+$/.test(arg)) return false;
  for (const letter of arg.slice(1)) {
    if (letter === "n") return true;
    if ("mFcCt".includes(letter)) return false;
  }
  return false;
}

/** Whether one command (its words) skips the git hooks or writes core.hooksPath. */
function commandSkips(words) {
  const at = words.findIndex((w) => /(^|\/)git$/.test(w));
  if (at < 0) return false;
  let i = at + 1;
  for (; i < words.length && words[i].startsWith("-"); i++) {
    if (HOOKS_OVERRIDE.test(words[i]) || HOOKS_OVERRIDE.test(words[i].replace(/^-c/, ""))) return true;
    if (GIT_VALUED.has(words[i]) && HOOKS_OVERRIDE.test(words[i + 1] ?? "")) return true;
    if (GIT_VALUED.has(words[i])) i++;
  }
  const sub = words[i];
  const args = words.slice(i + 1);
  if (args.some((a) => /^--no-veri(?:fy?)?$/.test(a))) return true;
  if (sub === "commit") {
    for (let k = 0; k < args.length && args[k] !== "--"; k++) {
      if (clusterSkips(args[k])) return true;
      if (COMMIT_VALUED.has(args[k])) k++;
    }
  }
  if (sub !== "config") return false;
  if (args.some((a) => CONFIG_WRITE.test(a)) && args.some((a) => HOOKS_KEY.test(a) || a === "core")) return true;
  if (args.some((a) => CONFIG_READ.has(a))) return false;
  const positional = args.filter((a, k) => !a.startsWith("-") && !CONFIG_VALUED.has(args[k - 1]));
  const key = positional.findIndex((a) => HOOKS_KEY.test(a));
  return key >= 0 && positional.length > key + 1;
}

/**
 * Whether a shell command skips the git hooks or writes, removes or overrides core.hooksPath
 * (QUA-114): any command of the text, quoted strings included (`sh -c "…"`, `eval '…'`).
 */
export function skipsHooks(command, depth = 0) {
  if (depth > 3) return false;
  const text = String(command);
  const mentionsHooks = /hookspath/i.test(text);
  // GIT_CONFIG_COUNT/KEY_<n>/VALUE_<n>/PARAMETERS… set a configuration for one command.
  if (mentionsHooks && /\bGIT_CONFIG_\w*=/.test(text)) return true;
  if (mentionsHooks && /\.git[\\/]config\b/.test(text) && /\bsed\s+-i|\btee\b|>/.test(text)) return true;
  const { commands, quoted } = split(text);
  return commands.some(commandSkips) || quoted.some((q) => skipsHooks(q, depth + 1));
}
