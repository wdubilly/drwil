// Files of `.githooks/`: where the governance modules of a project are, in separate files or assembled in one (QUA-404), and the
// files an earlier version delivered and this one does not.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fill, type MessageLang } from "./i18n.js";
import { sha256 } from "./manifest.js";

type Read = (name: string) => string | null;
interface Forms {
  onDisk(dir: string): Read;
  commonText(read: Read): string | null;
  find(read: Read, name: string): { section?: string; file?: string } | null;
  // biome-ignore lint/suspicious/noExplicitAny: module .mjs chargé dynamiquement depuis le projet (comme verify-project.ts)
  loadModule(dir: string, name: string): Promise<any>;
}
// The rule is the hooks' own, never a second one written here.
const forms: Forms = await import(new URL("../templates/common/base/.githooks/assembled.mjs", import.meta.url).href);
const { packageText } = await import(new URL("../templates/common/base/.githooks/scope-gate-package.mjs", import.meta.url).href);

const hooksDir = (root: string) => join(root, ".githooks");
const textOf = (read: Read, name: string): string | null => {
  const found = forms.find(read, name);
  return found?.section ?? found?.file ?? null;
};
/** Text of the governance module `name` installed in the project: its file, or its section; null when there is none. */
export const hookText = (root: string, name: string) => textOf(forms.onDisk(hooksDir(root)), name);
/** The same in the revision `rev`, read through Git. */
export const hookTextAt = (root: string, rev: string, name: string) => textOf((f) => packageText(root, rev, `.githooks/${f}`), name);
/** The module installed in the project, imported. */
export const loadHook = (root: string, name: string) => forms.loadModule(hooksDir(root), name);
/** Whether the hooks of the project are assembled: a module without a launcher then runs as `node .githooks/drwil.mjs <name>`. */
export const assembledHooks = (root: string) => forms.commonText(forms.onDisk(hooksDir(root))) !== null;

/** Git hooks delivered switched off by earlier versions, retired since (QUA-397). */
const RETIRED = [".githooks/commit-msg"];

/** Git runs a hook only when it is executable. Windows has no such right on disk: git keeps it in its index. */
function switchedOn(targetDir: string, rel: string): boolean {
  if (statSync(join(targetDir, rel)).mode & 0o111) return true;
  const listed = spawnSync("git", ["ls-files", "--stage", "--", rel], { cwd: targetDir, encoding: "utf8" });
  return Boolean(listed.stdout?.startsWith("100755"));
}

/** Retired git hooks the project made its own, modified or switched on: an update leaves them (`previous`: the manifest). */
export function ownRetiredHooks(targetDir: string, previous: Record<string, string>): string[] {
  return RETIRED.filter((rel) => {
    const file = join(targetDir, rel);
    if (!(rel in previous) || !existsSync(file)) return false;
    return sha256(readFileSync(file, "utf8")) !== previous[rel] || switchedOn(targetDir, rel);
  });
}

const TEXTS = {
  fr: "⚠ Le kit ne livre plus ce hook git. Le projet l'a modifié ou activé : il est laissé tel quel, et reste au projet, qui peut le supprimer.\n{0}",
  en: "⚠ The kit no longer ships this git hook. The project modified it or switched it on: it is left as it is, and stays the project's, which may delete it.\n{0}",
};

/** What `init` says of the retired hooks it leaves; null when there are none. */
export function retiredHooksNotice(own: string[], lang: MessageLang): string | null {
  return own.length ? fill(TEXTS[lang], own.map((f) => `  - ${f}`).join("\n")) : null;
}
