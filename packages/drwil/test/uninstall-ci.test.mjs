// `drwil uninstall` et le fichier de CI du kit qui porte du travail du projet dans ses zones (QUA-362).
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import "./hooks-a-jour.mjs";
import { uninstall } from "../dist/index.js";

const BIN = fileURLToPath(new URL("../bin/drwil.js", import.meta.url));
const CI = { github: ".github/workflows/ia-first.yml", gitlab: ".gitlab-ci.yml" };
const JOB = {
  github: ["  deploiement:", "    runs-on: ubuntu-latest", "    steps:", "      - run: echo deploy"],
  gitlab: ["deploiement:", "  script:", "    - echo deploy"],
};
const crees = [];
after(() => {
  for (const d of crees) rmSync(d, { recursive: true, force: true });
});
const cli = (dir, ...args) => spawnSync(process.execPath, [BIN, ...args], { cwd: dir, encoding: "utf8" });
const installer = (dir, forge, langue) =>
  cli(dir, "init", "--no-git", "--lang", langue, "--tools", "codex", "--ci", forge, "--name", "demo");
function projet(forge, langue = "fr") {
  const dir = mkdtempSync(join(tmpdir(), "drwil-uninstall-ci-"));
  crees.push(dir);
  const r = installer(dir, forge, langue);
  assert.equal(r.status, 0, r.stderr);
  return dir;
}
const poser = (chemin, zone, lignes) =>
  writeFileSync(
    chemin,
    readFileSync(chemin, "utf8").replace(new RegExp(`(# drwil-project-begin ${zone}\\n)`), (m) => `${m}${lignes.join("\n")}\n`),
  );

for (const forge of ["github", "gitlab"])
  test(`QUA-362 : uninstall garde et nomme le fichier de CI ${forge} qui porte un job du projet, même enregistré par une mise à jour ; sans travail du projet, il part`, async () => {
    const dir = projet(forge);
    const chemin = join(dir, CI[forge]);
    assert.ok((await uninstall({ targetDir: dir })).removed.includes(CI[forge]), "zones vides : le fichier est du kit");
    poser(chemin, "jobs", ["  # un commentaire seul n'est pas du travail à garder"]);
    installer(dir, forge, "fr");
    assert.deepEqual((await uninstall({ targetDir: dir })).project, []);
    poser(chemin, "jobs", JOB[forge]);
    // Pas encore enregistré, puis enregistré par une mise à jour : gardé dans les deux cas.
    assert.deepEqual((await uninstall({ targetDir: dir })).project, [CI[forge]]);
    installer(dir, forge, "fr");
    const avant = readFileSync(chemin, "utf8");
    const apercu = await uninstall({ targetDir: dir });
    assert.deepEqual(
      [apercu.project, apercu.removed.includes(CI[forge]), apercu.modified.includes(CI[forge])],
      [[CI[forge]], false, false],
    );
    const r = cli(dir, "uninstall", "--yes");
    assert.equal(r.status, 0, r.stderr);
    assert.match(
      r.stdout,
      new RegExp(
        `Gardé, vos propres jobs ou étapes y sont \\(retirer à la main les jobs du kit.*\\n  - ${CI[forge].replaceAll(".", "\\.")}`,
      ),
    );
    assert.equal(readFileSync(chemin, "utf8"), avant, "fichier intact");
    assert.ok(!existsSync(join(dir, ".githooks/run-checks.mjs")), "le reste du kit est retiré");
  });

test("QUA-362 : une étape du projet dans la zone de préparation suffit ; message en anglais", () => {
  const dir = projet("github", "en");
  poser(join(dir, CI.github), "setup", ["      - run: npm ci"]);
  assert.match(cli(dir, "uninstall").stdout, /Kept, your own jobs or steps are in it .*\n {2}- \.github\/workflows\/ia-first\.yml/);
});
