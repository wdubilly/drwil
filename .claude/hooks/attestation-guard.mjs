#!/usr/bin/env node
// Refuses the agent's writing of a human attestation (QUA-379), in the versioned folder of the attestations: the edit tools
// (called by scope-reminder.mjs) and a shell command that names the folder (called by bash-guard.mjs for Claude Code and Copilot
// CLI, run as a hook of its own by Codex and Gemini CLI). An attestation is written by `drwil attest` in the human's terminal or by
// the hook that reads their answer to the poll: neither goes through the agent's tools. Reading, indexing, committing stay allowed.
// It stops the mistake and the shortcut, not a deliberate bypass: a script that builds the path, or that the agent runs, is not seen.
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "./attestation-shell.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const FOLDER = [".drwil", "evidence", "attestations"];

const TEXTS = {
  fr: 'garde-fou : refusé (QUA-379) — écriture dans .drwil/evidence/attestations/ : seul l\'humain atteste. Préparer le sondage (`npx drwil attest-poll <ID> --tried "<essai>"`) et le poser tel quel, ou lui demander de lancer `npx drwil attest <ID>` dans son terminal. Lire, indexer et commiter ces fichiers reste permis.',
  en: 'guard: refused (QUA-379) — writing in .drwil/evidence/attestations/: only the human attests. Prepare the poll (`npx drwil attest-poll <ID> --tried "<trial>"`) and ask it unchanged, or ask them to run `npx drwil attest <ID>` in their terminal. Reading, indexing and committing these files stay allowed.',
};
function refusal(root) {
  let lang = "fr";
  try {
    lang = JSON.parse(readFileSync(join(root, ".drwil", "ia-first.json"), "utf8")).lang;
  } catch {}
  return TEXTS[lang === "en" ? "en" : "fr"];
}

