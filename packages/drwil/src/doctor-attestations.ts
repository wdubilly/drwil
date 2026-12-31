// What grouping the contract checks does to the human attestations (QUA-318): said before the rewrite, then after `--fix`.
// Judged by the function `drwil verify` uses (fingerprint.ts), never by a second rule; no attestation is ever written here.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { coverageOf } from "./coverage.js";
import type { DiagnosisPoint } from "./doctor.js";
import { type Check, named, ungroupedChecks } from "./doctor-checks.js";
import type { Sources } from "./doctor-test-names.js";
import { readAttestations } from "./evidence.js";
import { covers } from "./fingerprint.js";
import { fill, type MessageLang } from "./i18n.js";
import { loadProject } from "./verify-project.js";

const TEXTS = {
  fr: {
    risk: "Attestations que grouper ferait tomber",
    grouping: "grouper `{0}` : {1}",
    riskDetail:
      "{0} — attestation valide aujourd'hui, que le changement de commande rendrait obsolète : ces contrats seraient à réattester ensuite par un humain (`npx drwil attest <ID>`)",
    fallen: "Attestations tombées par --fix",
    fallenDetail:
      "{0} — attestation valide avant cette réécriture, obsolète depuis : à réattester par un humain (`npx drwil attest <ID>`), aucune attestation n'est écrite",
  },
  en: {
    risk: "Attestations grouping would drop",
    grouping: "grouping `{0}`: {1}",
    riskDetail:
      "{0} — attestation valid today, that the change of command would make obsolete: a human would then have these contracts to attest again (`npx drwil attest <ID>`)",
    fallen: "Attestations dropped by --fix",
    fallenDetail:
      "{0} — attestation valid before this rewrite, obsolete since: a human has to attest again (`npx drwil attest <ID>`), no attestation is written",
  },
};

const CONFIG = ".drwil/ia-first.json";
type Config = { checks?: unknown };
/** A contract as the installed reader gives it. */
type Contract = Parameters<typeof covers>[1] & { id: string; retired?: string | null };

/** The contracts an attestation validates, each with the question « would one still, under this configuration? ». */
function attested(root: string, cfg: Config, contracts: Contract[]): { id: string; holds: (next: Config) => boolean }[] {
  const all = readAttestations(root);
  return contracts
    .filter((k) => (k.manual || k.checks === null) && !k.retired) // the only ones `drwil verify` lets an attestation validate
    .map((k) => {
      const own = all.filter((a) => a.contract === k.id);
      const coverage = own.length ? coverageOf(root, k.covers) : {};
      // A contract may cover the configuration file itself: any rewrite of it then changes a covered file.
      const rewritten = CONFIG in coverage ? { ...coverage, [CONFIG]: "" } : coverage;
      return { id: k.id, holds: (next: Config) => own.some((a) => covers(a, k, next, next === cfg ? coverage : rewritten)) };
    })
    .filter((k) => k.holds(cfg));
}

/** Contracts whose attestation is valid in the project as it is on disk; none when it is not a usable drwil project. */
export async function attestedContracts(root: string): Promise<string[]> {
  const project = await loadProject(root);
  if (typeof project === "string") return [];
  const contracts = project.contracts.readContracts(readFileSync(join(root, project.registry), "utf8"));
  return attested(root, project.cfg, contracts).map((k) => k.id);
}

/**
 * Point `attestations-at-risk`: for each ungrouped check, the contracts whose valid attestation its grouping would drop, whatever
 * ID the check filters. A check to group by hand has no known future command: any other command than today's stands for it.
 */
export function riskPoints(root: string, cfg: Config, contracts: Contract[], lang: MessageLang, sources?: Sources): DiagnosisPoint[] {
  const T = TEXTS[lang];
  const ungrouped = ungroupedChecks(cfg.checks, root, sources);
  if (!ungrouped.length) return [];
  const valid = attested(root, cfg, contracts);
  const said = ungrouped.flatMap(({ check, line }) => {
    const run = line ?? `${check.run} #`;
    const next = { ...cfg, checks: (cfg.checks as Check[]).map((c) => (c === check ? { ...c, run } : c)) };
    const falling = valid.filter((k) => !k.holds(next)).map((k) => k.id);
    return falling.length ? [fill(T.grouping, named(check), falling.join(", "))] : [];
  });
  return said.length ? [{ id: "attestations-at-risk", label: T.risk, state: "warning", detail: fill(T.riskDetail, said.join(" ; ")) }] : [];
}

/** Point `attestations-fallen`: the contracts attested before `--fix` (`before`) that no longer are. */
export function fallenPoints(before: string[], now: string[], lang: MessageLang): DiagnosisPoint[] {
  const T = TEXTS[lang];
  const fallen = before.filter((id) => !now.includes(id));
  return fallen.length
    ? [{ id: "attestations-fallen", label: T.fallen, state: "warning", detail: fill(T.fallenDetail, fallen.join(", ")) }]
    : [];
}
