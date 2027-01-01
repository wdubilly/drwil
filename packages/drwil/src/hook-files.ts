// Files of `.githooks/` an earlier version delivered and this one does not.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fill, type MessageLang } from "./i18n.js";
import { sha256 } from "./manifest.js";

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
