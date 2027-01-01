// `package.json` et `package-lock.json` que `npm install -D drwil` vient de modifier (QUA-237, QUA-206) : `init` les commite
// avec le kit quand seul drwil y change. Le contenu est jugé par la barrière livrée elle-même (scope-gate-package.mjs,
// QUA-238), jamais par une copie de sa règle ; ce qu'elle refuserait est refusé ici avant d'écrire, ou laissé dans l'arbre.
import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { readConfig } from "./config.js";
import { hookTextAt } from "./hook-files.js";
import { fill, type MessageLang } from "./i18n.js";

type Texts = Record<string, string | null>;
type Gate = {
  PACKAGE_FILES: string[];
  packageProblems: (before: Texts, after: Texts) => Record<string, string[]>;
  packageText: (root: string, rev: string | null, file: string) => string | null;
};
type KitGate = { nonKitFiles: (root: string, before: string, after: string | null, files: string[]) => string[] };
const hook = (name: string) => import(new URL(`../templates/common/base/.githooks/${name}`, import.meta.url).href);
const { PACKAGE_FILES, packageProblems, packageText }: Gate = await hook("scope-gate-package.mjs");
const { nonKitFiles }: KitGate = await hook("scope-gate-kit.mjs");

const OTHER_LOCKS = ["pnpm-lock.yaml", "yarn.lock"];
const MODULES = "node_modules/";

// `{0}` of a refusal: its opening words, an update's or an installation's (`refused`, KitTexts).
const TEXTS = {
  fr: {
    colon: " : ",
    dirty:
      "{0} : l'arbre de travail n'est pas propre ({1}). Commiter ou remiser ces changements (`git stash`), puis relancer `npx drwil init`.",
    modules:
      "`node_modules/` n'est pas ignoré par git : ajouter la ligne `node_modules/` au `.gitignore` et commiter ce fichier sur « {0} » (ou l'ajouter à `.git/info/exclude`, pour ce clone seul), puis relancer `npx drwil init`.",
    content:
      "{0} : `init` ne commite `package.json` et `package-lock.json` avec le kit que si seul drwil y change ({1}). Retirer ces autres changements ou les commiter à part (projet déjà équipé : dans un chantier), puis relancer `npx drwil init`.",
    npm: "Si seul `npm install -D drwil` a été lancé, npm n'est sans doute pas de la version qui a écrit ce verrou, et il en réécrit d'autres entrées : remiser (`git stash push -u -- {0}`), refaire `npm install -D drwil` avec la version de Node et de npm du projet (celle de sa CI), puis relancer.",
    json: "JSON illisible ou clé en double",
    moved:
      "{0} : {1} diffère entre la branche en cours et « {2} », d'où part le commit du kit. Remiser ces changements (`git stash push -u -- {3}`), passer sur « {2} » (`git checkout {2}`), y refaire `npm install -D`, puis relancer `npx drwil init`.",
    lockUpdate:
      "{0} : {1} modifié, et `init` ne commite que le verrou de npm. Remiser (`git stash push -u -- {2}`), lancer `npx drwil init`, puis reprendre (`git stash pop`) : ces fichiers se commitent dans un chantier dont le bloc scope les liste.",
    lockInstall:
      '{0} : {1} modifié, et `init` ne commite que le verrou de npm. Commiter d\'abord sur « {3} » (`git add {2} && git commit -m "Ajout de drwil"`), puis relancer `npx drwil init`.',
    carried: "{0} commité(s) avec le kit : seul drwil y change.",
    guard:
      "{0} laissé(s) modifié(s) dans l'arbre, hors du commit : la barrière de périmètre déjà en place, que la CI rejoue, ne sait pas encore les admettre. Rien à faire maintenant : une fois ce commit fusionné, la mise à jour suivante les commitera avec elle ; avant, il faut un chantier dont le bloc scope les liste.",
    noUpdate:
      "{0} laissé(s) modifié(s) dans l'arbre : le kit ne change pas, et la barrière de périmètre n'admet ces fichiers qu'avec lui. La mise à jour suivante les commitera avec elle ; avant, il faut un chantier dont le bloc scope les liste.",
    twoPasses:
      "⚠ CI GitHub ajoutée dans la même passe que la mise à jour : celle de la pull request échouera, car elle rejoue le contrôle de la carte de « {0} », qui exige encore `.github/workflows/` dans la carte. Faire deux passes : `git checkout {0} && git branch -D {1}`, `npx drwil init` sans `--ci`, fusionner, puis `npx drwil init --ci github`.",
  },
  en: {
    colon: ": ",
    dirty: "{0}: the working tree is not clean ({1}). Commit or stash those changes (`git stash`), then run `npx drwil init` again.",
    modules:
      '`node_modules/` is not ignored by git: add the line `node_modules/` to `.gitignore` and commit that file on "{0}" (or add it to `.git/info/exclude`, for this clone only), then run `npx drwil init` again.',
    content:
      "{0}: `init` commits `package.json` and `package-lock.json` with the kit only when nothing but drwil changes in them ({1}). Drop those other changes or commit them separately (project already equipped: in a workstream), then run `npx drwil init` again.",
    npm: "If only `npm install -D drwil` was run, npm is probably not the version that wrote this lock file, and it rewrites other entries of it: stash (`git stash push -u -- {0}`), run `npm install -D drwil` again with the project's version of Node and npm (its CI's), then start over.",
    json: "unreadable JSON or duplicate key",
    moved:
      '{0}: {1} differs between the current branch and "{2}", which the kit commit starts from. Stash those changes (`git stash push -u -- {3}`), switch to "{2}" (`git checkout {2}`), run `npm install -D` again there, then `npx drwil init`.',
    lockUpdate:
      "{0}: {1} is modified, and `init` only commits npm's lock file. Stash (`git stash push -u -- {2}`), run `npx drwil init`, then take them back (`git stash pop`): these files go in with a workstream whose scope block lists them.",
    lockInstall:
      '{0}: {1} is modified, and `init` only commits npm\'s lock file. Commit first, on "{3}" (`git add {2} && git commit -m "Add drwil"`), then run `npx drwil init` again.',
    carried: "{0} committed with the kit: only drwil changes in them.",
    guard:
      "{0} left modified in the working tree, out of the commit: the scope gate already in place, which CI replays, cannot admit them yet. Nothing to do now: once this commit is merged, the next update commits them with it; before that, it takes a workstream whose scope block lists them.",
    noUpdate:
      "{0} left modified in the working tree: the kit does not change, and the scope gate only admits these files with it. The next update commits them with it; before that, it takes a workstream whose scope block lists them.",
    twoPasses:
      '⚠ GitHub CI added in the same pass as the update: the pull request\'s CI will fail, since it replays the map check of "{0}", which still requires `.github/workflows/` in the map. Do it in two passes: `git checkout {0} && git branch -D {1}`, `npx drwil init` without `--ci`, merge, then `npx drwil init --ci github`.',
  },
};

