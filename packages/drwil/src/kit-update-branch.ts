// La branche où `init` commite le kit (split from kit-update.ts) : ce qui le fait refuser avant d'écrire, puis la branche
// coupée depuis la branche principale. Partagé par la mise à jour (QUA-237) et l'installation (QUA-206).
import { execFileSync } from "node:child_process";
import { fill } from "./i18n.js";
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

/** Refuses (an Error that says what to do) when the kit could not be committed cleanly: dirty tree, no identity, `main` behind. */
export function assertCommittable(dir: string, main: string, T: KitTexts): void {
  const dirty = run(dir, ["status", "--porcelain"]);
  if (dirty) throw new Error(fill(T.dirty, `${dirty.split("\n").length} chemin(s)`));
  if (!ok(dir, ["var", "GIT_COMMITTER_IDENT"]) || !ok(dir, ["var", "GIT_AUTHOR_IDENT"])) throw new Error(T.identity);
  // The remote is only read here; bringing the main branch up to date stays the human's gesture.
  if (ok(dir, ["remote", "get-url", "origin"])) ok(dir, ["fetch", "--quiet", "origin"]);
  const remote = ok(dir, ["rev-parse", "--verify", "--quiet", `refs/remotes/origin/${main}`]);
  if (remote && !ok(dir, ["merge-base", "--is-ancestor", `origin/${main}`, main])) throw new Error(fill(T.behind, main));
}

/**
 * Before anything is written: refuses, or cuts `branch` from the main branch (update, installation). Null: no commit to
 * make (no commit yet, no main branch), the kit then stays in the working tree as it always did.
 */
export function cutBranch(dir: string, branch: string, T: KitTexts): Pick<UpdatePlan, "branch" | "main" | "from"> | null {
  if (!ok(dir, ["rev-parse", "--verify", "--quiet", "HEAD"])) return null;
  const main = mainBranch(dir);
  if (!main) {
    console.warn(T.noMain);
    return null;
  }
  // First: back on a main branch without the kit, its local files are untracked, and "dirty" would hide the real cause.
  if (hasBranch(dir, branch)) throw new Error(fill(T.exists, branch));
  assertCommittable(dir, main, T);
  const from = tryGit(dir, ["symbolic-ref", "--quiet", "--short", "HEAD"]) || main; // HEAD détachée : retour sur la branche principale.
  try {
    run(dir, ["checkout", "--quiet", "-b", branch, main]);
  } catch (e) {
    throw new Error(fill(T.checkout, branch, firstLines(e)));
  }
  return { branch, main, from };
}
