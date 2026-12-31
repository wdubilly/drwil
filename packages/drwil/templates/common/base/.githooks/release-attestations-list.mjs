// The attestations a version brings (QUA-382): given, renewed or removed since the last version tag, shown by the CI of a version pull
// request or tag in the summary of the job (GitHub) and in its output (GitLab has no summary). A display: it refuses nothing, needs no
// right to write, and never says « none » when the list could not be established.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { readContracts } from "./contracts.mjs";
import { fill } from "./create-release-texts.mjs";
import { gitRun } from "./release-gesture-files.mjs";

const FOLDER = ".drwil/evidence/attestations/";
const TAG = ["--match", "v[0-9]*.[0-9]*.[0-9]*", "--exclude", "*-*"];

/** On one line: nothing read from a file starts a line of its own in the job's output. */
const line = (text) => String(text).replace(/\s+/g, " ").trim();

/** What Git answers; throws with its error, so that a failed reading is never an empty list. */
function read(root, args) {
  const r = gitRun(root, args);
  if (r.status !== 0) throw new Error(`git ${args[0]} : ${r.stderr}`);
  return r.stdout;
}

/** The last final version before this one (`tag`: the one this run publishes), or null for a first version. */
function lastVersion(root, tag, T) {
  if (read(root, ["rev-parse", "--is-shallow-repository"]) === "true") throw new Error(T.shallow);
  const last = gitRun(root, ["describe", "--tags", "--abbrev=0", ...TAG, ...(tag ? ["--exclude", tag] : []), "HEAD"]);
  if (last.status === 0) return last.stdout;
  // No tag here: a first version, or tags this clone did not fetch.
  const known = read(root, ["ls-remote", "--tags", "origin"]).split("\n");
  const others = known.map((l) => /refs\/tags\/(v\d+\.\d+\.\d+)$/.exec(l)?.[1]).filter((t) => t && t !== tag);
  if (others.length) throw new Error(fill(T.unfetched, others.at(-1)));
  return null;
}

/** The attestation files of `rev`: path → `{ blob, id, date, note }`, read from the file, or from its name when it cannot be. */
function attestations(root, rev) {
  const lines = rev ? read(root, ["ls-tree", "-r", rev, "--", FOLDER]).split("\n") : [];
  return new Map(
    lines.filter(Boolean).map((entry) => {
      const [info, path] = entry.split("\t");
      const blob = info.split(" ")[2];
      const name = path.slice(FOLDER.length).replace(/\.json$/, "");
      const [, named, day] = /^(.+?)-(\d{4}-\d\d-\d\d)T/.exec(name) ?? [null, name, "?"];
      try {
        const { contract, attestedAt, note } = JSON.parse(read(root, ["cat-file", "blob", blob]));
        return [path, { blob, id: line(contract ?? named), date: line(attestedAt ?? day).slice(0, 10), note }];
      } catch {
        return [path, { blob, id: named, date: day, unreadable: true }];
      }
    }),
  );
}

/** The attestations changed from `since` (null: none before) to HEAD, by kind, the oldest first. */
function changes(root, since) {
  const before = attestations(root, since);
  const after = attestations(root, "HEAD");
  const seen = new Set([...before.values()].map((a) => a.id));
  const removed = [...before].filter(([path]) => !after.has(path)).map(([, a]) => a);
  const kinds = { given: [], renewed: [], rewritten: [], removed };
  for (const [path, a] of [...after].sort(([, x], [, y]) => x.date.localeCompare(y.date))) {
    const old = before.get(path);
    if (old) {
      if (old.blob !== a.blob) kinds.rewritten.push(a);
      continue;
    }
    kinds[seen.has(a.id) ? "renewed" : "given"].push(a);
    seen.add(a.id);
  }
  return kinds;
}

/** The text of the list for `version`; throws when it cannot be established. `registry`: the path of the contract registry. */
export function attestationList(root, { version, tag, registry, T }) {
  const since = lastVersion(root, tag, T);
  // A contract removed since is still named by the registry of the last version.
  const old = since ? gitRun(root, ["show", `${since}:${registry}`]).stdout : "";
  const current = existsSync(join(root, registry)) ? readFileSync(join(root, registry), "utf8") : "";
  const contracts = new Map([...readContracts(old), ...readContracts(current)].map((k) => [k.id, k]));
  const entry = ({ id, date, note, unreadable }) => {
    const k = contracts.get(id);
    const tried = unreadable ? T.unreadable : note ? line(note) : T.noNote;
    return [
      `- ${fill(T.entry, id, k?.title || T.noContract, date)}`,
      `  - ${fill(T.judged, line(k?.manual ?? T.noManual))}`,
      `  - ${fill(T.tried, tried)}`,
    ].join("\n");
  };
  const parts = Object.entries(changes(root, since)).filter(([, list]) => list.length);
  const body = parts.map(([kind, list]) => `### ${T[kind]} (${list.length})\n\n${list.map(entry).join("\n")}`);
  const title = fill(T.heading, version, since ? fill(T.since, since) : T.first);
  return [`## ${title}`, ...(body.length ? body : [T.nothing]), T.display].join("\n\n");
}

/** Writes `text` in the output, and in the summary of the job when the forge has one, its HTML and links neutralised. */
export function publish(text, env) {
  console.log(text);
  if (!env.GITHUB_STEP_SUMMARY) return;
  const shown = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/[[\]]/g, "\\$&");
  appendFileSync(env.GITHUB_STEP_SUMMARY, `${shown}\n`);
}