const git = (dir: string, args: string[]): string => execFileSync("git", args, { cwd: dir, stdio: "pipe", maxBuffer: 1 << 30 }).toString();
const named = (files: string[]) => files.map((f) => `\`${f}\``).join(", ");
const listed = (files: string[]) => files.slice(0, 5).join(", ") + (files.length > 5 ? `… +${files.length - 5}` : "");

/** Text of `file` in the working tree: null when absent, "" (never valid) when it is not a regular file. */
function onDisk(dir: string, file: string): string | null {
  const stat = lstatSync(join(dir, file), { throwIfNoEntry: false });
  if (!stat) return null;
  return stat.isFile() ? readFileSync(join(dir, file), "utf8") : "";
}

/**
 * The two files modified in the working tree, to go with a commit cut from `base` (`main` named to the user); none on a
 * clean tree. Refuses any other change, naming it, before anything is written. `refused`: opening words of the message.
 */
export function carriedFiles(dir: string, base: string, main: string, refused: string, lang: MessageLang): string[] {
  const T = TEXTS[lang];
  const dirty = git(dir, ["status", "--porcelain", "-z", "--no-renames", "--untracked-files=normal"])
    .split("\0")
    .filter(Boolean)
    .map((l) => l.slice(3));
  const others = dirty.filter((f) => !PACKAGE_FILES.includes(f));
  const locks = others.filter((f) => OTHER_LOCKS.includes(f));
  if (locks.length && locks.length === others.length) {
    const equipped = packageText(dir, "HEAD", ".drwil/installed-files.json") !== null;
    throw new Error(fill(equipped ? T.lockUpdate : T.lockInstall, refused, locks.join(", "), dirty.join(" "), main));
  }
  const modules = others.includes(MODULES) ? fill(T.modules, main) : null;
  if (modules && others.length === 1) throw new Error(`${refused}${T.colon}${modules}`);
  if (others.length) throw new Error([fill(T.dirty, refused, listed(others)), modules].filter(Boolean).join(" "));
  const carried = PACKAGE_FILES.filter((f) => dirty.includes(f));
  if (!carried.length) return [];
  // Git carries a modified file from one branch to the other only when both hold the same version of it.
  const moved = carried.filter((f) => packageText(dir, "HEAD", f) !== packageText(dir, base, f));
  if (moved.length) throw new Error(fill(T.moved, refused, moved.join(", "), main, carried.join(" ")));
  const before = Object.fromEntries(PACKAGE_FILES.map((f) => [f, packageText(dir, base, f)]));
  const after = { ...before, ...Object.fromEntries(carried.map((f) => [f, onDisk(dir, f)])) };
  const found = packageProblems(before, after);
  const problems = Object.entries(found)
    // The lock file is not judged without a valid package.json: its own line would add nothing.
    .filter(([, found]) => found.length && !found.every((p) => PACKAGE_FILES.includes(p)))
    .map(([f, found]) => `${f}${T.colon}${listed(found.map((p) => (p === "JSON" ? T.json : p)))}`);
  // `package.json` holds nothing but drwil, the lock file does: most often npm itself, of another version.
  const byNpm = problems.length && !found["package.json"].length && !found["package-lock.json"].includes("JSON");
  const hint = byNpm ? ` ${fill(T.npm, carried.join(" "))}` : "";
  if (problems.length) throw new Error(fill(T.content, refused, problems.join(" ; ")) + hint);
  return carried;
}

