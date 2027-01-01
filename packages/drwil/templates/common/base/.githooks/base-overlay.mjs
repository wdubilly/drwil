// Fingerprint of a check under the main branch's hooks (QUA-288). On a pull request, the slices of a sharded check are played with those
// hooks laid over the branch (base-checks.mjs, QUA-113): their fingerprint (QUA-141) carries the base's engine, not the PR's, which judges at
// the first aggregation. So the base's computation is redone: its `.githooks/` files, read through Git, laid over a copy of the PR's (files
// the PR adds stay, as in the replay), then the base's own engine computes the fingerprint, whatever its version. Any doubt: `null`, and the
// aggregation refuses (QUA-013).
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { launch } from "./assembled.mjs";
import { declarations, hookDeclared } from "./base-checks.mjs";

// Read by a separate process, from a file (the hooks read `process.argv[1]`): the base's engine does not load next to the PR's.
// `section`: the engine's name in the common file the hooks are assembled in, empty when it is a file of its own.
const SCRIPT = `const [file, section, cfg, id] = process.argv.slice(2);
const module = await import(file);
const { checks } = section ? await module.load(section + ".mjs") : module;
const empreinte = checks(process.cwd(), { cfg: JSON.parse(cfg), env: {} }).fingerprints().get(id);
if (typeof empreinte === "string") console.log(empreinte);`;

/** `{ ref, cfg, id, projects }`: the fingerprint of the check `id` under the hooks of `ref` (the main branch), or `null`. */
export function baseFingerprint(root, { ref, cfg, id, projects = "docs/projects" }) {
  const copie = mkdtempSync(join(tmpdir(), "drwil-base-"));
  const empreinte = compute(root, copie, { ref, cfg, id, projects });
  rmSync(copie, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  return empreinte;
}

function compute(root, copie, { ref, cfg, id, projects }) {
  try {
    const git = (...args) => {
      const r = spawnSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
      if (r.status !== 0) throw new Error(String(r.stderr).trim());
      return r.stdout;
    };
    const hooks = git("ls-tree", "-r", "-z", "--name-only", ref, "--", ".githooks/").split("\0").filter(Boolean);
    if (!hooks.length) return null;
    const gardes = declarations(root, ref, projects);
    cpSync(join(root, ".githooks"), join(copie, ".githooks"), { recursive: true, filter: (f) => !f.includes("__pycache__") });
    for (const f of hooks.filter((h) => !hookDeclared(gardes, h))) {
      mkdirSync(dirname(join(copie, f)), { recursive: true });
      writeFileSync(join(copie, f), git("show", `${ref}:${f}`));
    }
    const [moteur, section = ""] = launch(join(copie, ".githooks"), "engine.mjs");
    const sonde = join(copie, "fingerprint.mjs");
    writeFileSync(sonde, SCRIPT);
    const r = spawnSync(process.execPath, [sonde, pathToFileURL(moteur).href, section, JSON.stringify(cfg), id], {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
    return r.status === 0 ? r.stdout.trim() || null : null;
  } catch {
    return null;
  }
}
