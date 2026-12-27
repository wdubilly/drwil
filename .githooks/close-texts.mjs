// Messages of the closing, French and English (split from close.mjs).
import { config } from "./briefs.mjs";
import { LIMIT_LABELS } from "./state-limits.mjs";
import { LIMIT_CATEGORIES } from "./state-limits-texts.mjs";

// QUA-360: a path of the widening is a record, not a citation: written plain, since check-docs would refuse a backticked
// path never created or removed later. Only a pattern, whose `*` Markdown would swallow, takes backticks (never judged).
const plain = (path) => (path.includes("*") ? `\`${path}\`` : path);
const listed = (items) => (items.length ? ` — ${items.join(", ")}` : "");
const answers = (limits, lang, none) =>
  listed(limits.map((l) => `${l.intent} (${LIMIT_CATEGORIES[lang][l.category] ?? none}, « ${LIMIT_LABELS[lang][l.choice]} »)`));

export const TEXTS = {
  fr: {
    usage: "usage : node .githooks/close.mjs [--check] [--fix] [<chemin de la fiche>] [--logs <dossier>]",
    noBrief: "clôture : aucune fiche active ni fiche donnée",
    notClosing: (a) =>
      `clôture refusée : activité ${a} — la mécanique de clôture se fait en CLOSING (\`--check\` signale sans rien écrire)`,
    path: (steps) => `Chemin jusqu'à CLOSING, dans l'ordre :\n${steps.map((s) => `  ${s}`).join("\n")}`,
    rerun: "`npx drwil verify --evidence` (l'évidence ne date pas de HEAD : la renouveler une fois le travail commité)",
    deleted: (b) => `fiche supprimée : ${b}`,
    indexLine: (f) => `ligne d'index retirée : ${f}`,
    noIndexLine: (f, b) =>
      `aucune ligne d'index à retirer pour ${b} dans ${f} (ligne absente, ou commune à plusieurs fiches : à retirer à la main)`,
    toCreate: (c, b, id) => `critère « ${c} » encore « contrat à créer » : écrire, entre backticks à la fin de ce critère (${b}), ${id}`,
    candidates: (ids) => (ids.length ? `l'ID du contrat créé (${ids.join(" ou ")})` : "l'ID du contrat, une fois créé dans le registre"),
    dead: (place, b) => `${place} cite ${b}, qui sera supprimée : citer le contrat ou le journal à la place`,
    scopeReference: (place, b) => `${place} cite ${b} : sa correction est hors du bloc scope commité`,
    scopeExtension: (b, files) =>
      `Extension proposée du bloc scope de ${b}, à motiver et commiter dans un commit séparé avant toute correction des renvois (rien n'est écrit) :\n${files.map((f) => `  - ${f}`).join("\n")}`,
    bare: (place, n) => `${place} : \`${n}\` sans chemin, refusé par check-docs — écrire son chemin depuis la racine`,
    signals: "Avant le commit, ce qui ferait échouer la clôture :",
    byHand: "à corriger à la main (la case dépend de plusieurs fiches, ou la ligne n'a pas de marqueur)",
    clean: "Rien ne ferait échouer la clôture.",
    proposed:
      "Corrections proposées, rien n'est écrit (`node .githooks/close.mjs --fix` les applique sans clore ; ensuite, `node .githooks/close.mjs` clôt) :",
    thenClose: "Clôture à lancer ensuite : `node .githooks/close.mjs` (en CLOSING).",
    alreadyDone: (proof, b, index) =>
      `clôture déjà faite : preuve ${proof} écrite, fiche ${b} retirée, ligne d'index retirée de ${index} — rien n'est réécrit ni consigné une seconde fois`,
    applied: (n) => `corrections appliquées : ${n}`,
    warnings: "Avertissements (non bloquants) :",
    unreleased: (log, files) =>
      `${log} : la branche change du code livré (${files}) sans ligne sous « Unreleased » — si le chantier change ce que voit l'utilisateur, l'ajouter dans le dernier lot du BUILD (la barrière de CLOSING refuse le changelog)`,
    rest: "Reste à l'agent : l'entrée du journal (décisions, limites répondues « Noter en intention » en intentions), puis le commit de clôture.",
    twice: (j, f, n) =>
      `${j} : ${n} entrées citent \`${f}\` — un chantier rouvert met à jour son entrée de journal, il n'en ajoute pas une seconde`,
    journalProof: (f) => `- **Preuve de clôture** : \`${f}\`.`,
    journalAmbiguous: (j, f, n) => `${j} : ${n} entrées correspondent à \`${f}\` — identifier une seule entrée avant la clôture`,
    journalRefused: (r) => `clôture refusée : le journal ne peut pas être complété — ${r}`,
    journalAdmitted: (list) =>
      `- **Admis d'office** : ${list.length} — ${list.map(([f, d]) => `\`${f}\` (cas ${d.kind}, de \`${d.from}\`)`).join(", ")}.`,
    admitted: (list) =>
      `Admis d'office sur la branche, écrits dans l'entrée du journal : ${list.length} — ${list.map(([f, d]) => `${f} (cas ${d.kind}, de ${d.from})`).join(", ")}`,
    notMeasured: {
      noBrief: "fiche absente de la copie de travail",
      noBase: "branche principale introuvable (DRWIL_BASE, origin/HEAD, origin/master, origin/main, master ou main)",
      noCommit: "aucun commit de la branche depuis la branche principale : version du lancement inconnue",
      absent: (base) => `fiche introuvable à la base de fusion ${base}`,
      blockStart: "bloc scope illisible dans la fiche au lancement",
      blockNow: "bloc scope illisible dans la fiche à la clôture",
    },
    added: (n) => `${n} chemin${n > 1 ? "s" : ""} ajouté${n > 1 ? "s" : ""}`,
    widening: ({ added, reason }, limits) =>
      `${added ? `${TEXTS.fr.added(added.length)} au bloc scope depuis le lancement${listed(added.map(plain))}` : `non mesuré, ${reason}`} ; limites soumises à l'humain : ${limits ? `${limits.length}${answers(limits, "fr", "sans catégorie")}` : "non lues, l'état ne suit pas cette fiche ou se lit mal"}.`,
    journalWidening: (said) => `- **Élargissement du périmètre** : ${said}`,
    wideningNotice: (said) => `Élargissement du périmètre, à écrire dans l'entrée du journal à la clôture : ${said}`,
    wideningWritten: ({ added }, limits) =>
      `Élargissement du périmètre écrit dans l'entrée du journal : ${added ? TEXTS.fr.added(added.length) : "non mesuré"}, ${limits ? `${limits.length} limite${limits.length > 1 ? "s" : ""}` : "limites non lues"}.`,
  },
  en: {
    usage: "usage: node .githooks/close.mjs [--check] [--fix] [<brief path>] [--logs <folder>]",
    noBrief: "closing: no active brief and no brief given",
    notClosing: (a) => `closing refused: activity ${a} — the closing mechanics run in CLOSING (\`--check\` reports without writing)`,
    path: (steps) => `Path to CLOSING, in order:\n${steps.map((s) => `  ${s}`).join("\n")}`,
    rerun: "`npx drwil verify --evidence` (the evidence is not from HEAD: renew it once the work is committed)",
    deleted: (b) => `brief deleted: ${b}`,
    indexLine: (f) => `index line removed: ${f}`,
    noIndexLine: (f, b) => `no index line to remove for ${b} in ${f} (line missing, or shared by several briefs: remove it by hand)`,
    toCreate: (c, b, id) =>
      `criterion « ${c} » still « contract to create »: write, in backticks at the end of this criterion (${b}), ${id}`,
    candidates: (ids) =>
      ids.length ? `the ID of the contract created (${ids.join(" or ")})` : "the contract's ID, once created in the registry",
    dead: (place, b) => `${place} cites ${b}, which will be deleted: cite the contract or the journal instead`,
    scopeReference: (place, b) => `${place} cites ${b}: its correction is outside the scope block committed in HEAD`,
    scopeExtension: (b, files) =>
      `Proposed scope block extension for ${b}, to explain and commit in a separate commit before correcting references (nothing is written):\n${files.map((f) => `  - ${f}`).join("\n")}`,
    bare: (place, n) => `${place}: \`${n}\` without a path, refused by check-docs — write its path from the root`,
    signals: "Before the commit, what would make the closing fail:",
    byHand: "to fix by hand (the box depends on several briefs, or the line has no marker)",
    clean: "Nothing would make the closing fail.",
    proposed:
      "Proposed corrections, nothing is written (`node .githooks/close.mjs --fix` applies them without closing; then `node .githooks/close.mjs` closes):",
    thenClose: "Closing to run next: `node .githooks/close.mjs` (in CLOSING).",
    alreadyDone: (proof, b, index) =>
      `closing already done: proof ${proof} written, brief ${b} removed, index line removed from ${index} — nothing is rewritten or recorded a second time`,
    applied: (n) => `corrections applied: ${n}`,
    warnings: "Warnings (non-blocking):",
    unreleased: (log, files) =>
      `${log}: the branch changes shipped code (${files}) without a line under « Unreleased » — if the workstream changes what the user sees, add it in the last increment of the BUILD (the CLOSING scope gate refuses the changelog)`,
    rest: "Left to the agent: the journal entry (decisions, limits answered « Record as intent » as intents), then the closing commit.",
    twice: (j, f, n) => `${j}: ${n} entries cite \`${f}\` — a reopened workstream updates its journal entry, it never adds a second one`,
    journalProof: (f) => `- **Closing proof**: \`${f}\`.`,
    journalAmbiguous: (j, f, n) => `${j}: ${n} entries match \`${f}\` — identify a single entry before closing`,
    journalRefused: (r) => `closing refused: the journal cannot be completed — ${r}`,
    journalAdmitted: (list) =>
      `- **Admitted as derived**: ${list.length} — ${list.map(([f, d]) => `\`${f}\` (case ${d.kind}, from \`${d.from}\`)`).join(", ")}.`,
    admitted: (list) =>
      `Admitted as derived on the branch, written in the journal entry: ${list.length} — ${list.map(([f, d]) => `${f} (case ${d.kind}, from ${d.from})`).join(", ")}`,
    notMeasured: {
      noBrief: "brief missing from the working copy",
      noBase: "main branch not found (DRWIL_BASE, origin/HEAD, origin/master, origin/main, master or main)",
      noCommit: "no commit of the branch since the main branch: version at the start unknown",
      absent: (base) => `brief not found at the merge base ${base}`,
      blockStart: "unreadable scope block in the brief at the start",
      blockNow: "unreadable scope block in the brief at closing",
    },
    added: (n) => `${n} path${n === 1 ? "" : "s"} added`,
    widening: ({ added, reason }, limits) =>
      `${added ? `${TEXTS.en.added(added.length)} to the scope block since the start${listed(added.map(plain))}` : `not measured, ${reason}`}; limits put to the human: ${limits ? `${limits.length}${answers(limits, "en", "no category")}` : "not read, the state does not follow this brief or is invalid"}.`,
    journalWidening: (said) => `- **Scope widening**: ${said}`,
    wideningNotice: (said) => `Scope widening, to be written in the journal entry at closing: ${said}`,
    wideningWritten: ({ added }, limits) =>
      `Scope widening written in the journal entry: ${added ? TEXTS.en.added(added.length) : "not measured"}, ${limits ? `${limits.length} limit${limits.length === 1 ? "" : "s"}` : "limits not read"}.`,
  },
};

export const texts = (root) => TEXTS[config(root).lang === "en" ? "en" : "fr"];
