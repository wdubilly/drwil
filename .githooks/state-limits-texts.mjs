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
    aloneRule:
      "Sans l'humain, seulement si le relecteur `.claude/agents/drwil-reviewer.md` est installé (sinon le sondage ci-dessus reste la règle) : une limite périphérique se note sans question, `node .githooks/weakening-accord.mjs limit docs/intentions/<nom>.md --category périphérique --fact '<fait>'`, puis sa fiche d'intention se commite seule. Une limite bloquante ou liée se traite dans le chantier (bloc scope élargi dans un commit séparé), puis la même commande avec sa catégorie : elle n'est acceptée que si `node .githooks/weakening.mjs` ne nomme aucun affaiblissement, sauf celui dont l'humain a accepté la puce exacte, et si le relecteur est d'accord sur le diff exact. Le relecteur : indexer le travail, lancer le sous-agent `drwil-reviewer` avec le seul chemin de la fiche, jamais le raisonnement de l'auteur, puis `node .githooks/weakening-accord.mjs record <accord|désaccord|doute> --digest <empreinte qu'il rend> --fact '<son fait>'` ; tout octet changé ensuite demande une nouvelle relecture. Affaiblissement, désaccord ou doute : l'humain, par le sondage. Un sous-agent qui ne peut pas lancer le relecteur s'arrête et le demande à la session principale.",
    categoryType: " ; category, facultative : blocking, related ou peripheral",
  },
  en: {
    categoryRule:
      "Category of an out-of-scope limit, how it relates to the workstream's problem: each question of the poll carries it, alone on its line, `Category: <blocking | related | peripheral> — <fact>` (under Copilot CLI, in the field's description); without it, the hook refuses the poll. blocking: the workstream cannot succeed without it (commit or check refused, criterion out of reach); related: same cause or same defect as the workstream's problem; peripheral: everything else. It rests on a fact and recommends nothing: the decision stays the human's. A subagent gives it, with its fact, for each limit of its list.",
    aloneRule:
      "Without the human, only if the reviewer `.claude/agents/drwil-reviewer.md` is installed (otherwise the poll above stays the rule): a peripheral limit is recorded without a question, `node .githooks/weakening-accord.mjs limit docs/intentions/<name>.md --category peripheral --fact '<fact>'`, then its intent brief is committed alone. A blocking or related limit is handled in the workstream (scope block widened in a separate commit), then the same command with its category: it is accepted only if `node .githooks/weakening.mjs` names no weakening, except one whose exact bullet the human accepted, and the reviewer agrees on the exact diff. The reviewer: stage the work, run the `drwil-reviewer` subagent with the brief's path alone, never the author's reasoning, then `node .githooks/weakening-accord.mjs record <agree|disagree|doubt> --digest <the digest it returns> --fact '<its fact>'`; any byte changed afterwards takes a new review. A weakening, a disagreement or a doubt: the human, by the poll. A subagent that cannot run the reviewer stops and asks the main session for it.",
    categoryType: "; category, optional: blocking, related or peripheral",
  },
};
