#!/usr/bin/env node
// Puts a Git tag (vX.Y.Z) + a release note on the current commit, on GitHub (`gh`) or GitLab (`glab`, QUA-347), to
// trace the merged workstreams without publishing to npm.
// NEVER modifies a tracked file (QUA-017: no commit on the main branch): only a Git tag and a
// release of the forge (outside the repository) are created. Version: that of the repository's
// publishable npm packages (package.json, single source decided and reviewed in a PR); without an
// npm package, computed from the commit messages the Conventional Commits way, best-effort (safe
// default: "patch" bump if no type is recognised). The version logic is in create-release-version.mjs
// and the messages in create-release-texts.mjs (both re-exported here).
// `--candidate` (QUA-051): publishes the version as a candidate pre-release (vX.Y.Z-rc.N) with its
// tarball and its generated acceptance sheet (acceptance-sheet.mjs); the final release only comes
// from promote-release.mjs, after the human verdict (release-verdict.mjs). Candidates are GitHub only:
// on GitLab, `--candidate` (preview included) is refused before any tarball or tag (QUA-347).
// Without `--candidate` (mode "solo"), the version is published directly: its acceptance note,
// « no verdict », is the body of the release (`--notes-file`), without any branch or PR
// (QUA-079); the tag and the release never depend on writing it (QUA-080). In "team", the note of a
// version comes from the promotion, through a dedicated branch and a PR (recette-note.mjs).
// `release.mode` (.drwil/ia-first.json): "solo" (default) publishes directly; "team" refuses a direct
// release and keeps the candidate, verdict and promotion path; any other value is refused.
// Before any tag, preview included, the review of README.md, docs/features.md and
// docs/architecture.md must be done (release-review.mjs, QUA-098): otherwise the release is refused.
// Refused too while an attestation is due or refused, or `drwil verify` is FAIL or ERROR (QUA-371, QUA-372); with
// `release.requiredOs` set, every OS listed must have tested the commit green in CI (QUA-268).
// A tag without its release is never a success: exit 1 and the catch-up command; a tag not pushed is removed (QUA-342).
// `--expect vX.Y.Z` (release-gesture.mjs): refused before any tag if the version differs or a tarball fails (QUA-341).
// Usage: node create-release.mjs [--candidate] [--dry-run] [--expect vX.Y.Z]
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { existsSync, mkdtempSync, writeFileSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, basename } from "node:path";
import { TEXTS, fill, releaseMode, texts } from "./create-release-texts.mjs";
import {
  candidateTag,
  buildTarballs,
  commitsSince,
  decideVersion,
  detectBump,
  git,
  latestTag,
  nextVersion,
  packageVersions,
  publicPackages,
  pushTag,
  releaseCommand,
} from "./create-release-version.mjs";

export { texts, candidateTag, decideVersion, detectBump, nextVersion, packageVersions, publicPackages };

const dryRun = process.argv.includes("--dry-run");
const candidate = process.argv.includes("--candidate");
const at = process.argv.indexOf("--expect");
const expected = at < 0 ? undefined : (process.argv[at + 1] ?? "");

// Candidate pre-release: tarballs and sheet first (a failure leaves no tag), then the tag, then the
// pre-release carrying the tarballs and the sheet (attached, and as its note: GitHub shows it).
async function publishCandidate({ tag, next, packages, existingTags }, T) {
  const { buildSheet } = await import("./acceptance-sheet.mjs");
  const rc = candidateTag(next, existingTags);
  console.log(fill(T.candidate, rc));
  const tarballs = dryRun ? null : buildTarballs(packages, T);
  const sheet = buildSheet(process.cwd(), { tag: rc, version: next, from: tag, tarballs, packages: packages.length ? packages : null });
  if (dryRun) {
    console.log(`${fill(T.sheet, rc)}\n\n${sheet}`);
    console.log(T.noteByPr);
    console.log(T.dryRun);
    return;
  }
  const file = join(mkdtempSync(join(tmpdir(), "create-release-")), `recette-${rc}.md`);
  writeFileSync(file, sheet);
  if (!pushTag(rc, `Candidate ${rc}`, T)) return;
  const args = ["release", "create", rc, ...tarballs, file, "--prerelease", "--title", rc, "--notes-file", file];
  try {
    execFileSync("gh", args, { stdio: "inherit" });
    console.log(fill(T.prerelease, rc, file));
  } catch (e) {
    ghFailed(e, { name: "GitHub", tool: "gh", args }, T);
  }
}

function ghFailed(e, { name, tool, args }, T) {
  console.error(fill(T.ghFailed, e.message, name, tool));
  console.error(fill(T.catchUp, `${tool} ${args.join(" ")}`));
  process.exitCode = 1;
}

// Acceptance note of a version published without a candidate: « no verdict », to complete by hand;
// it is the body of the release. `tarballs` null in --dry-run (nothing built).
async function directNote({ next, commits, tarballs }) {
  const { noteTexts, renderNote } = await import("./recette-note.mjs");
  const { sha256 } = await import("./acceptance-sheet.mjs");
  return renderNote(
    {
      version: next,
      tarballs: tarballs?.filter(existsSync).map((f) => ({ name: basename(f), sha256: sha256(f) })),
      commits: commits.map((c) => c.subject),
      date: new Date().toISOString().slice(0, 10),
    },
    noteTexts(process.cwd()),
  );
}

