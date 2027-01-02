import { isMechanics, isKitProse, type Resolved } from "./config.js";
import { isCiFile } from "./ci-zone.js";
import { texts } from "./cli-texts.js";
import { fill } from "./i18n.js";
import { type Overwrite, scaffold } from "./render.js";
import { sha256 } from "./manifest.js";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Files the project owns once installed (QUA-284): never rewritten, only completed by what a version requires. */
const PROJECT_FILES = ["AGENTS.md", "docs/recipes/", "docs/intentions/README.md", "docs/contracts-catalog.md"];

export function isProjectFile(rel: string): boolean {
  return PROJECT_FILES.some((p) => (p.endsWith("/") ? rel.startsWith(p) : rel === p));
}

/** The human's answer before a kit file modified by hand is replaced: its diff is shown first. */
export type ConfirmDrift = (rel: string, diff: string) => boolean | Promise<boolean>;

/** Kit files (mechanics, prose, CI) as the last installation wrote them: their text says nothing of the project. */
export const asInstalled = (root: string, previous: Record<string, string>) => (rel: string) =>
  rel in previous &&
  (isMechanics(rel) || isKitProse(rel) || isCiFile(rel)) &&
  !isProjectFile(rel) &&
  existsSync(join(root, rel)) &&
  sha256(readFileSync(join(root, rel), "utf8")) === previous[rel];

// Lines compared two by two at most: beyond, a file of thousands of lines would take gigabytes (2.5 GB seen on `drwil.mjs`).
const MAX_CELLS = 4_000_000;
const SECTION = /^\/\/ ════════ \S+ ════════$/;

/** The lines cut at each section title of a common file: title → its lines, "" for what comes before the first. */
function bySection(lines: string[]): Map<string, string[]> {
  let current: string[] = [];
  const parts = new Map([["", current]]);
  for (const l of lines) {
    if (SECTION.test(l)) {
      current = [];
      parts.set(l, current);
    }
    current.push(l);
  }
  return parts;
}

/** Removed and added lines from `a` to `b`, the equal start and end left aside, then section by section when still too long. */
function changed(a: string[], b: string[]): string[] {
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < Math.min(a.length, b.length) - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  const [x, y] = [a.slice(start, a.length - end), b.slice(start, b.length - end)];
  if (x.length * y.length <= MAX_CELLS) return closest(x, y);
  const [from, to] = [bySection(x), bySection(y)];
  if (from.size < 2 || to.size < 2) return [...x.map((l) => `- ${l}`), ...y.map((l) => `+ ${l}`)];
  return [...new Set([...from.keys(), ...to.keys()])].flatMap((title) => changed(from.get(title) ?? [], to.get(title) ?? []));
}

// Minimal unified diff (line by line, closest possible, no external library): just enough to show
// the user what would change before confirmation — not a patch tool.
export const unifiedDiff = (before: string, after: string): string => changed(before.split(/\r?\n/), after.split(/\r?\n/)).join("\n");

function closest(a: string[], b: string[]): string[] {
  // Dynamic programming (longest common subsequence).
  const lcs: number[][] = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const lines: string[] = [];
  let i = 0,
    j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      lines.push(`- ${a[i]}`);
      i++;
    } else {
      lines.push(`+ ${b[j]}`);
      j++;
    }
  }
  while (i < a.length) {
    lines.push(`- ${a[i]}`);
    i++;
  }
  while (j < b.length) {
    lines.push(`+ ${b[j]}`);
    j++;
  }
  return lines;
}

/**
 * Kit files (mechanics and prose) modified by hand since their installation that the update would replace: each
 * is shown as a diff and replaced only on the human's yes. Project files (QUA-284) and CI files (QUA-283) are
 * never offered. Writes nothing, and never a `.bak` (QUA-282): when `init` commits on its own branch, the main branch
 * keeps the old version; otherwise only the yes shown with the diff replaces the file.
 */
export async function replaceOnConfirm(
  r: Resolved,
  previous: Record<string, string>,
  base: Overwrite,
  launchers: string[],
  confirm?: ConfirmDrift,
): Promise<Overwrite> {
  if (!confirm) return base;
  const rendered = new Map<string, string>();
  await scaffold(r, { shouldOverwrite: () => false, launchers, simulation: { created: [], kept: [], replaced: [] }, rendered });
  const approved = new Set<string>();
  for (const [rel, content] of rendered) {
    if (!(rel in previous) || isProjectFile(rel) || isCiFile(rel) || !(isMechanics(rel) || isKitProse(rel))) continue;
    const target = join(r.opts.targetDir, rel);
    if (!existsSync(target) || base(rel)) continue;
    const existing = readFileSync(target, "utf8");
    if (existing === content) continue;
    if (await confirm(rel, unifiedDiff(existing, content))) approved.add(rel);
  }
  return (rel) => base(rel) || approved.has(rel);
}

/** The terminal's confirmation: the diff (cut when long), then the human's yes (`ask` reads one answer). */
export const confirmDriftWith =
  (ask: (question: string) => Promise<string>): ConfirmDrift =>
  async (rel, diff) => {
    const lines = diff.split("\n");
    const shown = lines.length > 60 ? [...lines.slice(0, 60), `… (${lines.length - 60})`] : lines;
    return /^(y|yes|o|oui)$/i.test((await ask(fill(texts().driftQuestion, rel, shown.join("\n")))).trim());
  };
