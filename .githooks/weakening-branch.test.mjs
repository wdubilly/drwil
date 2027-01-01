// QUA-368 : le contrôle « rien n'est affaibli » rejoué sur la branche avec les règles de la branche principale.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { checkScope } from "./scope-gate.mjs";
import { branchWeakening, judge } from "./weakening-branch.mjs";

for (const nom of Object.keys(process.env)) if (nom.startsWith("GIT_")) delete process.env[nom];
const ICI = dirname(fileURLToPath(import.meta.url));
const dossiers = [];
after(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});
const git = (racine, ...args) => {
  const r = spawnSync("git", args, { cwd: racine, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${args.join(" ")} : ${r.stderr}`);
  return r.stdout.trim();
};
const commiter = (racine, fichiers, message = "c") => {
  for (const [f, contenu] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(racine, f)), { recursive: true });
    if (contenu === null) rmSync(join(racine, f));
    else writeFileSync(join(racine, f), typeof contenu === "string" ? contenu : JSON.stringify(contenu));
  }
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "--allow-empty", "-m", message);
  return git(racine, "rev-parse", "HEAD");
};

const FICHE = "docs/projects/chantier.md";
const TRAILER = `c\n\nDrwil-Brief: ${FICHE}`;
const ESSAI = "tests/a.test.mjs";
const DEUX = 'test("QUA-1 : a", () => {\n  assert.ok(a);\n  assert.ok(b);\n});\n';
const UN = DEUX.replace("  assert.ok(b);\n", "");
const CFG = { scopeGate: "blocking", checks: [{ id: "x", run: "node x.mjs" }] };
const CONTRATS = "# Contrats\n\n## QUA-1 — x\n**Règle** : r.\n**Contrôle** : `x`, `y`\n";
const fiche = (puces = "") =>
  `# Projet : Chantier\n\n<!-- scope\nfiles:\n  - ${ESSAI}\n  - .drwil/ia-first.json\n  - docs/contracts.md\n  - .githooks/*\n-->\n\n## Contrats modifiés\n\n${puces}`;
const HUMAIN = "(validé par le demandeur le 2026-12-30)";

/** Dépôt dont la branche principale a les vrais modules du kit (ou aucun), et une branche de chantier ouverte. */
function depot({ cfg = CFG, modules = true, puces = "" } = {}) {
  const racine = mkdtempSync(join(tmpdir(), "drwil-rejeu-"));
  dossiers.push(racine);
  git(racine, "init", "-q", "-b", "master");
  for (const [k, v] of [
    ["core.hooksPath", "/dev/null"],
    ["user.name", "t"],
    ["user.email", "t@t.invalid"],
  ])
    git(racine, "config", k, v);
  mkdirSync(join(racine, ".githooks"));
  if (modules)
    for (const f of readdirSync(ICI).filter((n) => n.endsWith(".mjs") && !n.endsWith(".test.mjs")))
      copyFileSync(join(ICI, f), join(racine, ".githooks", f));
  commiter(racine, { ".drwil/ia-first.json": cfg, [ESSAI]: DEUX, "docs/contracts.md": CONTRATS, [FICHE]: fiche(puces) });
  git(racine, "switch", "-q", "-c", "workstream/chantier");
  return racine;
}
/** La barrière sur la branche, sorties d'erreur lues : `{ status, problems, dit }`. */
function rejouer(racine, { cfg = CFG, env = {} } = {}) {
  const dit = [];
  const { error } = console;
  console.error = (l) => dit.push(l);
  try {
    return { ...checkScope(racine, { cfg, env: { ...process.env, CI: "true", DRWIL_BASE: "", ...env } }), dit: dit.join("\n") };
  } finally {
    console.error = error;
  }
}

test("QUA-368 : un affaiblissement que l'humain n'a pas accepté fait échouer la branche ; sa puce validée l'accepte, et c'est dit", () => {
  const racine = depot();
  commiter(racine, { [ESSAI]: UN }, TRAILER);
  const r = rejouer(racine);
  assert.equal(r.status, "fail");
  assert.match(r.problems.join("\n"), /tests\/a\.test\.mjs : test à moins d'assertions.*Contrats modifiés/);
  commiter(racine, { [FICHE]: fiche(`- \`${ESSAI}\` — cas doublé (validé par la preuve et le relecteur le 2026-12-30)\n`) });
  assert.equal(rejouer(racine).status, "fail", "l'accord du relecteur n'accepte jamais un affaiblissement");
  commiter(racine, { [FICHE]: fiche(`- \`${ESSAI}\` — cas doublé ${HUMAIN}\n`) });
  const accepte = rejouer(racine);
  assert.equal(accepte.status, "ok", accepte.problems.join("\n"));
  assert.match(accepte.dit, /accepté d'après la fiche.*ne prouve pas qui l'a écrit/);
  commiter(racine, { [FICHE]: null });
  assert.equal(rejouer(racine).status, "ok", "fiche supprimée à la clôture : lue à sa dernière version");
  assert.equal(judge(racine, "master", "HEAD").accepted.length, 1);
});

test("QUA-368 : une fiche cadrée avant la branche, citée par le trailer de ses commits, vaut aussi", () => {
  const racine = depot({ puces: `- \`${ESSAI}\` — cas doublé ${HUMAIN}\n` });
  commiter(racine, { [ESSAI]: UN });
  assert.equal(judge(racine, "master", "HEAD").refused.length, 1, "aucune fiche nommée");
  commiter(racine, {}, TRAILER);
  assert.deepEqual(judge(racine, "master", "HEAD").refused, []);
});

test("QUA-368 : dossier des fiches réglé, projet en anglais, fiche nommée mais introuvable, révision illisible", () => {
  const cfg = { ...CFG, lang: "en", dirs: { projects: "docs/projects" } };
  const racine = depot({ cfg });
  commiter(racine, { [ESSAI]: UN }, "c\n\nDrwil-Brief: docs/projects/absente.md");
  assert.match(judge(racine, "master", "HEAD").refused.join(), /test with fewer assertions.*not accepted by the human/);
  commiter(racine, { [FICHE]: fiche(`- \`${ESSAI}\` — merged case (approved by the requester on 2026-12-30)\n`) });
  assert.match(judge(racine, "master", "HEAD").accepted.join(), /does not prove who wrote it/);
  assert.match(judge(racine, "master", "inconnue").refused.join(), /cannot be read/);
});

test("QUA-368 : un contrôle ou un contrat affaibli s'accepte par son ID, jamais par le fichier entier", () => {
  const racine = depot();
  const moins = { ".drwil/ia-first.json": { ...CFG, checks: [] }, "docs/contracts.md": CONTRATS.replace(", `y`", "") };
  commiter(racine, { ...moins, [FICHE]: fiche(`- \`docs/contracts.md\` ${HUMAIN}\n- \`.drwil/ia-first.json\` ${HUMAIN}\n`) });
  assert.equal(judge(racine, "master", "HEAD").refused.length, 2);
  commiter(racine, { [FICHE]: fiche(`- \`x\` — retiré ${HUMAIN}\n- \`QUA-1\` — retiré ${HUMAIN}\n`) });
  const v = judge(racine, "master", "HEAD");
  assert.deepEqual(v.refused, []);
  assert.equal(v.accepted.length, 2);
});

test("QUA-368 : la branche ne peut pas assouplir le contrôle pour elle-même, ni son réglage", () => {
  const racine = depot();
  const cfg = { ...CFG, scopeGate: "off" };
  commiter(
    racine,
    {
      [ESSAI]: UN,
      ".githooks/weakening.mjs": "export const weakenings = () => ({ weakened: [], toJudge: [], others: 0 });\n",
      ".githooks/weakening-branch.mjs": "console.log(JSON.stringify({ blocking: false, refused: [], notes: [] }));\n",
      ".drwil/ia-first.json": cfg,
    },
    TRAILER,
  );
  const r = rejouer(racine, { cfg });
  assert.equal(r.status, "fail");
  assert.match(r.problems.join("\n"), /test à moins d'assertions/);
  assert.match(r.problems.join("\n"), /réglage affaibli.*scopeGate/);
});

test("QUA-368 : branche principale sans le module : « non exécuté » dit dans la sortie de la CI, sans la casser", () => {
  const racine = depot({ modules: false });
  commiter(racine, { [ESSAI]: UN }, TRAILER);
  const r = rejouer(racine);
  assert.equal(r.status, "ok");
  assert.match(r.dit, /non exécuté.*branche principale/);
  assert.equal(rejouer(racine, { env: { CI: "" } }).dit, "", "hors CI, rien n'est annoncé");
  const en = depot({ modules: false, cfg: { ...CFG, lang: "en" } });
  assert.match(rejouer(en).dit, /not run.*main branch/);
});

// Le fichier commun d'une branche principale aux hooks assemblés, réduit à ce qui juge la branche.
const COMMUN = `// ════════ weakening-branch.mjs ════════
if (process.argv[2] === "weakening-branch")
  console.log(JSON.stringify({ blocking: true, refused: ["jugé par la section " + process.argv[4]], accepted: [], notes: [] }));
`;

test("QUA-404 : les règles d'une branche principale aux hooks assemblés jugent la branche, un fichier à leur nom compris", () => {
  const racine = depot({ modules: false });
  git(racine, "switch", "-q", "master");
  const lanceur = 'import { load } from "./drwil.mjs";\n';
  const ajoute = "console.log(JSON.stringify({ blocking: false, refused: [], accepted: [], notes: [] }));\n";
  commiter(racine, {
    ".githooks/drwil.mjs": COMMUN,
    ".githooks/run-checks.mjs": lanceur,
    ".githooks/weakening-branch.mjs": ajoute,
  });
  git(racine, "switch", "-q", "-c", "autre");
  commiter(racine, { ".githooks/drwil.mjs": "// Rien ne juge plus.\n" });
  const r = rejouer(racine);
  assert.equal(r.status, "fail");
  assert.match(r.problems.join("\n"), /jugé par la section HEAD/);
});

test("QUA-404 : un fichier commun sans lanceur ni section ne juge rien : « non exécuté », dit dans la sortie de la CI", () => {
  const racine = depot({ modules: false });
  git(racine, "switch", "-q", "master");
  commiter(racine, { ".githooks/drwil.mjs": COMMUN });
  git(racine, "switch", "-q", "-c", "autre");
  const r = rejouer(racine);
  assert.equal(r.status, "ok");
  assert.match(r.dit, /non exécuté.*branche principale/);
});

test("QUA-368 : un projet dont la barrière n'est pas bloquante est averti, sans échec ; barrière éteinte comprise", () => {
  for (const scopeGate of ["warning", "off"]) {
    const cfg = { ...CFG, scopeGate };
    const racine = depot({ cfg });
    commiter(racine, { [ESSAI]: UN }, TRAILER);
    const r = rejouer(racine, { cfg });
    assert.equal(r.status, scopeGate === "off" ? "not-applicable" : "ok");
    assert.match(r.problems.join("\n"), /test à moins d'assertions/);
  }
  const { scopeGate: _g, ...sans } = CFG;
  const racine = depot({ cfg: sans });
  commiter(racine, { [ESSAI]: UN });
  assert.equal(judge(racine, "master", "HEAD").blocking, false, "réglage absent : avertissement, comme la barrière");
});

test("QUA-368 : un verdict illisible échoue, jamais un succès", () => {
  const racine = depot();
  git(racine, "switch", "-q", "master");
  commiter(racine, { ".githooks/weakening-branch.mjs": "process.exit(3);\n", ".githooks/drwil.mjs": "process.exit(3);\n" });
  git(racine, "switch", "-q", "-c", "autre");
  const r = rejouer(racine);
  assert.equal(r.status, "fail");
  assert.match(r.problems.join("\n"), /non exécuté.*verdict/);
  const cfg = depot({ cfg: "{" });
  assert.equal(judge(cfg, "master", "HEAD").refused.length, 1, "configuration illisible : nommée");
});

test("QUA-368 : ce que le contrôle ne juge pas est dit, l'accord local du relecteur ne se voit pas en CI", () => {
  const racine = depot();
  commiter(racine, { "docs/contracts.md": CONTRATS.replace("r.", "autre.") }, TRAILER);
  const r = rejouer(racine);
  assert.equal(r.status, "ok");
  assert.match(r.dit, /1 changement\(s\) à faire juger.*fichier local/);
  assert.equal(branchWeakening(racine, { base: null, env: {} }).problems.length, 0);
  const script = join(ICI, "weakening-branch.mjs");
  const seul = spawnSync(process.execPath, [script, "master", "HEAD"], { cwd: racine, encoding: "utf8" });
  assert.deepEqual(JSON.parse(seul.stdout).refused, []);
});

test("QUA-368 : une mise à jour du kit, expliquée par son manifeste, n'est pas un affaiblissement ; une garde qu'il n'explique pas en est un", () => {
  const sha = (t) => createHash("sha256").update(t).digest("hex");
  const vieux = "ancien\n";
  const racine = depot();
  git(racine, "switch", "-q", "master");
  const manifeste = (f) => ({ ".drwil/installed-files.json": f });
  commiter(racine, { ".githooks/vieux.mjs": vieux, ...manifeste({ ".githooks/vieux.mjs": sha(vieux) }) });
  git(racine, "switch", "-q", "-c", "kit");
  commiter(racine, { ".githooks/vieux.mjs": null, ...manifeste({}) });
  assert.equal(judge(racine, "master", "HEAD").refused.length, 1, "sans trailer, un retrait de hook est nommé");
  commiter(racine, {}, "maj\n\nDrwil-Kit-Update: 1.2.3");
  assert.deepEqual(judge(racine, "master", "HEAD").refused, []);
  commiter(racine, { [ESSAI]: UN });
  assert.equal(judge(racine, "master", "HEAD").refused.length, 1);
});
