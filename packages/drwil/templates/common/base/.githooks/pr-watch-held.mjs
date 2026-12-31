// Why a green pull request whose automatic merge is scheduled is still not merged (QUA-100). It only reads: it schedules, resolves
// and merges nothing. A cause is a fact the forge gives, never a guess: an unresolved thread or a missing approval is one only when
// a rule of the target branch asks for it; what cannot be read is no cause, and « not read » is then what is said. GitHub: REST for
// the state and the rules, GraphQL for the threads, the decision and the older branch protection, replaced in a Claude Code cloud
// session, which refuses it, by the environment's route and by the reviews. GitLab: `detailed_merge_status` names the cause.
import { mergeStatus } from "./merge-auto-forge.mjs";
import { fill } from "./pr-watch-texts.mjs";

/** The forge merges a few seconds after the CI is green: before this delay, only a cause it already states is said. */
export const HELD_MS = 2 * 60_000;

const REPO = "repos/{owner}/{repo}";
const QUERY = `query($owner:String!,$repo:String!,$number:Int!){repository(owner:$owner,name:$repo){pullRequest(number:$number){
reviewDecision reviewThreads(first:100){nodes{isResolved path line}}
baseRef{branchProtectionRule{requiresConversationResolution requiredStatusCheckContexts}}}}}`;
// GitHub's states of a PR it would merge: nothing holds it.
const FREE = new Set(["clean", "unstable", "has_hooks"]);

const list = (v) => (Array.isArray(v) ? v : []);
const place = (path, line) => (path ? `${path}${line ? `:${line}` : ""}` : null);
const threadCause = (places) => ({ kind: "thread", detail: [...new Set(places.filter(Boolean))].join(", ") });

/** Threads, decision and older protection of the PR `n`, in one shape; `threads` empty and `decision` undefined when not read. */
function discussion(n, gh, memo) {
  if (!memo.refused) {
    const asked = ["-F", "owner={owner}", "-F", "repo={repo}", "-F", `number=${n}`];
    const pr = gh(["api", "graphql", "-f", `query=${QUERY}`, ...asked])?.data?.repository?.pullRequest;
    if (pr) {
      const threads = list(pr.reviewThreads?.nodes).map((t) => ({ resolved: t.isResolved, path: t.path, line: t.line }));
      return { threads, decision: pr.reviewDecision, older: pr.baseRef?.branchProtectionRule };
    }
    // Refused once, it stays refused: asked again at each turn, it would only repeat its error.
    memo.refused = true;
  }
  return { threads: list(gh(["api", `${REPO}/pulls/${n}/ccr/review_threads`])) };
}

/** True when the forge says an approval is missing, or, its decision not read, when fewer stand than the rules ask for. */
function unapproved(n, gh, decision, needed) {
  if (decision !== undefined) return ["REVIEW_REQUIRED", "CHANGES_REQUESTED"].includes(decision);
  if (!needed) return false;
  const reviews = gh(["api", `${REPO}/pulls/${n}/reviews?per_page=100`]);
  // A full page may hide the next one.
  if (!Array.isArray(reviews) || reviews.length === 100) return false;
  const last = new Map(reviews.filter((r) => r.state !== "COMMENTED").map((r) => [r.user?.login, r.state]));
  return [...last.values()].filter((state) => state === "APPROVED").length < needed;
}

/** Required checks that no check of the PR's head commit answers to; none when they cannot be read. */
function missingChecks(n, gh, required) {
  const rollup = required.length ? gh(["pr", "view", String(n), "--json", "statusCheckRollup"])?.statusCheckRollup : null;
  if (!Array.isArray(rollup)) return [];
  const present = new Set(rollup.map((c) => c.name ?? c.context));
  return [...new Set(required)].filter((name) => !present.has(name));
}

