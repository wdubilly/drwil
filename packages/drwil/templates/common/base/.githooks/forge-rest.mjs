// GitHub through its REST API when GraphQL is refused (a Claude Code cloud session answers HTTP 403 to nearly every
// `gh pr` command): the one translation from REST to the JSON `gh` gives (`mergeStateStatus`, `autoMergeRequest`,
// `statusCheckRollup`), so that following a PR (QUA-100), the main branch (QUA-251) and merged branches (QUA-058) stay
// one code. An automatic merge is scheduled or cancelled (QUA-162, QUA-116) by the environment's own route,
// `ccr/auto_merge`, absent from GitHub's public API: its answer proves nothing, the caller reads the PR again.
// `withRest` wraps the launcher (`spawnSync`): `gh` is always asked first, and only the recognised refusal is asked
// again by `gh api`; any other failure stays one (QUA-013). A partial reading is a failure, never a shorter list.
import { spawnSync } from "node:child_process";

const REPO = "repos/{owner}/{repo}";
// A page of 100 pull requests weighs more than spawnSync's default 1 MB.
const MAX_BUFFER = 64 * 1024 * 1024;

/**
 * True only for the environment's refusal of GraphQL, worded « HTTP 403: … » or, by `gh issue list --search`, « status
 * code: 403 … »: a rate limit or an SSO refusal is a 403 on the same address, and stays a failure.
 */
export const graphqlRefused = (r) => r.status === 1 && /\b403\b.*GraphQL is not available/i.test(String(r.stderr));

/**
 * REST calls through `run` (as `spawnSync`) with its `options`: `api(...args)` (`gh api …`, parsed JSON), `pages(path, key)`
 * (the whole list, `key` its field next to `total_count`), `send(...args)` (a writing, its raw answer), `branch()` (the
 * current one). Each throws on any failure.
 */
export function restClient(run = spawnSync, options = {}) {
  const text = (tool, args) => {
    const r = run(tool, args, { encoding: "utf8", ...options, maxBuffer: MAX_BUFFER });
    if (r.status === 0 && !r.error) return r.stdout;
    throw new Error(r.error?.message || r.stderr?.trim() || `${tool} ${args.join(" ")}: failed`);
  };
  const send = (...args) => text("gh", ["api", ...args]);
  const api = (...args) => JSON.parse(send(...args));
  // Page by page: `--paginate` may stop without saying so. A list without a total ends on an empty page only.
  const pages = (path, { key, enough = () => false } = {}) => {
    const seen = new Map();
    let page = 0;
    for (;;) {
      page += 1;
      const body = api(`${path}${path.includes("?") ? "&" : "?"}per_page=100&page=${page}`);
      const before = seen.size;
      const items = key ? body[key] : body;
      for (const item of items) seen.set(item.id, item);
      const list = [...seen.values()];
      if (key ? seen.size === body.total_count : !items.length || enough(list)) return list;
      if (seen.size === before) throw new Error(`gh api ${path}: partial reading (${seen.size} read, page ${page})`);
    }
  };
  return { api, send, pages, branch: () => text("git", ["symbolic-ref", "--quiet", "--short", "HEAD"]).trim() };
}

const upper = (s) => String(s ?? "").toUpperCase();

/** A pull request of REST (`pulls/<n>`) in the shape of `gh pr view --json`, without its checks; throws when unreadable. */
export function restPr(p) {
  if (!Number.isInteger(p?.number) || typeof p.state !== "string" || !p.head?.sha) throw new Error("gh api: unreadable pull request");
  return {
    number: p.number,
    state: p.merged ? "MERGED" : upper(p.state),
    headRefName: p.head.ref,
    headRefOid: p.head.sha,
    mergeStateStatus: upper(p.mergeable_state ?? "unknown"),
    autoMergeRequest: p.auto_merge ? { mergeMethod: upper(p.auto_merge.merge_method) } : null,
    // Before the merge, REST gives there the trial merge commit.
    mergeCommit: p.merged ? { oid: p.merge_commit_sha } : null,
  };
}

/** `statusCheckRollup` of the commit `sha`: its check runs and its commit statuses, all of them. */
function rollup({ pages }, sha) {
  const checks = pages(`${REPO}/commits/${sha}/check-runs`, { key: "check_runs" });
  const statuses = pages(`${REPO}/commits/${sha}/status`, { key: "statuses" });
  const runs = checks.length ? pages(`${REPO}/actions/runs?head_sha=${sha}`, { key: "workflow_runs" }) : [];
  const names = new Map(runs.map((r) => [String(r.id), r.name]));
  const workflow = (url) => {
    const run = /\/actions\/runs\/(\d+)\//.exec(url ?? "")?.[1];
    // An unknown run keeps a name of its own: two workflows are never taken for one (QUA-100, skipped checks).
    return run ? (names.get(run) ?? `run ${run}`) : "";
  };
  return [
    ...checks.map((c) => ({
      name: c.name,
      status: upper(c.status),
      conclusion: upper(c.conclusion),
      detailsUrl: c.details_url,
      workflowName: workflow(c.details_url),
    })),
    ...statuses.map((s) => ({ context: s.context, state: upper(s.state) })),
  ];
}

