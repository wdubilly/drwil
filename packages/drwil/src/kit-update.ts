// Mise à jour du kit d'un projet équipé (QUA-206, QUA-237) : `init` coupe une branche dédiée depuis la branche
// principale, applique la mise à jour et la commite lui-même, pour que la barrière de périmètre ne bloque pas le projet.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fill, projectLang, type MessageLang } from "./i18n.js";
import { hooksPath } from "./essentials.js";
import { readInstall, readManifest } from "./manifest.js";
import { readConfig } from "./config.js";
import { shardsPoints } from "./doctor-shards.js";
import { staleFingerprints } from "./doctor-checks.js";
import { COMPLETED_PATH } from "./manifest-completed.js";
import { repathConfig } from "./guarantees-e2e-tools.js";
import { cutBranch, firstLines, run, tryGit } from "./kit-update-branch.js";
import { stageKit, twoPassesNotice } from "./kit-update-package.js";

export const UPDATE_BRANCH = "workstream/kit-update";
/** Trailer et variable que la barrière de périmètre reconnaît (scope-gate-kit.mjs, livré par le gabarit). */
const TRAILER = "Drwil-Kit-Update";
const ENV = "DRWIL_KIT_UPDATE";

/** Messages of a commit made by `init` on its own branch: an update (here) or an installation (kit-install.ts). */
export type KitTexts = (typeof TEXTS)["en"];

export interface UpdatePlan {
  branch: string;
  /** Null: no main branch yet, `init` goes on on the installation of a new repository (kit-install.ts). */
  main: string | null;
  /** Branche sur laquelle l'utilisateur se trouvait, où revenir si rien ne change ; `branch` elle-même : `init` y continue. */
  from: string;
  /** `package.json` and its lock file when `npm install -D drwil` modified them: they go with the kit (kit-update-package.ts). */
  carried: string[];
  previousVersion: string | null;
  /** QUA-141: the installed engine predates this kit's per-check fingerprint: the first pass after the update replays every check. */
  firstFullPass?: boolean;
  texts: Record<MessageLang, KitTexts>;
  subject: (lang: MessageLang, version: string) => string;
}

const TEXTS = {
  fr: {
    refused: "Mise à jour refusée, rien n'a été modifié",
    identity:
      "Mise à jour refusée, rien n'a été modifié : aucune identité git pour commiter la mise à jour. Régler `git config user.name` et `git config user.email`, puis relancer `npx drwil init`.",
    behind:
      "Mise à jour refusée, rien n'a été modifié : la branche « {0} » est en retard sur le distant. La mettre à jour d'abord : `git fetch origin && git checkout {0} && git merge --ff-only origin/{0}`, puis relancer `npx drwil init`.",
    exists:
      "Mise à jour refusée, rien n'a été modifié : la branche « {0} » existe déjà (mise à jour précédente non fusionnée). La fusionner ou la supprimer (`git branch -D {0}`), puis relancer `npx drwil init`.",
    checkout: "Mise à jour refusée, rien n'a été modifié : la branche « {0} » n'a pas pu être créée ({1}).",
    noMain:
      "⚠ branche principale introuvable (origin/HEAD, master, main) : la mise à jour reste dans l'arbre de travail, sans commit ni branche dédiée.",
    upToDate: "Kit déjà à jour : rien à commiter, retour sur la branche « {0} ».",
    committing: "Commit de la mise à jour en cours : les hooks du projet jouent leurs contrôles, sans délai imposé…",
    committed: "Fait : mise à jour du kit vers {0} commitée sur la branche « {1} » (créée depuis « {2} »), {3} fichier(s).",
    notCommitted:
      "⚠ Mise à jour appliquée sur la branche « {0} » mais commit non fait ({1}) : les fichiers sont dans l'arbre de travail, à commiter une fois la cause levée.",
    decide: "Reste à décider : relire la mise à jour, puis la fusionner par une pull request.",
    drift:
      "Reste à décider : {0} fichier(s) modifié(s) à la main n'ont pas été réécrits — `npx drwil init` dans un terminal propose le diff de chacun.",
    next: "Commande suivante : `git push -u origin {0}`, puis `gh pr create --base {1}` ; une fois fusionnée, `git checkout {1}`.",
    hooks: "Les hooks du projet sont gérés par un autre outil (core.hooksPath = {0}) : ils jugent ce commit à leur façon.",
    shards: "Reste à décider : {0} — {1}. La mise à jour n'y écrit rien : lancer `npx drwil doctor --fix`.",
  },
  en: {
    refused: "Update refused, nothing was changed",
    identity:
      "Update refused, nothing was changed: no git identity to commit the update. Set `git config user.name` and `git config user.email`, then run `npx drwil init` again.",
    behind:
      'Update refused, nothing was changed: branch "{0}" is behind the remote. Bring it up to date first: `git fetch origin && git checkout {0} && git merge --ff-only origin/{0}`, then run `npx drwil init` again.',
    exists:
      'Update refused, nothing was changed: branch "{0}" already exists (an earlier update that was not merged). Merge or delete it (`git branch -D {0}`), then run `npx drwil init` again.',
    checkout: 'Update refused, nothing was changed: branch "{0}" could not be created ({1}).',
    noMain:
      "⚠ main branch not found (origin/HEAD, master, main): the update stays in the working tree, with no commit or dedicated branch.",
    upToDate: 'Kit already up to date: nothing to commit, back on branch "{0}".',
    committing: "Committing the update: the project's hooks run their checks, with no time limit…",
    committed: 'Done: kit update to {0} committed on branch "{1}" (created from "{2}"), {3} file(s).',
    notCommitted:
      '⚠ Update applied on branch "{0}" but not committed ({1}): the files are in the working tree, to be committed once the cause is fixed.',
    decide: "Left to decide: review the update, then merge it through a pull request.",
    drift: "Left to decide: {0} file(s) modified by hand were not rewritten — `npx drwil init` in a terminal offers the diff of each.",
    next: "Next command: `git push -u origin {0}`, then `gh pr create --base {1}`; once merged, `git checkout {1}`.",
    hooks: "The project's hooks are managed by another tool (core.hooksPath = {0}): they judge this commit their own way.",
    shards: "Left to decide: {0} — {1}. The update writes nothing to it: run `npx drwil doctor --fix`.",
  },
};

