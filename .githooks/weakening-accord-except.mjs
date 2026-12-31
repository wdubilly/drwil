// What the reviewer's agreement does not cover (QUA-383): a weakening the human accepted, left aside so that the rest of the branch
// can be reviewed. It takes a bullet of the active brief, as the reviewed tree holds it, that says the human's yes, designates the
// weakening as the CI reads it, and whose exact text was accepted by an answer the tool read (QUA-384): never the bullet alone, which
// the agent writes.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { config } from "./briefs.mjs";
import { git, reference } from "./scope-gate-merge.mjs";
import { humanBullets } from "./state-acceptance-bullets.mjs";
import { accordTexts } from "./weakening-accord-texts.mjs";
import { configAt, designates } from "./weakening-branch.mjs";
import { finding, weakenings } from "./weakening.mjs";

// What cannot be read, or no longer guards anything: no bullet says how far it goes.
const NEVER = new Set(["unreadable", "registryGone", "configGone"]);

/** The diff from the main branch to `rev` (the index by default): `{ base, tree, digest, files }`; throws when it cannot be read. */
export function readDiff(root, rev) {
  const run = (...args) => {
    const r = spawnSync("git", args, { cwd: root, maxBuffer: 256 * 1024 * 1024 });
    if (r.status !== 0) throw new Error(`git ${args[0]} : ${String(r.stderr).trim()}`);
    return r.stdout;
  };
  const base = reference(root, process.env);
  if (!base) throw new Error(accordTexts(config(root)).noMain);
  const tree = String(rev ? run("rev-parse", "--verify", `${rev}^{tree}`) : run("write-tree")).trim();
  // Path, modes and content of both sides of each changed file: any byte changed changes it.
  const raw = run("diff-tree", "-r", "-z", "--raw", "--no-renames", base, tree);
  const files = String(raw)
    .split("\0")
    .filter((_, i) => i % 2);
  return { base, tree, digest: createHash("sha256").update(raw).digest("hex"), files };
}

/**
 * Sorts the weakenings of `base`..`tree` for the brief `brief`, whose accepted bullets have the `prints`: `aside`, accepted by the
 * human, each with the texts of its accepted `bullets`; `left`, all the others. `claimed(token)`: true if a bullet on `token` speaks
 * of something left aside. `others`: texts of the accepted bullets that no weakening is set aside by.
 */
export function setAside(root, { base, tree }, weakened, { brief, prints }) {
  const cfg = configAt(root, base);
  const text = brief && prints.length ? git(root, ["show", `${tree}:${brief}`]) : null;
  const accepted = humanBullets(text ?? "").filter((b) => prints.includes(b.print));
  const sorted = weakened.map((f) => ({
    ...f,
    bullets: NEVER.has(f.kind) ? [] : accepted.filter((b) => designates(new Set([b.token]), f, cfg)).map((b) => b.text),
  }));
  const aside = sorted.filter((f) => f.bullets.length);
  const left = sorted.filter((f) => !f.bullets.length);
  const others = accepted.map((b) => b.text).filter((said) => !aside.some((f) => f.bullets.includes(said)));
  return { aside, left, others, claimed: (token) => aside.some((f) => designates(new Set([token]), f, cfg)) };
}

/**
 * Bullets of the brief `text` that the `drwil-accept` poll shows and accepts (QUA-175): they say the human's yes, designate a
 * weakening the branch has now, as `setAside` reads it, or a contract whose text it changes, which only the reviewer can judge, and
 * their exact text is not among the accepted `prints`. Throws when the weakenings cannot be read while such a bullet waits: never a
 * shorter list.
 */
export function bulletsToAccept(root, text, prints) {
  const waiting = humanBullets(text).filter((b) => !prints.includes(b.print));
  if (!waiting.length) return [];
  const { base, tree } = readDiff(root);
  const { weakened, toJudge } = weakenings(root, base, tree);
  const failed = weakened.find((f) => f.kind === "unreadable");
  if (failed) throw new Error(finding(failed, config(root).lang === "en" ? "en" : "fr"));
  const cfg = configAt(root, base);
  const named = [...weakened.filter((f) => !NEVER.has(f.kind)), ...toJudge.filter((f) => f.kind === "contractText")];
  return waiting.filter((b) => named.some((f) => designates(new Set([b.token]), f, cfg)));
}
