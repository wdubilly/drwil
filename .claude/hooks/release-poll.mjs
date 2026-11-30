// QUA-344 : l'accord de release depuis le chat. Le sondage `drwil-release`, préparé par
// `node .githooks/release-gesture.mjs poll` (module de release), est lu par le socle des sondages préparés
// (prepared-poll.mjs) : seule la réponse de l'humain dans le retour de l'outil enregistre l'accord, si ce qui
// serait publié est encore ce qui lui a été montré.
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { preparedPollHook, yesOrRefusal } from "./prepared-poll.mjs";

const QUESTION = /^drwil-release (v\S+) [0-9a-f]{64}\n/;

const TEXTS = {
  fr: {
    refused: "sondage de release refusé",
    none: "aucun accord enregistré, rien n'est publié",
    redo: "relancer `node .githooks/release-gesture.mjs poll` et poser son sondage tel quel, sans rien ajouter ni modifier",
    release: "version ou contenu à publier changés pendant la question",
    humain: "refus choisi par l'humain (« {d} ») : aucun accord enregistré, rien n'est publié.",
  },
  en: {
    refused: "release poll refused",
    none: "no agreement recorded, nothing is published",
    redo: "run `node .githooks/release-gesture.mjs poll` again and ask its poll as is, adding or changing nothing",
    release: "version or content to publish changed during the question",
    humain: "refusal chosen by the human (« {d} »): no agreement recorded, nothing is published.",
  },
};

/** Préparation liée à l'appel, consommée une fois ; l'accord n'est écrit que par le module de release. */
export function releaseHook(input, ctx) {
  return preparedPollHook(input, ctx, {
    header: "drwil-release",
    pattern: QUESTION,
    name: "release-poll",
    texts: TEXTS,
    load: async () => {
      const keeper = await import(pathToFileURL(join(ctx.root, ".githooks", "release-gesture-agreement.mjs")).href);
      // Le masquage du paquet, s'il est là, permet de garder la charge refusée ; sans lui, la cause seule.
      const drwil = await import("drwil").catch(() => null);
      return { ...keeper, redact: drwil?.redact };
    },
    prepare: async (keeper, _match, root) => keeper.releasePoll(root),
    confirm: async ({ mod: keeper, label, question, data, origin, root, refuse, tell }) => {
      const no = yesOrRefusal(question, label);
      if (no) {
        // Un « non » vaut aussi contre un accord antérieur resté sans publication.
        if (no.cause === "humain") keeper.withdrawIdle(root);
        return refuse(no);
      }
      const done = keeper.agreementFromPoll(root, data, { source: origin.source });
      if (!done) return refuse({ cause: "release" });
      if (done.code !== 0) return refuse({ cause: "erreur", detail: done.message }, done.message);
      tell(`✓ ${done.message}`);
      return 0;
    },
  });
}
