// Zones du projet du fichier de CI et placement de ce qui n'est pas du kit (QUA-283) : `init` réécrit la partie du kit et
// replace dans les zones chaque job et stage qui n'est pas du gabarit, rien du projet n'est perdu. Une clé définie des deux
// côtés avec un contenu différent, ou sans place (ci-zone-keys.ts), laisse le fichier tel quel (D-f) : fusionner deux YAML
// pourrait affaiblir une garde du kit sans que rien ne le dise. Sans balises, un job qui ne diffère d'une version livrée que
// par des étapes du projet est du kit : celles d'avant le pas qui lance les contrôles vont dans les zones de préparation
// (`checks` et tranches), les autres dans `steps` ; une étape qu'on ne peut établir laisse le fichier tel quel (D-c étendue).
import { createHash } from "node:crypto";
import { type Block, blocksAt, isComment, keyAt, meaning, putKept, topKeys, trimBlank } from "./ci-zone-keys.js";
import { projectSteps } from "./ci-zone-steps.js";

export type Forge = "github" | "gitlab";

/** Zones: preparation of `checks` and of a slice, end of each, jobs, GitLab stages; only `steps` and `jobs` required (older kits). */
const ZONES = ["setup", "shard-setup", "shard-steps", "steps", "jobs", "stages"] as const;
const REQUIRED = ["steps", "jobs"];
const marker = (kind: "begin" | "end", zone: string) => new RegExp(`^\\s*# drwil-project-${kind} ${zone}\\s*$`);
const ANY_MARKER = /^\s*# drwil-project-(begin|end) [\w-]+\s*$/;
const lines = (text: string): string[] => text.split(/\r?\n/);

/** Lines inside each zone, or null when a required zone is missing or its markers are not in order. */
export function zonesOf(text: string): Record<string, string[]> | null {
  const all = lines(text);
  const out: Record<string, string[]> = {};
  for (const zone of ZONES) {
    const from = all.findIndex((l) => marker("begin", zone).test(l));
    const to = all.findIndex((l) => marker("end", zone).test(l));
    if (from >= 0 && to > from) out[zone] = all.slice(from + 1, to);
    else if (REQUIRED.includes(zone)) return null;
  }
  return out;
}

/** The file without its zones (markers and content): what is the kit's, or the project's left outside. */
function outsideOf(text: string): string[] {
  const [out, marked] = [[] as string[], zonesOf(text) !== null];
  let inZone = false;
  for (const l of lines(text)) {
    if (ANY_MARKER.test(l)) inZone = marked && /begin/.test(l);
    else if (!inZone) out.push(l);
  }
  return out;
}

/** GitLab: every top-level key is movable (jobs, hidden jobs, global keys the kit has not). GitHub: the jobs; its other keys are not. */
export function unitsOf(forge: Forge, all: string[]): { movable: Block[]; fixed: Block[] } {
  const top = blocksAt(all, 0);
  if (forge === "gitlab") return { movable: top, fixed: [] };
  const jobs = top.find((b) => b.key === "jobs");
  const body = jobs ? jobs.lines.slice(jobs.lines.findIndex((l) => keyAt(0).test(l)) + 1) : [];
  return { movable: blocksAt(body, 2), fixed: top.filter((b) => b.key !== "jobs") };
}

export const stagesOf = (b: Block | undefined): string[] => {
  const text = (b?.lines ?? []).filter((l) => !isComment(l)).join("\n");
  const flow = /^stages:\s*\[([^\]]*)\]/m.exec(text)?.[1];
  const items = flow !== undefined ? flow.split(",") : [...text.matchAll(/^\s+-\s*(.+?)\s*$/gm)].map((m) => m[1]);
  return items.map((s) => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
};

