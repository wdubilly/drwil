// What a project receives in `.githooks/`: the assembled hooks (QUA-398), written in `dist/hooks/` by the package's `build`, never the
// sources they come from. A module of the kit has no file of its own there, unless the project calls it by its name: it then gets a
// launcher under that name (QUA-402). Shared by `init`, its preview and `doctor`, so that all three give the same answer.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { fill, type MessageLang } from "./i18n.js";

const HOOKS = ".githooks/";
const ASSEMBLED = fileURLToPath(new URL("./hooks/", import.meta.url));
const SOURCES = fileURLToPath(new URL("../templates/common/base/.githooks/", import.meta.url));

const TEXTS = {
  missing:
    "drwil package incomplete: no assembled hooks in {0}. In the drwil repository, write them with `npm run build --workspace packages/drwil`; elsewhere, install the package again.",
  fr: {
    unused:
      "⚠ Modifiés par le projet, ces fichiers du kit ne servent plus : leur code est maintenant dans `.githooks/drwil.mjs`, et rien ne les appelle. Ils sont laissés tels quels et restent au projet, qui peut y reprendre ses changements, puis les supprimer.\n{0}",
    own: "⚠ Ces fichiers du projet portent le nom d'un fichier du kit : ils sont laissés tels quels. Qui les lance ou les importe a la version du projet ; le kit lit la sienne dans `.githooks/drwil.mjs`. Pour avoir celle du kit sous ce nom, renommer ou supprimer le fichier, puis relancer `npx drwil init`.\n{0}",
  },
  en: {
    unused:
      "⚠ Modified by the project, these kit files are no longer used: their code is now in `.githooks/drwil.mjs`, and nothing calls them. They are left as they are and stay the project's, which may take its changes back from them, then delete them.\n{0}",
    own: "⚠ These files of the project bear the name of a kit file: they are left as they are. Whatever runs or imports them gets the project's version; the kit reads its own in `.githooks/drwil.mjs`. For the kit's one under that name, rename or delete the file, then run `npx drwil init` again.\n{0}",
  },
};

/** The kit's hooks, name → text: `delivered` to every project, `named`, the launcher of each other module. */
export interface KitHooks {
  delivered: Map<string, string>;
  named: Map<string, string>;
}

/** Reads the assembled hooks of `dir`; refuses a package built without them. */
export function readKitHooks(dir = ASSEMBLED): KitHooks {
  const read = (sub: string) => {
    const folder = join(dir, sub);
    if (!existsSync(join(dir, "delivered", "drwil.mjs")) || !existsSync(folder)) throw new Error(fill(TEXTS.missing, dir));
    return new Map(
      readdirSync(folder)
        .sort()
        .map((f) => [f, readFileSync(join(folder, f), "utf8")]),
    );
  };
  return { delivered: read("delivered"), named: read("named") };
}
let kitHooks: KitHooks | undefined;
/** Those of this package, read once. */
export function packageHooks(): KitHooks {
  kitHooks ??= readKitHooks();
  return kitHooks;
}

/** `.githooks/` as `init` writes it: path → text, the common file and the commands, then a launcher per module called by its name. */
export function hookFiles(launchers: string[]): [string, string][] {
  const { delivered, named } = packageHooks();
  return [...delivered, ...[...named].filter(([n]) => launchers.includes(n))].map(([n, text]) => [HOOKS + n, text]);
}

const lines = (text: string) => text.replaceAll("\r\n", "\n");

/** Every text this version of the kit gives to the hook `name`: its launcher, its file delivered as it is, its source. */
export function kitTexts(name: string): string[] {
  const { delivered, named } = packageHooks();
  const source = join(SOURCES, name);
  const texts = [delivered.get(name), named.get(name), existsSync(source) ? readFileSync(source, "utf8") : undefined];
  return texts.filter((t) => t !== undefined).map(lines);
}

const textOf = (root: string, rel: string): string | null =>
  existsSync(join(root, rel)) && statSync(join(root, rel)).isFile() ? readFileSync(join(root, rel), "utf8") : null;

/** Whether the project has, under the name of this hook, a text this version of the kit never gave it. */
function ownText(root: string, name: string): boolean {
  const text = textOf(root, `${HOOKS}${name}`);
  return text !== null && !kitTexts(name).includes(lines(text));
}

/**
 * Files of the project named like a module of the kit: present, in no record of an installation, and no text of the kit. Neither a command
 * nor the launcher of a module ever replaces them.
 */
export function ownNamed(root: string, previous: Record<string, string>): string[] {
  const { delivered, named } = packageHooks();
  return [...delivered.keys(), ...named.keys()]
    .filter((n) => n.endsWith(".mjs") && !(HOOKS + n in previous) && ownText(root, n))
    .map((n) => HOOKS + n);
}

