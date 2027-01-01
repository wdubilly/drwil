// Points of `drwil doctor` on the declared checks (QUA-318): read from the configuration only, nothing written.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { hookText } from "./hook-files.js";
import { fill, type MessageLang } from "./i18n.js";
import type { DiagnosisPoint } from "./doctor.js";
import { groupedLine, hasGroupedTool, testScriptOf } from "./doctor-fix.js";
import { type Sources, sourcesOf } from "./doctor-test-names.js";
import { kitCheck, kitPathsOf, projectFiles } from "./guarantees-e2e-tools.js";
import { templatesDir } from "./render.js";

const TEXTS = {
  fr: {
    ungrouped: "Contrôles de contrats non groupés",
    ungroupedDetail:
      '`{0}` relance le lanceur de tests pour son seul contrat : poser `"run": "{1}"` (un lancement par passe pour tous les contrats)',
    ungroupedManual:
      "`{0}` relance le lanceur de tests pour son seul contrat : le regrouper à la main avec `.githooks/contract-tests.mjs`, en gardant le reste de sa commande (commande enchaînée, option, variable, filtre, argument, sous-dossier) et en faisant commencer par l'ID le nom de chacun de ses tests, seuls jugés une fois groupés ; aucune ligne proposée, elle pourrait en faire perdre une partie",
    noGroupedTool:
      "`.githooks/contract-tests.mjs` absent, rien ne peut encore les grouper : mettre d'abord le kit à jour, `npx drwil init`",
    unfingerprinted: "Contrôles confiés à la CI sans paths",
    unfingerprintedDetail:
      "`{0}` (`runAt: [\"ci\"]`) n'a pas d'empreinte propre : la CI le rejoue sur un commit qu'il vient de passer ; poser ses `paths` (sources, tests, configuration, manifeste et verrou du paquet) — `npx drwil doctor --fix` pose ceux que le kit calcule",
    wholeRepo: "Contrôles du kit sur tout le dépôt",
    wholeRepoDetail:
      '`{0}` est sur `"paths": ["**"]` : tout fichier modifié (une fiche, la mise à jour du kit) le rejoue et son verdict n\'est jamais repris ; `npx drwil doctor --fix` pose les chemins du code et de sa configuration (un `e2e` retouché à la main : à poser à la main)',
    stale: "Reprise des verdicts",
    staleDetail:
      "le kit installé est antérieur au calcul d'empreinte par contrôle : aucun verdict n'est repris, chaque passe rejoue tous les contrôles ; mettre le kit à jour : `npx drwil init`",
    serial: "Contrôles joués l'un après l'autre",
    serialDetail:
      '{0} contrôles de commande déclarés, sans réglage `parallel` : poser `"parallel": true` en tête de `.drwil/ia-first.json` pour les lancer ensemble (au choix du demandeur, jamais posé par une mise à jour), et `"parallel": false` sur un contrôle qui ne partage pas la machine (port fixe, dossier de sortie partagé, e2e)',
  },
  en: {
    ungrouped: "Ungrouped contract checks",
    ungroupedDetail:
      '`{0}` relaunches the test runner for its single contract: set `"run": "{1}"` (one launch per pass for every contract)',
    ungroupedManual:
      "`{0}` relaunches the test runner for its single contract: group it by hand with `.githooks/contract-tests.mjs`, keeping the rest of its command (chained command, option, variable, filter, argument, subfolder) and starting the name of each of its tests with the ID, the only ones judged once grouped; no line proposed, it could lose part of it",
    noGroupedTool: "`.githooks/contract-tests.mjs` missing, nothing can group them yet: update the kit first, `npx drwil init`",
    unfingerprinted: "Checks left to CI without paths",
    unfingerprintedDetail:
      '`{0}` (`runAt: ["ci"]`) has no fingerprint of its own: the CI replays it on a commit it just passed; set its `paths` (sources, tests, configuration, package manifest and lock) — `npx drwil doctor --fix` sets the ones the kit computes',
    wholeRepo: "Kit checks on the whole repository",
    wholeRepoDetail:
      '`{0}` is on `"paths": ["**"]`: any changed file (a brief, the kit update) replays it and its verdict is never reused; `npx drwil doctor --fix` sets the paths of the code and its configuration (an `e2e` modified by hand: to set by hand)',
    stale: "Reuse of verdicts",
    staleDetail:
      "the installed kit predates the per-check fingerprint: no verdict is reused, every pass replays every check; update the kit: `npx drwil init`",
    serial: "Checks run one after the other",
    serialDetail:
      '{0} command checks declared, no `parallel` setting: set `"parallel": true` at the top of `.drwil/ia-first.json` to start them together (the requester\'s choice, never set by an update), and `"parallel": false` on a check that cannot share the machine (fixed port, shared output folder, e2e)',
  },
};

export type Check = { id?: unknown; run?: unknown; cwd?: unknown; runAt?: unknown; paths?: unknown };

