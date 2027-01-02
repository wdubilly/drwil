import { mkdir, readFile, writeFile, readdir, chmod } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { CI_FILES, projectName, splitCsv, TEXT, type Resolved } from "./config.js";
import { usesClaudeTree } from "./config-tools.js";
import { sha256 } from "./manifest.js";
import { geminiNode } from "./render-gemini.js";
import { hookFiles } from "./render-hooks.js";
import { stackAllow } from "./render-stack.js";
import { ciContent, type CiContext } from "./ci-zone.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
export const templatesDir = join(dirname(__dirname), "templates");

const LAYER_TEMPLATES = ["backend", "frontend"]; // dedicated template in templates/common/layers; the others get generic.md

// Rendered in place of {{date}} until the target is known: writeOut then keeps the date of the
// existing file when only the date would change (QUA-047), otherwise writes today's date.
const DATE_SLOT = "\u0000drwil-date\u0000";
const today = () => new Date().toISOString().slice(0, 10);

/** `existing` is `parts` with a date between each; compared piece by piece (a regex as long as a document overflows). */
function differsOnlyByDates(parts: string[], existing: string): boolean {
  let pos = 0;
  for (const [i, part] of parts.entries()) {
    if (i > 0) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(existing.slice(pos, pos + 10))) return false;
      pos += 10;
    }
    if (!existing.startsWith(part, pos)) return false;
    pos += part.length;
  }
  return pos === existing.length;
}

/**
 * Content to write for `rendered` (dates left as DATE_SLOT): the existing file itself when it
 * differs only by its dates — no rewrite that would only change a date — otherwise today's date.
 */
export function keepDate(rendered: string, existing: string | undefined): string {
  const parts = rendered.split(DATE_SLOT);
  if (parts.length === 1) return rendered;
  if (existing !== undefined && differsOnlyByDates(parts, existing)) return existing;
  return parts.join(today());
}

