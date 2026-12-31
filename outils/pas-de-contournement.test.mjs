// QUA-019 : un contrôle en échec arrête le commit, le push et la CI de ce dépôt, et les options qui sautent les hooks sont refusées.
// Les vrais hooks sont joués avec un lanceur factice ; un contrôle retiré ou affaibli est l'affaire de QUA-364 et QUA-368.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..");
const lire = (f) => readFileSync(join(RACINE, f), "utf8");
const SHA = "a".repeat(40);
const ZERO = "0".repeat(40);

/** Code rendu par le vrai hook `nom`, chacun de ses scripts étant remplacé par un factice qui sort avec le code donné. */
function jouer(nom, { controles, format = 0, entree = "" }) {
  const dossier = mkdtempSync(join(tmpdir(), "drwil-contournement-"));
  try {
    copyFileSync(join(RACINE, ".githooks", nom), join(dossier, nom));
    writeFileSync(join(dossier, "run-checks.mjs"), `console.log("joué"); process.exit(${controles});`);
    writeFileSync(join(dossier, "format-staged.mjs"), `process.exit(${format});`);
    const r = spawnSync("sh", [join(dossier, nom), "origin"], { cwd: dossier, input: entree, encoding: "utf8" });
    return { code: r.status, joue: r.stdout.includes("joué") };
  } finally {
    rmSync(dossier, { recursive: true, force: true });
  }
}

test("QUA-019 : le commit et chaque forme de push jouent les contrôles, et un échec les arrête", () => {
  const pousse = (ref, local = SHA) => `${ref} ${local} ${ref} ${ZERO}\n`;
  const cas = [
    ["pre-commit", ""],
    ["pre-push", ""],
    ["pre-push", pousse("refs/heads/travail")],
    ["pre-push", pousse("refs/tags/v1.0.0")],
    ["pre-push", pousse("refs/heads/travail", ZERO)],
    ["pre-push", pousse("refs/tags/v1.0.0") + pousse("refs/heads/travail")],
  ];
  for (const [nom, entree] of cas) {
    const dit = `${nom} « ${entree.trim()} »`;
    assert.deepEqual(jouer(nom, { controles: 0, entree }), { code: 0, joue: true }, dit);
    const refus = jouer(nom, { controles: 1, entree });
    assert.ok(refus.joue && refus.code !== 0, `${dit} : un contrôle en échec n'arrête rien`);
  }
  assert.notEqual(jouer("pre-commit", { controles: 0, format: 1 }).code, 0, "mise en forme refusée");
});

test("QUA-019 : git lance ces hooks, ils sont exécutables", () => {
  const r = spawnSync("git", ["ls-files", "-s", ".githooks/pre-commit", ".githooks/pre-push"], { cwd: RACINE, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const modes = r.stdout
    .trim()
    .split("\n")
    .map((l) => l.split(" ")[0]);
  assert.deepEqual(modes, ["100755", "100755"]);
});

test("QUA-019 : en CI, les contrôles, leur rejeu avec les règles de la branche principale et les tests échouent pour de bon", () => {
  const { jobs } = parse(lire(".github/workflows/ia-first.yml"));
  for (const [nom, job] of Object.entries(jobs)) {
    assert.equal(job["continue-on-error"], undefined, nom);
    for (const e of job.steps) assert.equal(e["continue-on-error"], undefined, `${nom} : ${e.name ?? e.run ?? e.uses}`);
  }
  const etape = (job, motif) => {
    const e = jobs[job].steps.find((s) => motif.test(s.run ?? ""));
    assert.ok(e, `${job} : ${motif} n'est plus joué`);
    // Rien n'avale le code de sortie de la commande.
    for (const l of e.run.split("\n").filter((l) => motif.test(l))) assert.doesNotMatch(l, /\|\||;\s*true|&\s*$/, `${job} : ${l}`);
    return e;
  };
  // Seul un arbre déjà prouvé par la CI verte de sa PR dispense, sur la branche principale, de rejouer les contrôles.
  assert.equal(etape("checks", /run-checks\.mjs --aggregate-shards/).if, "steps.prouve.outputs.saute != 'true'");
  assert.equal(etape("checks", /node .*base-checks\.mjs/).if, "github.event_name == 'pull_request'");
  assert.equal(etape("kit-tests", /npm test --workspace packages\/drwil/).if, `\${{ matrix.tester }}`);
});

test("QUA-019 : l'agent ne peut ni sauter les hooks ni les déplacer d'une option de git", () => {
  const refuses = JSON.parse(lire(".claude/settings.json")).permissions.deny;
  for (const regle of ["Bash(git *--no-verify*)", "Bash(git commit -n*)", "Bash(git commit * -n*)", "Bash(git -c *)"])
    assert.ok(refuses.includes(regle), regle);
});