// The ID after `-t` or `--testNamePattern`, quoted or not; the runner named in the command, if any.
const FILTER = /(?:^|\s)(?:-t|--testNamePattern)(?:\s+|=)["']?([A-Z][A-Z0-9]*-\d+)\b/;
const RUNNER = /\b(vitest|jest)\b/;
const NPM_TEST = /\bnpm\s+(?:run\s+)?test\b/;

/** A contract check that relaunches the runner for its single ID (`vitest|jest|npm test … -t "<ID>"`). */
const ungroupedRun = (run: string) => FILTER.test(run) && (RUNNER.test(run) || NPM_TEST.test(run));

export const named = (c: Check) => (typeof c.id === "string" ? c.id : String(c.run));

/** The declared checks still ungrouped, each with the line `--fix` would write, `null` when it could lose something (QUA-318). */
export function ungroupedChecks(
  checks: unknown,
  root?: string,
  sources = root ? sourcesOf(root) : undefined,
): { check: Check; line: string | null }[] {
  return (Array.isArray(checks) ? checks : [])
    .filter((c): c is Check => !!c && typeof c === "object" && typeof c.run === "string" && ungroupedRun(c.run))
    .map((check) => ({ check, line: root ? groupedLine(check, root, testScriptOf(root), sources) : null }));
}

/**
 * Points `contract-checks`, `ci-paths` and `kit-paths` (a kit check still on `["**"]`, QUA-303), each a warning only when it finds something; none otherwise. Only a check left to
 * the CI alone (`runAt: ["ci"]`) is named for its missing `paths`: the CI replay of the main branch's hooks plays it again.
 * With `root`, a kit check is not named when nothing delimits under it (`kitPaths` gives `["**"]` back): no advice to follow.
 * Without `root`, no grouped line can be proved safe: none is given.
 */
export function checksPoints(checks: unknown, lang: MessageLang, root?: string, sources?: Sources): DiagnosisPoint[] {
  const T = TEXTS[lang];
  const list: Check[] = Array.isArray(checks) ? checks.filter((c) => c && typeof c === "object") : [];
  const ungrouped = ungroupedChecks(checks, root, sources).map(({ check, line }) =>
    line ? fill(T.ungroupedDetail, named(check), line) : fill(T.ungroupedManual, named(check)),
  );
  if (ungrouped.length && root && !hasGroupedTool(root)) ungrouped.push(T.noGroupedTool);
  const blind = list
    .filter((c) => Array.isArray(c.runAt) && c.runAt.join() === "ci" && !(Array.isArray(c.paths) && c.paths.length))
    .map((c) => fill(T.unfingerprintedDetail, named(c)));
  const kit = list.filter((c) => kitCheck(c.id) && JSON.stringify(c.paths) === '["**"]');
  const files = root && kit.length ? projectFiles(root) : [];
  const delimits = (c: Check) => !root || JSON.stringify(kitPathsOf(c as never, files)) !== '["**"]';
  const whole = kit.filter(delimits).map((c) => fill(T.wholeRepoDetail, named(c)));
  return [
    ...(ungrouped.length ? [{ id: "contract-checks", label: T.ungrouped, state: "warning" as const, detail: ungrouped.join(" ; ") }] : []),
    ...(blind.length ? [{ id: "ci-paths", label: T.unfingerprinted, state: "warning" as const, detail: blind.join(" ; ") }] : []),
    ...(whole.length ? [{ id: "kit-paths", label: T.wholeRepo, state: "warning" as const, detail: whole.join(" ; ") }] : []),
  ];
}

/** QUA-141: scheme of the per-check fingerprint in the text of `fingerprints.mjs` (0: none, or no such module). */
const fingerprintScheme = (text: string | null): number => Number(/FINGERPRINT_SCHEME = (\d+)/.exec(text ?? "")?.[1] ?? 0);

/** The installed kit computes its fingerprints by an older scheme than this CLI's: no verdict recorded before is reused. */
export const staleFingerprints = (root: string): boolean =>
  fingerprintScheme(hookText(root, "fingerprints.mjs")) <
  fingerprintScheme(readFileSync(join(templatesDir, "common", "base", ".githooks", "fingerprints.mjs"), "utf8"));

/** Point `fingerprint` (QUA-026): a warning only for a kit older than the per-check fingerprint, none otherwise. */
export function fingerprintPoints(root: string, lang: MessageLang): DiagnosisPoint[] {
  const T = TEXTS[lang];
  return staleFingerprints(root) ? [{ id: "fingerprint", label: T.stale, state: "warning", detail: T.staleDetail }] : [];
}

/** Point `parallel`: several local command checks and no `parallel` setting; an explicit `false` is a choice, never named. */
export function parallelPoints(cfg: { parallel?: unknown; checks?: unknown }, lang: MessageLang): DiagnosisPoint[] {
  const T = TEXTS[lang];
  const list: Check[] = Array.isArray(cfg.checks) ? cfg.checks.filter((c) => c && typeof c === "object") : [];
  const local = list.filter((c) => typeof c.run === "string" && !(Array.isArray(c.runAt) && c.runAt.join() === "ci"));
  if (cfg.parallel !== undefined || local.length < 2) return [];
  return [{ id: "parallel", label: T.serial, state: "warning", detail: fill(T.serialDetail, local.length) }];
}
