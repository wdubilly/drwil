// Exécution des contrôles de verify, isolée du jugement des contrats (QUA-001).
import { reusableVerdicts, type ReusedVerdict } from "./evidence.js";
import { pendingGuarantees } from "./guarantees-verify.js";
import type { Project } from "./verify-project.js";
import type { CheckResult, VerifyOptions } from "./verify-types.js";

type RawResult = Omit<CheckResult, "id"> & { launched?: boolean };
interface Runnable {
  id: string;
  reuse?: boolean;
  /** Left to CI here (`runAt: ["ci"]`, QUA-208): neither run nor reused, announced as pending (QUA-260). */
  ciPending?: boolean;
  run: (opts: { stdio: string }) => RawResult;
}

/** QUA-261 : `--with-ci-checks` joue aussi les contrôles confiés à la CI. */
export interface CiChecksOption {
  withCiChecks?: boolean;
}

/** Résultat d'un contrôle confié à la CI : jamais « ok », reconnu par `drwil verify` pour rendre `PASS (CI pending)` (QUA-260). */
export type CiPendingResult = CheckResult & { ciPending?: true };

export async function replayChecks(
  root: string,
  { engine, cfg }: Pick<Project, "engine" | "cfg">,
  contracts: { checks?: string[] | null }[],
  opts: VerifyOptions & CiChecksOption,
) {
  // `whole` juge le dépôt entier, pas un index vide.
  const checks = engine.checks(root, { cfg, whole: true, withCiChecks: opts.withCiChecks === true }) as Runnable[];
  const available = new Map(checks.map((c) => [c.id, c] as const));
  const deferred = pendingGuarantees(root, cfg);
  // Un contrôle confié à la CI n'est ni joué ni repris : en attente de la CI, sans peser sur le verdict des contrats (QUA-260).
  for (const c of checks) if (c.ciPending) deferred.set(c.id, c.run({ stdio: "pipe" }).detail ?? "");
  const cache = new Map<string, CheckResult>();
  const cited = [...new Set(contracts.flatMap((k) => (k.checks ?? []).filter((id) => available.has(id))))];
  // QUA-140, QUA-141 : la clôture ne reprend que le verdict d'un arbre identique.
  const reused = opts.reuse === false ? new Map<string, ReusedVerdict>() : reusableVerdicts(root, engine, available, !opts.evidence);
  const toPlay = cited.filter((id) => !reused.has(id) && !deferred.has(id));
  // QUA-396 : une seule passe à la fois dans le dossier ; rien à jouer, rien à prendre. Un kit plus ancien n'a pas ce verrou.
  const turn: { busy?: string; release?: () => void } = (toPlay.length && (await engine.takePass?.(root, cfg.lang))) || {};
  if (turn.busy) return { available, cache, deferred, busy: turn.busy };
  // QUA-139 : lancement parallèle, lecture en ordre du registre.
  const started: Map<string, Promise<RawResult>> | undefined = engine.startParallel?.(toPlay.map((id) => available.get(id)));
  const run = async (id: string): Promise<void> => {
    opts.onCheck?.(id);
    if (deferred.has(id)) {
      const pending: CiPendingResult = { id, status: "not-applicable", detail: deferred.get(id) };
      if (available.get(id)?.ciPending) pending.ciPending = true;
      return void cache.set(id, pending);
    }
    const taken = reused.get(id);
    if (taken) {
      opts.onCheck?.(id, taken.status);
      return void cache.set(id, {
        id,
        status: taken.status,
        output: taken.output,
        durationMs: taken.durationMs,
        reusedAt: taken.ranAt,
        reusedBasis: taken.basis,
      });
    }
    const pending = started?.get(id);
    const { launched: _launched, ...raw } = pending
      ? await pending.catch((e: Error): RawResult => ({ status: "not-run", detail: e.message }))
      : (available.get(id) as Runnable).run({ stdio: "pipe" });
    opts.onCheck?.(id, raw.status);
    cache.set(id, { id, ...raw });
  };
  try {
    for (const id of cited) await run(id);
  } finally {
    turn.release?.();
  }
  return { available, cache, deferred };
}
