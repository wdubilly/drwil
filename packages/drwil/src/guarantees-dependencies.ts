// The dependency audit (SEC-006): declared by `drwil guarantees` for npm and Python (QUA-389), proposed by `drwil doctor`
// otherwise (QUA-390). Nothing here replaces nor doubles an audit the project declares.
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { DiagnosisPoint } from "./doctor.js";
import { at, type DeclaredCheck } from "./guarantees-table.js";
import { assembledHooks, hookText } from "./hook-files.js";
import { fill, type MessageLang } from "./i18n.js";
import { AUDIT_ID } from "./own-checks.js";
import { detectStack } from "./stack.js";

const MODULE = "check-dependencies.mjs";
/** The file the audit runs from, and its command: its own file, or the one the hooks are assembled in and its name there. */
const SEPARATE = { file: `.githooks/${MODULE}`, command: `.githooks/${MODULE}` };
const ASSEMBLED = { file: ".githooks/drwil.mjs", command: ".githooks/drwil.mjs check-dependencies" };
const delivered = (run: unknown) => [SEPARATE, ASSEMBLED].some(({ command }) => String(run).includes(command));

const TEXTS = {
  fr: {
    label: "Audit des dépendances",
    wired:
      "contrôle `{0}` déclaré pour {1} (SEC-006) : une faille grave ou critique bloque ; il lit le registre public, un audit qui n'a pas pu tourner refuse aussi ; seul un commit hors ligne passe, avec un avertissement",
    pip: "`pip-audit` doit être installé sur chaque poste et dans la CI (`pip install pip-audit`), sinon l'audit Python est « non exécuté » et refuse, au commit aussi",
    cited: "SEC-006 cite désormais `{0}`, à la place de son champ Manuel",
    toCite: "à citer dans SEC-006 : écrire **Check** : `{0}` à la place de son champ Manuel, sinon `drwil verify` ne le rejoue pas",
    kept: "contrôle `{0}` déjà déclaré : gardé tel quel, jamais remplacé",
    partial: "ajouter `{0}` à la commande de `{1}` : ces dépendances ne sont pas auditées",
    propose:
      "les dépendances ne sont pas auditées (SEC-006) : ajouter `{0}` à `.drwil/ia-first.json` → `checks`, puis citer `{1}` dans SEC-006 (**Check** : `{1}` à la place de son champ Manuel)",
    other:
      "`{0}` ({1}) : aucun audit livré pour cette pile ; déclarer celui de son outil dans `checks`, avec un `id` comme `{2}`, par exemple `{3}`, et le citer dans SEC-006",
    update: "mettre d'abord le kit à jour, `npx drwil init` ; puis ",
  },
  en: {
    label: "Dependency audit",
    wired:
      "check `{0}` declared for {1} (SEC-006): a high or critical flaw blocks; it reads the public registry, an audit that could not run fails too; only an offline commit goes through, with a warning",
    pip: "`pip-audit` must be installed on every machine and in the CI (`pip install pip-audit`), otherwise the Python audit is « not run » and fails, at commit too",
    cited: "SEC-006 now cites `{0}`, in place of its Manual field",
    toCite: "to cite in SEC-006: write **Check** : `{0}` in place of its Manual field, otherwise `drwil verify` does not replay it",
    kept: "check `{0}` already declared: kept as it is, never replaced",
    partial: "add `{0}` to the command of `{1}`: these dependencies are not audited",
    propose:
      "the dependencies are not audited (SEC-006): add `{0}` to `.drwil/ia-first.json` → `checks`, then cite `{1}` in SEC-006 (**Check** : `{1}` in place of its Manual field)",
    other:
      "`{0}` ({1}): no audit delivered for this stack; declare the one of its tool in `checks`, with an `id` such as `{2}`, for example `{3}`, and cite it in SEC-006",
    update: "update the kit first, `npx drwil init`; then ",
  },
};