/** A job's own lines and the items of its `steps` (GitHub) or `script` (GitLab) list, each with its comments and those just above it. */
export function itemsOf(forge: Forge, b: Block): { rest: string[]; items: string[][] } {
  const at = forge === "github" ? 6 : 4;
  const head = new RegExp(`^ {${at - 2}}${forge === "github" ? "steps" : "script"}:\\s*$`);
  const [rest, items, pending] = [[] as string[], [] as string[][], [] as string[]];
  let inList = false;
  for (const l of b.lines) {
    const indent = l.search(/\S/);
    if (!inList) inList = !!rest.push(l) && head.test(l);
    else if (new RegExp(`^ {${at}}- `).test(l)) items.push([...pending.splice(0), l]);
    else if (isComment(l) && (indent === at || (indent > at && !items.length))) pending.push(l);
    else if ((indent < 0 || indent > at) && items.length) items[items.length - 1].push(l);
    else [inList] = [false, rest.push(...pending.splice(0), l)];
  }
  return { rest: [...rest, ...pending], items };
}
const sha = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 12);
export const print = (ls: string[]) => sha(meaning({ key: "", lines: ls }));
const label = (item: string[]) => {
  const text = item.filter((l) => !isComment(l)).join("\n");
  return (/\bname:\s*(.+)/.exec(text) ?? /\buses:\s*(.+)/.exec(text) ?? /^\s*-\s*(?:run:\s*)?(.+)/.exec(text))?.[1].trim();
};

type Extra = { extra: string[][] | null; before: number; unsure: string[] };
/** Steps `b` adds to a shipped version of its kit job (or the template's `current`), the first `before` ahead of the checks; or those unsure. */
function kitSteps(forge: Forge, shipped: string[], b: Block, current?: Block): Extra {
  const { rest, items } = itemsOf(forge, b);
  const versions = shipped.map((e) => e.split(" ")).filter(([k]) => k === b.key);
  if (current) versions.push([b.key, print(itemsOf(forge, current).rest), ...itemsOf(forge, current).items.map(print)]);
  // The version that explains the most steps: an older one, with fewer steps, would take the newer kit steps for the project's.
  let best: Extra | null = null;
  for (const [, own, ...steps] of versions) {
    let [i, before, extra] = [0, -1, [] as string[][]];
    for (const it of items)
      if (steps[i] !== print(it)) extra.push(it);
      else if (++i && before < 0 && /run-checks\.mjs/.test(it.filter((l) => !isComment(l)).join("\n"))) before = extra.length;
    const fewer = extra.length < (best?.extra?.length ?? Number.POSITIVE_INFINITY);
    if (own === print(rest) && i === steps.length && fewer) best = { extra, before: before < 0 ? 0 : before, unsure: [] };
  }
  if (best) return best;
  const known = new Set(versions.flat());
  return { extra: null, before: 0, unsure: items.filter((it) => !known.has(print(it))).map((it) => `${label(it)}`) };
}

