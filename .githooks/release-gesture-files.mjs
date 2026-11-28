// Files of a release commit (release-gesture.mjs): version in the npm manifests, changelog section, then the release
// branch holding that commit and the return to the main branch. Nothing here talks to the forge.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, posix } from "node:path";
import { RELEASE_ENV, RELEASE_TRAILER } from "./scope-gate-release.mjs";

/** `git` in `root`: { status, stdout, stderr }, never throws. */
export function gitRun(root, args, env = process.env) {
  const r = spawnSync("git", args, { cwd: root, encoding: "utf8", env, maxBuffer: 64 * 1024 * 1024 });
  return { status: r.status, stdout: (r.stdout ?? "").trim(), stderr: `${r.stderr ?? ""}`.trim() };
}

/** The package.json `text` with its own `version` set to `version`, every other byte kept. */
export function bumpManifest(text, version) {
  const current = JSON.parse(text);
  const wanted = JSON.stringify({ ...current, version });
  for (const m of text.matchAll(/("version"\s*:\s*)"[^"]*"/g)) {
    const next = `${text.slice(0, m.index)}${m[1]}"${version}"${text.slice(m.index + m[0].length)}`;
    if (JSON.stringify(JSON.parse(next)) === wanted) return next;
  }
  return text;
}

/** The package-lock.json `text` with the versions of the workspace packages `dirs` ("." the root) set; npm's own form. */
export function bumpLock(text, version, dirs) {
  const lock = JSON.parse(text);
  if (dirs.includes(".") && lock.version !== undefined) lock.version = version;
  for (const dir of dirs) {
    const entry = lock.packages?.[dir === "." ? "" : dir];
    if (entry?.version !== undefined) entry.version = version;
  }
  const indent = /^[ \t]+/m.exec(text)?.[0] ?? 2;
  return `${JSON.stringify(lock, null, indent)}\n`;
}

const UNRELEASED = /^## +\[?(?:Unreleased|Non publié)\]?[^\n]*$/im;

/** The section opened by the heading matched by `re`: { start, from (end of the heading), end, body }, or null. */
function section(text, re) {
  const m = re.exec(text);
  if (!m) return null;
  const from = m.index + m[0].length;
  const next = /^## /m.exec(text.slice(from));
  const end = next ? from + next.index : text.length;
  return { start: m.index, from, end, body: text.slice(from, end) };
}

const versionHeading = (number) => new RegExp(`^## +\\[?v?${number.replaceAll(".", "\\.")}(?![\\w.-])[^\\n]*$`, "m");
const blocks = (...parts) =>
  parts
    .map((p) => p.trim())
    .filter(Boolean)
    .join("\n\n");

/**
 * The changelog `text` cut for version `number` (X.Y.Z): what is under « Unreleased » from its first list or
 * subsection moves under the version, the prose above stays. A version already cut (an earlier attempt merged it)
 * receives what was added since. Returns { text, content (body of the version, "" without one) }.
 */
