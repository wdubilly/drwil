// Le tout premier commit d'un dépôt (QUA-206) : `init` traite un dépôt git sans aucun commit comme un dossier neuf, et
// refuse avant d'écrire quand ce commit serait impossible (aucune identité) ou emporterait le code du projet. Un dépôt déjà
// équipé et toujours sans commit (laissé là par une version précédente) n'accepte, hooks actifs, que les fichiers du kit :
// `init` les commite sous ces hooks, avec le trailer que la barrière vérifie par le manifeste (QUA-238).
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { readConfig } from "./config.js";
import { hooksPath } from "./essentials.js";
import { fill, type MessageLang } from "./i18n.js";
import { firstLines, run, tryGit } from "./kit-update-branch.js";
import { readManifest } from "./manifest.js";
import { detectStack } from "./stack.js";

type KitGate = {
  KIT_TRAILER: string;
  KIT_ENV: string;
  nonKitFiles: (root: string, before: string, after: string | null, files: string[]) => string[];
};
// La règle de la barrière livrée elle-même, jamais une copie : ce qu'elle refuserait n'entre pas dans le commit.
const { KIT_TRAILER, KIT_ENV, nonKitFiles }: KitGate = await import(
  new URL("../templates/common/base/.githooks/scope-gate-kit.mjs", import.meta.url).href
);

const CONFIG = ".drwil/ia-first.json";
// Du code même sans pile détectée (un script seul) : jamais commité par `init` dans un dépôt que le projet a créé.
const SOURCE = /\.([cm]?[jt]sx?|vue|svelte|py|go|rs|rb|php|java|kts?|scala|cs|fs|vb|swift|dart|c|cc|cpp|h|hpp|ex|exs|sh|ps1|sql)$/i;
const MODULES = /(^|\/)node_modules\//;

const TEXTS = {
  fr: {
    identity:
      'Installation refusée, rien n\'a été modifié : aucune identité git pour commiter le kit. Lancer `git config --global user.name "Votre nom"` et `git config --global user.email "vous@exemple.fr"`, puis relancer `npx drwil init`.',
    code: "Installation refusée, rien n'a été modifié : ce dépôt n'a aucun commit et contient déjà du code ({0}), que `init` ne commite jamais avec le kit. Le commiter d'abord : `git add -A && git commit -m \"Code existant\"`, puis relancer `npx drwil init`.",
    modules:
      "Installation refusée, rien n'a été modifié : `node_modules/` n'est pas ignoré par git et entrerait dans le premier commit. D'abord, ajouter la ligne `node_modules/` au `.gitignore`, puis relancer `npx drwil init`.",
    committed: "Kit commité sur la branche « {0} » (premier commit du dépôt, {1} fichier(s)).",
    left: "Laissé(s) dans l'arbre, hors du commit du kit : {0}. La barrière de périmètre ne les admet que dans un chantier dont le bloc scope les liste.",
    notCommitted: "⚠ Kit installé mais non commité ({0}) : une fois la cause levée, relancer `npx drwil init`.",
    config: "un réglage de `{0}` coupe une garde, la barrière de périmètre le refuserait",
    committing: "Commit du kit en cours : les hooks du projet jouent leurs contrôles, sans délai imposé…",
    subject: "Installation du kit drwil",
  },
  en: {
    identity:
      'Installation refused, nothing was changed: no git identity to commit the kit. Run `git config --global user.name "Your name"` and `git config --global user.email "you@example.com"`, then run `npx drwil init` again.',
    code: 'Installation refused, nothing was changed: this repository has no commit and already holds code ({0}), which `init` never commits with the kit. Commit it first: `git add -A && git commit -m "Existing code"`, then run `npx drwil init` again.',
    modules:
      "Installation refused, nothing was changed: `node_modules/` is not ignored by git and would go into the first commit. First add the line `node_modules/` to `.gitignore`, then run `npx drwil init` again.",
    committed: 'Kit committed on branch "{0}" (first commit of the repository, {1} file(s)).',
    left: "Left in the working tree, out of the kit's commit: {0}. The scope gate only admits them in a workstream whose scope block lists them.",
    notCommitted: "⚠ Kit installed but not committed ({0}): once the cause is fixed, run `npx drwil init` again.",
    config: "a setting of `{0}` switches a guard off, the scope gate would refuse it",
    committing: "Committing the kit: the project's hooks run their checks, with no time limit…",
    subject: "Install the drwil kit",
  },
};

/** `new`: committed as in a new folder, before the hooks; `equipped`: the kit alone, under the hooks already active. */
export type FirstCommit = "new" | "equipped";

