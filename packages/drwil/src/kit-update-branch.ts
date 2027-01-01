// La branche où `init` commite le kit (split from kit-update.ts) : ce qui le fait refuser avant d'écrire, puis la branche
// coupée depuis la branche principale. Partagé par la mise à jour (QUA-237) et l'installation (QUA-206).
import { execFileSync } from "node:child_process";
import { fill, type MessageLang } from "./i18n.js";
import { carriedFiles } from "./kit-update-package.js";
import type { KitTexts, UpdatePlan } from "./kit-update.js";

export const run = (dir: string, args: string[]): string =>
  execFileSync("git", args, { cwd: dir, stdio: "pipe", timeout: 60_000 }).toString().trim();
/** Output of a git command, null if it fails. */
export const tryGit = (dir: string, args: string[]): string | null => {
  try {
    return run(dir, args);
  } catch {
    return null;
  }
};
const ok = (dir: string, args: string[]): boolean => tryGit(dir, args) !== null;
const hasBranch = (dir: string, branch: string): boolean => ok(dir, ["rev-parse", "--verify", "--quiet", `refs/heads/${branch}`]);
export const firstLines = (e: unknown): string =>
  String((e as { stderr?: Buffer }).stderr?.toString() || (e as Error).message)
    .trim()
    .split("\n")
    .slice(0, 4)
    .join(" | ");

export function mainBranch(dir: string): string | null {
  const origin = tryGit(dir, ["symbolic-ref", "--quiet", "refs/remotes/origin/HEAD"])?.replace("refs/remotes/origin/", "");
  return [origin, "master", "main"].find((b): b is string => !!b && hasBranch(dir, b)) ?? null;
}

/** The kit's manifest is in `rev`. */
export const hasKit = (dir: string, rev: string): boolean => ok(dir, ["cat-file", "-e", `${rev}:.drwil/installed-files.json`]);

const currentBranch = (dir: string): string | null => tryGit(dir, ["symbolic-ref", "--quiet", "--short", "HEAD"]) || null;

/** The branches, local and remote, that hold the kit; null: the list cannot be read. */
function kitRefs(dir: string): string[] | null {
  // It may be merged on the remote only: read it first, no local branch moves (offline: judged on what is already here).
  tryGit(dir, ["fetch", "--quiet", "origin"]);
  const refs = tryGit(dir, ["for-each-ref", "--format=%(refname)", "refs/heads", "refs/remotes"]);
  return refs === null ? null : refs.split("\n").filter((ref) => hasKit(dir, ref));
}

/**
 * No main branch found: is the current branch an installation not merged yet? Only when it is `branch`, the one `init` creates,
 * and no branch outside `workstream/`, local or remote, holds the kit: otherwise the main branch may have another name.
 */
export function onlyInstall(dir: string, branch: string): boolean {
  if (currentBranch(dir) !== branch) return false;
  // An unreadable list is a doubt: no commit.
  return kitRefs(dir)?.every((ref) => /^refs\/(heads|remotes\/[^/]+)\/workstream\//.test(ref)) ?? false;
}

/**
 * No main branch found by a first installation (QUA-206): the project's may have another name, the kit then starts from the
 * current branch, which does not move. Null, the kit stays in the working tree: detached HEAD, or a branch that already holds the kit.
 */
const startingBranch = (dir: string, branch: string): string | null => {
  const current = currentBranch(dir);
  return current !== branch && kitRefs(dir)?.length === 0 ? current : null;
};

/**
 * Refuses (an Error that says what to do) when the kit could not be committed cleanly on top of `base`: dirty tree, no identity,
 * `main` behind (null: none yet). Returns the modified files that go with the kit: `package.json` and its lock file, where only
 * drwil changes.
 */
export function assertCommittable(dir: string, main: string | null, base: string, T: KitTexts, lang: MessageLang): string[] {
  const carried = carriedFiles(dir, base, main ?? base, T.refused, lang);
  if (!ok(dir, ["var", "GIT_COMMITTER_IDENT"]) || !ok(dir, ["var", "GIT_AUTHOR_IDENT"])) throw new Error(T.identity);
  if (!main) return carried;
  // The remote is only read here; bringing the main branch up to date stays the human's gesture.
  if (ok(dir, ["remote", "get-url", "origin"])) ok(dir, ["fetch", "--quiet", "origin"]);
  const remote = ok(dir, ["rev-parse", "--verify", "--quiet", `refs/remotes/origin/${main}`]);
  if (remote && !ok(dir, ["merge-base", "--is-ancestor", `origin/${main}`, main])) throw new Error(fill(T.behind, main));
  return carried;
}

type Cut = Pick<UpdatePlan, "branch" | "from" | "carried"> & { main: string };

/**
 * Before anything is written: refuses, or cuts `branch` from the main branch (update, installation). Null: no commit to
 * make (no commit yet, no main branch), the kit then stays in the working tree as it always did. `first`: a first
 * installation, which starts from the current branch when no main branch is found.
 */
export function cutBranch(dir: string, branch: string, T: KitTexts, lang: MessageLang, first = false): Cut | null {
  if (!ok(dir, ["rev-parse", "--verify", "--quiet", "HEAD"])) return null;
  const main = mainBranch(dir) ?? (first ? startingBranch(dir, branch) : null);
  if (!main) {
    console.warn(T.noMain);
    return null;
  }
  // First: back on a main branch without the kit, its local files are untracked, and "dirty" would hide the real cause.
  if (hasBranch(dir, branch)) throw new Error(fill(T.exists, branch));
  const carried = assertCommittable(dir, main, main, T, lang);
  const from = tryGit(dir, ["symbolic-ref", "--quiet", "--short", "HEAD"]) || main; // HEAD détachée : retour sur la branche principale.
  try {
    run(dir, ["checkout", "--quiet", "-b", branch, main]);
  } catch (e) {
    throw new Error(fill(T.checkout, branch, firstLines(e)));
  }
  try {
    // A file the current branch ignores and the main branch does not only shows now: it would be committed with the kit.
    carriedFiles(dir, "HEAD", main, T.refused, lang);
  } catch (e) {
    run(dir, ["checkout", "--quiet", "-"]);
    run(dir, ["branch", "-D", branch]);
    throw e;
  }
  return { branch, main, from, carried };
}
