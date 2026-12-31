// Human attestations due before the release (QUA-369, QUA-370): a missing attestation no longer holds a workstream's closing,
// it holds the release. Due is never proven: the verdict stays MANUAL, with its exit code 1.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { coverageOf } from "./coverage.js";
import { readAttestations } from "./evidence.js";
import { covers } from "./fingerprint.js";
import { fill, projectLang, type MessageLang } from "./i18n.js";
import { loadProject } from "./verify-project.js";
import type { Verdict } from "./verify-types.js";
import { TEXTS as VERIFY_TEXTS } from "./verify-texts.js";

/**
 * Contracts to attest before the release, when nothing else is missing from the verdict; empty otherwise. A check that failed,
 * did not run or does not apply here is never carried over to the release (QUA-013): its contract is not attestable, nor is a
 * criterion without proof, and a partial verdict judges nothing.
 */
export function attestationsDue(v: Verdict): string[] {
  if (v.status !== "MANUAL" || v.partial) return [];
  const open = v.contracts.filter((k) => k.severity === "blocking" && k.status !== "PASS" && k.status !== "ATTESTED");
  const onlyDue =
    open.every((k) => k.status === "MANUAL" && k.attestable) &&
    (v.criteria ?? []).every((c) => c.status === "pass" || c.status === "to-attest");
  return onlyDue ? open.map((k) => k.id) : [];
}

export interface DueAttestation {
  id: string;
  title: string;
  /** What the human judges; null for a legacy contract without a check. */
  manual: string | null;
  /** Date of the last attestation, which no longer holds; null when the contract was never attested. */
  obsoleteSince: string | null;
}

export interface DueList {
  lang: MessageLang;
  /** 0: nothing due; 1: attestations due; 2: the list cannot be established. */
  exitCode: 0 | 1 | 2;
  registry: string | null;
  due: DueAttestation[];
  errors: string[];
}

interface Contract {
  id: string;
  title: string;
  checks: string[] | null;
  manual: string | null;
  covers: string[] | null;
  retired: string | null;
  severity: string;
}

/**
 * The attestations due, computed from the registry and the versioned attestations: no check is run, nothing is written.
 * Whether the automated part of these contracts passes is `drwil verify`'s judgement, not this list's.
 */
export async function listDue({ targetDir: root }: { targetDir: string }): Promise<DueList> {
  const project = await loadProject(root);
  if (typeof project === "string") return { lang: projectLang(root), exitCode: 2, registry: null, due: [], errors: [project] };
  const { lang, cfg, registry, contracts: reader } = project;
  const all: Contract[] = reader.readContracts(readFileSync(join(root, registry), "utf8"));
  const errors: string[] = all.length
    ? reader.validateContracts(all, reader.knownChecks(cfg), lang).map((e: { message: string }) => e.message)
    : [fill(VERIFY_TEXTS[lang].noContract, registry)];
  // An unreadable contract could hide a human part: no list rather than a short one.
  if (errors.length) return { lang, exitCode: 2, registry, due: [], errors };
  const attestations = readAttestations(root);
  const due: DueAttestation[] = [];
  for (const k of all) {
    if (k.retired || k.severity !== "blocking" || !(k.manual || k.checks === null)) continue;
    const own = attestations.filter((a) => a.contract === k.id);
    const coverage = coverageOf(root, k.covers);
    if (own.some((a) => covers(a, k, cfg, coverage))) continue;
    due.push({ id: k.id, title: k.title, manual: k.manual, obsoleteSince: own[0]?.attestedAt ?? null });
  }
  return { lang, exitCode: due.length ? 1 : 0, registry, due, errors };
}

const TEXTS = {
  fr: {
    none: "Aucune attestation due, d'après {0} : aucun contrôle n'est joué ici, `drwil verify` les juge.",
    head: "À attester avant la release : {0} contrat(s), lus dans {1} et les attestations versionnées ; aucun contrôle n'est joué ici, `drwil verify` les juge.",
    never: "jamais attesté",
    obsolete: "attestation du {0} obsolète",
    manual: "à juger : {0}",
    legacy: "contrat historique sans contrôle",
    how: 'Geste humain : d\'abord le sondage dans le chat, préparé par `drwil attest-poll <ID> --tried "<essai>"`, sinon `drwil attest <ID>` dans un terminal.',
  },
  en: {
    none: "No attestation due, according to {0}: no check is run here, `drwil verify` judges them.",
    head: "To attest before the release: {0} contract(s), read from {1} and the versioned attestations; no check is run here, `drwil verify` judges them.",
    never: "never attested",
    obsolete: "attestation of {0} obsolete",
    manual: "to judge: {0}",
    legacy: "legacy contract without a check",
    how: 'Human gesture: first the poll in the chat, prepared by `drwil attest-poll <ID> --tried "<trial>"`, otherwise `drwil attest <ID>` in a terminal.',
  },
} satisfies Record<MessageLang, Record<string, string>>;

export function formatDue(d: DueList): string {
  const T = TEXTS[d.lang];
  if (d.exitCode === 2) return d.errors.map((e) => `✗ ${e}`).join("\n");
  if (!d.due.length) return fill(T.none, d.registry);
  const colon = d.lang === "fr" ? " :" : ":";
  return [
    fill(T.head, d.due.length, d.registry),
    ...d.due.flatMap((k) => [
      `  - ${k.id} — ${k.title}${colon} ${k.obsoleteSince ? fill(T.obsolete, k.obsoleteSince) : T.never}`,
      `    ${fill(T.manual, k.manual ?? T.legacy)}`,
    ]),
    T.how,
  ].join("\n");
}

/** `drwil due --json` (version 1). */
export const dueJson = ({ exitCode, registry, due, errors }: DueList) => ({ version: 1, exitCode, registry, due, errors });