// `npm audit`, `npm --prefix web audit`, `npm run deps:audit`; not a test, nor a script, that only has the word in its name.
const auditOf = (manager: string) => new RegExp(`\\b${manager}(?:\\s+(?!--\\s|-t\\s|test\\b)\\S+)*?\\s+(?:\\S+:)?audit(?:[\\s;&|)]|$)`);
/** Audit commands of the stacks without a delivered one, and what recognizes them in a declared check. */
const OTHERS: Record<string, { command: string; known: RegExp }> = {
  pnpm: { command: "pnpm audit --audit-level high", known: auditOf("pnpm") },
  Yarn: { command: "yarn npm audit --severity high", known: auditOf("yarn") },
  Bun: { command: "bun audit --audit-level=high", known: auditOf("bun") },
  Go: { command: "govulncheck ./...", known: /govulncheck/ },
  Rust: { command: "cargo audit", known: /\bcargo[ -](audit|deny)\b/ },
  PHP: { command: "composer audit", known: auditOf("composer") },
  Ruby: { command: "bundle exec bundler-audit check --update", known: /\bbundler?[ -]audit\b/ },
  ".NET": { command: "dotnet restore -p:NuGetAuditLevel=high -warnaserror:NU1903,NU1904", known: /NuGetAudit|--vulnerable/ },
  "Java/Maven": { command: "mvn org.owasp:dependency-check-maven:check -DfailBuildOnCVSS=7", known: /dependency-check/ },
  "JVM/Gradle": { command: "./gradlew dependencyCheckAnalyze", known: /dependencyCheck/ },
  Dart: { command: "osv-scanner scan source -L pubspec.lock", known: /osv-scanner/ },
};
const KINDS: Record<string, "npm" | "python" | undefined> = { "Node.js": "npm", Python: "python" };
const NPM = auditOf("npm");
const KNOWN = { npm: { test: (r: string) => NPM.test(r) || /\baudit-ci\b/.test(r) }, python: /\bpip[-_]audit\b|\bsafety (check|scan)\b/ };
// Scanners that read every stack.
const GENERAL = /osv-scanner|\btrivy\b|\bgrype\b|\bsnyk\b|dependency-check/;

const LOCKS: [string, string | null][] = [
  ["package-lock.json", null],
  ["npm-shrinkwrap.json", null],
  ["pnpm-lock.yaml", "pnpm"],
  ["yarn.lock", "Yarn"],
  ["bun.lock", "Bun"],
  ["bun.lockb", "Bun"],
];
/** The package manager of a Node layer, null for npm: its own lock file decides, else the root's (workspaces). */
const otherManager = (root: string, layer: string): string | null =>
  [layer, "."].map((l) => LOCKS.find(([f]) => existsSync(join(root, l, f)))).find(Boolean)?.[1] ?? null;

interface Contract {
  id?: string;
  checks?: string[] | null;
}
export interface AuditPlan {
  /** Targets of the delivered audit that nothing audits yet (`npm:<layer>`, `python:<layer>`). */
  targets: string[];
  /** The delivered audit's check, or the project's own one under its id. */
  declared: DeclaredCheck | undefined;
  others: { layer: string; stack: string }[];
}

