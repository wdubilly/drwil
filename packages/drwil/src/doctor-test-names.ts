// Names of the tests a contract check plays, read in its test files (QUA-318): does the grouped form judge the same ones?
import { readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";

// `-t "<ID>"` plays every test whose name contains the ID, in any case with Jest; the grouped form judges those whose name starts
// with it (QUA-316). The ID must therefore open the name of a test wherever it is written: anything else is a doubt.
// `(?!s\))`: « 3 test(s) » in a message is no call.
const TEST_CALL = /(?<![.\w$])(?:test|it|describe|suite)(?:\.\w+)*\((?!s\))/;
const OPENS_NAME = new RegExp(String.raw`${TEST_CALL.source}\s*["'\x60]$`);
const NAME_GOES_ON = /^(?:["'`]\s*,|[^\w$\\"'`-])/;
const NAMED_TEST = /(?:^|\/)__tests__\/|\.(?:test|spec)\.[cm]?[jt]sx?$/;

function onlyOpensNames(text: string, id: string): boolean {
  const lower = text.toLowerCase();
  for (let at = lower.indexOf(id.toLowerCase()); at >= 0; at = lower.indexOf(id.toLowerCase(), at + 1)) {
    const end = at + id.length;
    const opens = text.startsWith(id, at) && OPENS_NAME.test(text.slice(Math.max(0, at - 200), at));
    if (!opens || !NAME_GOES_ON.test(text.slice(end, end + 200))) return false;
  }
  return true;
}

/** Text of each JavaScript or TypeScript file under `root` by path, dependencies excluded; `null`: unreadable (a file, or a folder for the whole). */
export type Sources = () => Map<string, string | null> | null;

/** The sources as the runners see them (files ignored by git included), read at the first call, once for all the checks. */
export function sourcesOf(root: string): Sources {
  let read: Map<string, string | null> | null | undefined;
  const walk = (dir: string, into: Map<string, string | null>) => {
    for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
      const path = posix.join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name !== "node_modules" && e.name !== ".git") walk(path, into);
        // The kit's common file is no test, but holds its modules side by side: one writes `test(`, another an example of ID.
      } else if (/\.[cm]?[jt]sx?$/.test(e.name) && path !== ".githooks/drwil.mjs") into.set(path, textOf(join(root, path)));
    }
    return into;
  };
  return () => {
    if (read !== undefined) return read;
    try {
      read = walk("", new Map());
    } catch {
      read = null;
    }
    return read;
  };
}

function textOf(file: string): string | null {
  try {
    const text = readFileSync(file, "utf8");
    return /[\0\uFFFD]/.test(text) ? null : text; // not UTF-8: its names cannot be read
  } catch {
    return null;
  }
}

/** Does the grouped form judge every test the filter plays? Read in the files the command names, else in the whole suite. */
export function keepsTests(id: string, runner: string, files: string[], sources: Sources): boolean {
  const read = sources();
  if (!read) return false;
  const all = [...read];
  const named = files.map((f) => posix.normalize(f));
  const played = named.length
    ? all.filter(([path]) => named.some((f) => path.includes(f))) // the runners take a file argument as a filter on the paths
    : all.filter(([path, text]) => NAMED_TEST.test(path) || (text !== null && TEST_CALL.test(text)));
  // The grouped form gives Jest exact paths: a file its filter took in addition would no longer be played.
  if (runner === "jest" && named.length && played.some(([path]) => !named.includes(path))) return false;
  return named.every((f) => played.some(([path]) => path === f)) && played.every(([, text]) => text !== null && onlyOpensNames(text, id));
}