async function main() {
  const T = texts();
  const { mode, error: badMode } = releaseMode();
  const { changeForge } = await import("./close-checks.mjs");
  const forge = changeForge(process.cwd());
  const gitlab = forge === "gitlab";
  let barred = gitlab && candidate ? T.candidateGitlab : null;
  if (mode === "team" && !candidate) barred = gitlab ? T.teamGitlab : T.teamDirect;
  if (badMode !== undefined) barred = fill(T.badMode, badMode);
  if (barred) {
    console.error(fill(T.refused, barred));
    process.exitCode = 1;
    return;
  }
  const tag = latestTag();
  const commits = commitsSince(tag);
  const bump = detectBump(commits);
  const packages = publicPackages();
  const existingTags = git(["tag", "-l", "v*"]).split("\n").filter(Boolean);
  const decision = decideVersion({ latest: tag, bump, versions: packageVersions(packages), existingTags }, T);
  if (!decision) {
    // Without a commit to publish, there is necessarily a tag: a repository without commits fails at `git log`.
    console.log(fill(T.nothing, tag));
    return;
  }
  console.log(fill(T.lastTag, tag ?? T.none));
  if (decision.error) {
    console.error(fill(T.refused, decision.error));
    process.exitCode = 1;
    return;
  }
  const next = decision.next;
  if (expected !== undefined && next !== expected) {
    console.error(fill(T.refused, fill(T.notExpected, next, expected)));
    process.exitCode = 1;
    return;
  }
  console.log(fill(T.bump, packages.length ? T.suggestion : T.detected, bump, commits.length));
  console.log(fill(T.next, next, decision.source));
  console.log(fill(T.mode, mode));
  if (packages.length > 0) console.log(fill(T.tarballs, packages.join(", ")));
  const { reviewDocuments } = await import("./release-review.mjs");
  const review = reviewDocuments(process.cwd(), { tag, version: next, lang: T === TEXTS.en ? "en" : "fr" });
  console.log(review.lines.join("\n"));
  if (!review.ok) {
    console.error(fill(T.refused, review.refused));
    process.exitCode = 1;
    return;
  }
  const { dueBarrier } = await import("./release-attestations.mjs"); // a candidate's sheet lists the attestations to redo
  const due = candidate ? null : dueBarrier(process.cwd(), { verdict: !dryRun });
  if (due) (dryRun ? console.log : console.error)(fill(dryRun ? T.wouldRefuse : T.refused, due));
  if (due && !dryRun) {
    process.exitCode = 1;
    return;
  }
  const { ciGate, runner } = await import("./acceptance-sheet.mjs");
  const [sha, branch] = [git(["rev-parse", "HEAD"]), git(["rev-parse", "--abbrev-ref", "HEAD"])];
  const gate = ciGate(process.cwd(), runner(process.cwd()), { sha, ref: branch === "HEAD" ? sha : branch, dryRun, forge });
  if (!gate.ok) {
    console.error(fill(T.refused, gate.message));
    process.exitCode = 1;
    return;
  }
  if (gate.message) console.log(gate.message);
  if (candidate) return publishCandidate({ tag, next, packages, existingTags }, T);
  if (dryRun) {
    const intro = fill(T.noteInRelease, releaseCommand(forge).name);
    console.log(`${intro}\n\n${await directNote({ next, commits, tarballs: packages.length ? null : [] })}`);
    console.log(T.dryRun);
    return;
  }
  const notes = commits.map((c) => `- ${c.subject}`).join("\n");
  // Built before the tag: held to an announced version, a missing tarball leaves nothing published.
  const tarballs = buildTarballs(packages, T);
  if (expected !== undefined && tarballs.length < packages.length) {
    console.error(fill(T.refused, T.missingTarball));
    process.exitCode = 1;
    return;
  }
  if (!pushTag(next, `Release ${next}\n\n${notes}`, T)) return;
  const file = join(mkdtempSync(join(tmpdir(), "create-release-")), `recette-${next}.md`);
  writeFileSync(file, await directNote({ next, commits, tarballs }));
  const command = releaseCommand(forge, next, tarballs, file);
  try {
    execFileSync(command.tool, command.args, { stdio: "inherit" });
    console.log(fill(T.noteWritten, next, file));
    if (tarballs.length > 0) console.log(fill(T.attached, tarballs.join(", ")));
  } catch (e) {
    ghFailed(e, command, T);
  }
}

// Only runs when launched directly (node create-release.mjs), not when detectBump/nextVersion are
// imported for a unit test. Real paths on both sides (QUA-044): a "file://" + argv[1] concatenation
// fails on Windows (D:\... against file:///D:/...), and a URL comparison fails through a symbolic
// link (/var → /private/var on macOS) — main() would silently never run.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) await main();
