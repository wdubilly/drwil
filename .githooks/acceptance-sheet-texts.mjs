// Messages of the acceptance sheet (QUA-051, QUA-052) and of the release barrier (QUA-268), in the
// project's language. Imported by acceptance-sheet.mjs, which re-exports them.
import { config } from "./briefs.mjs";

const TEXTS = {
  fr: {
    title: "Fiche de recette — {0}",
    intro: "Version candidate {0} (commit `{1}`), du dernier tag définitif {2} à la candidate. Générée, jamais écrite à la main.",
    fromStart: "le début du dépôt",
    verdictHow:
      "Verdict (geste humain) : `node .githooks/release-verdict.mjs {0} --approve`, ou `--reserve <point>` / `--refuse <point>` pour chaque point concerné.",
    toValidate: "## À valider",
    nothing: "Aucun point à valider à la main dans cette version.",
    what: "Quoi",
    how: "Comment",
    kinds: { human: "critère humain", real: "pas encore essayé en réel", limit: "limite connue", attest: "attestation à refaire" },
    hows: {
      human: "L'essayer avec le tarball de la candidate et juger si le critère est tenu : seul un humain en juge.",
      real: "L'essayer en conditions réelles avec le tarball de la candidate.",
      limit: "Juger si cette limite est acceptable pour la version ; sinon, la refuser.",
      attest: "Relire la partie humaine du contrat ({0}) ; la confirmer reste un geste humain (`drwil attest {1}`).",
    },
    noPr: "PR non retrouvée",
    nonRegression: "## Non-régression (déjà prouvée : inutile de la retester)",
    verdict: "Verdict de `drwil verify` : {0}",
    unavailable: "non disponible (verify non exécuté : ce n'est pas un succès)",
    excused: "{0} — sans compter {1}, qui refuse le travail sur la branche principale, où toute release se crée",
    proven: "Contrats prouvés par un test : {0}",
    os: "OS testés par la CI (jobs réussis sur ce commit) : {0}",
    noOs: "aucun job réussi trouvé (CI en cours, absente ou gh indisponible)",
    prints: "Empreinte du tarball :",
    noPrint: "calculée à la création du tarball (rien de construit en --dry-run)",
    noTarball: "aucun paquet npm publiable : pas de tarball",
    gateOk: "[release] ✓ CI verte sur le commit {0} pour les OS exigés (release.requiredOs) : {1}",
    gateMissing:
      "CI verte manquante sur le commit {0} pour : {1} (release.requiredOs ; un job aux étapes de test sautées ne compte pas). Lancer le workflow à la main sur ce commit (`{2}`), attendre ces OS verts, puis relancer",
    gateUnreadable:
      "CI illisible sur le commit {0} (gh indisponible ou sans réponse) : {1} non vérifié(s) (release.requiredOs), jamais une release devinée verte. Vérifier gh, ou lancer le workflow (`{2}`), puis relancer",
    gateGitlab:
      "release.requiredOs renseigné : aucun OS testé n'est prouvable sur la CI GitLab (cette lecture est propre à GitHub) ; pour publier, vider release.requiredOs dans .drwil/ia-first.json",
    gateBad: "release.requiredOs vaut {0} dans .drwil/ia-first.json : une liste de libellés de runner (ex. « ubuntu-latest ») attendue",
    gateDryRun: "[release] ⚠ --dry-run : sans cette CI verte, la création serait refusée — {0}",
  },
  en: {
    title: "Acceptance sheet — {0}",
    intro: "Candidate version {0} (commit `{1}`), from the latest final tag {2} to the candidate. Generated, never written by hand.",
    fromStart: "the start of the repository",
    verdictHow:
      "Verdict (human gesture): `node .githooks/release-verdict.mjs {0} --approve`, or `--reserve <point>` / `--refuse <point>` for each point concerned.",
    toValidate: "## To validate",
    nothing: "No point to validate by hand in this version.",
    what: "What",
    how: "How",
    kinds: { human: "human criterion", real: "not tried for real yet", limit: "known limit", attest: "attestation to redo" },
    hows: {
      human: "Try it with the candidate's tarball and judge whether the criterion holds: only a human judges it.",
      real: "Try it for real with the candidate's tarball.",
      limit: "Judge whether this limit is acceptable for the version; otherwise, refuse it.",
      attest: "Reread the human part of the contract ({0}); confirming it stays a human gesture (`drwil attest {1}`).",
    },
    noPr: "PR not found",
    nonRegression: "## Non-regression (already proven: no need to test it again)",
    verdict: "`drwil verify` verdict: {0}",
    unavailable: "unavailable (verify not run: that is not a success)",
    excused: "{0} — not counting {1}, which refuses work on the main branch, where every release is created",
    proven: "Contracts proven by a test: {0}",
    os: "OS tested by the CI (successful jobs on this commit): {0}",
    noOs: "no successful job found (CI running, absent or gh unavailable)",
    prints: "Tarball fingerprint:",
    noPrint: "computed when the tarball is built (nothing built in --dry-run)",
    noTarball: "no publishable npm package: no tarball",
    gateOk: "[release] ✓ green CI on commit {0} for the required OS (release.requiredOs): {1}",
    gateMissing:
      "no green CI on commit {0} for: {1} (release.requiredOs; a job whose test steps were skipped does not count). Run the workflow by hand on this commit (`{2}`), wait for these OS to be green, then run again",
    gateUnreadable:
      "CI unreadable on commit {0} (gh unavailable or not answering): {1} not checked (release.requiredOs), never a release guessed green. Check gh, or run the workflow (`{2}`), then run again",
    gateGitlab:
      "release.requiredOs is set: no tested OS can be proven on GitLab CI (that reading is GitHub only); to publish, empty release.requiredOs in .drwil/ia-first.json",
    gateBad: 'release.requiredOs is {0} in .drwil/ia-first.json: a list of runner labels (e.g. "ubuntu-latest") expected',
    gateDryRun: "[release] ⚠ --dry-run: without this green CI, the creation would be refused — {0}",
  },
};

export const fill = (message, ...values) => message.replace(/\{(\d)\}/g, (_, i) => values[i]);

/** Messages in the project's language (French by default). */
export function sheetTexts(root) {
  return TEXTS[config(root).lang === "en" ? "en" : "fr"];
}