export function render(content: string, r: Resolved, extra: Record<string, string> = {}): string {
  const t = TEXT;
  const stack = r.stack.length
    ? `${r.stack.map((s) => `- \`${s.path === "." ? "./" : s.path + "/"}\` : ${s.technos.join(", ")}`).join("\n")}\n\n${t.stackNote}`
    : t.stackUndecided;
  const ciFile = CI_FILES[r.ci][0];
  const values: Record<string, string> = {
    projectName: projectName(r),
    projectShort: r.opts.short ?? projectName(r),
    lang: r.lang,
    projectLanguage: t.languages[r.lang],
    layersCsv: r.layers.join(","),
    layersList: r.layers.length ? r.layers.map(t.layer).join("\n") : t.noLayer,
    contractPrefixesCsv: splitCsv(r.opts.contractPrefixes ?? "SEC,QUA").join(","),
    description: r.opts.description ?? t.description,
    stack,
    ciLine: ciFile ? t.ciLine(ciFile) : "",
    indexFile: t.dirs.index,
    date: today(),
    // Kit files to cover by the scope block of kit-mechanics.md (empty lines if absent).
    scopeCi: ciFile ? `  - ${ciFile}` : "",
    scopeClaude: usesClaudeTree(r.tools) ? "  - .claude/settings.json" : "",
    stackAllowJson: stackAllow(r.stack),
    ...geminiNode(),
    ...extra,
  };
  // Replacement by function: a value containing "$&" or "$1" must stay literal.
  return content.replace(/{{(\w+)}}/g, (m, key: string) => values[key] ?? m);
}

export async function walk(dir: string): Promise<string[]> {
  if (!existsSync(dir)) return [];
  const files: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name === "__pycache__") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else files.push(full);
  }
  return files;
}

/** `shouldOverwrite` receives the target path relative to the project root. */
export type Overwrite = (relTarget: string) => boolean;

// A present file, not rewritten, against the template's content: report only, on a coarse criterion (line count, missing `##` sections).
function hasDrifted(target: string, templateContent: string): boolean {
  const existing = readFileSync(target, "utf8");
  if (existing === templateContent) return false;
  const lines = (s: string) => s.split(/\r?\n/).length;
  const sections = (s: string) => new Set(s.match(/^##[^\n]*$/gm) ?? []);
  const templateSections = sections(templateContent);
  const existingSections = sections(existing);
  const missingSection = [...templateSections].some((s) => !existingSections.has(s));
  return lines(existing) !== lines(templateContent) || missingSection;
}

/** Relative path with `/` separators, so that comparisons (prefixes, manifest) do not depend on
 * the OS: `path.relative` returns `\` on Windows. */
export function relPosix(from: string, to: string): string {
  return relative(from, to).replace(/\\/g, "/");
}

/** What the walk of the template does with each file, and what it records. */
export interface WriteOptions {
  shouldOverwrite: Overwrite;
  launchers: string[]; // modules of the kit the project calls by their name: each gets a file of its own (QUA-402)
  held?: Set<string>; // never written nor offered as a diff (QUA-340): left as the project has them, or absent
  drifted?: string[];
  manifest?: Record<string, string>;
  expected?: string[];
  // Preview of `init` (DRWIL-011): the same walk as the real install, but writeOut records each file
  // instead of writing it. The preview therefore cannot diverge from what init would do.
  simulation?: { created: string[]; kept: string[]; replaced: string[] };
  // resolve-drift on the kit's prose: the template's content of each file, as the install renders it.
  rendered?: Map<string, string>;
  /** CI file (QUA-283): the messages' language and the branch of the commit `init` makes (absent: none). */
  ci?: CiContext;
}

async function writeOut(target: string, content: string, targetDir: string, w: WriteOptions): Promise<void> {
  const { shouldOverwrite, drifted, manifest, expected, simulation, rendered } = w;
  const existing = existsSync(target) ? readFileSync(target, "utf8") : undefined;
  content = keepDate(content, existing);
  const rel = relPosix(targetDir, target);
  if (expected) expected.push(rel);
  if (w.held?.has(rel)) return void (existing !== undefined && simulation?.kept.push(rel));
  if (rendered) rendered.set(rel, content);
  let overwrite = existing === undefined || shouldOverwrite(rel);
  const ci = existing === undefined ? undefined : await ciContent(targetDir, rel, content, existing, overwrite, w);
  if (ci !== undefined) [overwrite, content] = [ci !== null, ci ?? content];
  if (!overwrite) {
    if (drifted && hasDrifted(target, content)) drifted.push(rel);
    if (simulation) simulation.kept.push(rel);
    return;
  }
  if (simulation) return void (existing === undefined ? simulation.created : simulation.replaced).push(rel);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, content);
  if (manifest) manifest[rel] = sha256(content);
  if (target.endsWith(".mjs") || ["pre-commit", "pre-push", "prepare-commit-msg"].includes(basename(target))) {
    try {
      await chmod(target, 0o755);
    } catch {}
  }
}

// npm removes any `.gitignore` from a published package: shipped under another name, rendered under the real one, the only one recorded.
const SHIPPED_NAMES: Record<string, string> = { gitignore: ".gitignore" };

/** Copies a template folder to the target's root, rendering the variables. */
async function copyTree(srcDir: string, r: Resolved, w: WriteOptions): Promise<void> {
  for (const file of await walk(srcDir)) {
    const rel = relative(srcDir, file);
    if (relPosix(srcDir, file).startsWith(".githooks/")) continue; // sources: the project gets them assembled (hookFiles)
    const name = SHIPPED_NAMES[basename(rel)];
    const target = join(r.opts.targetDir, name ? join(dirname(rel), name) : rel);
    await writeOut(target, render(await readFile(file, "utf8"), r, { date: DATE_SLOT }), r.opts.targetDir, w);
  }
}

export async function scaffold(r: Resolved, w: WriteOptions): Promise<void> {
  // A single template, in English: the project's language no longer chooses files.
  const template = join(templatesDir, "common");
  await copyTree(join(template, "base"), r, w);
  for (const [file, text] of hookFiles(w.launchers)) await writeOut(join(r.opts.targetDir, file), text, r.opts.targetDir, w);
  const trees = new Set<string>(r.tools);
  if (usesClaudeTree(r.tools)) trees.add("claude");
  for (const tool of trees) await copyTree(join(template, "tools", tool), r, w);
  if ((r.tools.includes("codex") || r.tools.includes("cursor")) && !usesClaudeTree(r.tools)) {
    const shared = join(template, "tools", "claude");
    for (const file of await walk(join(shared, ".claude", "hooks"))) {
      const target = join(r.opts.targetDir, relative(shared, file));
      await writeOut(target, render(await readFile(file, "utf8"), r), r.opts.targetDir, w);
    }
  }
  await copyTree(join(template, "ci", r.ci), r, w);

  for (const layer of r.layers) {
    const specific = join(template, "layers", `${layer}.md`);
    const source = LAYER_TEMPLATES.includes(layer) && existsSync(specific) ? specific : join(template, "layers", "generic.md");
    const up = "../".repeat(layer.split("/").filter(Boolean).length);
    const content = render(await readFile(source, "utf8"), r, { layer, date: DATE_SLOT }).replace("`../AGENTS.md`", `\`${up}AGENTS.md\``);
    await writeOut(join(r.opts.targetDir, layer, "AGENTS.md"), content, r.opts.targetDir, w);
  }

  // A single instruction content (AGENTS.md); the tools that do not read it natively get an import.
  const pointers = [r.tools.includes("claude") && "CLAUDE.md", r.tools.includes("gemini") && "GEMINI.md"].filter(Boolean) as string[];
  for (const dir of [".", ...r.layers]) {
    for (const p of pointers) await writeOut(join(r.opts.targetDir, dir, p), "@AGENTS.md\n", r.opts.targetDir, w);
  }
}
