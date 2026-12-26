// Words and texts of a limit's category (QUA-358, QUA-359): how the limit relates to the workstream's problem, set by
// the agent on a fact in each question of the limits poll (`drwil-limite`). Apart from state-messages-*.mjs, which are
// full; no import, so that the poll, the state's shape and its context all read the same words.

/** The three categories, in both languages: what the poll's question says, and what the reminders list. */
export const LIMIT_CATEGORIES = {
  fr: { blocking: "bloquant", related: "lié", peripheral: "périphérique" },
  en: { blocking: "blocking", related: "related", peripheral: "peripheral" },
};

export const LIMIT_TEXTS = {
  fr: {
    categoryRule:
      "Catégorie d'une limite hors cadre, son lien avec le problème du chantier : chaque question du sondage la porte, seule sur sa ligne, `Catégorie : <bloquant | lié | périphérique> — <fait>` (sous Copilot CLI, dans la description du champ) ; sans elle, le hook refuse le sondage. bloquant : le chantier ne peut pas aboutir sans (commit ou contrôle refusé, critère inatteignable) ; lié : même cause ou même défaut que le problème du chantier ; périphérique : tout le reste. Elle s'appuie sur un fait et ne recommande rien : la décision reste celle de l'humain. Un sous-agent la donne, avec son fait, pour chaque limite de sa liste.",
    categoryType: " ; category, facultative : blocking, related ou peripheral",
  },
  en: {
    categoryRule:
      "Category of an out-of-scope limit, how it relates to the workstream's problem: each question of the poll carries it, alone on its line, `Category: <blocking | related | peripheral> — <fact>` (under Copilot CLI, in the field's description); without it, the hook refuses the poll. blocking: the workstream cannot succeed without it (commit or check refused, criterion out of reach); related: same cause or same defect as the workstream's problem; peripheral: everything else. It rests on a fact and recommends nothing: the decision stays the human's. A subagent gives it, with its fact, for each limit of its list.",
    categoryType: "; category, optional: blocking, related or peripheral",
  },
};
