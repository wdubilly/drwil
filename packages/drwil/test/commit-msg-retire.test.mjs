// QUA-397 : `.githooks/commit-msg`, livré désactivé jusqu'en 0.11.4, n'est plus livré. Une mise à jour le retire s'il est
// resté tel que livré ; modifié ou activé par le projet, il est laissé, et `init` le dit.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, chmodSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { init } from "../dist/index.js";
import { capture, GABARIT, git, quiet, read, tmp } from "./kit-commun.mjs";

const HOOK = ".githooks/commit-msg";
const MANIFESTE = ".drwil/installed-files.json";
const CITE = /(?<!prepare-)commit-msg/;
// Le hook livré en 0.11.4 : seul compte ici que son empreinte soit celle du manifeste.
const LIVRE = "#!/bin/sh\n# Shipped but DISABLED by default: chmod +x .githooks/commit-msg\nexit 0\n";
const GARDE = { fr: /Le kit ne livre plus ce hook git/, en: /The kit no longer ships this git hook/ };
const RETIRE = {
  fr: /Fichiers obsolètes d'une version antérieure du kit supprimés/,
  en: /Obsolete files of an earlier kit version removed/,
};

/** Documents et réglages de `dossier` qui citent encore le hook ; un script le peut (liste des fichiers retirés de check-docs). */
const citations = (dossier) =>
  readdirSync(dossier, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && !/[\\/]\.git([\\/]|$)/.test(e.parentPath))
    .map((e) => join(e.parentPath, e.name))
    .filter((f) => !f.endsWith(".mjs") && CITE.test(readFileSync(f, "utf8")));

/** Un projet installé par une version qui livrait encore le hook, non exécutable comme elle. */
async function ancienProjet(lang, { depot = false } = {}) {
  const dir = tmp();
  await quiet(() => init({ lang, targetDir: dir, git: false, ci: "none", tools: "claude" }));
  writeFileSync(join(dir, HOOK), LIVRE, { mode: 0o644 });
  const manifeste = JSON.parse(read(dir, MANIFESTE));
  manifeste[HOOK] = createHash("sha256").update(LIVRE).digest("hex");
  writeFileSync(join(dir, MANIFESTE), `${JSON.stringify(manifeste, null, 2)}\n`);
  if (depot) {
    git(dir, "init", "-q");
    git(dir, "add", "-A");
  }
  return dir;
}
const mettreAJour = async (dir) => (await capture(() => init({ targetDir: dir, git: false, ci: "none", tools: "claude" }))).join("\n");

test("QUA-397 : une installation neuve ne livre plus commit-msg, ne règle plus advice.ignoredHook et n'en parle nulle part", async () => {
  for (const [lang, ci] of [
    ["fr", "github"],
    ["en", "gitlab"],
  ]) {
    const dir = tmp();
    await quiet(() => init({ lang, targetDir: dir, ci, tools: "claude,codex,cursor,copilot,gemini" }));
    assert.equal(existsSync(join(dir, HOOK)), false);
    assert.equal(git(dir, "config", "--local", "core.hooksPath").stdout.trim(), ".githooks", "hooks actifs");
    assert.equal(git(dir, "config", "--local", "advice.ignoredHook").status, 1, "réglage absent");
    assert.deepEqual(citations(dir), [], `${lang} : aucun fichier livré ne le cite`);
  }
  assert.deepEqual(citations(GABARIT), [], "modules optionnels compris");
});

test("QUA-397 : une mise à jour retire commit-msg resté tel que livré, le nomme et l'oublie", async () => {
  for (const lang of ["fr", "en"]) {
    const dir = await ancienProjet(lang, { depot: true });
    // Jamais réécrite par une mise à jour, la fiche des mécaniques posée en 0.11.4 cite encore le hook.
    appendFileSync(join(dir, "docs/projects/kit-mechanics.md"), "\n`.githooks/pre-push` and `.githooks/commit-msg` (shipped disabled)\n");
    const sortie = await mettreAJour(dir);
    git(dir, "add", "-A");
    const docs = spawnSync(process.execPath, [".githooks/check-docs.mjs"], { cwd: dir, encoding: "utf8" });
    assert.equal(docs.status, 0, docs.stdout);
    assert.equal(existsSync(join(dir, HOOK)), false);
    assert.match(sortie, RETIRE[lang]);
    assert.ok(sortie.includes(`  - ${HOOK}`), sortie);
    assert.doesNotMatch(sortie, GARDE[lang]);
    assert.equal(HOOK in JSON.parse(read(dir, MANIFESTE)), false);
  }
});

test("QUA-397 : une mise à jour laisse commit-msg modifié par le projet, et le dit", async () => {
  for (const lang of ["fr", "en"]) {
    const dir = await ancienProjet(lang);
    writeFileSync(join(dir, HOOK), `${LIVRE}# règle du projet\n`);
    const sortie = await mettreAJour(dir);
    assert.equal(read(dir, HOOK), `${LIVRE}# règle du projet\n`, "gardé à l'octet");
    assert.match(sortie, GARDE[lang]);
    assert.ok(sortie.includes(`  - ${HOOK}`), sortie);
    assert.doesNotMatch(sortie, RETIRE[lang]);
  }
});

test("QUA-397 : commit-msg activé par le projet, sans autre changement, est laissé : il y sert", async (t) => {
  if (process.platform !== "win32")
    await t.test("rendu exécutable sur le disque", async () => {
      const dir = await ancienProjet("fr");
      chmodSync(join(dir, HOOK), 0o755);
      assert.match(await mettreAJour(dir), GARDE.fr);
      assert.equal(read(dir, HOOK), LIVRE);
    });
  // Windows n'a pas ce droit sur le disque : git le garde dans son index.
  await t.test("exécutable pour git seul", async () => {
    const dir = await ancienProjet("fr", { depot: true });
    assert.equal(git(dir, "update-index", "--chmod=+x", HOOK).status, 0);
    assert.match(await mettreAJour(dir), GARDE.fr);
    assert.equal(read(dir, HOOK), LIVRE);
  });
});

test("QUA-397 : un commit-msg du projet, que le kit n'a jamais posé, n'est ni touché ni signalé", async () => {
  const dir = tmp();
  await quiet(() => init({ lang: "fr", targetDir: dir, git: false, ci: "none", tools: "claude" }));
  writeFileSync(join(dir, HOOK), LIVRE);
  const sortie = await mettreAJour(dir);
  assert.equal(read(dir, HOOK), LIVRE);
  assert.doesNotMatch(sortie, GARDE.fr);
});
