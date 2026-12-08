// Blocs du fichier de CI et clés GitHub de premier niveau (QUA-283). `concurrency`, que le gabarit n'a pas, est gardée
// telle quelle : elle règle l'annulation des runs du projet, aucune garde du kit. Toute autre clé du projet sans place
// laisse le fichier tel quel ; une clé du gabarit (`on`) différente dans un fichier balisé reste à drwil et est nommée.

export type Block = { key: string; lines: string[] };
export const isComment = (l: string) => /^\s*#/.test(l);
export const keyAt = (indent: number) => new RegExp(`^ {${indent}}([^\\s#-][^:]*?):(?:\\s|$)`);

/** Blocks keyed at `indent`: a key, its comments just above and its lines up to the next key. */
export function blocksAt(all: string[], indent: number): Block[] {
  const head: string[] = [];
  const out: Block[] = [];
  for (const l of all) {
    const key = keyAt(indent).exec(l)?.[1] ?? "";
    const prev = out.at(-1)?.lines ?? head;
    if (!key && prev.push(l)) continue;
    let n = prev.length;
    while (n > 0 && isComment(prev[n - 1])) n--;
    out.push({ key: key.trim(), lines: [...prev.splice(n), l] });
  }
  return out;
}

export const meaning = (b: Block | undefined) =>
  (b?.lines ?? [])
    .map((l) => l.trimEnd())
    .filter((l) => l.trim() && !isComment(l))
    .join("\n");
export const trimBlank = (ls: string[]) => {
  let [a, b] = [0, ls.length];
  while (a < b && !ls[a].trim()) a++;
  while (b > a && !ls[b - 1].trim()) b--;
  return ls.slice(a, b);
};

/** GitHub top-level keys of the project kept as they are when the template has none. */
const KEPT = ["concurrency"];

export type TopKeys = { kept: Block[]; replaced: string[]; unplaced: string[] };
/**
 * GitHub top-level keys other than `jobs` (`fixed`): one the template has is judged by `judge` (unmarked) or, marked,
 * replaced and named when it differs; `concurrency` is kept; any other has no place (`unplaced`).
 */
export function topKeys(fixed: Block[], kitBlock: (key: string) => Block | undefined, marked: boolean, judge: (b: Block) => void): TopKeys {
  const out: TopKeys = { kept: [], replaced: [], unplaced: [] };
  for (const b of fixed) {
    const kit = kitBlock(b.key);
    if (kit && !marked) judge(b);
    else if (kit) meaning(kit) !== meaning(b) && out.replaced.push(b.key);
    else if (KEPT.includes(b.key)) out.kept.push(b);
    else out.unplaced.push(b.key);
  }
  return out;
}

/** The written file with the kept keys put back just before `jobs:`, where a replay finds them again. */
export function putKept(result: string[], kept: Block[]): string[] {
  const at = result.findIndex((l) => /^jobs:/.test(l));
  if (!kept.length || at < 0) return result;
  return [...result.slice(0, at), ...kept.flatMap((b) => trimBlank(b.lines)), ...result.slice(at)];
}
