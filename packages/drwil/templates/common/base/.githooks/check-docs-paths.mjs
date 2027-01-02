// Whether a citation is a path (split from check-docs.mjs).
import { join } from "node:path";
import { commonText, onDisk, sections } from "./assembled.mjs";

/**
 * Files the kit delivered and removed since: an update takes them away, but never rewrites the project's documents, nor the
 * kit's brief delivered once, that cite them (QUA-397). Without this, the commit of the update itself would be refused.
 */
export const RETIRED = new Set([".githooks/commit-msg", ".githooks/check-file-size.legacy.json"]);

/** Paths of the hooks that are a section of the common file of `root`, when its hooks are assembled: cited, they exist. */
export const sectionPaths = (root) =>
  new Set([...sections(commonText(onDisk(join(root, ".githooks"))) ?? "").keys()].map((name) => `.githooks/${name}`));

const EXT_RE = /\.(md|mdc|mjs|cjs|js|ts|tsx|jsx|py|sh|json|ya?ml|toml|txt)$/;

// Known prefixes (root + project layers): a citation outside them without a known extension is no path ("minimal/full").
const ROOT_PREFIXES = [
  "docs/",
  ".githooks/",
  ".claude/",
  ".github/",
  ".cursor/",
  ".drwil/",
  "scripts/",
  "AGENTS.md",
  "README.md",
  "INSTALL.md",
  "CLAUDE.md",
  "GEMINI.md",
  ".gitlab-ci.yml",
  ".gitignore",
  ".env.example",
  "docker-compose.yml",
];
export function pathTest(cfg) {
  const knownPrefixes = [...ROOT_PREFIXES, ...(cfg.layers ?? []).map((l) => `${l}/`), ...(cfg.layerPrefixes ?? []).map((p) => `${p}/`)];
  return (s) => {
    if (/^(https?:\/\/|-|\$)/.test(s) || /[<>{}*?|=:@]/.test(s)) return false;
    if (EXT_RE.test(s)) return true;
    return knownPrefixes.some((p) => s.startsWith(p));
  };
}
