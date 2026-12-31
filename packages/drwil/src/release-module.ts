// Module de release installé par défaut (QUA-340). Avant, il se copiait à la main : ces copies sont absentes du
// manifeste, et la règle de la mécanique (`.githooks/`, installChoices) les écraserait même modifiées par le projet.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { sha256 } from "./manifest.js";
import { templatesDir } from "./render.js";
import { PUBLISHED_RELEASE_FILES } from "./release-module-published.js";
import { fill, type MessageLang } from "./i18n.js";

export const RELEASE_MODULE = [
  "acceptance-sheet-ci.mjs",
  "acceptance-sheet-texts.mjs",
  "acceptance-sheet-works.mjs",
  "acceptance-sheet.mjs",
  "create-release-texts.mjs",
  "create-release-version.mjs",
  "create-release.mjs",
  "promote-release.mjs",
  "recette-note-texts.mjs",
  "recette-note.mjs",
  "release-attestations-list.mjs",
  "release-attestations-texts.mjs",
  "release-attestations.mjs",
  "release-gesture-agreement.mjs",
  "release-gesture-files.mjs",
  "release-gesture-forge.mjs",
  "release-gesture-gitlab.mjs",
  "release-gesture-plan.mjs",
  "release-gesture-texts.mjs",
  "release-gesture.mjs",
  "release-review.mjs",
  "release-verdict-poll.mjs",
  "release-verdict.mjs",
].map((f) => `.githooks/${f}`);

const print = (content: string) => sha256(content.replace(/\r\n/g, "\n"));

/**
 * Files of the module the project owns: present, never recorded, and neither this version's content nor a published
 * one (an untouched manual copy is the kit's, and is refreshed).
 */
export function ownReleaseFiles(targetDir: string, previous: Record<string, string>, published = PUBLISHED_RELEASE_FILES): string[] {
  return RELEASE_MODULE.filter((rel) => {
    const target = join(targetDir, rel);
    if (rel in previous || !existsSync(target)) return false;
    const current = print(readFileSync(target, "utf8"));
    const shipped = print(readFileSync(join(templatesDir, "common", "base", rel), "utf8"));
    return current !== shipped && !published[rel.slice(".githooks/".length)]?.includes(current);
  });
}

const TEXTS = {
  fr: "⚠ Module de release : ce projet a sa propre version de {0} (absente du manifeste, différente de toute version publiée par le kit). Aucun fichier du module n'a été écrit ni remplacé, pour ne pas mêler deux versions. Pour passer à celle du kit : sur une branche, déplacer ou supprimer ces fichiers, commiter, puis relancer `npx drwil init`.",
  en: "⚠ Release module: this project has its own version of {0} (not in the manifest, different from every version the kit published). No file of the module was written or replaced, so that two versions are never mixed. To move to the kit's one: on a branch, move or delete those files, commit, then run `npx drwil init` again.",
};

/** What `init` and its preview say when the module is left alone; null when it is installed or refreshed. */
export function releaseModuleNotice(own: string[], lang: MessageLang): string | null {
  return own.length ? fill(TEXTS[lang], own.join(", ")) : null;
}
