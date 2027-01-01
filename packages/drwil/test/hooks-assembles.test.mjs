// Le paquet et les hooks d'agent lisent la gouvernance d'un projet dans ses deux formes (QUA-404) : en fichiers séparés, comme `init` la
// pose, ou assemblée par outils/assembler-hooks.mjs (QUA-400). Chaque lecture est faite deux fois, et la réponse doit être la même.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { doctor, formatGuarantees, guarantees, init, verify } from "../dist/index.js";
import { activeBrief } from "../dist/criteria.js";
import { staleFingerprints } from "../dist/doctor-checks.js";
import { findExistingCode } from "../dist/existing-code.js";
import { assembledHooks, hookText, hookTextAt, loadHook } from "../dist/hook-files.js";
import { stageKit, twoPassesNotice } from "../dist/kit-update-package.js";
import { repathConfig } from "../dist/guarantees-e2e-tools.js";
import * as outil from "../../../outils/assembler-hooks.mjs";
import { capture, config, quiet, read, tmp } from "./kit-commun.mjs";

// Assemblé ici, jamais lu dans dist/ : le `build` d'une passe de contrôles ne l'y écrit pas.
const sortie = mkdtempSync(join(tmpdir(), "drwil-livres-"));
after(() => rmSync(sortie, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
outil.ecrire(outil.assembler(fileURLToPath(new URL("../templates/common/base/.githooks", import.meta.url))), sortie);
const LIVRES = join(sortie, "delivered");
const CLI = fileURLToPath(new URL("../bin/drwil.js", import.meta.url));
const git = (dir, ...args) => {
  const r = spawnSync("git", args, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${args.join(" ")} : ${r.stderr}`);
  return r.stdout;
};
const ecrire = (dir, fichiers) => {
  for (const [f, texte] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(dir, f)), { recursive: true });
    writeFileSync(join(dir, f), texte);
  }
};
const regler = (dir, reglages) => ecrire(dir, { ".drwil/ia-first.json": `${JSON.stringify({ ...config(dir), ...reglages }, null, 2)}\n` });
const assembler = (dir) => {
  // Ses plafonds hérités sont au projet : ils restent, et des documents livrés les citent.
  const plafonds = read(dir, ".githooks/check-file-size.legacy.json");
  rmSync(join(dir, ".githooks"), { recursive: true });
  cpSync(LIVRES, join(dir, ".githooks"), { recursive: true });
  ecrire(dir, { ".githooks/check-file-size.legacy.json": plafonds });
  const installes = Object.entries(JSON.parse(read(dir, MANIFESTE))).filter(([f]) => !f.startsWith(".githooks/"));
  for (const f of readdirSync(LIVRES)) installes.push([`.githooks/${f}`, createHash("sha256").update(read(LIVRES, f)).digest("hex")]);
  ecrire(dir, { [MANIFESTE]: `${JSON.stringify(Object.fromEntries(installes), null, 2)}\n` });
};
const MANIFESTE = ".drwil/installed-files.json";

/** Le même projet, hooks en fichiers puis assemblés, commité sans passer par ses hooks. */
async function deuxFormes(fichiers = {}, reglages = {}) {
  const formes = [];
  for (const forme of ["fichiers", "sections"]) {
    const dir = tmp();
    await quiet(() => init({ lang: "fr", targetDir: dir, git: false, ci: "none", tools: "claude" }));
    if (forme === "sections") assembler(dir);
    ecrire(dir, fichiers);
    regler(dir, reglages);
    git(dir, "init", "-q", "-b", "main");
    for (const [cle, valeur] of [
      ["user.name", "t"],
      ["user.email", "t@t"],
      ["core.hooksPath", "/dev/null"],
    ])
      git(dir, "config", cle, valeur);
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "projet");
    assert.equal(existsSync(join(dir, ".githooks/engine.mjs")), forme === "fichiers");
    formes.push(dir);
  }
  return formes;
}
/** `lire` rend la même réponse dans les deux formes ; elle est rendue une fois. */
async function memeReponse(formes, lire) {
  const [fichiers, sections] = [await lire(formes[0]), await lire(formes[1])];
  assert.deepEqual(sections, fichiers);
  return fichiers;
}

const FICHE = "docs/projects/chantier.md";
const CHANTIER = {
  [FICHE]:
    "# Projet : Chantier\n\n**Statut** : cadré le 2027-01-01.\n**Risque** : LOW\n\n<!-- scope\nfiles:\n  - src/couvert.ts\n  - docs/contracts.md\n-->\n\n## Critères d'acceptation\n\n- le sec — `SEC-007`\n\n## Contrats modifiés\n\n- `SEC-006` — autre (validé par le demandeur le 2027-01-01)\n\n## Reprise\n\n- Rien.\n",
  ".drwil/state.json": JSON.stringify({ version: 1, activity: "BUILD", active_brief: FICHE, active_request: null, since: null }),
  "src/couvert.ts": "export const a = 1;\n",
  "src/hors.ts": "export const b = 1;\n",
};

test("QUA-404 : verify, la fiche active et les contrats se lisent pareil, hooks en fichiers ou assemblés", async () => {
  const formes = await deuxFormes(CHANTIER);
  assert.deepEqual(formes.map(assembledHooks), [false, true]);
  const verdict = await memeReponse(formes, async (dir) => {
    const v = await verify({ targetDir: dir });
    return { status: v.status, code: v.code, errors: v.errors, contracts: v.contracts.map(({ id, status }) => ({ id, status })) };
  });
  assert.ok(verdict.contracts.length > 5, "le registre livré est jugé");
  assert.deepEqual(verdict.errors, []);
  const fiche = await memeReponse(formes, activeBrief);
  assert.deepEqual([fiche.criteria.length, fiche.declared, fiche.unproven], [1, ["SEC-006"], []]);
  const code = await memeReponse(formes, (dir) => findExistingCode(dir, { ...config(dir), layers: ["src"] }));
  assert.ok(code.entries.includes("src/hors.ts") && !code.entries.includes("src/couvert.ts"), code.entries.join());
  const adopter = await memeReponse(formes, (dir) => {
    const r = spawnSync(process.execPath, [CLI, "contracts", "adopt", "SEC-001"], { cwd: dir, encoding: "utf8" });
    return { status: r.status, dit: r.stdout + r.stderr };
  });
  assert.notEqual(adopter.status, 2, adopter.dit);
});

test("QUA-404 : hooks assemblés, un fichier ajouté au nom d'un module ne change pas ce que le paquet en lit", async () => {
  const [, dir] = await deuxFormes();
  ecrire(dir, { ".githooks/contracts.mjs": "export const readContracts = () => [];\n", ".githooks/fingerprints.mjs": "// rien\n" });
  assert.ok((await verify({ targetDir: dir })).contracts.length > 5);
  assert.equal(staleFingerprints(dir), false);
  assert.match(hookText(dir, "contracts.mjs"), /function readContracts/);
});

test("QUA-404 : doctor et l'audit des dépendances trouvent leur module dans les deux formes ; chacune a sa commande (QUA-389, QUA-390)", async () => {
  const formes = await deuxFormes({ "package.json": '{ "name": "demo", "scripts": { "test": "node --test" } }\n' });
  const exec = () => ({ status: 1, stdout: "" });
  assert.deepEqual(formes.map(staleFingerprints), [false, false]);
  const commandes = [];
  for (const dir of formes) {
    const point = async () => (await doctor({ targetDir: dir, exec })).points.find((p) => p.id === "dependency-audit");
    const propose = (await point()).detail;
    assert.doesNotMatch(propose, /mettre d'abord le kit à jour/, "le module est là");
    formatGuarantees(guarantees({ targetDir: dir, exec }));
    const poses = config(dir).checks.filter((c) => c.id === "audit-dependances");
    assert.equal(poses.length, 1);
    assert.ok(propose.includes(JSON.stringify(poses[0])), propose);
    commandes.push(poses[0].run);
    assert.equal(await point(), undefined, "déclaré, l'audit est reconnu");
    // Une seconde passe ne le double pas ; une couche ajoutée est signalée.
    formatGuarantees(guarantees({ targetDir: dir, exec }));
    assert.equal(config(dir).checks.filter((c) => c.id === "audit-dependances").length, 1);
    ecrire(dir, { "api/requirements.txt": "flask==3.0.0\n" });
    assert.match((await point()).detail, /ajouter `python:api`/);
    const hook = poses[0].paths.find((p) => p.startsWith(".githooks/"));
    assert.ok(existsSync(join(dir, hook)), hook);
  }
  assert.deepEqual(commandes, ["node .githooks/check-dependencies.mjs npm:.", "node .githooks/drwil.mjs check-dependencies npm:."]);
  // Sans le module, ni en fichier ni en section : la mise à jour d'abord.
  rmSync(join(formes[0], ".githooks/check-dependencies.mjs"));
  regler(formes[0], { checks: [] });
  const sans = (await doctor({ targetDir: formes[0], exec })).points.find((p) => p.id === "dependency-audit");
  assert.match(sans.detail, /mettre d'abord le kit à jour/);
});

test("QUA-404 : la mise à jour lit la garde d'avant elle dans HEAD, en fichier ou en section (QUA-238)", async () => {
  const formes = await deuxFormes({ "package.json": '{ "name": "demo" }\n', "app.js": "a\n" });
  for (const dir of formes) {
    assert.match(hookTextAt(dir, "HEAD", "scope-gate-kit.mjs"), /kitPathsOf/);
    assert.equal(hookTextAt(dir, "HEAD", "absent.mjs"), null);
    regler(dir, { checks: [{ id: "coverage-root", run: "true", cwd: ".", paths: ["**"] }] });
    assert.match((await capture(() => repathConfig(dir, "fr"))).join("\n"), /Chemins posés par le kit sur `coverage-root`/);
    // Le manifeste ne change pas : la barrière de HEAD, qui connaît la règle, refuserait package.json.
    ecrire(dir, { "package.json": '{ "name": "demo", "devDependencies": { "drwil": "1.0.0" } }\n' });
    const { held, notice } = stageKit(dir, ["package.json"], "fr");
    assert.deepEqual(held, ["package.json"]);
    assert.doesNotMatch(notice, /garde de la branche principale/);
    regler(dir, { newRequirements: "blocking" });
    ecrire(dir, { ".github/workflows/ci.yml": "on: push\n", "docs/architecture.md": "# Carte\n" });
    git(dir, "add", "-A");
    assert.equal(twoPassesNotice(dir, "main", "maj", "fr"), null, "le contrôle de la carte connaît déjà le manifeste");
  }
});

test("QUA-404 : les hooks d'agent chargent la gouvernance dans les deux formes : garde de cadrage, glossaires, sondages", async () => {
  const formes = await deuxFormes(CHANTIER, { codePrefixes: ["src"], scopeReminder: "blocking" });
  const lancer = (dir, hook, entree) => {
    const r = spawnSync(process.execPath, [join(dir, ".claude/hooks", hook)], {
      cwd: dir,
      encoding: "utf8",
      input: JSON.stringify(entree),
    });
    assert.equal(r.stderr, "");
    return r.stdout;
  };
  const garde = await memeReponse(formes, (dir) =>
    ["src/hors.ts", "src/couvert.ts"].map((f) =>
      lancer(dir, "scope-reminder.mjs", { hook_event_name: "PreToolUse", tool_name: "Write", tool_input: { file_path: join(dir, f) } }),
    ),
  );
  assert.match(garde[0], /"deny".*QUA-016/);
  assert.equal(garde[1], "");
  const outil = { hook_event_name: "PostToolUse", tool_name: "Bash", tool_response: "voir SEC-007" };
  assert.match(await memeReponse(formes, (dir) => lancer(dir, "id-glossary.mjs", outil)), /SEC-007 — /);
  const reponse = { last_assistant_message: "Fait selon SEC-007." };
  assert.match(await memeReponse(formes, (dir) => lancer(dir, "reply-glossary.mjs", reponse)), /SEC-007 — /);
  const { governance } = await import(pathToFileURL(join(formes[0], ".claude/hooks/governance.mjs")).href);
  for (const nom of [
    "state-acceptance.mjs",
    "release-gesture-agreement.mjs",
    "state-limits.mjs",
    "state-polls.mjs",
    "detour.mjs",
    "state.mjs",
  ])
    await memeReponse(formes, async (dir) => {
      const [agent, paquet] = [await governance(dir, nom), await loadHook(dir, nom)];
      assert.equal(agent, paquet, "le même module, chargé une fois");
      return Object.keys(agent).sort();
    });
});

test("QUA-404 : un fichier ajouté ne trompe pas un hook d'agent : ni un module à côté du fichier commun, ni un fichier commun à côté des modules", async () => {
  const [fichiers, sections] = await deuxFormes();
  const { governance } = await import(pathToFileURL(join(fichiers, ".claude/hooks/governance.mjs")).href);
  ecrire(sections, { ".githooks/scope.mjs": "export const isCode = () => false;\n" });
  ecrire(fichiers, { ".githooks/drwil.mjs": "export const load = async () => ({ isCode: () => false });\n" });
  for (const dir of [fichiers, sections])
    assert.equal((await governance(dir, "scope.mjs")).isCode("src/a.ts", { codePrefixes: ["src"] }), true);
  rmSync(join(sections, ".githooks/state.mjs"));
  await assert.rejects(governance(sections, "state.mjs"), { code: "ERR_MODULE_NOT_FOUND" });
  await assert.rejects(governance(sections, "absent.mjs"), { code: "ERR_MODULE_NOT_FOUND" });
});

test("QUA-404 : la question posée par le chargeur des hooks d'agent est celle du module livré : mêmes témoins, même marque d'un lanceur", () => {
  const extraire = (texte) => [/^const WITNESSES = .*$/m, /^const LAUNCHER = .*$/m].map((re) => re.exec(texte)[0]);
  const lire = (f) => readFileSync(new URL(`../templates/common/${f}`, import.meta.url), "utf8");
  assert.deepEqual(extraire(lire("tools/claude/.claude/hooks/governance.mjs")), extraire(lire("base/.githooks/assembled.mjs")));
  assert.ok(read(LIVRES, "state.mjs").includes('import { load } from "./drwil.mjs";'));
});
