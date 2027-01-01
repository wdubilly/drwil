// Order in which a pass starts its checks, split from engine.mjs: the concurrency of the parallel checks (QUA-119), and the short
// checks the project declares `"first": true`, which hold the others back when one of them fails (QUA-392).
import { availableParallelism } from "node:os";

/**
 * Starts the `runAsync` of the checks that have one, in list order, at most `limit` at a time (by default half the cores, two at
 * least: the suites a check launches are parallel themselves): returns a Map id → Promise of the result. The caller reads them in
 * the list order, so the report is the one of a sequential run.
 */
export function startParallel(list, limit = Math.max(2, availableParallelism() >> 1)) {
  const waiting = new Map();
  const pending = list.filter((c) => c.runAsync);
  for (const c of pending) waiting.set(c.id, Promise.withResolvers());
  let active = 0;
  const next = () => {
    while (active < Math.max(1, limit) && pending.length) {
      const c = pending.shift();
      const { resolve, reject } = waiting.get(c.id);
      active++;
      c.runAsync()
        .then(resolve, reject)
        .finally(() => {
          active--;
          next();
        });
    }
  };
  next();
  return new Map([...waiting].map(([id, d]) => [id, d.promise]));
}

/**
 * Starts a pass over `list`: `{ result, failed, heldBack }`. The checks declaring `first` are played before any other starts; if one
 * fails (`failed`: their names), no other starts (`heldBack`: theirs) and the pass is refused. One of them that did not run stops
 * nothing: it did not fail, and is reported as such. In CI (`ci`) nothing is held back: every check is played, in the declared order
 * (QUA-013). `result(c, announce)` gives the result of a check, to ask in the list order; null for a check held back. A check left to
 * CI is never held back: it still says it is left to CI (QUA-208).
 */
export async function startPass(list, { ci = false } = {}) {
  const play = async (c, started, announce) => {
    const pending = started.get(c.id);
    if (!pending) return c.run({ beforeRun: announce, stdio: "pipe", maxBuffer: 1 << 30 });
    const r = await pending;
    if (r.launched) announce(c.name);
    return r;
  };
  const first = ci ? [] : list.filter((c) => c.first);
  const early = startParallel(first);
  const played = new Map();
  for (const c of first) {
    const announced = [];
    const r = await play(c, early, (name) => announced.push(name));
    played.set(c.id, { r, announced });
  }
  const failed = first.filter((c) => played.get(c.id).r.status === "fail").map((c) => c.name);
  const others = list.filter((c) => !played.has(c.id));
  const held = new Set(failed.length ? others.filter((c) => !c.ciPending) : []);
  const started = startParallel(others.filter((c) => !held.has(c)));
  const result = async (c, announce) => {
    if (held.has(c)) return null;
    const done = played.get(c.id);
    if (!done) return play(c, started, announce);
    for (const name of done.announced) announce(name);
    return done.r;
  };
  return { result, failed, heldBack: [...held].map((c) => c.name) };
}
