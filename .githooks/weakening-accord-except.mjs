// What the reviewer's agreement does not cover (QUA-383): a weakening the human accepted, left aside so that the rest of the branch
// can be reviewed. It takes a bullet of the active brief, as the reviewed tree holds it, that says the human's yes, designates the
// weakening as the CI reads it, and whose exact text was accepted by an answer the tool read (QUA-384): never the bullet alone, which
// the agent writes.
import { git } from "./scope-gate-merge.mjs";
import { acceptedPrints } from "./state-acceptance.mjs";
import { humanBullets } from "./state-acceptance-bullets.mjs";
import { configAt, designates } from "./weakening-branch.mjs";

// What cannot be read, or no longer guards anything: no bullet says how far it goes.
const NEVER = new Set(["unreadable", "registryGone", "configGone"]);

/**
 * Sorts the weakenings of `base`..`tree` for the brief `brief`: `aside`, accepted by the human, each with the texts of its accepted
 * `bullets`; `left`, all the others. `claimed(token)`: true if a bullet on `token` speaks of something left aside.
 */
export function setAside(root, { base, tree }, weakened, brief) {
  const cfg = configAt(root, base);
  const prints = acceptedPrints(root, brief);
  const text = brief && prints.length ? git(root, ["show", `${tree}:${brief}`]) : null;
  const accepted = humanBullets(text ?? "").filter((b) => prints.includes(b.print));
  const sorted = weakened.map((f) => ({
    ...f,
    bullets: NEVER.has(f.kind) ? [] : accepted.filter((b) => designates(new Set([b.token]), f, cfg)).map((b) => b.text),
  }));
  const aside = sorted.filter((f) => f.bullets.length);
  const left = sorted.filter((f) => !f.bullets.length);
  return { aside, left, claimed: (token) => aside.some((f) => designates(new Set([token]), f, cfg)) };
}