// The head's owner is the repository's: a PR from a fork is not found by its branch, only by its number.
const ofBranch = ({ pages }, state, branch, enough) =>
  pages(`${REPO}/pulls?state=${state}&head={owner}:${encodeURIComponent(branch)}`, { enough }).filter((p) => p.head.ref === branch);

function prView(client, { target, fields }) {
  let number = target;
  if (!/^\d+$/.test(number ?? "")) {
    const branch = number ?? client.branch();
    const prs = ofBranch(client, "all", branch);
    // Like `gh`: the open one first, else the most recent.
    number = (prs.find((p) => p.state === "open") ?? prs[0])?.number;
    if (!number) throw new Error(`no pull requests found for branch "${branch}"`);
  }
  const pr = restPr(client.api(`${REPO}/pulls/${number}`));
  return fields.includes("statusCheckRollup") ? { ...pr, statusCheckRollup: rollup(client, pr.headRefOid) } : pr;
}

function prList(client, { flags }) {
  if (flags["--state"] !== "merged") throw new Error(`gh pr list --state ${flags["--state"]}: not read by REST`);
  const merged = (prs) => prs.filter((p) => p.merged_at);
  const enough = (prs) => merged(prs).length >= Number(flags["--limit"]);
  const prs = flags["--head"]
    ? ofBranch(client, "closed", flags["--head"], enough)
    : client.pages(`${REPO}/pulls?state=closed`, { enough });
  return merged(prs).map((p) => restPr({ ...p, merged: true }));
}

/** Open issues (REST lists the pull requests with them); a search is left to the caller, which reads the titles. */
const issueList = ({ pages }) => pages(`${REPO}/issues?state=open`).filter((i) => !i.pull_request);

const READS = {
  "pr view": { read: prView, known: ["--json"] },
  "pr list": { read: prList, known: ["--json", "--state", "--limit", "--head"] },
  "issue list": { read: issueList, known: ["--json", "--state", "--search"] },
};

/** The writings, by `gh`'s arguments without the PR's number: method, path under it, fields. A direct merge is not one of them. */
const WRITES = {
  "pr update-branch": ["PUT", "update-branch"],
  "pr merge --auto --merge": ["PUT", "ccr/auto_merge", "-f", "merge_method=merge"],
  "pr merge --disable-auto": ["DELETE", "ccr/auto_merge"],
};

/** The call `gh api` of a writing of `gh`, without `api`; undefined when it has none. */
export function writeCall(args) {
  const [method, path, ...fields] = WRITES[args.filter((_, i) => i !== 2).join(" ")] ?? [];
  return method && /^\d+$/.test(args[2]) ? ["--method", method, `${REPO}/pulls/${args[2]}/${path}`, ...fields] : undefined;
}

// An answer of GitHub or of the environment about the request itself; an authentication, a quota, a breakdown is not one.
const refusal = (message) => /\bHTTP (403|404|405|409|410|422)\b/.test(message) && !/rate limit/i.test(message);

/** A writing by REST, in the shape of a run, marked `rest`; failed, `refused` tells a refusal from a call that did not go through. */
function write(client, call) {
  try {
    return { status: 0, stdout: client.send(...call), stderr: "", rest: true };
  } catch (e) {
    return { status: 1, stdout: "", stderr: e.message, rest: true, refused: refusal(e.message) };
  }
}

/** `gh`'s arguments after the command: `{ target, flags, fields }`; an option not translated is refused, never ignored. */
function parse(args, known) {
  const target = args[0]?.startsWith("--") ? undefined : args[0];
  const flags = {};
  for (let i = target === undefined ? 0 : 1; i < args.length; i += 2) {
    if (!known.includes(args[i])) throw new Error(`gh ${args[i]}: not read by REST`);
    flags[args[i]] = args[i + 1];
  }
  return { target, flags, fields: flags["--json"].split(",") };
}

const pick = (fields) => (o) =>
  Object.fromEntries(
    fields.map((f) => {
      if (!(f in o)) throw new Error(`gh --json ${f}: not read by REST`);
      return [f, o[f]];
    }),
  );

/** `run` (as `spawnSync`) whose `gh` commands refused by GraphQL are answered by REST, in the same shape; the rest unchanged. */
export function withRest(run = spawnSync) {
  return (tool, args, options) => {
    const r = run(tool, args, options);
    if (tool !== "gh" || !graphqlRefused(r)) return r;
    const call = writeCall(args);
    if (call) return write(restClient(run, options), call);
    const command = READS[args.slice(0, 2).join(" ")];
    if (!command) return r;
    try {
      const asked = parse(args.slice(2), command.known);
      const read = command.read(restClient(run, options), asked);
      const shape = pick(asked.fields);
      return { status: 0, stdout: JSON.stringify(Array.isArray(read) ? read.map(shape) : shape(read)), stderr: "" };
    } catch (e) {
      return { status: 1, stdout: "", stderr: e.message };
    }
  };
}
