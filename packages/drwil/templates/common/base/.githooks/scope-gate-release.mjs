// The release commit (QUA-343, split from scope-gate.mjs): the release gesture commits the version outside any
// workstream. Recognised by the trailer `Drwil-Release: vX.Y.Z` (replay) or by `DRWIL_RELEASE` at pre-commit, in
// SCOPING, and never on their word: only the release documents are admitted, and an npm manifest or lock whose sole
// change is its `version`, set to that very number. Any other file of the commit is judged as usual.
import { basename } from "node:path";
import { git } from "./scope-gate-merge.mjs";

export const RELEASE_TRAILER = "Drwil-Release";
export const RELEASE_ENV = "DRWIL_RELEASE";
const DOCUMENTS = new Set(["README.md", "docs/features.md", "docs/architecture.md", "docs/release-review.md"]);
const VERSION = /^v(\d+\.\d+\.\d+)$/;

/** True if `before` and `after` differ only by `version` keys of the manifest (or of the lock's own packages) set to `number`. */
export function onlyVersionChanged(before, after, number) {
  // JSON.parse(null) is null: an absent side must never compare equal.
  if (typeof before !== "string" || typeof after !== "string") return false;
  let pair;
  try {
    pair = [JSON.parse(before), JSON.parse(after)];
  } catch {
    return false;
  }
  const own = (path) => path.length === 1 || (path.length === 3 && path[0] === "packages" && !path[1].includes("node_modules"));
  const same = (a, b, path) => {
    if (a === b) return true;
    if (path.at(-1) === "version" && own(path)) return typeof a === "string" && b === number;
    if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false;
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((k) => Object.hasOwn(b, k) && same(a[k], b[k], [...path, k]));
  };
  return same(...pair, []);
}

/** The files of `files` a release commit of `tag` does not explain, comparing `before:` and `after:` revisions. */
export function notReleaseFiles(root, before, after, files, tag) {
  const number = VERSION.exec(tag ?? "")?.[1];
  if (!number) return files;
  const heading = new RegExp(`^## +\\[?v?${number.replaceAll(".", "\\.")}(?![\\w.-])`, "m");
  const shown = (rev, f) => git(root, ["show", `${rev}:${f}`]);
  return files.filter((f) => {
    if (DOCUMENTS.has(f)) return false;
    // A changelog is admitted only when it carries the section of that version.
    if (basename(f) === "CHANGELOG.md") return !heading.test(shown(after, f) ?? "");
    if (!["package.json", "package-lock.json"].includes(basename(f))) return true;
    return !onlyVersionChanged(shown(before, f), shown(after, f), number);
  });
}

/** At pre-commit (staged files against HEAD): the exception only in SCOPING, with the gesture's variable. */
export const stagedOutsideRelease = (root, state, env, files) =>
  env[RELEASE_ENV] && state.activity === "SCOPING" ? notReleaseFiles(root, "HEAD", "", files, env[RELEASE_ENV]) : files;

/** At replay: the commit's own trailer, ignored beside a brief's one. */
export function replayedOutsideRelease(root, commit, files) {
  const trailer = (key) => git(root, ["log", "-1", `--format=%(trailers:key=${key},valueonly)`, commit])?.trim();
  const tag = trailer(RELEASE_TRAILER);
  return tag && !trailer("Drwil-Brief") ? notReleaseFiles(root, `${commit}^`, commit, files, tag) : files;
}
