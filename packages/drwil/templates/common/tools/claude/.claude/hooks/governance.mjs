// Loads a module of the governance (`.githooks/`) for the agent's hooks, whichever form the project's hooks take: one file per module, or
// one common file, `drwil.mjs`, whose sections they are. Assembled, the common file finds the module itself, by the rule every reader
// follows (`assembled.mjs`, QUA-404); only its first question is asked here, as it cannot be loaded before the answer: is a command a
// launcher? `drwil.mjs` alone proves nothing: added next to separate files, it must not replace them.
// A module that does not load fails here; the guard that asked refuses or asks the human, it is never silent.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const WITNESSES = ["run-checks.mjs", "state.mjs", "glossary.mjs"];
const LAUNCHER = /\bfrom\s+["']\.\/drwil\.mjs["']/;

/** The exports of the governance module `name` (`state.mjs`…) of the project `root`. */
export async function governance(root, name) {
  const dir = join(root, ".githooks");
  const from = (file) => import(pathToFileURL(join(dir, file)).href);
  const launcher = (file) => existsSync(join(dir, file)) && LAUNCHER.test(readFileSync(join(dir, file), "utf8"));
  if (!existsSync(join(dir, "drwil.mjs")) || !WITNESSES.some(launcher)) return from(name);
  return (await (await from("drwil.mjs")).load("assembled.mjs")).loadModule(dir, name);
}