/** `git ls-files`; never a silent empty list on a large project: code missed here would go into the kit's commit. */
const files = (dir: string, ...args: string[]): string[] =>
  execFileSync("git", ["ls-files", "-z", ...args], { cwd: dir, stdio: "pipe", maxBuffer: 1 << 30 })
    .toString()
    .split("\0")
    .filter(Boolean);
const listed = (files: string[]) => files.slice(0, 5).join(", ") + (files.length > 5 ? `… +${files.length - 5}` : "");

/** HEAD has no commit and no branch, local or remote, holds any: an orphan branch of a real history is not a new repository. */
function withoutCommit(dir: string): boolean {
  if (tryGit(dir, ["rev-parse", "--verify", "--quiet", "HEAD"]) !== null) return false;
  // A remote only declared (`git remote add`) may have a history not read yet; offline: judged on what is already here.
  tryGit(dir, ["fetch", "--quiet", "origin"]);
  return tryGit(dir, ["for-each-ref", "--format=%(refname)", "refs/heads", "refs/remotes"]) === "";
}

function assertNoCode(dir: string, lang: MessageLang): void {
  const T = TEXTS[lang];
  const all = files(dir, "--cached", "--others", "--exclude-standard");
  const own = all.filter((f) => !MODULES.test(f));
  const stack = own.length ? detectStack(dir).map((s) => `${s.path} → ${s.technos.join(", ")}`) : [];
  const code = stack.length ? stack : own.filter((f) => SOURCE.test(f));
  // First: the command given for the code adds everything. Without code nor `.gitignore`, the kit brings one that ignores it.
  if (own.length < all.length && (code.length || existsSync(join(dir, ".gitignore")))) throw new Error(T.modules);
  if (code.length) throw new Error(fill(T.code, listed(code)));
}

/**
 * Before anything is written: refuses when the first commit `init` would make is impossible or would take the project's
 * code. Null: that commit is not at stake (history already there, git missing, code in a folder without a repository).
 */
export function prepareFirstCommit(dir: string, lang: MessageLang): FirstCommit | null {
  if (tryGit(dir, ["--version"]) === null) return null;
  const repository = existsSync(join(dir, ".git"));
  if (repository ? !withoutCommit(dir) : readConfig(dir) !== null || detectStack(dir).length > 0) return null;
  for (const ident of ["GIT_AUTHOR_IDENT", "GIT_COMMITTER_IDENT"])
    if (tryGit(dir, ["var", ident]) === null) throw new Error(TEXTS[lang].identity);
  // Hooks of drwil already active: they would refuse anything but the kit.
  if (repository && (Object.keys(readManifest(dir)).length || hooksPath(dir) === ".githooks")) return "equipped";
  if (repository) assertNoCode(dir, lang);
  return "new";
}

/** The first commit of a repository already equipped: the files the scope gate recognises, the others left and named. */
export function commitEquipped(dir: string, branch: string, lang: MessageLang, version: string): void {
  const T = TEXTS[lang];
  try {
    // Never on the main branch (QUA-017): no commit yet, only the name of the branch to be born changes.
    run(dir, ["symbolic-ref", "HEAD", `refs/heads/${branch}`]);
    // The user may have staged everything while trying to commit: start again from an empty index.
    run(dir, ["read-tree", "--empty"]);
    run(dir, ["add", "-A", "--", ".", ":(exclude,glob)**/node_modules/**"]);
    const staged = files(dir);
    const outside = nonKitFiles(dir, "HEAD", null, staged);
    if (outside.includes(CONFIG)) throw new Error(fill(T.config, CONFIG));
    // On standard input: neither a pattern nor a too long command line.
    const input = outside.map((f) => `${f}\0`).join("");
    if (input) execFileSync("git", ["update-index", "--force-remove", "-z", "--stdin"], { cwd: dir, input, stdio: "pipe" });
    console.log(T.committing);
    execFileSync("git", ["commit", "--quiet", "-m", `${T.subject} ${version}`, "-m", `${KIT_TRAILER}: ${version}`], {
      cwd: dir,
      stdio: ["ignore", "inherit", "inherit"],
      env: { ...process.env, [KIT_ENV]: version },
    });
    console.log(fill(T.committed, branch, staged.length - outside.length));
  } catch (e) {
    console.warn(fill(T.notCommitted, firstLines(e)));
    return;
  }
  const left = files(dir, "--others", "--exclude-standard", "--directory", "--no-empty-directory");
  if (left.length) console.log(fill(T.left, left.join(", ")));
}
