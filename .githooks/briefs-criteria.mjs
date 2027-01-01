// Acceptance criteria and declared contracts of a brief (split from briefs.mjs, which re-exports them).

const proofs = (id) => `(?:${id}[\\s,;+]*(?:(?:et|and)\\s+)?)*${id}[\\s.;]*$`;
// Nothing but proofs up to the end: any ID after a long dash, contract IDs only after a colon or a hyphen (`x: \`a.mjs\`` names a file).
const PROOF_TAIL = new RegExp(`(?:^|[—–]\\s+)${proofs("`[A-Za-z][\\w.:-]*`")}|[:-]\\s+${proofs("`[A-Za-z][\\w.:-]*-\\d+`")}`);
const JOINER = /[\s,;+]*(?:\s(?:et|and))?\s*$/;

/**
 * Acceptance criteria of a brief: one bullet per criterion in the "Critères d'acceptation" section.
 * `[{ text, link, human }]`: `text` is every word of the criterion, its code included (QUA-395), `link` is the backticked contract or
 * check ID of the line (null when absent: a criterion without proof, for the evaluation to refuse), `human` is set by `[humain]`.
 */
export function acceptanceCriteria(text) {
  // A criterion wrapped over several lines keeps its proof at the end: read each bullet whole.
  const items = [];
  let inside = false;
  let open = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^##\s/.test(line)) {
      inside = /^##\s*(\d+\.\s*)?(Critères d'acceptation|Acceptance criteria)\b/i.test(line);
      open = false;
      continue;
    }
    const item = inside ? /^\s*-\s+(.+)$/.exec(line) : null;
    if (item) items.push(item[1]);
    else if (open && /^\s+\S/.test(line)) items[items.length - 1] += ` ${line.trim()}`;
    open = Boolean(item) || (open && /^\s+\S/.test(line));
  }
  const criteria = [];
  for (const item of items) {
    let human = false;
    // QUA-174 : même distinction code/classification que l'empreinte ; la preuve doit la conserver.
    const classified = item.replace(/(`+).*?\1|\[(?:humain|human)\]/gi, (m) => {
      if (m.startsWith("`")) return m;
      human = true;
      return "";
    });
    // The proof is the last backticked ID: code quoted earlier in the sentence (`init`) is not one.
    const proof = /`([A-Za-z][\w.:-]*)`[^`]*$/.exec(classified);
    const link = proof?.[1] ?? null;
    // QUA-395: it leaves the label only where it closes the criterion, never when it is a word of the sentence.
    const label = (PROOF_TAIL.test(classified) ? classified.slice(0, proof.index).replace(JOINER, "") : classified)
      .replace(/(`+)(.*?)\1/g, (code, _ticks, text) => (/\[(?:humain|human)\]/i.test(text) ? code : text))
      .replace(/\s*[—–:-]\s*$/, "")
      .replace(/\s+/g, " ")
      .trim();
    if (label) criteria.push({ text: label, link, human });
  }
  return criteria;
}

/**
 * Contracts the brief declares as changed on purpose (« Contrats modifiés » section): the ID in backticks
 * at the head of each bullet. A contract modified in the branch without this declaration is refused.
 */
export function declaredContracts(text) {
  const ids = [];
  let inside = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^##\s/.test(line)) inside = /^##\s*(\d+\.\s*)?(Contrats modifiés|Modified contracts)\b/i.test(line);
    else if (inside) {
      const id = /^\s*-\s+`([A-Za-z][\w.:-]*)`/.exec(line)?.[1];
      if (id) ids.push(id);
    }
  }
  return ids;
}