export interface Placed {
  /** The template, its zones filled with the project's; null when a conflict leaves the file as it is. */
  content: string | null;
  moved: string[];
  /** Keys both define with different content. */
  conflicts: string[];
  /** GitHub top-level keys of the project with no place (not `concurrency`): the file is left as it is. */
  unplaced?: string[];
  /** GitHub top-level keys of the template, different in a marked file: replaced by the kit's, named. */
  replaced?: string[];
  unguarded?: string[];
}
const SKIP = "      - if: needs.plan.outputs.skip != 'true'";
/** GitHub: a project step moved into `checks` follows the plan's skip like the kit's; one with a condition of its own (`unguarded`) is kept. */
function skipOf(forge: Forge, items: string[][], unguarded: string[]): string[][] {
  return items.map((it) => {
    const at = it.findIndex((l) => !isComment(l));
    if (forge === "gitlab" || it.some((l) => /^ {6}- if:.*plan\.outputs\.skip|^ {8}if:.*plan\.outputs\.skip/.test(l))) return it;
    if (it.some((l) => /^ {6}- (if:|\{)|^ {8}if:/.test(l)) && unguarded.push(`${label(it)}`)) return it;
    return [...it.slice(0, at), SKIP, it[at].replace(/^ {6}- /, " ".repeat(8)), ...it.slice(at + 1)];
  });
}

/** What `init` writes over an existing CI file: the kit's part from the template, the project's in its zones; `shipped`: prints of the kit's old files. */
export function placeProject(forge: Forge, template: string, existing: string, shipped: string[] = []): Placed {
  const zones = zonesOf(existing);
  const kit = unitsOf(forge, outsideOf(template));
  const mine = unitsOf(forge, outsideOf(existing));
  const kitBlock = (key: string) => [...kit.movable, ...kit.fixed].find((b) => b.key === key);
  const conflicts = new Set<string>();
  const [moved, stages] = [[] as Block[], [] as string[]];
  const [setup, steps, shardSetup, shardSteps] = [[], [], [], []] as string[][][];
  // Marked, the steps the project added to `checks` or to the slices' job go to that job's zones; the rest is the kit's.
  const markedSteps = (b: Block) => {
    const into = { checks: [setup, steps], shards: [shardSetup, shardSteps] }[b.key];
    if (!into) return;
    const [items, own] = [b, kitBlock(b.key) as Block].map((x) => itemsOf(forge, x).items);
    const known = new Set([...shipped.flatMap((e) => e.split(" ").slice(2)), ...own.map(print)]);
    const proven = forge === "gitlab" ? kitSteps(forge, shipped, b, kitBlock(b.key)) : null;
    // GitLab: a line of `script` has no name, only a job of the kit otherwise untouched proves the lines are the project's.
    const { before, after } = proven
      ? { before: proven.extra?.slice(0, proven.before) ?? [], after: proven.extra?.slice(proven.before) ?? [] }
      : projectSteps(items, own, (it) => known.has(print(it)));
    for (const [i, list] of [before, after].entries()) into[i].push(...list);
  };
  // Unmarked, a key of the template that differs from it is the kit's when a shipped version of it matches, the steps
  // the project added to `checks` aside; anything else stays the project's, named (D-f).
  const judge = (b: Block) => {
    if (meaning(kitBlock(b.key)) === meaning(b)) return;
    if (zones) return markedSteps(b);
    const { extra, before, unsure } = kitSteps(forge, shipped, b, kitBlock(b.key));
    if (!extra || (extra.length && b.key !== "checks")) conflicts.add(unsure.length ? `${b.key} (${unsure.join(", ")})` : b.key);
    else [setup.push(...extra.slice(0, before)), steps.push(...extra.slice(before))];
  };
  // In the zone, a key the template has too would be defined twice.
  for (const b of zones ? blocksAt(zones.jobs, forge === "gitlab" ? 0 : 2) : []) if (kitBlock(b.key)) conflicts.add(b.key);
  // Outside a marked file, the template's keys are the kit's; in an unmarked one, they are the project's until proven equal.
  const top = topKeys(mine.fixed, kitBlock, zones !== null, judge);
  for (const b of mine.movable) {
    if (forge === "gitlab" && b.key === "stages") {
      const old = shipped.filter((e) => e.startsWith("stage ")).map((e) => e.slice(6));
      const known = [...stagesOf(kitBlock("stages")), ...stagesOf({ key: "", lines: zones?.stages ?? [] }), ...old];
      stages.push(...stagesOf(b).filter((s, i, all) => !known.includes(s) && all.indexOf(s) === i));
    } else if (kitBlock(b.key)) judge(b);
    // A job a shipped version had and the template no longer has (renamed) is the kit's, dropped.
    else if (kitSteps(forge, shipped, b).extra?.length !== 0) moved.push(b);
  }
  const names = [
    ...moved.map((b) => b.key),
    ...stages.map((s) => `stage ${s}`),
    ...[...setup, ...steps, ...shardSetup, ...shardSteps].map((s) => `step ${label(s)}`),
  ];
  const some = (key: string, list: string[]) => (list.length ? { [key]: list } : {});
  if (conflicts.size || top.unplaced.length)
    return { content: null, moved: [], conflicts: [...conflicts], ...some("unplaced", top.unplaced) };
  const unguarded: string[] = [];
  const [pre, post] = [skipOf(forge, setup, unguarded), skipOf(forge, steps, unguarded)];
  const added: Record<string, string[]> = {
    jobs: moved.flatMap((b) => ["", ...trimBlank(b.lines)]),
    stages: stages.map((s) => `  - ${s}`),
    setup: pre.flatMap(trimBlank),
    "shard-setup": (zones ? shardSetup : setup).flatMap(trimBlank),
    "shard-steps": shardSteps.flatMap(trimBlank),
    steps: post.flatMap(trimBlank),
  };
  let result = lines(template);
  for (const zone of ZONES) {
    const from = result.findIndex((l) => marker("begin", zone).test(l));
    const to = result.findIndex((l) => marker("end", zone).test(l));
    if (from < 0 || to < from) continue;
    const content = [...(zones?.[zone] ?? zonesOf(template)?.[zone] ?? []), ...(added[zone] ?? [])];
    result = [...result.slice(0, from + 1), ...content, ...result.slice(to)];
  }
  const eol = /\r\n/.test(existing) ? "\r\n" : "\n";
  const content = putKept(result, top.kept).join(eol);
  return { content, moved: names, conflicts: [], ...some("replaced", top.replaced), ...some("unguarded", unguarded) };
}
