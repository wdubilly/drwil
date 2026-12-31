// QUA-235 : attestation par lot, lue dans le seul retour du sondage à choix multiple. Chaque contrat coché
// s'atteste à part, avec sa propre empreinte ; un contrat non coché ne l'est pas ; une preuve changée pendant la
// question ne refuse que son contrat. Un refus ouvre l'intention qui retient la release (QUA-372), sans passer par l'agent.
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const TEXTS = {
  fr: {
    rien: "aucun contrat coché",
    nonCoche: "{id} non coché : non attesté",
    fermee: "intention non ouverte pour {ids} ({d}) : l'écrire à la main ; rien n'est attesté, le contrat reste dû.",
    redo: 'relancer `drwil attest-poll {id} --tried "<essai>"`',
  },
  en: {
    rien: "no contract ticked",
    nonCoche: "{id} not ticked: not attested",
    fermee: "intent not opened for {ids} ({d}): write it by hand; nothing is attested, the contract stays due.",
    redo: 'run `drwil attest-poll {id} --tried "<trial>"` again',
  },
};

/** L'intention de chaque contrat que l'humain vient de refuser ; un échec se dit, il ne change pas le refus. */
export async function openRefusals(root, ids, en) {
  try {
    const { refusedAtPoll } = await import(pathToFileURL(join(root, ".githooks", "release-attestations.mjs")).href);
    return refusedAtPoll(root, ids).join("\n");
  } catch (e) {
    return `✗ ${(en ? TEXTS.en : TEXTS.fr).fermee.replace("{ids}", ids.join(", ")).replace("{d}", e.message)}`;
  }
}

/** Claude Code rend un choix multiple en libellés séparés par des virgules, dans l'ordre des clics. */
export function ticked(answer, labels) {
  if (typeof answer !== "string") return { unknown: String(answer) };
  const chosen = answer
    .split(/,\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
  const unknown = chosen.find((c) => !labels.includes(c));
  return unknown === undefined ? { chosen } : { unknown };
}

/** Le moteur relance les contrôles ; seule l'empreinte vue à la préparation confirme. */
export async function attestSnapshot(id, snapshot, attestOne) {
  const seen = [];
  const result = await attestOne(id, async (_, s) => seen.push(s) > 0 && s === snapshot);
  const line = `${result.code === 0 ? "✓" : "✗"} ${result.message}${result.file ? ` : ${result.file}` : ""}`;
  return { changed: seen.length > 0 && seen[0] !== snapshot, line };
}

/**
 * `attestOne(id, confirm)` relance le moteur pour un contrat ; `refuse` dit un refus du sondage entier.
 * Le message de chaque contrat suit l'ordre du sondage, pas celui des clics.
 */
export async function attestBatch({ root, answer, ids: labels, pending, attestOne, refuse, tell, en, preuve }) {
  const T = en ? TEXTS.en : TEXTS.fr;
  const read = ticked(answer, labels);
  if (read.unknown !== undefined) return refuse({ cause: "illisible", detail: `« ${read.unknown} » ∉ options` });
  const declined = labels.filter((id) => !read.chosen.includes(id));
  const suite = declined.length ? await openRefusals(root, declined, en) : "";
  if (!read.chosen.length) return refuse({ cause: "humain", detail: T.rien, suite });
  const lines = [];
  for (const id of labels) {
    if (declined.includes(id)) {
      lines.push(`– ${T.nonCoche.replace("{id}", id)}`);
      continue;
    }
    const done = await attestSnapshot(id, pending.snapshots?.[id], attestOne);
    lines.push(done.changed ? `✗ ${id} : ${preuve} ; ${T.redo.replace("{id}", id)}.` : done.line);
  }
  tell([...lines, ...(suite ? [suite] : [])].join("\n"));
  return 0;
}
