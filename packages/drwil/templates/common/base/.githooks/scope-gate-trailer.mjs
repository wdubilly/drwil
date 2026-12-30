// Trailers of a commit message (split from scope-gate.mjs, which re-exports it): the brief and the lot the commit was made under.
import { appendFileSync, readFileSync } from "node:fs";
import { git, replaying } from "./scope-gate-merge.mjs";
import { TRAILER } from "./scope-gate-texts.mjs";
import { LOT_TRAILER, lotStatus } from "./state-lots.mjs";
import { governanceDisabled, readState } from "./state.mjs";

/**
 * Adds `Drwil-Brief: <active brief>` to the message (prepare-commit-msg hook), and `Drwil-Lot: <current lot>`
 * when the brief has lots (QUA-246: `resume` reads it back on another clone); nothing without a brief or
 * governance, nor during a rebase: a replayed commit keeps the brief it was made under (a detour's resume rebases
 * while the state names the detour's brief). `git merge` gives a message without a final newline, to which an old git
 * (2.43) glues the trailer, unreadable (QUA-349): the newline is added first, an empty message left as it is.
 */
export function addTrailer(root, messageFile) {
  if (governanceDisabled(root) || replaying(root)) return;
  const read = readState(root);
  const brief = read.state.active_brief;
  if (!brief) return;
  const lot = lotStatus(root, read)?.current.n;
  const trailers = [`${TRAILER}: ${brief}`, ...(lot ? [`${LOT_TRAILER}: ${lot}`] : [])].flatMap((t) => ["--trailer", t]);
  try {
    if (!/(^|\n)$/.test(readFileSync(messageFile, "utf8"))) appendFileSync(messageFile, "\n");
  } catch {} // Unreadable message: git leaves it as it is too.
  git(root, ["interpret-trailers", "--in-place", "--if-exists", "replace", ...trailers, messageFile]);
}
