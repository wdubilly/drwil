// Git à l'installation du kit (QUA-206) : dépôt neuf créé et commité, hooks activés (`setupGit`) ; dans un dépôt qui a
// déjà des commits, sans commit la barrière de périmètre refusait l'installation en SCOPING : `init` coupe sa branche
// depuis la branche principale, comme pour la mise à jour (kit-update.ts), et y commite le kit avec le trailer que la
// barrière reconnaît par le manifeste (QUA-238). Relancé avant la fusion, `init` continue sur la branche en cours.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { hooksPath } from "./essentials.js";
import { commitKit } from "./install.js";
import { prepareUpdate, type KitTexts, type UpdatePlan } from "./kit-update.js";
import { assertCommittable, cutBranch, hasKit, mainBranch, onlyInstall, tryGit } from "./kit-update-branch.js";
import { readManifest } from "./manifest.js";
import { fill, projectLang, type MessageLang } from "./i18n.js";

// Branche de l'installation, dépôt neuf (`setupGit`) ou existant : jamais de commit direct sur la branche principale.
export const INSTALL_BRANCH = "workstream/kit-installation";

const GIT_TEXTS = {
  fr: {
    noGit: "⚠ git introuvable : dépôt et hooks non configurés (lancer `git init` puis `git config core.hooksPath .githooks`).",
    noRepo: "⚠ pas de dépôt git : hooks non activés (lancer `git config core.hooksPath .githooks` après `git init`).",
    repoCreated: "Dépôt git initialisé, branche « {0} » créée (jamais de commit direct sur master/main).",
    hooksEnabled: "Hooks activés (core.hooksPath = .githooks).",
    hooksKept: "core.hooksPath déjà réglé ({0}) : gardé tel quel, les hooks drwil n'y tournent que s'ils y sont appelés (voir ci-dessous).",
  },
  en: {
    noGit: "⚠ git not found: repository and hooks not configured (run `git init` then `git config core.hooksPath .githooks`).",
    noRepo: "⚠ no git repository: hooks not enabled (run `git config core.hooksPath .githooks` after `git init`).",
    repoCreated: 'Git repository initialised, branch "{0}" created (never a direct commit on master/main).',
    hooksEnabled: "Hooks enabled (core.hooksPath = .githooks).",
    hooksKept: "core.hooksPath already set ({0}): kept as it is, drwil hooks only run if called from there (see below).",
  },
};

/** The kit is committed on the installation branch before the hooks in a new repository, created here (`allowInit`) or `empty`; then they are enabled. */
export function setupGit(targetDir: string, allowInit: boolean, lang: MessageLang, empty = false): void {
  const T = GIT_TEXTS[lang];
  const git = (...args: string[]) => execFileSync("git", args, { cwd: targetDir, stdio: "pipe" }).toString().trim();
  try {
    git("--version");
  } catch {
    console.warn(T.noGit);
    return;
  }
  const absent = !existsSync(join(targetDir, ".git"));
  if (absent && !allowInit) {
    console.warn(T.noRepo);
    return;
  }
  if (absent) git("init");
  if (absent || empty) {
    // Before any commit: never on master/main (see QUA-017, no more bootstrap exception).
    git("symbolic-ref", "HEAD", `refs/heads/${INSTALL_BRANCH}`);
    if (absent) console.log(fill(T.repoCreated, INSTALL_BRANCH));
    commitKit(lang, INSTALL_BRANCH, git);
  }
  // A hook manager of the project (husky, lefthook…) is never switched off: findGaps() reports the
  // drwil hooks to call from it.
  const current = hooksPath(targetDir);
  if (current && current !== ".githooks") {
    console.log(fill(T.hooksKept, current));
    return;
  }
  git("config", "core.hooksPath", ".githooks");
  // commit-msg is deliberately shipped non-executable: without this setting, git repeats the same
  // warning at every commit, permanent noise.
  git("config", "advice.ignoredHook", "false");
  console.log(T.hooksEnabled);
}

