// Ce qu'un projet neuf reçoit dans `.githooks/` : moins de 30 fichiers, en clair, chacun disant en tête ce qu'il contient (QUA-398).
import assert from "node:assert/strict";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { doctor, init } from "../dist/index.js";
import { readKitHooks } from "../dist/render-hooks.js";
import { ASSEMBLE } from "./hooks-a-jour.mjs";
import { capture, checks, git, quiet, read, tmp } from "./kit-commun.mjs";

const exec = () => ({ status: 1, stdout: "" });
const livres = (dir) => readdirSync(join(dir, ".githooks")).sort();

test("QUA-398 : un projet neuf reçoit moins de 30 fichiers dans .githooks/, et rien d'autre que ce que le paquet assemble", async () => {
  for (const [lang, ci, tools] of [
    ["fr", "github", "claude"],
    ["en", "gitlab", "claude,codex,cursor,copilot,gemini"],
    ["fr", "none", "codex"],
  ]) {
    const dir = tmp();
    await quiet(() => init({ lang, targetDir: dir, ci, tools }));
    const fichiers = livres(dir);
    // Une commande nouvelle passe par `node .githooks/drwil.mjs <module>`, ou en remplace une : jamais un fichier de plus.
    assert.ok(fichiers.length < 30, `${fichiers.length} fichiers`);
    assert.deepEqual(fichiers, [...ASSEMBLE.delivered.keys()].sort());
    for (const f of fichiers) assert.ok(read(dir, `.githooks/${f}`) === ASSEMBLE.delivered.get(f), f);
    const manifeste = JSON.parse(read(dir, ".drwil/installed-files.json"));
    assert.deepEqual(
      Object.keys(manifeste)
        .filter((f) => f.startsWith(".githooks/"))
        .sort(),
      fichiers.map((f) => `.githooks/${f}`),
      "inscrits au manifeste, eux seuls",
    );
  }
});

test("QUA-398 : chaque fichier livré est en clair et dit en tête ce qu'il contient", () => {
  for (const [f, texte] of ASSEMBLE.delivered) {
    const [premiere, ...suite] = texte.split("\n");
    assert.match(premiere, /^#!/, f);
    assert.match(suite[0], /^(\/\/|#) \S.{15,}/, `${f} : première ligne lue par un humain`);
    assert.ok(texte.length / suite.length < 400, `${f} : rien de compressé`);
  }
  const commun = ASSEMBLE.delivered.get("drwil.mjs");
  for (const nom of [...ASSEMBLE.named.keys()]) assert.ok(commun.includes(`// ════════ ${nom} ════════\n`), nom);
  assert.match(commun.slice(0, 600), /To find a module, search for its name between ════ signs/);
});

test("QUA-398 : un projet neuf est sain et ses contrôles passent ; ses hooks git sont exécutables", async () => {
  const dir = tmp();
  await quiet(() => init({ lang: "fr", targetDir: dir, ci: "github", tools: "claude" }));
  const r = checks(dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const montee = (await doctor({ targetDir: dir, exec })).points.find((p) => p.id === "upgrade");
  assert.deepEqual([montee.state, montee.detail], ["ok", "rien de supprimé ni de laissé par une montée"]);
  if (process.platform !== "win32")
    for (const f of ["pre-commit", "pre-push", "prepare-commit-msg"])
      assert.ok(statSync(join(dir, ".githooks", f)).mode & 0o111, `${f} exécutable`);
  const avant = git(dir, "rev-parse", "HEAD").stdout;
  await capture(() => init({ targetDir: dir }));
  assert.equal(git(dir, "rev-parse", "HEAD").stdout, avant, "relancé, init n'a rien à changer");
});

test("QUA-398 : un paquet construit sans ses hooks assemblés est refusé, avec la marche à suivre ; rien n'est écrit", () => {
  const vide = tmp();
  assert.throws(() => readKitHooks(vide), /drwil package incomplete: no assembled hooks in .*npm run build --workspace packages\/drwil/);
  assert.equal(existsSync(join(vide, ".githooks")), false);
});
