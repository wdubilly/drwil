// Bullets of the « Contrats modifiés » section of a brief, and whose yes each one says (QUA-365, QUA-368): the human's, or the proof
// and the reviewer's. It reads a text; who wrote it is not proven.
const SECTION = /^##\s*(\d+\.\s*)?(Contrats modifiés|Modified contracts)\b/i;
const HEAD = /^\s*-\s+`([^`\s]+)`/;
const HUMAN = /validée? (?:par le demandeur )?le \d{4}-\d\d-\d\d|(?:approved|validated) (?:by the requester )?on \d{4}-\d\d-\d\d/i;
const PROOF = /validée? par la preuve et le relecteur|(?:approved|validated) by the proof and the reviewer/i;

/**
 * True when `line`, not blank, still belongs to the bullet above it, as a Markdown reader shows it: indented, even after a blank line
 * (`gap`), or stuck to it. A heading or another bullet does not.
 */
export const continuesBullet = (line, gap) => /^\s/.test(line) || (!gap && !/^(?:#|-\s)/.test(line));

/**
 * `[{ token, by, text }]`, one per bullet, its continuation lines read with it; `by`: "human", "proof" or null (nothing said), read in
 * the indented lines right under it only: read further, a yes would open what the CI refuses; `text`: the bullet as written to its
 * end, line endings aside.
 */
export function declaredBullets(text) {
  const bullets = [];
  let inside = false;
  let open = false;
  let near = false;
  let gap = false;
  for (const line of text.split(/\r?\n/)) {
    const blank = !line.trim();
    if (/^##\s/.test(line)) inside = SECTION.test(line);
    const token = inside ? HEAD.exec(line)?.[1] : undefined;
    near = near && /^\s+\S/.test(line);
    if (token) {
      bullets.push({ token, said: line, text: line });
      open = true;
      near = true;
    } else if (open && !blank) {
      open = inside && continuesBullet(line, gap);
      if (open) bullets.at(-1).text += `${gap ? "\n" : ""}\n${line}`;
      if (near) bullets.at(-1).said += ` ${line.trim()}`;
    }
    gap = blank;
  }
  return bullets.map(({ token, said, text: raw }) => ({
    token,
    by: HUMAN.test(said) ? "human" : PROOF.test(said) ? "proof" : null,
    text: raw,
  }));
}