const TEXTS: Record<MessageLang, KitTexts> = {
  fr: {
    refused: "Installation refusée, rien n'a été modifié",
    identity:
      "Installation refusée, rien n'a été modifié : aucune identité git pour commiter le kit. Régler `git config user.name` et `git config user.email`, puis relancer `npx drwil init`.",
    behind:
      "Installation refusée, rien n'a été modifié : la branche « {0} » est en retard sur le distant. La mettre à jour d'abord : `git fetch origin && git checkout {0} && git merge --ff-only origin/{0}`, puis relancer `npx drwil init`.",
    exists:
      "Installation refusée, rien n'a été modifié : la branche « {0} » existe déjà (installation précédente non fusionnée). La fusionner ou la supprimer (`git branch -D {0}`), puis relancer `npx drwil init`.",
    checkout: "Installation refusée, rien n'a été modifié : la branche « {0} » n'a pas pu être créée ({1}).",
    noMain:
      "⚠ branche principale introuvable (origin/HEAD, master, main) : l'installation reste dans l'arbre de travail, sans commit ni branche dédiée.",
    upToDate: "Rien à commiter, retour sur la branche « {0} ».",
    committing: "Commit de l'installation en cours : les hooks du projet jouent leurs contrôles, sans délai imposé…",
    committed: "Fait : kit {0} installé et commité sur la branche « {1} » (créée depuis « {2} »), {3} fichier(s).",
    notCommitted:
      "⚠ Kit installé sur la branche « {0} » mais commit non fait ({1}) : les fichiers sont dans l'arbre de travail, à commiter une fois la cause levée.",
    decide: "Reste à décider : relire l'installation, puis la fusionner par une pull request.",
    drift:
      "Reste à décider : {0} fichier(s) déjà présent(s) n'ont pas été réécrits — `npx drwil init` dans un terminal propose le diff de chacun.",
    next: "Commande suivante : `git push -u origin {0}`, puis `gh pr create --base {1}` ; une fois fusionnée, `git checkout {1}`.",
    hooks: "Les hooks du projet sont gérés par un autre outil (core.hooksPath = {0}) : ils jugent ce commit à leur façon.",
    shards: "Reste à décider : {0} — {1}. L'installation n'y écrit rien : lancer `npx drwil doctor --fix`.",
  },
  en: {
    refused: "Installation refused, nothing was changed",
    identity:
      "Installation refused, nothing was changed: no git identity to commit the kit. Set `git config user.name` and `git config user.email`, then run `npx drwil init` again.",
    behind:
      'Installation refused, nothing was changed: branch "{0}" is behind the remote. Bring it up to date first: `git fetch origin && git checkout {0} && git merge --ff-only origin/{0}`, then run `npx drwil init` again.',
    exists:
      'Installation refused, nothing was changed: branch "{0}" already exists (an earlier installation that was not merged). Merge or delete it (`git branch -D {0}`), then run `npx drwil init` again.',
    checkout: 'Installation refused, nothing was changed: branch "{0}" could not be created ({1}).',
    noMain:
      "⚠ main branch not found (origin/HEAD, master, main): the installation stays in the working tree, with no commit or dedicated branch.",
    upToDate: 'Nothing to commit, back on branch "{0}".',
    committing: "Committing the installation: the project's hooks run their checks, with no time limit…",
    committed: 'Done: kit {0} installed and committed on branch "{1}" (created from "{2}"), {3} file(s).',
    notCommitted:
      '⚠ Kit installed on branch "{0}" but not committed ({1}): the files are in the working tree, to be committed once the cause is fixed.',
    decide: "Left to decide: review the installation, then merge it through a pull request.",
    drift: "Left to decide: {0} file(s) already present were not rewritten — `npx drwil init` in a terminal offers the diff of each.",
    next: "Next command: `git push -u origin {0}`, then `gh pr create --base {1}`; once merged, `git checkout {1}`.",
    hooks: "The project's hooks are managed by another tool (core.hooksPath = {0}): they judge this commit their own way.",
    shards: "Left to decide: {0} — {1}. The installation writes nothing to it: run `npx drwil doctor --fix`.",
  },
};

const subject = (lang: MessageLang, version: string) =>
  `${lang === "fr" ? "Installation du kit drwil" : "Install the drwil kit"} ${version}`;