/** QUA-141: an update only (the installation has no verdicts recorded yet), hence not in KitTexts. */
const FIRST_FULL_PASS: Record<MessageLang, string> = {
  fr: "Première passe complète, puis reprise des verdicts : l'empreinte de chaque contrôle a changé de calcul, la prochaine passe rejoue donc tous les contrôles une fois — ce n'est pas une régression.",
  en: "First full pass, then reuse of verdicts: each check's fingerprint is computed differently, so the next pass replays every check once — not a regression.",
};

/** An update of an equipped project (a manifest) in a git repository; a first install is prepared by kit-install.ts. */
export function prepareUpdate(dir: string): UpdatePlan | null {
  if (!existsSync(join(dir, ".git")) || !Object.keys(readManifest(dir)).length) return null;
  const cut = cutBranch(dir, UPDATE_BRANCH, TEXTS[projectLang(dir)], projectLang(dir));
  const previousVersion = readInstall(dir)?.version ?? null;
  const subject = (lang: MessageLang, version: string) =>
    `${lang === "fr" ? "Mise à jour du kit drwil" : "Update the drwil kit"}: ${previousVersion ?? "?"} → ${version}`;
  const firstFullPass = staleFingerprints(dir);
  return cut && { ...cut, previousVersion, firstFullPass, texts: TEXTS, subject };
}

/** Commits the kit on its branch (hooks included, the scope gate recognises it by its manifest), then says what was done. */
export function finishUpdate(dir: string, lang: MessageLang, plan: UpdatePlan, version: string, drifted: number): void {
  const T = plan.texts[lang];
  const left = stageKit(dir, plan.carried, lang).held;
  // QUA-141: computed on what the commit holds, as the scope gate recomputes them (QUA-238); a new file left out of it would
  // be counted here and not by the gate: the next update rewrites them.
  if (left.every((f) => tryGit(dir, ["cat-file", "-e", `HEAD:${f}`]) !== null)) repathConfig(dir, lang);
  const { held, notice } = stageKit(dir, plan.carried, lang);
  const changed = run(dir, ["diff", "--cached", "--name-status"]);
  // The note of the files the last pass completed (QUA-244), dropped by this one, is not worth a commit alone.
  if (!changed || changed === `D\t${COMPLETED_PATH}`) {
    // Never the files left out of the commit: the user's own change would be lost.
    run(dir, ["checkout", "--quiet", "HEAD", "--", ".", ...held.map((f) => `:(exclude)${f}`)]);
    // An installation not merged yet, continued on its own branch (QUA-206): nothing to go back to, nothing to delete.
    if (plan.from !== plan.branch) {
      run(dir, ["checkout", "--quiet", plan.from]);
      run(dir, ["branch", "-D", plan.branch]);
    }
    console.log(fill(T.upToDate, plan.from));
    if (notice) console.log(notice);
    return;
  }
  const twoPasses = plan.main && twoPassesNotice(dir, plan.main, plan.branch, lang);
  try {
    console.log(T.committing);
    // No time limit (QUA-237): the project's hooks may take minutes; their output is shown as they run.
    execFileSync("git", ["commit", "--quiet", "-m", plan.subject(lang, version), "-m", `${TRAILER}: ${version}`], {
      cwd: dir,
      stdio: ["ignore", "inherit", "inherit"],
      env: { ...process.env, [ENV]: version },
    });
    console.log(fill(T.committed, version, plan.branch, plan.main, changed.split("\n").length));
    if (notice && !held.length) console.log(notice);
  } catch (e) {
    console.warn(fill(T.notCommitted, plan.branch, firstLines(e)));
  }
  if (held.length) console.log(notice);
  if (twoPasses) console.log(twoPasses);
  // Never written here: the scope gate (QUA-238) admits a changed check's `paths` only; `doctor --fix` sets the shards.
  for (const p of shardsPoints(dir, readConfig(dir)?.checks, lang)) console.log(fill(T.shards, p.label, p.detail));
  const hooks = hooksPath(dir);
  if (hooks && hooks !== ".githooks") console.log(fill(T.hooks, hooks));
  if (drifted) console.log(fill(T.drift, drifted));
  if (plan.firstFullPass) console.log(FIRST_FULL_PASS[lang]);
  console.log(T.decide);
  console.log(fill(T.next, plan.branch, plan.main));
}