const SKIPPED = new Set(["node_modules", ".git", "dist", "build", "target", "vendor", ".venv", "venv", "__pycache__"]);

/** Files of the project that name `.githooks`, those git ignores aside, and every file of that folder. */
function candidates(root: string): string[] {
  if (!existsSync(root)) return []; // `init` creates it.
  const inside = existsSync(join(root, HOOKS)) ? (readdirSync(join(root, HOOKS), { recursive: true }) as string[]) : [];
  const hooks = inside.map((f) => `${HOOKS}${f.replaceAll("\\", "/")}`);
  const found = spawnSync("git", ["grep", "--untracked", "-lzIF", "-e", ".githooks", "--", "."], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 1 << 30,
  });
  // 1: nothing found. Without a repository of its own (or without git), the folder is walked.
  if (existsSync(join(root, ".git")) && (found.status === 0 || found.status === 1))
    return [...new Set([...found.stdout.split("\0").filter(Boolean), ...hooks])];
  const walk = (dir: string): string[] =>
    readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => {
      if (e.isDirectory()) return SKIPPED.has(e.name) ? [] : walk(posix.join(dir, e.name));
      return e.isFile() ? [posix.join(dir, e.name)] : [];
    });
  return walk(".").filter((f) => f.startsWith(HOOKS) || textOf(root, f)?.includes(".githooks"));
}

// A document only calls a module by a command; anywhere else, its name is enough (`join(root, ".githooks", "scope.mjs")`).
const COMMAND = /\bnode\s+(?:\.\/)?\.githooks\/([\w-]+\.mjs)\b/g;
const NAME = /(?<![\w-])([\w-]+\.mjs)\b/g;
const DOCUMENT = new Set([".md", ".mdc", ".markdown", ".txt"]);

/**
 * Modules of the kit without a file of their own that the project calls by their name: its checks, scripts, CI, hooks, commands of its
 * documents, and what those modules call in turn when the project has its own version of them. `kit`: files of the kit as it
 * wrote them, whose text says nothing of the project.
 */
export function calledModules(root: string, kit: (rel: string) => boolean): Set<string> {
  const { named } = packageHooks();
  const called = new Set<string>();
  const readCalls = (rel: string) => {
    const pattern = DOCUMENT.has(extname(rel).toLowerCase()) ? COMMAND : NAME;
    for (const [, name] of (textOf(root, rel) ?? "").matchAll(pattern)) {
      if (!named.has(name) || called.has(name)) continue;
      called.add(name);
      if (ownText(root, name) && !kit(HOOKS + name)) readCalls(HOOKS + name);
    }
  };
  for (const rel of candidates(root)) {
    // `.drwil/` holds the kit's own records, which name every file; its settings alone are the project's. Ceilings call nothing.
    if ((rel.startsWith(".drwil/") && rel !== ".drwil/ia-first.json") || rel === `${HOOKS}check-file-size.legacy.json`) continue;
    // A module under its own name runs only when something calls it.
    if (!kit(rel) && !(rel.startsWith(HOOKS) && named.has(rel.slice(HOOKS.length)))) readCalls(rel);
  }
  return called;
}

/**
 * Former files of the kit still there, which nothing calls: the kit reads the sections of its common file (QUA-401). `recorded`: the
 * manifest, which alone tells a former file from one of the project's under the same name; without any, every module may be one.
 */
export function unusedModules(root: string, called: Set<string>, recorded: Record<string, string>): string[] {
  const inManifest = Object.keys(recorded).filter((rel) => /^\.githooks\/[\w-]+\.mjs$/.test(rel) && !isDelivered(rel));
  // A launcher, of this version or another, is no former file.
  const former = (n: string) => ownText(root, n) && !textOf(root, HOOKS + n)?.includes('from "./drwil.mjs";');
  const names = Object.keys(recorded).length ? inManifest.map((rel) => rel.slice(HOOKS.length)) : [...packageHooks().named.keys()];
  return names.filter((n) => !called.has(n) && former(n)).map((n) => HOOKS + n);
}

/** Whether every project receives this file of `.githooks/`. */
export const isDelivered = (rel: string): boolean => rel.startsWith(HOOKS) && packageHooks().delivered.has(rel.slice(HOOKS.length));
/** Whether the kit no longer writes this file of `.githooks/`: neither delivered, nor the launcher of a module the project calls. */
export const isRetired = (rel: string, called: Set<string>): boolean =>
  rel.startsWith(HOOKS) && !isDelivered(rel) && !called.has(rel.slice(HOOKS.length));

/** What `init` says of them; null when there are none. */
export function hooksNotice(kind: "unused" | "own", files: string[], lang: MessageLang): string | null {
  return files.length ? fill(TEXTS[lang][kind], files.map((f) => `  - ${f}`).join("\n")) : null;
}