/** What of the project is not audited by a declared check; nothing when SEC-006 cites a check of the project's own. */
export function auditPlan(root: string, list: unknown, contracts: Contract[]): AuditPlan {
  const checks: unknown[] = Array.isArray(list) ? list : [];
  const ids = checks.map((c) => at(c, "id"));
  const declared = checks.find((c) => at(c, "id") === AUDIT_ID) as DeclaredCheck | undefined;
  const plan: AuditPlan = { targets: [], declared, others: [] };
  const cited = contracts.find((k) => k.id === "SEC-006")?.checks ?? [];
  if (cited.some((id) => id !== AUDIT_ID && ids.includes(id))) return plan;
  const runs = checks.map((c) => String(at(c, "run") ?? ""));
  // A command of the project's own under the audit's id says nothing of what it reads: trusted, never completed.
  if (runs.some((r) => GENERAL.test(r)) || (declared && !delivered(declared.run))) return plan;
  const named = runs.find(delivered)?.split(/\s+(?=(?:npm|python):|")/) ?? [];
  const audited = (target: string) => named.some((n) => n.replaceAll('"', "") === target);
  for (const { path, technos } of detectStack(root))
    for (const techno of technos) {
      const stack = techno.replace(/ \(.*/, "");
      const kind = KINDS[stack];
      const other = kind === "npm" ? otherManager(root, path) : kind ? null : stack;
      if (other) {
        if (!runs.some((r) => OTHERS[other].known.test(r))) plan.others.push({ layer: path, stack: other });
      } else if (kind && !audited(`${kind}:${path}`) && !runs.some((r) => KNOWN[kind].test(r))) plan.targets.push(`${kind}:${path}`);
    }
  return plan;
}

const FILES = {
  npm: ["**/package.json", "**/package-lock.json", "**/npm-shrinkwrap.json"],
  python: ["**/requirements*.txt", "**/pyproject.toml", "**/pylock*.toml"],
};

/** The declaration of the delivered audit in the project `root`. `reuse: false`: a flaw is discovered without any file changing. */
export function auditCheck(root: string, targets: string[]): DeclaredCheck {
  const { file, command } = assembledHooks(root) ? ASSEMBLED : SEPARATE;
  const kinds = (["npm", "python"] as const).filter((k) => targets.some((t) => t.startsWith(`${k}:`)));
  const quoted = targets.map((t) => (/^[\w./:@-]+$/.test(t) ? t : JSON.stringify(t)));
  return {
    id: AUDIT_ID,
    name: `dependency audit (${kinds.join(", ")})`,
    run: `node ${command} ${quoted.join(" ")}`,
    reuse: false,
    paths: [...kinds.flatMap((k) => FILES[k]), file, ".drwil/ia-first.json"],
    degradable: false,
  };
}

/** Lines for what the delivered audit does not cover: the targets to add, the other stacks. */
function uncovered(plan: AuditPlan, lang: MessageLang): string[] {
  const T = TEXTS[lang];
  const slug = (stack: string) => `${AUDIT_ID}-${stack.toLowerCase().replace(/\W+/g, "-").replace(/^-/, "")}`;
  return [
    ...(plan.declared && plan.targets.length ? [fill(T.partial, plan.targets.join(" "), AUDIT_ID)] : []),
    ...plan.others.map(({ layer, stack }) => fill(T.other, layer, stack, slug(stack), OTHERS[stack].command)),
  ];
}

// The Manual field SEC-006 is delivered with, word for word at its start: one the project rewrote is never touched.
const DELIVERED = /^\*\*Manual\*\* : no dependency audit declared.*$/m;

/**
 * `drwil guarantees`: declares the audit in `checks` when nothing audits the npm or Python layers, and has SEC-006 cite it.
 * Returns the lines of the report and the registry to write (null: unchanged).
 */
export function declareAudit(
  root: string,
  checks: DeclaredCheck[],
  registry: string,
  contracts: Contract[],
  lang: MessageLang,
): { lines: string[]; registry: string | null } {
  const T = TEXTS[lang];
  const plan = auditPlan(root, checks, contracts);
  const wired = !plan.declared && plan.targets.length > 0;
  if (wired) checks.push(auditCheck(root, plan.targets));
  const lines = wired ? [fill(T.wired, AUDIT_ID, plan.targets.join(", "))] : plan.declared ? [fill(T.kept, AUDIT_ID)] : [];
  if (wired && plan.targets.some((t) => t.startsWith("python:"))) lines.push(T.pip);
  lines.push(...uncovered(plan, lang));
  if (!wired && !plan.declared) return { lines, registry: null };
  if (contracts.some((k) => k.id === "SEC-006" && k.checks?.includes(AUDIT_ID))) return { lines, registry: null };
  const cites = DELIVERED.test(registry);
  lines.push(fill(cites ? T.cited : T.toCite, AUDIT_ID));
  return { lines, registry: cites ? registry.replace(DELIVERED, `**Check** : \`${AUDIT_ID}\``) : null };
}

/** Point `dependency-audit` of `drwil doctor`: a proposal, nothing written; none when everything detected is audited. */
export function auditPoints(root: string, checks: unknown, contracts: Contract[], lang: MessageLang): DiagnosisPoint[] {
  const T = TEXTS[lang];
  const plan = auditPlan(root, checks, contracts);
  const proposal = plan.targets.length && !plan.declared ? [fill(T.propose, JSON.stringify(auditCheck(root, plan.targets)), AUDIT_ID)] : [];
  const missing = plan.targets.length && hookText(root, MODULE) === null ? T.update : "";
  const lines = [...proposal, ...uncovered(plan, lang)];
  return lines.length ? [{ id: "dependency-audit", label: T.label, state: "warning", detail: `${missing}${lines.join(" ; ")}` }] : [];
}
