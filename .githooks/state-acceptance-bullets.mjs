// What an acceptance fingerprints in a brief (split from state-acceptance.mjs, the only writer): its criteria (QUA-174), and the
// bullets of « Modified contracts » that say the human's yes, whose exact text must have been accepted before the reviewer may leave
// a weakening aside (QUA-384).
import { createHash } from "node:crypto";
import { git } from "./scope-gate-merge.mjs";
import { declaredBullets } from "./weakening-bullets.mjs";

const HEADING = /^##\s*(\d+\.\s*)?(Critères d'acceptation|Acceptance criteria)\b/i;
// What follows a criterion's text: its proof (a contract ID, or the contract to create), written as the work
// goes on without the criterion changing.
const PROOF_TAIL = /\s+[—–]\s+(?:contrat à créer|contract to create|`[A-Za-z][\w.:-]*`).*$/;
// QUA-174 : la classification ne change pas le sens ; une marque citée en code reste du texte.
const HUMAN_MARK = /(`+).*?\1|\[(?:humain|human)\]/gi;

const sha256 = (text) => createHash("sha256").update(text).digest("hex");

/**
 * `sha256:<16 hex>` of the criteria of `text` (their proofs left out), or null without any.
 * QUA-174 : avant la 0.11.2, la preuve était retirée avant la marque ; une marque entre le tiret et la preuve laissait la preuve
 * dans le texte. Ce calcul (`legacy`) reste relu en repli pour un chantier accepté avant la mise à jour.
 */
export function criteriaFingerprint(text, legacy = false) {
  const items = [];
  let inside = false;
  let open = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^##\s/.test(line)) {
      inside = HEADING.test(line);
      open = false;
      continue;
    }
    const item = inside ? /^\s*-\s+(.+)$/.exec(line) : null;
    if (item) items.push(item[1]);
    else if (open && /^\s+\S/.test(line)) items[items.length - 1] += ` ${line.trim()}`;
    open = Boolean(item) || (open && /^\s+\S/.test(line));
  }
  if (!items.length) return null;
  const unmark = (i) => i.replace(HUMAN_MARK, (m) => (m.startsWith("`") ? m : ""));
  const normal = items.map((i) =>
    (legacy ? unmark(i.replace(PROOF_TAIL, "")) : unmark(i).replace(PROOF_TAIL, "")).replace(/\s+/g, " ").trim(),
  );
  return `sha256:${sha256(JSON.stringify(normal)).slice(0, 16)}`;
}

/** The bullets of `text` that say the human's yes, `{ token, text, print }`: any byte of the text changed changes the print. */
export const humanBullets = (text) =>
  declaredBullets(text)
    .filter((b) => b.by === "human")
    .map(({ token, text: said }) => ({ token, text: said, print: `sha256:${sha256(said)}` }));

/** Prints of these bullets in the committed `brief`: what a start accepts, never a bullet written in the folder just before it. */
export const committedPrints = (root, brief) => humanBullets(git(root, ["show", `HEAD:${brief}`]) ?? "").map((b) => b.print);
