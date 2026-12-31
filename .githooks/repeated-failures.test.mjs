// QUA-376 : trois échecs de suite du même contrôle, comptés par le moteur, et l'arrêt dit à l'agent.
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checks } from "./engine.mjs";
import { counted, countResult, repeatedFailures } from "./repeated-failures.mjs";
import { context, readState, shortReminder } from "./state.mjs";

for (const nom of Object.keys(process.env)) if (nom.startsWith("GIT_")) delete process.env[nom];

const FICHE = "docs/projects/un.md";
let dossiers = [];
afterEach(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  dossiers = [];
});

const activer = (dir, brief, extra = {}) =>
  writeFileSync(
    join(dir, ".drwil/state.json"),
    JSON.stringify({ version: 1, activity: "BUILD", active_brief: brief, active_request: null, since: "2026-12-31T00:00:00Z", ...extra }),
  );

function projet({ actif = true, lang = "fr" } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "drwil-echecs-"));
  dossiers.push(dir);
  for (const d of [".drwil", "docs/projects"]) mkdirSync(join(dir, d), { recursive: true });
  writeFileSync(join(dir, ".drwil/ia-first.json"), JSON.stringify({ lang }));
  for (const f of [FICHE, "docs/projects/deux.md"]) writeFileSync(join(dir, f), "# Projet : x\n\n<!-- scope\nfiles:\n  - src/x.ts\n-->\n");
  if (actif) activer(dir, FICHE, { queue: ["docs/projects/deux.md"] });
  return dir;
}

/** Une passe du moteur sur un contrôle du projet, qui passe ou non selon la présence du fichier `vert`. */
function passe(dir, { vert = false, staged = null } = {}) {
  if (vert) writeFileSync(join(dir, "vert"), "");
  else rmSync(join(dir, "vert"), { force: true });
  const cfg = { lang: JSON.parse(readFileSync(join(dir, ".drwil/ia-first.json"), "utf8")).lang };
  cfg.checks = [
    { id: "tests", name: "tests du projet", run: `node -e "process.exit(require('fs').existsSync('vert')?0:1)"`, paths: ["src/**"] },
  ];
  const liste = checks(dir, { cfg, env: { ...process.env }, staged });
  const r = liste.find((c) => c.id === "tests").run({ stdio: "pipe" });
  liste.finish();
  return r;
}

test("QUA-376 : au troisième échec de suite du même contrôle, la sortie du contrôle et le rappel d'état disent de s'arrêter et d'expliquer", {
  skip: process.platform === "win32",
}, () => {
  const dir = projet();
  for (const n of [1, 2]) {
    assert.doesNotMatch(passe(dir).output, /ARRÊT/, `échec ${n}`);
    assert.doesNotMatch(context(readState(dir), dir), /ARRÊT/);
  }
  const r = passe(dir);
  assert.equal(r.status, "fail", "le verdict ne change pas");
  assert.match(r.output, /ARRÊT.*« tests du projet ».*3 passes de suite.*expliquer.*jamais.*contourn/s);
  assert.deepEqual(repeatedFailures(dir), [{ name: "tests du projet", count: 3 }]);
  assert.match(context(readState(dir), dir), /ARRÊT.*« tests du projet »/);
  assert.match(shortReminder(readState(dir), dir), /ARRÊT.*« tests du projet »/);
  assert.match(passe(dir).output, /4 passes de suite/);
});

test("QUA-376 : un succès remet le compte à zéro ; un contrôle non exécuté ne le change pas", {
  skip: process.platform === "win32",
}, () => {
  const dir = projet();
  passe(dir);
  passe(dir);
  assert.equal(passe(dir, { staged: ["autre.js"] }).status, "not-run");
  assert.match(passe(dir).output, /ARRÊT/, "le report au commit n'efface pas les échecs");
  assert.equal(passe(dir, { vert: true }).status, "ok");
  assert.deepEqual(repeatedFailures(dir), []);
  assert.doesNotMatch(passe(dir).output, /ARRÊT/);
});

test("QUA-376 : sans sortie capturée, la ligne d'arrêt est seule rendue", () => {
  const dir = projet();
  const [a, b, c] = [1, 2, 3].map(() => counted(dir, { id: "a", name: "a" }, { status: "fail" }));
  assert.deepEqual([a.output, b.output], [undefined, undefined]);
  assert.match(c.output, /ARRÊT/);
});

test("QUA-376 : le compte suit la fiche active ; sans chantier, rien n'est écrit ; un fichier illisible repart de zéro", () => {
  const dir = projet();
  const echec = (racine = dir) => countResult(racine, { id: "a", name: "a" }, "fail");
  assert.equal(echec(), 1);
  assert.equal(echec(), 2);
  activer(dir, "docs/projects/deux.md");
  assert.equal(echec(), 1, "une autre fiche repart de zéro");
  const fichier = join(dir, ".drwil/evidence/repeated-failures.json");
  writeFileSync(fichier, "pas du json");
  assert.deepEqual(repeatedFailures(dir), []);
  assert.equal(echec(), 1);
  assert.equal(countResult(dir, { id: "b", name: "b" }, "ok"), 0);

  const repos = projet({ actif: false });
  assert.equal(echec(repos), 0);
  assert.equal(existsSync(join(repos, ".drwil/evidence")), false);
  assert.deepEqual(repeatedFailures(repos), []);

  // Un dossier de preuves impossible à écrire ne change rien au verdict.
  const bloque = projet();
  writeFileSync(join(bloque, ".drwil/evidence"), "");
  assert.equal(echec(bloque), 1);
});

test("QUA-376 : la consigne de file dit l'arrêt au troisième échec sur le même problème, contrôle ou non, sans contournement ; en anglais aussi", () => {
  assert.match(
    context(readState(projet()), dossiers[0]),
    /File décidée au lancement[^\n]*trois échecs sur le même problème[^\n]*jamais un contournement/,
  );
  const en = projet({ lang: "en" });
  assert.match(context(readState(en), en), /Queue decided at start[^\n]*three failures on the same problem[^\n]*never a bypass/);
  for (let i = 0; i < 3; i++) countResult(en, { id: "a", name: "unit tests" }, "fail");
  assert.match(context(readState(en), en), /STOP.*« unit tests ».*3 passes in a row/);
  const parallele = projet({ actif: false });
  writeFileSync(
    join(parallele, ".drwil/state.json"),
    JSON.stringify({ version: 1, activity: "SCOPING", active_brief: null, active_request: null, since: null, parallel: [FICHE] }),
  );
  assert.match(context(readState(parallele), parallele), /File en parallèle[^\n]*trois échecs sur le même problème/);
});