/**
 * Stages everything but the `carried` files the scope gate would refuse, left modified in the working tree: the gate in
 * place before this commit (HEAD), which CI replays, does not know the rule yet, or the kit itself does not change.
 * Returns what to tell the user; `held`: the files left out.
 */
export function stageKit(dir: string, carried: string[], lang: MessageLang): { held: string[]; notice: string | null } {
  git(dir, ["add", "-A"]);
  if (!carried.length) return { held: [], notice: null };
  const T = TEXTS[lang];
  const gated = hookTextAt(dir, "HEAD", "scope-gate.mjs") !== null;
  const knows = hookTextAt(dir, "HEAD", "scope-gate-kit.mjs")?.includes("scope-gate-package.mjs");
  const why = gated && !knows ? T.guard : nonKitFiles(dir, "HEAD", null, carried).length ? T.noUpdate : null;
  if (!why) return { held: [], notice: fill(T.carried, named(carried)) };
  git(dir, ["reset", "--quiet", "HEAD", "--", ...carried]);
  return { held: carried, notice: fill(why, named(carried)) };
}

/**
 * A GitHub CI added by the staged commit while the main branch still has the map check from before QUA-040 exempted the
 * kit's folders: the pull request's CI replays that one (QUA-113) and fails. Null: nothing to say.
 */
export function twoPassesNotice(dir: string, main: string, branch: string, lang: MessageLang): string | null {
  const folder = ".github/workflows/";
  const check = hookTextAt(dir, main, "check-architecture.mjs");
  if (check === null || check.includes("installed-files.json")) return null;
  if (git(dir, ["ls-tree", main, "--", folder]) || !git(dir, ["ls-files", "--", folder])) return null;
  const cfg = readConfig(dir) as { newRequirements?: string; architectureMap?: { file?: string } } | null;
  // As the check itself reads them: it only warns unless the project made it blocking, and asks nothing without a map.
  const map = onDisk(dir, cfg?.architectureMap?.file ?? "docs/architecture.md");
  if (cfg?.newRequirements !== "blocking" || map === null || map.includes(folder.slice(0, -1))) return null;
  return fill(TEXTS[lang].twoPasses, main, branch);
}