export function cutChangelog(text, number, date) {
  const source = text.replace(/\r\n/g, "\n");
  const done = (out) => ({ text: out === source ? text : out, content: section(out, versionHeading(number))?.body.trim() ?? "" });
  const open = section(source, UNRELEASED);
  if (!open) return done(source);
  const at = open.body.search(/^(?:###|[-*] )/m);
  if (at < 0) return done(source);
  const [prose, moved] = [open.body.slice(0, at), open.body.slice(at)];
  const head = `${source.slice(0, open.from)}\n\n${prose.trim() ? `${prose.trim()}\n\n` : ""}`;
  const tail = source.slice(open.end);
  const cut = section(tail, versionHeading(number));
  if (!cut) return done(`${head}## ${number} (${date})\n\n${blocks(moved)}\n\n${tail}`.replace(/\n+$/, "\n"));
  const merged = `${tail.slice(0, cut.from)}\n\n${blocks(cut.body, moved)}\n\n${tail.slice(cut.end)}`;
  return done(`${head}${merged}`.replace(/\n+$/, "\n"));
}

/**
 * What the release of `number` writes: { edits: { path: text }, changelog: [{ file, content }] }. Without a
 * publishable package, no manifest; the private root manifest follows when it carried the packages' version.
 */
export function versionEdits(root, { number, packages, tracked, date }) {
  const read = (f) => readFileSync(join(root, f), "utf8");
  const here = (f) => tracked.includes(f) && existsSync(join(root, f));
  const edits = {};
  const set = (f, next) => {
    if (next !== read(f)) edits[f] = next;
  };
  const dirs = [...packages];
  if (packages.length && !dirs.includes(".") && here("package.json")) {
    const old = JSON.parse(read(posix.join(packages[0], "package.json"))).version;
    if (JSON.parse(read("package.json")).version === old) dirs.push(".");
  }
  for (const dir of dirs) {
    const f = posix.join(dir, "package.json");
    set(f, bumpManifest(read(f), number));
  }
  if (packages.length && here("package-lock.json")) set("package-lock.json", bumpLock(read("package-lock.json"), number, dirs));
  const changelog = [];
  for (const f of new Set([".", ...packages].map((d) => posix.join(d, "CHANGELOG.md")))) {
    if (!here(f)) continue;
    const cut = cutChangelog(read(f), number, date);
    set(f, cut.text);
    if (cut.content) changelog.push({ file: f, content: cut.content });
  }
  return { edits, changelog };
}

/** First of `release/<version>`, `-2`, `-3`… that exists neither here nor on origin: a pushed branch is never rewritten. */
export function freeBranch(root, version) {
  const remote = gitRun(root, ["ls-remote", "--heads", "origin"]).stdout;
  for (let i = 1; ; i++) {
    const name = `release/${version}${i > 1 ? `-${i}` : ""}`;
    const local = gitRun(root, ["rev-parse", "--verify", "--quiet", `refs/heads/${name}`]).status === 0;
    if (!local && !remote.split("\n").some((l) => l.endsWith(`refs/heads/${name}`))) return name;
  }
}

/** Writes `edits` on `branch` and commits them with `docs`, through the project's hooks: { sha } or { error }. */
export function commitRelease(root, { branch, version, edits, docs, body }) {
  const cut = gitRun(root, ["switch", "-q", "-c", branch]);
  if (cut.status !== 0) return { error: cut.stderr };
  for (const [f, text] of Object.entries(edits)) writeFileSync(join(root, f), text);
  const files = [...new Set([...Object.keys(edits), ...docs])];
  const added = gitRun(root, ["add", "--", ...files]);
  if (added.status !== 0) return { error: added.stderr };
  const message = `Release ${version}\n\n${body}\n\n${RELEASE_TRAILER}: ${version}`;
  // The scope gate admits the release files outside a workstream only under this variable, set here alone.
  const r = gitRun(root, ["commit", "-q", "-m", message], { ...process.env, [RELEASE_ENV]: version });
  if (r.status !== 0) return { error: `${r.stdout}\n${r.stderr}`.trim() };
  return { sha: gitRun(root, ["rev-parse", "HEAD"]).stdout };
}

/**
 * A resumed run that stops: an interrupted one may have left its release branch, current or with an open PR. Nothing
 * is touched blind: the branches are named in `message` (text `note`), with the current one, for the human to settle.
 */
export function afterInterruption(root, result, { version, pid }, note) {
  if (!pid || result.status !== "stopped") return result;
  const heads = gitRun(root, ["for-each-ref", "--format=%(refname:short)", "refs/heads/release/"]).stdout.split("\n");
  const own = heads.filter((b) => b === `release/${version}` || b.startsWith(`release/${version}-`));
  if (!own.length) return result;
  const current = gitRun(root, ["rev-parse", "--abbrev-ref", "HEAD"]).stdout;
  return { ...result, message: `${result.message}\n${note.replaceAll("{0}", own.join(", ")).replaceAll("{1}", current)}` };
}

/**
 * Back to `main` after a stop, in the state found: the version edits are dropped from the working tree, the
 * prepared documents come back as changes; the branch is deleted only when it holds no commit. Returns { kept, error }.
 */
export function restoreMain(root, { main, branch, sha, docs, edits }) {
  const files = Object.keys(edits);
  if (!sha) {
    gitRun(root, ["reset", "-q"]);
    for (const f of files.filter((f) => !docs.includes(f))) gitRun(root, ["checkout", "-q", "--", f]);
  }
  const back = gitRun(root, ["switch", "-q", main]);
  if (back.status !== 0) return { error: back.stderr };
  if (!sha) {
    gitRun(root, ["branch", "-q", "-d", branch]);
    return { kept: false };
  }
  if (docs.length) {
    const r = gitRun(root, ["restore", `--source=${sha}`, "--worktree", "--", ...docs]);
    if (r.status !== 0) return { error: r.stderr };
  }
  return { kept: true };
}