// Words before the command that runs: shell keywords, then launchers, whose options and numbers are skipped too.
const KEYWORDS = new Set(["{", "!", "if", "then", "elif", "else", "while", "until", "do", "export", "local", "declare", "readonly"]);
const LAUNCHERS = new Set(["sudo", "env", "command", "nohup", "time", "exec", "timeout", "xargs", "npx"]);
const SHELLS = new Set(["sh", "bash", "zsh", "dash", "ksh"]);
const CODE = /^(?:node|deno|bun|tsx|python[\d.]*|perl|ruby|php)$/;
const CODE_WRITES = /write|append|unlink|remove|copy|rename|move|mkdir|truncate|touch|symlink|\brm|open\([^)\n]*,\s*["'][wax]/i;
// A copy writes its last operand only; the others change any file they are given, some of them only with an option.
const COPIES = new Set(["cp", "install", "ln", "rsync", "scp"]);
const WRITERS = new Set(["rm", "rmdir", "unlink", "shred", "mv", "touch", "mkdir", "tee", "truncate", "patch", "ed", "ex", "vi", "vim"]);
// These create, and change nothing in a folder they are given; the ones below write where an option says.
const CREATES = new Set(["mkdir", "touch"]);
const OUTPUT = { curl: /^(?:-o|--output)$/, wget: /^(?:-[OP]|--output-document|--directory-prefix)$/, unzip: /^-d$/ };
const IN_PLACE = { sed: /^(?:-[a-zA-Z]*i|--in-place)/, perl: /^-[0pnle]*i/, prettier: /^(?:-w|--write)$/, biome: /^--(?:write|fix)$/ };
const UNSEEN = "$()"; // a value nobody knows, as attestation-shell.mjs writes it
const GIT_WRITES = new Set(["rm", "mv", "clean", "checkout", "restore", "stash"]);

/** The real path, its missing end kept: a project opened through a symbolic link (macOS: /var) stays the same project. */
function real(path) {
  return existsSync(path) ? realpathSync(path) : join(real(dirname(path)), basename(path));
}

/** Whether a segment of a path, `*` and `?` read as the shell does, is the folder's name. */
function matches(segment, name) {
  if (name.startsWith(".") && !segment.startsWith(".")) return false;
  const pattern = segment
    .replace(/[\\^$.+()[\]{}|]/g, "\\$&")
    .replace(/\*+/g, ".*")
    .replaceAll("?", ".");
  return new RegExp(`^${pattern}$`, "i").test(name);
}

/** Whether `rel`, relative to the project, is the folder or a file in it; `parents`: or a folder that holds it. */
export function isAttestation(rel, parents = false) {
  const segments = rel.split(/[\\/]/);
  if (segments.length < FOLDER.length && !parents) return false;
  return FOLDER.every((name, n) => (n < segments.length ? matches(segments[n], name) : true));
}

/** The guard's reading of one shell text; `place`: the current folder (null: unknown) and the variables, both followed. */
function writes(items, place, root) {
  const here = { cwd: place.cwd, vars: { ...place.vars } };
  const expand = (w) => w.replace(/\$(?:\{(\w+)\}|(\w+))/g, (all, a, b) => here.vars[a ?? b] ?? all).slice(0, 4096);
  // Null when the start is unknown (`$(mktemp -d)/…`, a relative path after it): not judged, most often a trial project elsewhere.
  const locate = (path, cwd = here.cwd) => (path.includes("$") || (cwd === null && !isAbsolute(path)) ? null : resolve(cwd ?? "", path));
  const inside = (word, parents = false, cwd = here.cwd) => {
    const path = locate(word, cwd);
    return path !== null && isAttestation(relative(root, real(path)), parents);
  };
  const enter = (folder) => {
    here.cwd = locate(folder);
    here.vars.PWD = here.cwd ?? undefined;
  };
  const code = (text) => {
    const parts = text.replace(/std(?:out|err)\.write/g, "").split(/["']/);
    const named = (p, n) => inside(p) || (p === FOLDER[0] && inside([p, parts[n + 2], parts[n + 4]].join("/")));
    return CODE_WRITES.test(text.replace(/std(?:out|err)\.write/g, "")) && parts.some((p, n) => !/\s/.test(p) && named(p, n));
  };
  const git = (args) => {
    let k = 0;
    let cwd = here.cwd;
    for (; args[k]?.startsWith("-"); k++) {
      if (args[k] === "-C") cwd = locate(args[k + 1] ?? "", cwd);
      if (/^-[cC]$/.test(args[k])) k++;
    }
    const rest = args.slice(k + 1);
    const indexOnly =
      args[k] === "restore" && rest.some((a) => /^(?:-S|--staged)$/.test(a)) && !rest.some((a) => /^(?:-W|--worktree)$/.test(a));
    return GIT_WRITES.has(args[k]) && !indexOnly && rest.some((a) => inside(a, false, cwd));
  };
  // `fed`: the command also receives, by xargs or `find -exec`, the names of files of the folder.
  const changes = (name, args, fed) => {
    if (name === "git") return git(args);
    if (name === "find") {
      const at = args.findIndex((a) => /^-(?:exec|ok)(?:dir)?$/.test(a));
      const acts = args.includes("-delete") || (at >= 0 && changes(args[at + 1], args.slice(at + 2), true));
      return acts && args.some((a) => inside(a, true));
    }
    if (COPIES.has(name)) {
      const to = args.findIndex((a) => /^(?:-t|--target-directory(?:=.*)?)$/.test(a));
      const target = to < 0 ? args.at(-1) : args[to].includes("=") ? args[to].split("=")[1] : args[to + 1];
      return inside(target ?? "");
    }
    if (name === "dd") return args.some((a) => a.startsWith("of=") && inside(a.slice(3)));
    if (OUTPUT[name]) return args.some((a, n) => OUTPUT[name].test(args[n - 1]) && inside(a));
    if (!WRITERS.has(name) && !args.some((a) => IN_PLACE[name]?.test(a))) return false;
    return fed || args.some((a) => inside(a, !CREATES.has(name)));
  };
  const run = ({ words, input }, fed) => {
    let k = 0;
    for (; k < words.length; k++) {
      const set = /^(\w+)=(.*)$/s.exec(words[k]);
      if (set) here.vars[set[1]] = set[2];
      else if (!KEYWORDS.has(words[k]) && !LAUNCHERS.has(words[k]) && !(k && /^(?:-.*|\d+[smhd]?|\{\})$/.test(words[k]))) break;
    }
    const name = basename(words[k] ?? "");
    const args = words.slice(k + 1);
    if (name === "cd" || name === "pushd") enter(args.find((a) => !a.startsWith("-")) ?? UNSEEN);
    else if (name === "for") here.vars[args[0]] = args.slice(2).find((a) => inside(a)) ?? UNSEEN;
    else if (name === "eval") return writes(parse(args.join(" ")), here, root);
    else if (SHELLS.has(name)) {
      const at = args.findIndex((a) => /^-\w*c$/.test(a));
      return writes(parse(at < 0 ? input : (args[at + 1] ?? "")), here, root);
    } else if (/wait-command\.mjs$/.test(args[0] ?? "")) {
      const rest = args.slice(1).filter((a, n, all) => !/^--(?:wait|status)$/.test(a) && all[n - 1] !== "--wait");
      return writes(rest.length === 1 ? parse(rest[0]) : [{ words: rest, out: [], input: "" }], here, root);
    } else if (CODE.test(name) && code([...args, input].join("\n"))) return true;
    return changes(name, args, fed && words.slice(0, k).includes("xargs"));
  };
  let fed = false;
  return items.some((item) => {
    if (Array.isArray(item)) return writes(item, here, root);
    const words = item.words.map(expand);
    const names = words.some((w) => inside(w));
    fed = (item.piped && fed) || names;
    return item.out.map(expand).some((f) => inside(f)) || run({ ...item, words }, fed);
  });
}

/** Why the shell `command` is refused, or null; `cwd`: the folder the tool runs it in. Never an error: the tool goes on. */
export function shellRefusal(command, { root = ROOT, cwd = root } = {}) {
  try {
    const base = real(root);
    const at = real(cwd);
    const vars = { PWD: at, DRWIL_ROOT: base, CLAUDE_PROJECT_DIR: base, GEMINI_PROJECT_DIR: base };
    return writes(parse(command), { cwd: at, vars }, base) ? refusal(root) : null;
  } catch {
    return null;
  }
}

/** Why writing `rel` with an edit tool is refused, or null. */
export const editRefusal = (rel, root = ROOT) => (isAttestation(rel) ? refusal(root) : null);

/** The hook's answer for a refusal: Gemini CLI reads a top-level decision, the others a permission decision. */
export const denial = (event, reason) =>
  JSON.stringify(
    event.hook_event_name === "BeforeTool"
      ? { decision: "deny", reason }
      : { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } },
  );

/** The hook of its own (Codex, Gemini CLI): the JSON answer, or an empty string. */
export function main(input) {
  let event;
  try {
    event = JSON.parse(input);
  } catch {
    return "";
  }
  if (!["Bash", "run_shell_command"].includes(event?.tool_name)) return "";
  const reason = shellRefusal(String(event.tool_input?.command ?? ""), { cwd: event.cwd });
  return reason ? denial(event, reason) : "";
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const out = main(readFileSync(0, "utf8"));
  if (out) console.log(out);
}