function githubHeld(n, { gh, settled, memo }) {
  const pr = gh(["api", `${REPO}/pulls/${n}`]);
  const state = pr?.mergeable_state;
  const base = pr?.base?.ref;
  const rules = base ? list(gh(["api", `${REPO}/rules/branches/${encodeURIComponent(base)}?per_page=100`])) : [];
  // In a merge queue, the forge is still working on the merge.
  if (rules.some((r) => r.type === "merge_queue")) return { queued: true, causes: [] };
  if (state === "dirty") return { state, causes: [{ kind: "conflict" }] };
  if (FREE.has(state)) return { state, causes: [] };
  const causes = state === "behind" ? [{ kind: "behind" }] : [];
  const of = (type) => rules.filter((r) => r.type === type).map((r) => r.parameters ?? {});
  const reviews = of("pull_request");
  const { threads, decision, older } = discussion(n, gh, memo);
  const open = threads.filter((t) => t.resolved === false);
  const mustResolve = older?.requiresConversationResolution === true || reviews.some((r) => r.required_review_thread_resolution === true);
  if (open.length && mustResolve) causes.push(threadCause(open.map((t) => place(t.path, t.line))));
  const needed = Math.max(0, ...reviews.map((r) => r.required_approving_review_count ?? 0));
  if (unapproved(n, gh, decision, needed)) causes.push({ kind: "approval" });
  // A check of another workflow may take a moment to be registered.
  if (settled) {
    const required = of("required_status_checks").flatMap((r) => list(r.required_status_checks).map((c) => c.context));
    const missing = missingChecks(n, gh, [...required, ...list(older?.requiredStatusCheckContexts)]);
    if (missing.length) causes.push({ kind: "check", detail: missing.join(", ") });
  }
  return { state, causes };
}

const APPROVAL = new Set(["not_approved", "requested_changes"]);
const CHECK = new Set(["ci_must_pass", "status_checks_must_pass"]);

function gitlabHeld(n, { glab, view, settled }) {
  const state = view.detailed_merge_status;
  const said = { DIRTY: "conflict", BEHIND: "behind" }[mergeStatus(view)];
  if (said) return { state, causes: [{ kind: said }] };
  if (state === "discussions_not_resolved") {
    const notes = list(glab(["api", `projects/:id/merge_requests/${n}/discussions?per_page=100`])).flatMap((d) => list(d.notes));
    const open = notes.filter((note) => note.resolvable === true && note.resolved === false);
    return { state, causes: [threadCause(open.map(({ position: p }) => place(p?.new_path, p?.new_line)))] };
  }
  if (APPROVAL.has(state)) return { state, causes: [{ kind: "approval" }] };
  return { state, causes: settled && CHECK.has(state) ? [{ kind: "check", detail: state }] : [] };
}

/**
 * Follows what holds one PR, from its first green look: `why({ n, view, off, last })` gives the message to stop on, or null while
 * the merge may still come. `off`: the forge says the merge seen scheduled no longer is; `last`: no other look is left. `reset()`
 * when the CI is no longer green.
 */
export function holder({ gitlab, gh, glab, now, name, T }) {
  const memo = {};
  let since = null;
  let looksOff = 0;
  const reset = () => {
    since = null;
    looksOff = 0;
  };
  const why = ({ n, view, off, last }) => {
    since ??= now();
    looksOff = off ? looksOff + 1 : 0;
    const settled = now() - since >= HELD_MS;
    const { state, queued, causes } = gitlab ? gitlabHeld(n, { glab, view, settled }) : githubHeld(n, { gh, settled, memo });
    if (queued) return null;
    // Seen once, it may be the merge being made: said only if the next look sees it too.
    if (off && looksOff < 2 && !last) return null;
    if (off) causes.unshift({ kind: "cancelled" });
    if (!causes.length && settled) causes.push({ kind: "unread", detail: state });
    if (!causes.length) return null;
    const lines = causes.map(({ kind, detail }) => `  - ${fill(T.causes[kind], n, detail ? ` (${detail})` : "")}`);
    return [fill(T.held, name(n)), ...lines, fill(T.heldEnd, n)].join("\n");
  };
  return { why, reset };
}
