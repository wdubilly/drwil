// Bullets of the « Contrats modifiés » section of a brief, and whose yes each one says (QUA-365, QUA-368): the human's, or the proof
// and the reviewer's. It reads a text; who wrote it is not proven.
const SECTION = /^##\s*(\d+\.\s*)?(Contrats modifiés|Modified contracts)\b/i;
const HEAD = /^\s*-\s+`([^`\s]+)`/;
const HUMAN = /validée? (?:par le demandeur )?le \d{4}-\d\d-\d\d|(?:approved|validated) (?:by the requester )?on \d{4}-\d\d-\d\d/i;
const PROOF = /validée? par la preuve et le relecteur|(?:approved|validated) by the proof and the reviewer/i;

/**
 * `[{ token, by, text }]`, one per bullet, its continuation lines read with it; `by`: "human", "proof" or null (nothing said);
 * `text`: the bullet as written, line endings aside.
 */
export function declaredBullets(text) {
  const bullets = [];
  let inside = false;
  let open = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^##\s/.test(line)) inside = SECTION.test(line);
    const token = inside ? HEAD.exec(line)?.[1] : undefined;
    if (token) bullets.push({ token, said: line, text: line });
    else if (open && inside && /^\s+\S/.test(line)) {
      bullets.at(-1).said += ` ${line.trim()}`;
      bullets.at(-1).text += `\n${line}`;
    }
    open = Boolean(token) || (open && inside && /^\s+\S/.test(line));
  }
  return bullets.map(({ token, said, text: raw }) => ({
    token,
    by: HUMAN.test(said) ? "human" : PROOF.test(said) ? "proof" : null,
    text: raw,
  }));
}