// `init` relancé sur une installation non fusionnée : ce qui diffère d'une installation.
const CONTINUED = {
  fr: {
    detached: `Installation refusée, rien n'a été modifié : HEAD est détachée sur une installation pas encore fusionnée, aucune branche ne porterait la suite. Revenir sur sa branche (\`git checkout <branche>\`, « ${INSTALL_BRANCH} » par défaut), puis relancer \`npx drwil init\`.`,
    behind:
      "Installation refusée, rien n'a été modifié : la branche « {0} » est en retard sur le distant, l'installation y est peut-être déjà fusionnée. La mettre à jour d'abord, sans quitter cette branche : `git fetch origin {0}:{0}`, puis relancer `npx drwil init`.",
    upToDate: "Kit déjà à jour : rien à commiter, la branche « {0} » porte toujours l'installation à fusionner.",
    committed:
      "Fait : kit {0} commité sur la branche « {1} », à la suite de l'installation pas encore fusionnée dans « {2} », {3} fichier(s).",
  },
  en: {
    detached: `Installation refused, nothing was changed: HEAD is detached on an installation not merged yet, no branch would carry what follows. Go back to its branch (\`git checkout <branch>\`, "${INSTALL_BRANCH}" by default), then run \`npx drwil init\` again.`,
    behind:
      'Installation refused, nothing was changed: branch "{0}" is behind the remote, the installation may already be merged there. Bring it up to date first, without leaving this branch: `git fetch origin {0}:{0}`, then run `npx drwil init` again.',
    upToDate: 'Kit already up to date: nothing to commit, branch "{0}" still carries the installation to merge.',
    committed: 'Done: kit {0} committed on branch "{1}", on top of the installation not yet merged into "{2}", {3} file(s).',
  },
};
const continuedTexts = { fr: { ...TEXTS.fr, ...CONTINUED.fr }, en: { ...TEXTS.en, ...CONTINUED.en } };
// La même suite dans un dépôt neuf, encore sans branche principale : la marche est de la créer. Jamais un refus de plus
// (`notClean`) : un projet neuf a du code que la barrière lui interdit encore de commiter.
const ALONE = {
  fr: {
    committed: "Fait : kit {0} commité sur « {1} », à la suite de l'installation (aucune branche principale trouvée), {3} fichier(s).",
    notClean:
      "⚠ Changement non commité à la suite de l'installation : il faut un arbre propre (hors `package.json` et `package-lock.json` où seul drwil change) et une identité git.",
    decide: "Reste à décider : relire l'installation, puis choisir la branche principale.",
    next: "Commande suivante : `git branch main` crée la branche principale depuis « {0} » ; si le projet en a déjà une sous un autre nom, y fusionner « {0} » par une pull request.",
  },
  en: {
    notClean:
      "⚠ Change not committed on top of the installation: it takes a clean tree (`package.json` and `package-lock.json` where only drwil changes aside) and a git identity.",
    committed: 'Done: kit {0} committed on branch "{1}", on top of the installation (no main branch found), {3} file(s).',
    decide: "Left to decide: review the installation, then choose the main branch.",
    next: 'Next command: `git branch main` creates the main branch from "{0}"; if the project already has one under another name, merge "{0}" into it through a pull request.',
  },
};
const aloneTexts = { fr: { ...continuedTexts.fr, ...ALONE.fr }, en: { ...continuedTexts.en, ...ALONE.en } };
const continuedSubject = (lang: MessageLang, version: string) =>
  `${lang === "fr" ? "Installation du kit drwil complétée" : "drwil kit installation completed"} (${version})`;

/**
 * The kit is in the current branch but not in the main branch yet: `init` goes on there, with the project's settings,
 * instead of starting again from a main branch that does not have them. Null: any other case.
 */
function continueInstall(dir: string): UpdatePlan | null {
  const main = mainBranch(dir);
  if (!hasKit(dir, "HEAD") || (main ? hasKit(dir, `refs/heads/${main}`) : !onlyInstall(dir, INSTALL_BRANCH))) return null;
  const lang = projectLang(dir);
  const texts = main ? continuedTexts : aloneTexts;
  const branch = tryGit(dir, ["symbolic-ref", "--quiet", "--short", "HEAD"]);
  if (!branch) throw new Error(texts[lang].detached);
  try {
    const carried = assertCommittable(dir, main, main ? "HEAD" : branch, texts[lang], lang);
    return { branch, main, from: branch, carried, previousVersion: null, texts, subject: continuedSubject };
  } catch (e) {
    if (main) throw e;
    console.warn(ALONE[lang].notClean);
    return null;
  }
}

/**
 * Before anything is written: the commit `init` will make, on the branch of an installation not merged yet, or on its
 * own branch, an update of an equipped project or the first installation in a repository that already has commits (no
 * manifest); null otherwise (no repository, a repository `init` creates itself, no commit yet).
 */
export function prepareKitCommit(dir: string, lang: MessageLang): UpdatePlan | null {
  if (!existsSync(join(dir, ".git"))) return null;
  const plan = continueInstall(dir) ?? prepareUpdate(dir);
  if (plan || Object.keys(readManifest(dir)).length) return plan;
  const cut = cutBranch(dir, INSTALL_BRANCH, TEXTS[lang], lang, true);
  return cut && { ...cut, previousVersion: null, texts: TEXTS, subject };
}
