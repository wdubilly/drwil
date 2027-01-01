// The two forms of the hooks of a folder: one file per module, or one common file, `drwil.mjs`, where each module is a section, with a
// launcher per command. Everything that looks for a module asks here, so that a file added to the folder never changes the answer:
// - the launchers tell the form, not `drwil.mjs` alone: one added next to separate files is ignored, they are what runs;
// - assembled, a module is its section: a file added under its name replaces nothing. A command is its own file, as in the other
//   form: the kit's launcher, or the project's version, whose change or removal the replay reports (QUA-113).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/** The common file, and the modules it assembles. */
export const COMMON = "drwil.mjs";
// Commands of every version: one that is a launcher is enough, a project may have its own version of another.
const WITNESSES = ["run-checks.mjs", "state.mjs", "glossary.mjs"];
const LAUNCHER = /\bfrom\s+["']\.\/drwil\.mjs["']/;
const TITLE = /^\/\/ ════════ (\S+) ════════\r?$/m;
const COMMANDS = /^const \$commands = (\[.*\]);\r?$/m;

/** Reader of the folder `dir`: name → text, null when there is no such file. */
export const onDisk = (dir) => (name) => (existsSync(join(dir, name)) ? readFileSync(join(dir, name), "utf8") : null);

/** Sections of the text of a common file: name → text, title excluded. */
export function sections(text) {
  const parts = text.split(TITLE);
  const found = new Map();
  for (let i = 1; i < parts.length; i += 2) if (parts[i].endsWith(".mjs")) found.set(parts[i], parts[i + 1]);
  return found;
}

/** Text of the common file when the folder read by `read` is assembled, else null. */
export function commonText(read) {
  const text = read(COMMON);
  return text !== null && WITNESSES.some((f) => LAUNCHER.test(read(f) ?? "")) ? text : null;
}

/** Where the module `name` is: `{ section }` (its text), `{ file }` (its text), or null when it is not there. */
export function find(read, name) {
  const common = commonText(read);
  if (common !== null && !JSON.parse(COMMANDS.exec(common)?.[1] ?? "[]").includes(name)) {
    const section = sections(common).get(name);
    if (section !== undefined) return { section };
  }
  const file = read(name);
  return file === null ? null : { file };
}

/** Arguments of `node` that run the module `name` of the folder `dir`; null when it is not there. */
export function launch(dir, name) {
  const found = find(onDisk(dir), name);
  if (!found) return null;
  return found.file === undefined ? [join(dir, COMMON), name.replace(/\.mjs$/, "")] : [join(dir, name)];
}

/** The exports of the module `name` of the folder `dir`; fails as an import does when it is not there. */
export async function loadModule(dir, name) {
  const from = (file) => import(pathToFileURL(join(dir, file)).href);
  return find(onDisk(dir), name)?.section === undefined ? from(name) : (await from(COMMON)).load(name);
}
