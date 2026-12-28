// Montée de version sûre : `init` refuse la mauvaise version, la montée ne laisse aucun `.bak` (QUA-282), garde le CI (QUA-283), les fichiers du projet (QUA-284) et les réglages (QUA-285), traite les fichiers modifiés (QUA-286) ; `doctor` signale après coup ce qu'une montée a supprimé (QUA-287) ; l'installation dans un dépôt existant, commitée sur sa branche, et `init` relancé avant sa fusion (QUA-206).
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { doctor, formatPreview, init, previewInit } from "../dist/index.js";
import { engineVersion } from "../dist/install-record.js";
import { placeProject } from "../dist/ci-zone-move.js";
import { SHIPPED_CI, shippedPrints } from "../dist/ci-zone.js";
import { confirmDriftWith } from "../dist/drift.js";

for (const nom of Object.keys(process.env)) if (nom.startsWith("GIT_")) delete process.env[nom];
const env = { ...process.env, CI: "", DRWIL_HOOK: "" };
const BIN = fileURLToPath(new URL("../bin/drwil.js", import.meta.url));

let dossiers = [];
const tmp = () => {
  const dir = mkdtempSync(join(tmpdir(), "drwil-montee-"));
  dossiers.push(dir);
  return dir;
};
afterEach(() => {
  for (const dir of dossiers) rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  dossiers = [];
});

const silence = async (fn) => {
  const [log, warn] = [console.log, console.warn];
  console.log = console.warn = () => {};
  try {
    return await fn();
  } finally {
    console.log = log;
    console.warn = warn;
  }
};
const git = (dir, ...args) => spawnSync("git", ["-c", "user.email=t@t", "-c", "user.name=t", ...args], { cwd: dir, encoding: "utf8", env });
const cli = (dir, ...args) => spawnSync(process.execPath, [BIN, ...args], { cwd: dir, encoding: "utf8", env });
const enregistrer = (dir, version) =>
  writeFileSync(join(dir, ".drwil/install.json"), JSON.stringify({ format: 1, version, firstVersion: version }));

async function projetEquipe() {
  const dir = tmp();
  await silence(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false }));
  return dir;
}

test("QUA-282 : init refuse une version plus ancienne que celle de .drwil/install.json, sans rien écrire", async () => {
  const dir = await projetEquipe();
  enregistrer(dir, "99.0.0");
  const avant = readFileSync(join(dir, ".drwil/install.json"), "utf8");
  const r = cli(dir, "init", "--no-git", "--tools", "claude");
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stderr, /Montée refusée, rien n'a été modifié.*99\.0\.0.*plus ancienne.*npx drwil@99\.0\.0 init.*--allow-older/s);
  assert.equal(readFileSync(join(dir, ".drwil/install.json"), "utf8"), avant);
});

test("QUA-282 : l'option --allow-older passe outre ; sans enregistrement ou version égale ou plus récente, aucun refus", async () => {
  const dir = await projetEquipe();
  enregistrer(dir, "99.0.0");
  assert.equal(cli(dir, "init", "--no-git", "--tools", "claude", "--allow-older").status, 0);
  assert.equal(JSON.parse(readFileSync(join(dir, ".drwil/install.json"), "utf8")).version, engineVersion());
  assert.equal(cli(dir, "init", "--no-git", "--tools", "claude").status, 0, "version égale");
  enregistrer(dir, "0.0.1");
  assert.equal(cli(dir, "init", "--no-git", "--tools", "claude").status, 0, "version plus récente");
  rmSync(join(dir, ".drwil/install.json"));
  assert.equal(cli(dir, "init", "--no-git", "--tools", "claude").status, 0, "sans enregistrement");
});

test("QUA-282 : --target-version refuse une version différente de celle de la commande", async () => {
  const dir = await projetEquipe();
  const r = cli(dir, "init", "--no-git", "--tools", "claude", "--target-version", "99.0.0");
  assert.equal(r.status, 1);
  assert.match(r.stderr, new RegExp(`la version visée est 99\\.0\\.0 et cette commande est en ${engineVersion().replaceAll(".", "\\.")}`));
  assert.equal(cli(dir, "init", "--no-git", "--tools", "claude", "--target-version", engineVersion()).status, 0);
});

test("QUA-282 : la montée vers la version courante, commitée sur sa branche, ne laisse aucun .bak", async () => {
  const dir = tmp();
  git(dir, "init", "-q", "-b", "master");
  git(dir, "config", "core.autocrlf", "false");
  git(dir, "config", "user.email", "t@t");
  git(dir, "config", "user.name", "t");
  await silence(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false }));
  enregistrer(dir, "0.0.1");
  assert.equal(git(dir, "add", "-A").status, 0);
  assert.equal(git(dir, "commit", "-q", "-m", "kit ancien").status, 0);
  const r = cli(dir, "init", "--tools", "claude");
  assert.equal(r.status, 0, r.stderr);
  assert.equal(git(dir, "symbolic-ref", "--short", "HEAD").stdout.trim(), "workstream/kit-update");
  assert.equal(git(dir, "status", "--porcelain").stdout.trim(), "");
  const suivis = git(dir, "ls-files").stdout.split("\n");
  assert.deepEqual(
    suivis.filter((f) => f.endsWith(".bak")),
    [],
  );
  assert.deepEqual(
    readdirSync(dir, { recursive: true }).filter((f) => String(f).endsWith(".bak")),
    [],
  );
});

// Zone du projet du CI (QUA-283) : jeu d'essai tiré de drwil_walk (étape et job ajoutés par le projet).
const FICHIER_CI = { github: ".github/workflows/ia-first.yml", gitlab: ".gitlab-ci.yml" };
const AJOUTS = {
  github: {
    steps: ["      - name: Étape du projet", "        run: npm run lint-projet"],
    jobs: ["  deploiement-projet:", "    runs-on: ubuntu-latest", "    steps:", "      - run: echo deploy"],
  },
  gitlab: {
    steps: ["    - npm run lint-projet"],
    jobs: ["deploiement-projet:", "  stage: test", "  script:", "    - echo deploy"],
  },
};
// Lignes d'une zone du projet (entre ses marqueurs), null sans zone.
const zone = (texte, nom) => {
  const l = texte.split("\n");
  const [de, a] = [
    l.findIndex((x) => x.trim() === `# drwil-project-begin ${nom}`),
    l.findIndex((x) => x.trim() === `# drwil-project-end ${nom}`),
  ];
  return de < 0 || a < de ? null : l.slice(de + 1, a);
};
const poser = (texte, zone, lignes) => texte.replace(new RegExp(`(# drwil-project-begin ${zone}\\r?\\n)`), `$1${lignes.join("\n")}\n`);

async function avertissements(fn) {
  const [log, warn] = [console.log, console.warn];
  const vus = [];
  console.log = () => {};
  console.warn = (m) => vus.push(String(m));
  try {
    await fn();
  } finally {
    console.log = log;
    console.warn = warn;
  }
  return vus;
}

async function projetCi(ci, extra = {}) {
  const dir = tmp();
  await silence(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci, tools: "claude", ...extra }));
  return dir;
}

for (const ci of ["github", "gitlab"]) {
  test(`QUA-283 : init garde la zone du projet du CI ${ci} et remet le reste au gabarit`, async () => {
    const dir = await projetCi(ci);
    const chemin = join(dir, FICHIER_CI[ci]);
    const gabarit = readFileSync(chemin, "utf8");
    assert.match(gabarit, /# drwil-project-begin steps[\s\S]*# drwil-project-end steps/);
    assert.match(gabarit, /# drwil-project-begin jobs[\s\S]*# drwil-project-end jobs/);
    const modifie = poser(poser(gabarit, "steps", AJOUTS[ci].steps), "jobs", AJOUTS[ci].jobs)
      .replace("node:24", "node:99")
      .replace("ubuntu-latest", "ubuntu-ancien");
    writeFileSync(chemin, modifie);
    const vus = await avertissements(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci, tools: "claude" }));
    const apres = readFileSync(chemin, "utf8");
    for (const l of [...AJOUTS[ci].steps, ...AJOUTS[ci].jobs]) assert.ok(apres.includes(l), l);
    assert.equal(apres, poser(poser(gabarit, "steps", AJOUTS[ci].steps), "jobs", AJOUTS[ci].jobs), "hors zone : conforme au gabarit");
    assert.match(vus.join("\n"), /réécrit hors de la zone du projet/);
    assert.deepEqual(await avertissements(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci, tools: "claude" })), []);
    assert.equal(readFileSync(chemin, "utf8"), apres, "rejouer ne change rien");
  });
}

test("QUA-283 : la mise à jour d'un CI GitHub d'avant le nom selon l'évènement lui donne ce nom, zones du projet gardées (QUA-263)", async () => {
  const dir = await projetCi("github");
  const chemin = join(dir, FICHIER_CI.github);
  const gabarit = readFileSync(chemin, "utf8");
  const nom = /^ {4}name: .*'checks \(push\)' \}\}\n/m;
  assert.match(gabarit, nom, "le gabarit nomme le job checks selon l'évènement");
  const avecProjet = (texte) => poser(poser(texte, "steps", AJOUTS.github.steps), "jobs", AJOUTS.github.jobs);
  writeFileSync(chemin, avecProjet(gabarit.replace(nom, "")));
  await silence(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci: "github", tools: "claude" }));
  assert.equal(readFileSync(chemin, "utf8"), avecProjet(gabarit));
});

test("QUA-283 : un CI sans marqueurs modifié : ses jobs du projet sont replacés dans la zone et nommés, sans question", async () => {
  const dir = await projetCi("github");
  const chemin = join(dir, FICHIER_CI.github);
  const job = ["  mon-deploiement:", "    runs-on: x", "    steps:", "      - name: Publier", "        run: echo p"];
  const sansMarqueurs = [
    ...readFileSync(chemin, "utf8")
      .split("\n")
      .filter((l) => !l.includes("drwil-project-")),
    ...job,
    "",
  ].join("\n");
  writeFileSync(chemin, sansMarqueurs);
  const sortie = await sortieDe(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci: "github", tools: "claude" }));
  const apres = readFileSync(chemin, "utf8");
  assert.deepEqual(
    zone(apres, "jobs").filter((l) => !l.trim().startsWith("#")),
    ["", ...job],
    "replacé dans la zone jobs",
  );
  assert.match(sortie, /ia-first\.yml : replacé\(s\) dans la zone du projet : mon-deploiement/);
  assert.doesNotMatch(sortie, /n'a pas de zone|branche de mise à jour/);
  assert.doesNotMatch(
    await sortieDe(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci: "github", tools: "claude" })),
    /replacé|réécrit hors/,
  );
  assert.equal(readFileSync(chemin, "utf8"), apres, "rejouer ne change rien");
});

test("QUA-283 : un CI sans marqueurs tel qu'installé est remis au gabarit sans question", async () => {
  const dir = await projetCi("gitlab");
  const chemin = join(dir, FICHIER_CI.gitlab);
  const ancien = readFileSync(chemin, "utf8")
    .split("\n")
    .filter((l) => !l.includes("drwil-project-"))
    .join("\n")
    .replace("node:24", "node:20");
  writeFileSync(chemin, ancien);
  const manifeste = join(dir, ".drwil/installed-files.json");
  const donnees = JSON.parse(readFileSync(manifeste, "utf8"));
  const cle = Object.keys(donnees.files ?? donnees).find((k) => k.endsWith(".gitlab-ci.yml"));
  assert.ok(cle, "le CI est enregistré dans le manifeste");
  (donnees.files ?? donnees)[cle] = createHash("sha256").update(ancien).digest("hex");
  writeFileSync(manifeste, JSON.stringify(donnees));
  await silence(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci: "gitlab", tools: "claude" }));
  const apres = readFileSync(chemin, "utf8");
  assert.ok(apres.includes("node:24") && apres.includes("# drwil-project-begin steps"));
});

test("QUA-283 : hors zone, un job du kit renommé à la main devient un job du projet, replacé dans la zone ; le job du kit est remis", async () => {
  const dir = await projetCi("github");
  const chemin = join(dir, FICHIER_CI.github);
  writeFileSync(chemin, readFileSync(chemin, "utf8").replace("  checks:", "  checks-maison:"));
  const sortie = await sortieDe(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci: "github", tools: "claude" }));
  assert.match(sortie, /replacé\(s\) dans la zone du projet : checks-maison/);
  const apres = readFileSync(chemin, "utf8");
  assert.ok(apres.includes("\n  checks:\n") && zone(apres, "jobs").includes("  checks-maison:"));
});

const PROJET = ["AGENTS.md", "docs/recipes/run-locally.md", "docs/intentions/README.md", "docs/contracts-catalog.md"];
const sorties = async (fn) => {
  const [log, warn, lignes] = [console.log, console.warn, []];
  console.log = console.warn = (...a) => lignes.push(a.join(" "));
  try {
    await fn();
    return lignes;
  } finally {
    console.log = log;
    console.warn = warn;
  }
};

test("QUA-284 : AGENTS.md, une recette, l'index des intentions et le catalogue modifiés sont identiques après init, même sur oui", async () => {
  const dir = await projetEquipe();
  for (const f of PROJET) appendFileSync(join(dir, f), "\nPropre au projet.\n");
  const avant = PROJET.map((f) => readFileSync(join(dir, f), "utf8"));
  const proposes = [];
  const vus = await sorties(() =>
    init({ lang: "fr", targetDir: dir, name: "demo", git: false, confirmDrift: (rel) => !!proposes.push(rel) }),
  );
  assert.deepEqual(proposes, []);
  assert.deepEqual(
    PROJET.map((f) => readFileSync(join(dir, f), "utf8")),
    avant,
  );
  assert.ok(!vus.some((l) => PROJET.some((f) => l.includes(`- ${f}`))), "ni proposés ni signalés comme à décider");
});

test("QUA-285 : init garde les clés du projet de .drwil/ia-first.json, remet à jour celles du kit et ne touche pas .drwil/state.json", async () => {
  const dir = await projetEquipe();
  const chemin = join(dir, ".drwil/ia-first.json");
  const config = JSON.parse(readFileSync(chemin, "utf8"));
  const propres = {
    risk: "HIGH",
    extraCodeGlobs: ["*.sql"],
    checks: [{ id: "mien", name: "le mien", run: "node -v" }],
    cleInconnue: { a: 1 },
  };
  writeFileSync(chemin, JSON.stringify({ ...config, ...propres, tools: ["codex"], projectName: "autre" }));
  const etat = JSON.stringify({ activity: "BUILD" });
  writeFileSync(join(dir, ".drwil/state.json"), etat);
  await silence(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, tools: "claude" }));
  const apres = JSON.parse(readFileSync(chemin, "utf8"));
  assert.equal(apres.risk, "HIGH");
  assert.deepEqual(apres.extraCodeGlobs, ["*.sql"]);
  assert.deepEqual(apres.cleInconnue, { a: 1 });
  assert.ok(apres.checks.some((c) => c.id === "mien"));
  assert.deepEqual(apres.tools, ["claude"]);
  assert.equal(apres.projectName, "demo");
  assert.equal(readFileSync(join(dir, ".drwil/state.json"), "utf8"), etat);
});

test("QUA-285 : une clé que le projet n'a pas encore reçoit une valeur sûre, jamais bloquante", async () => {
  const dir = await projetEquipe();
  const chemin = join(dir, ".drwil/ia-first.json");
  const config = JSON.parse(readFileSync(chemin, "utf8"));
  delete config.scopeGate;
  delete config.newRequirements;
  writeFileSync(chemin, JSON.stringify(config));
  await silence(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false }));
  const apres = JSON.parse(readFileSync(chemin, "utf8"));
  assert.equal(apres.scopeGate, "warning");
  assert.equal(apres.newRequirements, "warning");
});

test("QUA-286 : resolve-drift n'existe plus, ni dans l'aide ni en commande", async () => {
  const dir = await projetEquipe();
  const aide = cli(dir, "--help");
  assert.doesNotMatch(aide.stdout, /resolve-drift/);
  const r = cli(dir, "resolve-drift");
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /unknown command/);
});

test("QUA-286 : un fichier du kit modifié à la main est montré en diff et remplacé sur le oui, sans .bak ; sans oui il reste intact et est signalé", async () => {
  const dir = await projetEquipe();
  const cible = ".githooks/check-docs.mjs";
  const original = readFileSync(join(dir, cible), "utf8");
  const modifie = `// personnalisé par le projet\n${original}`;
  writeFileSync(join(dir, cible), modifie);
  const relance = (confirmDrift) => sorties(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, confirmDrift }));

  const sansTerminal = await relance(undefined);
  assert.equal(readFileSync(join(dir, cible), "utf8"), modifie);
  assert.ok(sansTerminal.some((l) => l.includes(`- ${cible}`)) && sansTerminal.some((l) => l.includes("npx drwil init")));
  await relance(() => false);
  assert.equal(readFileSync(join(dir, cible), "utf8"), modifie, "refusé : intact");

  const vus = [];
  let diff = "";
  await relance((rel, d) => {
    vus.push(rel);
    diff = d;
    return true;
  });
  assert.deepEqual(vus, [cible]);
  assert.match(diff, /^- \/\/ personnalisé par le projet$/m);
  assert.equal(readFileSync(join(dir, cible), "utf8"), original);
  assert.ok(!existsSync(join(dir, `${cible}.bak`)), "aucun .bak");

  writeFileSync(join(dir, cible), modifie);
  let appele = false;
  await sorties(() =>
    init({
      lang: "fr",
      targetDir: dir,
      name: "demo",
      git: false,
      force: true,
      confirmDrift: () => {
        appele = true;
        return true;
      },
    }),
  );
  assert.ok(!appele, "--force ne demande rien");
  assert.equal(readFileSync(join(dir, cible), "utf8"), original);
});

test("QUA-286 : la confirmation au terminal montre le diff (coupé au-delà de 60 lignes) et n'accepte que oui", async () => {
  const questions = [];
  const diff = Array.from({ length: 65 }, (_, i) => `- ligne ${i}`).join("\n");
  assert.equal(
    await confirmDriftWith(async (q) => {
      questions.push(q);
      return "oui";
    })("a.mjs", diff),
    true,
  );
  assert.equal(await confirmDriftWith(async () => "")("a.mjs", "- x"), false);
  assert.match(questions[0], /a\.mjs.*\n- ligne 0\n[\s\S]*- ligne 59\n… \(5\)\n/);
});

const traces = async (dir) => (await doctor({ targetDir: dir })).points.find((p) => p.id === "upgrade");

test("QUA-287 : doctor signale un fichier du kit disparu, un .bak laissé, une stack vide et un CI sans zone du projet", async () => {
  const dir = tmp();
  await silence(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci: "github" }));
  assert.equal((await traces(dir)).state, "ok");
  const manifeste = Object.keys(JSON.parse(readFileSync(join(dir, ".drwil/installed-files.json"), "utf8")));
  const kit = manifeste.find((f) => f.startsWith(".githooks/") && f.endsWith(".mjs"));
  rmSync(join(dir, kit));
  writeFileSync(join(dir, "docs/contracts-catalog.md.bak"), "ancien");
  const config = JSON.parse(readFileSync(join(dir, ".drwil/ia-first.json"), "utf8"));
  const ci = config.ciFiles[0];
  writeFileSync(join(dir, ci), readFileSync(join(dir, ci), "utf8").replaceAll("drwil-project-", "x-"));
  writeFileSync(join(dir, ".drwil/ia-first.json"), JSON.stringify({ ...config, stack: [], layers: ["app"] }));
  const point = await traces(dir);
  assert.equal(point.state, "warning");
  for (const attendu of [kit, "docs/contracts-catalog.md.bak", "stack vide", ci]) assert.ok(point.detail.includes(attendu), attendu);
});

test("QUA-287 : doctor nomme au plus cinq fichiers du kit disparus et reste sain (avertissement seul)", async () => {
  const dir = await projetEquipe();
  const manifeste = Object.keys(JSON.parse(readFileSync(join(dir, ".drwil/installed-files.json"), "utf8")));
  for (const f of manifeste.filter((f) => f.startsWith("docs/recipes/")).slice(0, 7)) rmSync(join(dir, f));
  const point = await traces(dir);
  assert.match(point.detail, /7 fichier\(s\) du kit .*…/);
});

test("QUA-287 : scénario de montée dans un dépôt git : les données du projet survivent, le point de doctor reste sain", async () => {
  const dir = tmp();
  git(dir, "init", "-q", "-b", "master");
  git(dir, "config", "core.autocrlf", "false");
  git(dir, "config", "user.email", "t@t");
  git(dir, "config", "user.name", "t");
  await silence(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false }));
  enregistrer(dir, "0.10.0");
  const config = JSON.parse(readFileSync(join(dir, ".drwil/ia-first.json"), "utf8"));
  writeFileSync(join(dir, ".drwil/ia-first.json"), JSON.stringify({ ...config, risk: "HIGH", scopeGate: undefined }));
  appendFileSync(join(dir, "AGENTS.md"), "\nPropre au projet.\n");
  assert.equal(git(dir, "add", "-A").status, 0);
  assert.equal(git(dir, "commit", "-q", "-m", "kit 0.10.0").status, 0);
  const r = cli(dir, "init", "--tools", "claude");
  assert.equal(r.status, 0, r.stderr);
  const apres = JSON.parse(readFileSync(join(dir, ".drwil/ia-first.json"), "utf8"));
  assert.equal(apres.risk, "HIGH");
  assert.equal(apres.scopeGate, "warning");
  assert.match(readFileSync(join(dir, "AGENTS.md"), "utf8"), /Propre au projet\./);
  assert.equal((await traces(dir)).state, "ok");
});

// Dépôt d'un projet existant (commits sur main, sans kit) : init y coupe sa branche et commite le kit (QUA-206, D-a).
function depotExistant() {
  const dir = tmp();
  git(dir, "init", "-q", "-b", "main");
  git(dir, "config", "core.autocrlf", "false");
  git(dir, "config", "user.email", "t@t");
  git(dir, "config", "user.name", "t");
  writeFileSync(join(dir, "README.md"), "# projet existant\n");
  // Fichiers du projet que init complète sans les écraser : hors manifeste, notés à part pour la barrière (QUA-238).
  writeFileSync(join(dir, ".gitignore"), "/node_modules\n");
  writeFileSync(join(dir, "AGENTS.md"), "# Mon projet\nRègles maison.\n");
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "app", dependencies: { react: "18" } }, null, 2));
  git(dir, "add", "-A");
  assert.equal(git(dir, "commit", "-q", "-m", "projet").status, 0);
  return dir;
}

const sortieDe = async (fn) => {
  const [log, warn] = [console.log, console.warn];
  const lignes = [];
  console.log = console.warn = (...a) => lignes.push(a.join(" "));
  try {
    await fn();
    return lignes.join("\n");
  } finally {
    console.log = log;
    console.warn = warn;
  }
};

test("QUA-206 : init sur un dépôt existant sans kit coupe workstream/kit-installation depuis la principale et y commite le kit ; la barrière l'accepte en SCOPING", async () => {
  const dir = depotExistant();
  const principale = git(dir, "rev-parse", "main").stdout;
  const sortie = await sortieDe(() => init({ lang: "fr", targetDir: dir, name: "demo" }));
  assert.equal(git(dir, "symbolic-ref", "--short", "HEAD").stdout.trim(), "workstream/kit-installation", sortie);
  assert.equal(git(dir, "status", "--porcelain").stdout.trim(), "", `arbre propre : la barrière a accepté le commit\n${sortie}`);
  assert.equal(git(dir, "rev-parse", "HEAD^").stdout, principale, "coupée depuis la branche principale");
  assert.equal(git(dir, "rev-parse", "main").stdout, principale, "la principale reste intacte");
  assert.match(git(dir, "log", "-1", "--format=%B").stdout, /^Drwil-Kit-Update: \d+\.\d+\.\d+$/m);
  assert.ok(git(dir, "ls-files", ".githooks/state.mjs").stdout.includes("state.mjs"), "kit suivi");
  assert.match(sortie, /Fait : kit .* installé et commité sur la branche « workstream\/kit-installation »/);
  assert.match(sortie, /pull request.*\n.*gh pr create --base main/, "dit de fusionner par une PR");
  const barriere = await import(`${pathToFileURL(join(dir, ".githooks/scope-gate.mjs")).href}?${Date.now()}`);
  const cfg = JSON.parse(readFileSync(join(dir, ".drwil/ia-first.json"), "utf8"));
  const rejeu = barriere.checkScope(dir, { cfg, env: { DRWIL_BASE: "main" } });
  assert.deepEqual([rejeu.status, rejeu.problems], ["ok", []]);
});

test("QUA-206 : installation sur un dépôt existant refusée avant d'écrire : arbre sale, branche d'installation déjà là", async () => {
  const dir = depotExistant();
  const etat = () =>
    [git(dir, "rev-parse", "HEAD").stdout, git(dir, "status", "--porcelain").stdout, existsSync(join(dir, ".drwil"))].join("|");
  const refus = async () => {
    try {
      await silence(() => init({ lang: "fr", targetDir: dir, name: "demo" }));
    } catch (e) {
      return e.message;
    }
    return assert.fail("refus attendu");
  };
  writeFileSync(join(dir, "notes.txt"), "à moi\n");
  const sale = etat();
  assert.match(await refus(), /Installation refusée.*arbre de travail n'est pas propre.*git stash/);
  assert.equal(etat(), sale, "rien n'a été écrit");
  rmSync(join(dir, "notes.txt"));
  git(dir, "branch", "workstream/kit-installation");
  const avant = etat();
  assert.match(await refus(), /« workstream\/kit-installation » existe déjà.*git branch -D/);
  assert.equal(etat(), avant, "rien n'a été écrit");
  git(dir, "branch", "-q", "-D", "workstream/kit-installation");
  // Une branche « workstream » empêche git de créer « workstream/kit-installation » : refus dit, rien d'écrit.
  git(dir, "branch", "workstream");
  assert.match(await refus(), /« workstream\/kit-installation » n'a pas pu être créée/);
  assert.equal(etat(), avant, "rien n'a été écrit");
  assert.equal(git(dir, "symbolic-ref", "--short", "HEAD").stdout.trim(), "main");
  // La cause levée, l'installation passe ; en anglais, son sujet aussi.
  git(dir, "branch", "-q", "-D", "workstream");
  await silence(() => init({ lang: "en", targetDir: dir, name: "demo" }));
  assert.match(git(dir, "log", "-1", "--format=%s").stdout, /^Install the drwil kit \d+\.\d+\.\d+/);
  assert.equal(git(dir, "status", "--porcelain").stdout.trim(), "");
});

// `init` relancé alors que l'installation n'est pas fusionnée (D3) : il continue sur la branche en cours.
const courante = (dir) => git(dir, "symbolic-ref", "--quiet", "--short", "HEAD").stdout.trim();
const branches = (dir) => git(dir, "branch", "--format=%(refname:short)").stdout.trim().split("\n").sort();
const reglages = (dir) => {
  const { lang, tools, ci } = JSON.parse(readFileSync(join(dir, ".drwil/ia-first.json"), "utf8"));
  return { lang, tools, ci };
};
const rejouer = async (dir, base = "main") => {
  const barriere = await import(`${pathToFileURL(join(dir, ".githooks/scope-gate.mjs")).href}?${Date.now()}`);
  const cfg = JSON.parse(readFileSync(join(dir, ".drwil/ia-first.json"), "utf8"));
  const { status, problems } = barriere.checkScope(dir, { cfg, env: { DRWIL_BASE: base } });
  return [status, problems];
};
async function installationNonFusionnee() {
  const dir = depotExistant();
  await silence(() => init({ lang: "fr", targetDir: dir, name: "demo", tools: "codex" }));
  assert.equal(courante(dir), "workstream/kit-installation");
  return dir;
}

test("QUA-206 : init relancé sur une installation non fusionnée continue sur la branche en cours : réglages gardés, options ajoutées, commit à la suite admis par la barrière", async () => {
  const dir = await installationNonFusionnee();
  const installation = git(dir, "rev-parse", "HEAD").stdout;
  const ci = cli(dir, "init", "--ci", "github");
  assert.equal(ci.status, 0, ci.stderr);
  assert.equal(courante(dir), "workstream/kit-installation", ci.stdout);
  assert.deepEqual(branches(dir), ["main", "workstream/kit-installation"], "aucune seconde branche");
  assert.deepEqual(reglages(dir), { lang: "fr", tools: ["codex"], ci: "github" });
  assert.equal(git(dir, "rev-parse", "HEAD^").stdout, installation, "commité à la suite de l'installation");
  assert.equal(git(dir, "status", "--porcelain").stdout.trim(), "", ci.stdout + ci.stderr);
  assert.match(
    git(dir, "log", "-1", "--format=%B").stdout,
    /^Installation du kit drwil complétée[\s\S]*^Drwil-Kit-Update: \d+\.\d+\.\d+$/m,
  );
  assert.match(ci.stdout, /Fait : .*« workstream\/kit-installation », à la suite de l'installation pas encore fusionnée dans « main »/);
  assert.match(ci.stdout, /gh pr create --base main/);
  assert.deepEqual(await rejouer(dir), ["ok", []]);
  // D'autres outils : ceux demandés remplacent les anciens, dont les fichiers intacts s'en vont.
  const outils = cli(dir, "init", "--tools", "claude", "--lang", "en");
  assert.deepEqual(reglages(dir), { lang: "en", tools: ["claude"], ci: "github" }, outils.stderr);
  assert.ok(existsSync(join(dir, ".claude/settings.json")));
  assert.equal(existsSync(join(dir, ".codex/hooks.json")), false);
  assert.equal(git(dir, "status", "--porcelain").stdout.trim(), "", outils.stdout + outils.stderr);
  assert.match(git(dir, "log", "-1", "--format=%s").stdout, /^drwil kit installation completed/);
  assert.match(outils.stdout, /^Done: .* on top of the installation not yet merged into "main"/m);
  assert.deepEqual(await rejouer(dir), ["ok", []]);
  assert.equal(git(dir, "rev-list", "--count", "main..HEAD").stdout.trim(), "3");
  // Une fois fusionnée, la mise à jour ordinaire reprend : sa branche, coupée de la principale.
  git(dir, "checkout", "-q", "main");
  git(dir, "merge", "-q", "--ff-only", "workstream/kit-installation");
  await silence(() => init({ targetDir: dir, tools: "codex" }));
  assert.equal(courante(dir), "workstream/kit-update");
});

test("QUA-206 : init relancé sans rien à changer garde la branche de l'installation, sans nouveau commit", async () => {
  const dir = await installationNonFusionnee();
  const avant = git(dir, "rev-parse", "HEAD").stdout;
  const sortie = await sortieDe(() => init({ targetDir: dir }));
  assert.equal(git(dir, "rev-parse", "HEAD").stdout, avant);
  assert.equal(courante(dir), "workstream/kit-installation");
  assert.deepEqual(branches(dir), ["main", "workstream/kit-installation"]);
  assert.deepEqual(reglages(dir), { lang: "fr", tools: ["codex"], ci: "none" });
  assert.match(sortie, /rien à commiter.*« workstream\/kit-installation »/i);
  assert.doesNotMatch(sortie, /retour sur la branche/);
});

test("QUA-206 : init relancé depuis une branche tirée de l'installation continue sur elle ; depuis la principale, il dit toujours de fusionner", async () => {
  const dir = await installationNonFusionnee();
  const installation = git(dir, "rev-parse", "HEAD").stdout;
  git(dir, "checkout", "-q", "-b", "workstream/ma-fiche");
  const r = cli(dir, "init", "--ci", "github");
  assert.equal(courante(dir), "workstream/ma-fiche", r.stdout + r.stderr);
  assert.equal(git(dir, "rev-parse", "HEAD^").stdout, installation);
  assert.equal(git(dir, "rev-parse", "workstream/kit-installation").stdout, installation, "la branche d'installation reste où elle est");
  assert.equal(git(dir, "status", "--porcelain").stdout.trim(), "");
  assert.deepEqual(reglages(dir), { lang: "fr", tools: ["codex"], ci: "github" });
  assert.deepEqual(await rejouer(dir), ["ok", []]);
  git(dir, "checkout", "-q", "main");
  const refus = cli(dir, "init", "--lang", "fr", "--tools", "codex");
  assert.equal(refus.status, 1, refus.stdout);
  assert.match(refus.stderr, /« workstream\/kit-installation » existe déjà.*La fusionner ou la supprimer/);
  assert.equal(existsSync(join(dir, ".drwil/ia-first.json")), false, "rien n'a été écrit");
});

test("QUA-206 : init relancé sur une installation non fusionnée refuse avant d'écrire : arbre sale, HEAD détachée, sans identité git, principale en retard", async () => {
  const dir = await installationNonFusionnee();
  const etat = () => [git(dir, "rev-parse", "HEAD").stdout, git(dir, "status", "--porcelain").stdout, branches(dir)].join("|");
  const refus = (motif, extra = {}) => {
    const avant = etat();
    const r = spawnSync(process.execPath, [BIN, "init", "--ci", "github"], { cwd: dir, encoding: "utf8", env: { ...env, ...extra } });
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stderr, motif);
    assert.equal(etat(), avant, "rien n'a été écrit");
  };
  writeFileSync(join(dir, "notes.txt"), "à moi\n");
  refus(/refusée, rien n'a été modifié : l'arbre de travail n'est pas propre.*git stash/);
  rmSync(join(dir, "notes.txt"));
  git(dir, "checkout", "-q", "--detach");
  refus(/refusée, rien n'a été modifié : HEAD est détachée.*git checkout <branche>.*workstream\/kit-installation/);
  git(dir, "checkout", "-q", "workstream/kit-installation");
  git(dir, "config", "--unset", "user.email");
  git(dir, "config", "user.useConfigOnly", "true");
  refus(/refusée, rien n'a été modifié : aucune identité git.*git config user\.name/, {
    GIT_CONFIG_GLOBAL: join(dir, "absent"),
    GIT_CONFIG_NOSYSTEM: "1",
  });
  git(dir, "config", "user.email", "t@t");
  // L'installation a été fusionnée sur le distant : la commande donnée met la principale à jour sans quitter la branche.
  const distant = tmp();
  git(distant, "init", "-q", "--bare", "-b", "main");
  git(dir, "remote", "add", "origin", distant);
  assert.equal(git(distant, "fetch", "-q", dir, "workstream/kit-installation:main").status, 0);
  refus(/« main » est en retard sur le distant.*`git fetch origin main:main`/);
  assert.equal(git(dir, "fetch", "-q", "origin", "main:main").status, 0);
  const r = cli(dir, "init", "--ci", "github");
  assert.equal(courante(dir), "workstream/kit-update", `fusionnée : la mise à jour ordinaire reprend\n${r.stderr}`);
  assert.deepEqual(reglages(dir), { lang: "fr", tools: ["codex"], ci: "github" });
});

// `npm install -D drwil` avant `init` (D1) : `package.json` et le verrou partent avec l'installation, ou avec sa suite.
const paquets = (dir, v, plus = {}) => {
  const devDependencies = { drwil: `https://github.com/wdubilly/drwil/releases/download/v${v}/drwil-${v}.tgz` };
  const pkg = JSON.parse(git(dir, "show", "HEAD:package.json").stdout || "{}");
  const drwil = { version: v, resolved: devDependencies.drwil, dev: true };
  const { name, dependencies } = pkg;
  const packages = { "": { ...(name ? { name, dependencies } : {}), devDependencies }, "node_modules/drwil": drwil };
  const verrou = { name: name ?? "dossier", lockfileVersion: 3, requires: true, packages };
  writeFileSync(join(dir, "package.json"), `${JSON.stringify({ ...pkg, devDependencies, ...plus }, null, 2)}\n`);
  writeFileSync(join(dir, "package-lock.json"), `${JSON.stringify(verrou, null, 2)}\n`);
};

test("QUA-206 : npm install -D drwil puis init sur un dépôt existant : package.json et le verrou commités avec l'installation, puis avec sa suite", async () => {
  for (const nouveau of [false, true]) {
    const dir = depotExistant();
    // Projet npm sans dépendance, ou dossier où `npm install` vient de créer les deux fichiers.
    if (nouveau) git(dir, "rm", "-q", "package.json");
    else writeFileSync(join(dir, "package.json"), '{ "name": "app" }\n');
    assert.equal(git(dir, "commit", "-q", "-am", "paquets").status, 0);
    paquets(dir, "1.0.0");
    const voulu = readFileSync(join(dir, "package.json"), "utf8");
    const r = cli(dir, "init", "--lang", "en", "--tools", "codex");
    assert.equal(git(dir, "status", "--porcelain").stdout.trim(), "", r.stdout + r.stderr);
    assert.equal(git(dir, "show", "HEAD:package.json").stdout, voulu);
    assert.match(r.stdout, /`package\.json`, `package-lock\.json` committed with the kit: only drwil changes in them/);
    assert.deepEqual(await rejouer(dir), ["ok", []]);
    // Relancé avant la fusion, une autre version installée : à la suite, avec le changement demandé.
    paquets(dir, "2.0.0");
    const suite = cli(dir, "init", "--ci", "github");
    assert.equal(git(dir, "status", "--porcelain").stdout.trim(), "", suite.stdout + suite.stderr);
    assert.equal(courante(dir), "workstream/kit-installation");
    assert.match(git(dir, "show", "HEAD:package.json").stdout, /v2\.0\.0/);
    assert.doesNotMatch(suite.stdout, /two passes/, "la principale n'a pas de hooks : la CI n'en rejoue aucun");
    assert.deepEqual(await rejouer(dir), ["ok", []]);
    // Rien à changer dans le kit : les fichiers restent dans l'arbre, sur la branche de l'installation.
    paquets(dir, "3.0.0");
    const rien = cli(dir, "init");
    assert.match(rien.stdout, /Kit already up to date[\s\S]*left modified in the working tree: the kit does not change/);
    assert.match(readFileSync(join(dir, "package.json"), "utf8"), /v3\.0\.0/);
    assert.match(readFileSync(join(dir, "package-lock.json"), "utf8"), /v3\.0\.0/);
  }
});

// Dépôt neuf que `init` crée : la branche d'installation, aucune branche principale (D5).
const identite = { GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" };
const lancerSeul = (dir, ...args) =>
  spawnSync(process.execPath, [BIN, "init", ...args], { cwd: dir, encoding: "utf8", env: { ...env, ...identite } });
function depotNeuf(langue = "fr") {
  const dir = tmp();
  const r = lancerSeul(dir, "--lang", langue, "--tools", "codex", "--name", "demo");
  assert.deepEqual(branches(dir), ["workstream/kit-installation"], r.stdout + r.stderr);
  assert.equal(git(dir, "rev-list", "--count", "HEAD").stdout.trim(), "1");
  // Le git de Windows met core.autocrlf=true : un checkout réécrirait les fichiers du kit, que `init` dirait alors modifiés.
  git(dir, "config", "core.autocrlf", "false");
  return dir;
}
const nombre = (dir) => git(dir, "rev-list", "--count", "HEAD").stdout.trim();

test("QUA-237 : init relancé dans un dépôt neuf sans branche principale commite à la suite de l'installation, package.json compris ; rien à changer : ni commit ni changement de branche", async () => {
  const dir = depotNeuf();
  const installation = git(dir, "rev-parse", "HEAD").stdout.trim();
  const ci = lancerSeul(dir, "--ci", "github");
  assert.equal(ci.status, 0, ci.stderr);
  assert.equal(git(dir, "status", "--porcelain").stdout.trim(), "", ci.stdout + ci.stderr);
  assert.deepEqual(branches(dir), ["workstream/kit-installation"], "aucune seconde branche");
  assert.equal(git(dir, "rev-parse", "HEAD^").stdout.trim(), installation, "commité à la suite de l'installation");
  assert.deepEqual(reglages(dir), { lang: "fr", tools: ["codex"], ci: "github" });
  assert.match(git(dir, "log", "-1", "--format=%B").stdout, /^Installation du kit drwil complétée[\s\S]*^Drwil-Kit-Update: \d/m);
  assert.match(ci.stdout, /Fait : .*« workstream\/kit-installation », à la suite de l'installation.*aucune branche principale/);
  assert.match(ci.stdout, /`git branch main`/);
  assert.doesNotMatch(ci.stdout + ci.stderr, /null|undefined|branche principale introuvable|deux passes/);
  // Aucune principale à rejouer : la barrière juge ce commit comme s'il partait de l'installation.
  assert.deepEqual(await rejouer(dir, installation), ["ok", []]);
  const avant = git(dir, "rev-parse", "HEAD").stdout;
  const rien = lancerSeul(dir);
  assert.match(rien.stdout, /Kit déjà à jour : rien à commiter, la branche « workstream\/kit-installation »/);
  assert.equal(git(dir, "rev-parse", "HEAD").stdout, avant);
  assert.deepEqual(branches(dir), ["workstream/kit-installation"]);
  // `npm install -D drwil` crée les deux fichiers : mêmes règles que pour une installation ordinaire non fusionnée.
  paquets(dir, "1.0.0");
  const npm = lancerSeul(dir, "--tools", "claude");
  assert.equal(git(dir, "status", "--porcelain").stdout.trim(), "", npm.stdout + npm.stderr);
  assert.match(git(dir, "show", "HEAD:package.json").stdout, /v1\.0\.0/);
  assert.match(git(dir, "show", "HEAD:package-lock.json").stdout, /v1\.0\.0/);
  assert.deepEqual(await rejouer(dir, installation), ["ok", []]);
  // La marche donnée : la principale créée depuis cette branche, la mise à jour ordinaire reprend.
  assert.equal(git(dir, "branch", "main").status, 0);
  lancerSeul(dir, "--tools", "codex");
  assert.equal(courante(dir), "workstream/kit-update");
});

test("QUA-237 : dépôt neuf sans branche principale : arbre sale, autre changement de package.json ou identité absente : init ne refuse pas, ne commite rien et dit pourquoi", async () => {
  const dir = depotNeuf("en");
  const laisse = (extra = identite) => {
    const r = spawnSync(process.execPath, [BIN, "init", "--ci", "github"], { cwd: dir, encoding: "utf8", env: { ...env, ...extra } });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stderr, /Change not committed on top of the installation: it takes a clean tree/);
    assert.match(r.stderr, /main branch not found.*stays in the working tree, with no commit/);
    assert.deepEqual([nombre(dir), reglages(dir).ci], ["1", "github"], "réglage écrit, aucun commit");
    git(dir, "checkout", "-q", "--", ".");
    git(dir, "clean", "-q", "-fd", ".github");
  };
  writeFileSync(join(dir, "notes.txt"), "à moi\n");
  laisse();
  assert.equal(read(dir, "notes.txt"), "à moi\n", "le fichier du projet reste intact");
  rmSync(join(dir, "notes.txt"));
  writeFileSync(join(dir, "package.json"), '{ "scripts": { "test": "x" } }\n');
  laisse();
  assert.equal(read(dir, "package.json"), '{ "scripts": { "test": "x" } }\n');
  rmSync(join(dir, "package.json"));
  git(dir, "config", "user.useConfigOnly", "true");
  laisse({ GIT_CONFIG_GLOBAL: join(dir, "absent"), GIT_CONFIG_NOSYSTEM: "1" });
  assert.equal(git(dir, "status", "--porcelain").stdout, "");
  const r = lancerSeul(dir, "--ci", "github");
  assert.match(r.stdout, /^Done: .*on top of the installation \(no main branch found\)/m, r.stderr);
  assert.equal(nombre(dir), "2");
});

test("QUA-237 : sans branche principale trouvée, init ne commite pas si l'installation n'est pas en cours : autre branche, HEAD détachée, kit déjà dans une branche d'un autre nom, locale ou distante", async () => {
  const laisse = (dir, motif = /branche principale introuvable/) => {
    const avant = nombre(dir);
    const branche = courante(dir);
    const r = lancerSeul(dir, "--ci", "github");
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stderr, motif);
    assert.deepEqual([nombre(dir), courante(dir)], [avant, branche]);
    assert.match(git(dir, "status", "--porcelain").stdout, /ia-first\.json/, "le changement reste dans l'arbre");
    git(dir, "reset", "-q", "--hard");
    git(dir, "clean", "-q", "-fd");
  };
  // Projet équipé dont la principale s'appelle « trunk », la branche d'installation fusionnée puis gardée.
  const dir = depotNeuf();
  git(dir, "branch", "trunk");
  laisse(dir);
  git(dir, "checkout", "-q", "trunk");
  laisse(dir);
  git(dir, "checkout", "-q", "workstream/kit-installation");
  assert.equal(git(dir, "branch", "-q", "-D", "trunk").status, 0);
  // Une branche de chantier, qui peut partir d'une principale que ce clone ne voit pas ; une HEAD détachée.
  git(dir, "checkout", "-q", "-b", "workstream/ma-fiche");
  laisse(dir);
  git(dir, "checkout", "-q", "--detach");
  laisse(dir);
  git(dir, "checkout", "-q", "workstream/kit-installation");
  // « trunk » fusionnée sur le distant seulement, pas encore lue ici : `init` lit le distant avant de décider.
  const distant = tmp();
  git(distant, "init", "-q", "--bare", "-b", "trunk");
  git(dir, "remote", "add", "origin", distant);
  assert.equal(git(distant, "fetch", "-q", dir, "workstream/kit-installation:trunk").status, 0);
  git(dir, "config", "remote.origin.followRemoteHEAD", "never");
  laisse(dir);
  assert.equal(git(dir, "rev-parse", "--verify", "--quiet", "refs/remotes/origin/trunk").status, 0);
  // Une principale d'un autre nom sans le kit : l'installation n'y est pas fusionnée, la suite se commite ; les autres branches de travail ne comptent pas.
  git(dir, "remote", "remove", "origin");
  git(dir, "checkout", "-q", "--orphan", "trunk");
  git(dir, "rm", "-rfq", ".");
  assert.equal(git(dir, "commit", "-q", "--no-gpg-sign", "--allow-empty", "-m", "projet").status, 0);
  git(dir, "checkout", "-q", "workstream/kit-installation");
  lancerSeul(dir, "--ci", "github");
  assert.deepEqual([nombre(dir), courante(dir)], ["2", "workstream/kit-installation"]);
});

test("QUA-206 : suite d'une installation non fusionnée faite par une version sans la règle : package.json laissé modifié sur la branche en cours", async () => {
  const dir = await installationNonFusionnee();
  git(dir, "config", "--unset", "core.hooksPath");
  barriereAncienne(dir);
  paquets(dir, "2.0.0");
  rmSync(join(dir, "package-lock.json"));
  const voulu = read(dir, "package.json");
  const r = cli(dir, "init");
  assert.deepEqual(modifies(dir), [" M package.json"], r.stdout + r.stderr);
  assert.equal(read(dir, "package.json"), voulu);
  assert.equal(courante(dir), "workstream/kit-installation");
  assert.match(r.stdout, /laissé\(s\) modifié\(s\).*barrière de périmètre déjà en place/);
});

test("QUA-206 : installation refusée avant d'écrire quand package.json change au-delà de drwil, ou avec un verrou pnpm ou yarn", async () => {
  const dir = depotExistant();
  const refus = (motif) => {
    const avant = git(dir, "status", "--porcelain").stdout;
    const r = cli(dir, "init", "--lang", "fr", "--tools", "codex");
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stderr, motif);
    assert.equal(git(dir, "status", "--porcelain").stdout, avant, "rien n'a été écrit");
    assert.deepEqual(branches(dir), ["main"]);
  };
  paquets(dir, "1.0.0", { scripts: { postinstall: "x" } });
  refus(/Installation refusée, rien n'a été modifié : .*que si seul drwil y change \(package\.json : scripts\)/);
  paquets(dir, "1.0.0");
  rmSync(join(dir, "package-lock.json"));
  writeFileSync(join(dir, "pnpm-lock.yaml"), "x\n");
  refus(
    /pnpm-lock\.yaml modifié.*Commiter d'abord sur « main » \(`git add package\.json pnpm-lock\.yaml && git commit -m "Ajout de drwil"`\)/,
  );
  git(dir, "add", "-A");
  assert.equal(git(dir, "commit", "-q", "-m", "Ajout de drwil").status, 0);
  const r = cli(dir, "init", "--lang", "fr", "--tools", "codex");
  assert.equal(git(dir, "status", "--porcelain").stdout.trim(), "", r.stdout + r.stderr);
});

// Carte écrite par le projet, ou par la 0.11.3 : elle ne cite ni `.github/workflows/` ni `.githooks/`, et init ne la réécrit pas.
test("QUA-040 : un projet dont la carte ne cite aucun dossier du kit installe le kit puis ajoute une CI GitHub sans refus, carte intacte", async () => {
  const dir = depotExistant();
  const carte = "# Notre carte\n\nRien sur le kit.\n";
  mkdirSync(join(dir, "docs"));
  writeFileSync(join(dir, "docs/architecture.md"), carte);
  git(dir, "add", "-A");
  assert.equal(git(dir, "commit", "-q", "-m", "carte").status, 0);
  const propre = (r) => {
    assert.equal(git(dir, "status", "--porcelain").stdout.trim(), "", r.stdout + r.stderr);
    assert.equal(readFileSync(join(dir, "docs/architecture.md"), "utf8"), carte);
  };
  propre(cli(dir, "init", "--lang", "fr", "--tools", "claude"));
  git(dir, "checkout", "-q", "main");
  git(dir, "merge", "-q", "--ff-only", "workstream/kit-installation");
  propre(cli(dir, "init", "--ci", "github"));
  assert.equal(courante(dir), "workstream/kit-update");
  assert.ok(git(dir, "ls-files", ".github/workflows/ia-first.yml").stdout.trim(), "CI commitée");
});

// `package.json` et `package-lock.json`, que `npm install -D drwil` modifie, dans le commit de la mise à jour (D1).
const read = (dir, f) => readFileSync(join(dir, f), "utf8");
const config = (dir) => JSON.parse(read(dir, ".drwil/ia-first.json"));
const TGZ = (v) => `https://github.com/wdubilly/drwil/releases/download/v${v}/drwil-${v}.tgz`;
const DEUX = ["package.json", "package-lock.json"];
/** Les deux fichiers d'un projet npm qui dépend de `is-odd` et de drwil (version `v`, null : pas encore). */
function npm(v, { pkg = {}, lock = {} } = {}) {
  const sections = { dependencies: { "is-odd": "^3.0.1" }, ...(v ? { devDependencies: { drwil: TGZ(v) } } : {}) };
  const packages = { "": { name: "app", ...sections }, "node_modules/is-odd": { version: "3.0.1" }, ...lock };
  if (v) {
    packages["node_modules/commander"] = { version: "12.1.0", dev: true };
    packages["node_modules/drwil"] = { version: v, resolved: TGZ(v), dev: true, dependencies: { commander: "^12.1.0" } };
  }
  const texte = (o) => `${JSON.stringify(o, null, 2)}\n`;
  return {
    "package.json": texte({ name: "app", scripts: { test: "node --test" }, ...sections, ...pkg }),
    "package-lock.json": texte({ name: "app", lockfileVersion: 3, requires: true, packages }),
  };
}
const deposer = (dir, fichiers) => {
  for (const [f, texte] of Object.entries(fichiers)) writeFileSync(join(dir, f), texte);
};
const lus = (dir, rev) => Object.fromEntries(DEUX.map((f) => [f, rev ? git(dir, "show", `${rev}:${f}`).stdout : read(dir, f)]));
const commiter = (dir, message) => {
  git(dir, "add", "-A");
  assert.equal(git(dir, "commit", "-q", "-m", message).status, 0, message);
};
/** Projet équipé d'une version antérieure (un hook et une recette d'une autre empreinte), commité sur `master`, hooks pas encore actifs. */
async function projetAncien(lang = "fr") {
  const dir = tmp();
  git(dir, "init", "-q", "-b", "master");
  for (const [cle, valeur] of [
    ["core.autocrlf", "false"],
    ["user.email", "t@t"],
    ["user.name", "t"],
  ])
    git(dir, "config", cle, valeur);
  await silence(() => init({ lang, targetDir: dir, name: "demo", git: false }));
  enregistrer(dir, "0.0.1");
  vieillir(dir, {
    ".githooks/pre-push": `${read(dir, ".githooks/pre-push")}\n# ancienne version\n`,
    "docs/recipes/adopt-the-kit.md": `${read(dir, "docs/recipes/adopt-the-kit.md")}\nancienne version\n`,
  });
  return dir;
}
const refuse = async (dir) => {
  try {
    await silence(() => init({ targetDir: dir }));
  } catch (e) {
    return e;
  }
  return assert.fail("refus attendu");
};
const etatDuDepot = (dir) =>
  [git(dir, "rev-parse", "HEAD").stdout, git(dir, "status", "--porcelain").stdout, read(dir, ".drwil/install.json")].join("|");
/** Projet équipé par une version antérieure, `package.json` et le verrou dans la branche principale (hooks pas encore actifs). */
async function projetNpm(v = "0.0.1", lang = "fr") {
  const dir = await projetAncien(lang);
  deposer(dir, npm(v));
  commiter(dir, "paquets");
  return dir;
}
const fichiersDuCommit = (dir) => git(dir, "show", "--name-only", "--format=", "HEAD").stdout.trim().split("\n");
const modifies = (dir) => git(dir, "status", "--porcelain").stdout.split("\n").filter(Boolean);
const lancer = (dir, options = {}) => sortieDe(() => init({ targetDir: dir, ...options }));
/** Rejeu de la branche en cours par la barrière de la branche principale, comme la CI (QUA-113). */
async function rejeuDeLaPrincipale(dir) {
  const hooks = join(tmp(), "principale");
  assert.equal(git(dir, "worktree", "add", "-q", "--detach", hooks, "master").status, 0);
  const { checkScope } = await import(pathToFileURL(join(hooks, ".githooks/scope-gate.mjs")).href);
  const { status, problems } = checkScope(dir, { cfg: config(dir), env: { DRWIL_BASE: "master" } });
  git(dir, "worktree", "remove", "--force", hooks);
  return [status, problems];
}
/** Fichiers du kit tels qu'une version antérieure les aurait installés (null : absent), empreintes du manifeste comprises. */
function vieillir(dir, fichiers) {
  const manifeste = JSON.parse(read(dir, ".drwil/installed-files.json"));
  for (const [f, texte] of Object.entries(fichiers)) {
    if (texte === null) rmSync(join(dir, f));
    else writeFileSync(join(dir, f), texte);
    if (texte === null) delete manifeste[f];
    else manifeste[f] = createHash("sha256").update(texte).digest("hex");
  }
  writeFileSync(join(dir, ".drwil/installed-files.json"), JSON.stringify(manifeste, null, 2) + "\n");
  commiter(dir, "kit antérieur");
}
/** Barrière d'avant la règle : le module qui la porte absent, son appel et sa ligne dans la fiche de mécanique retirés. */
function barriereAncienne(dir) {
  const [kit, module, fiche] = [".githooks/scope-gate-kit.mjs", ".githooks/scope-gate-package.mjs", "docs/projects/kit-mechanics.md"];
  const sans = (f, motif, n) => {
    const lignes = read(dir, f).split("\n");
    const gardees = lignes.filter((l) => !motif.test(l));
    assert.equal(lignes.length - gardees.length, n, f);
    return gardees.join("\n");
  };
  vieillir(dir, {
    [kit]: sans(kit, /scope-gate-package\.mjs|PACKAGE_FILES|packageProblems/, 5),
    [fiche]: sans(fiche, /scope-gate-package\.mjs/, 1),
    [module]: null,
  });
}

test("QUA-237 : package.json et package-lock.json où seul drwil change sont commités avec la mise à jour, arbre propre, rejeu admis", async () => {
  const dir = await projetNpm();
  // Depuis une autre branche, où ces fichiers sont ceux de la principale : ils suivent, sans rien d'autre de la branche.
  git(dir, "checkout", "-q", "-b", "travail");
  writeFileSync(join(dir, "notes.txt"), "à moi\n");
  commiter(dir, "travail en cours");
  const voulu = npm("9.9.9");
  deposer(dir, voulu);
  const sortie = await lancer(dir);
  assert.equal(courante(dir), "workstream/kit-update", sortie);
  assert.deepEqual(modifies(dir), [], sortie);
  assert.deepEqual(lus(dir, "HEAD"), voulu);
  for (const f of [...DEUX, ".githooks/pre-push"]) assert.ok(fichiersDuCommit(dir).includes(f), f);
  assert.ok(!existsSync(join(dir, "notes.txt")), "coupée depuis la principale, pas depuis la branche en cours");
  assert.match(sortie, /`package\.json`, `package-lock\.json` commité\(s\) avec le kit : seul drwil y change/);
  assert.deepEqual(await rejeuDeLaPrincipale(dir), ["ok", []]);
});

test("QUA-237 : tout autre changement dans package.json, le verrou ou ailleurs est refusé avant d'écrire, et nommé", async () => {
  const dir = await projetNpm();
  const refus = async (motif, fichiers) => {
    deposer(dir, fichiers);
    const avant = etatDuDepot(dir);
    const { message } = await refuse(dir);
    assert.match(message, motif);
    assert.match(message, /^Mise à jour refusée, rien n'a été modifié : /);
    assert.equal(etatDuDepot(dir), avant, "rien n'a été écrit");
    for (const [f, texte] of Object.entries(fichiers)) assert.equal(read(dir, f), texte, `${f} intact`);
    git(dir, "checkout", "-q", "--", ".");
    git(dir, "clean", "-q", "-fd");
  };
  const v = npm("9.9.9");
  await refus(/que si seul drwil y change.*package\.json : scripts\)/, npm("9.9.9", { pkg: { scripts: { postinstall: "x" } } }));
  await refus(/package-lock\.json : node_modules\/evil\)/, npm("9.9.9", { lock: { "node_modules/evil": { version: "1.0.0" } } }));
  // Le verrou seul en cause : souvent un npm d'une autre version. Jamais dit quand `package.json` change aussi, ou est illisible.
  const autreNpm = /version qui a écrit ce verrou.*git stash push -u -- package\.json package-lock\.json`/;
  await refus(autreNpm, npm("9.9.9", { lock: { "node_modules/evil": { version: "1.0.0" } } }));
  await refus(/^(?!.*version qui a écrit ce verrou).*scripts\)/, npm("9.9.9", { pkg: { scripts: { postinstall: "x" } } }));
  await refus(/^(?!.*version qui a écrit ce verrou).*package-lock\.json : JSON illisible/, { ...v, "package-lock.json": "{" });
  await refus(/package\.json : JSON illisible ou clé en double\)/, { ...v, "package.json": "{" });
  await refus(/arbre de travail n'est pas propre \(notes\.txt\).*git stash/, { ...v, "notes.txt": "à moi\n" });
  const six = Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((n) => [`n${n}.txt`, "x\n"]));
  await refus(/\(n1\.txt, n2\.txt, n3\.txt, n4\.txt, n5\.txt… \+2\)/, six);
  // Verrou d'un autre gestionnaire : la marche à suivre exacte.
  for (const verrou of ["pnpm-lock.yaml", "yarn.lock"])
    await refus(new RegExp(`git stash push -u -- package\\.json ${verrou}\`.*npx drwil init.*git stash pop.*bloc scope`), {
      "package.json": v["package.json"],
      [verrou]: "x\n",
    });
  // Un lien, ou un fichier supprimé, n'est pas une mise à jour de drwil.
  rmSync(join(dir, "package.json"));
  assert.match((await refuse(dir)).message, /package\.json : JSON illisible/);
  if (process.platform !== "win32") {
    symlinkSync("package-lock.json", join(dir, "package.json"));
    assert.match((await refuse(dir)).message, /package\.json : JSON illisible/);
  }
  git(dir, "checkout", "-q", "--", ".");
  // `node_modules/` suivi par rien : `git stash` n'y peut rien, le message dit quoi faire.
  writeFileSync(join(dir, ".gitignore"), read(dir, ".gitignore").replace("node_modules/\n", ""));
  commiter(dir, "node_modules visible");
  mkdirSync(join(dir, "node_modules/drwil"), { recursive: true });
  writeFileSync(join(dir, "node_modules/drwil/package.json"), "{}");
  assert.match((await refuse(dir)).message, /`node_modules\/` n'est pas ignoré par git.*\.gitignore/);
  writeFileSync(join(dir, "notes.txt"), "à moi\n");
  assert.match((await refuse(dir)).message, /\(node_modules\/, notes\.txt\).*`node_modules\/` n'est pas ignoré par git/);
  const en = await projetNpm("0.0.1", "en");
  writeFileSync(join(en, "notes.txt"), "mine\n");
  const { message } = await refuse(en);
  assert.match(message, /^Update refused, nothing was changed: the working tree is not clean \(notes\.txt\)\./);
});

test("QUA-237 : package.json différent entre la branche en cours et la principale : refus avant d'écrire, sans rien perdre ni mélanger", async () => {
  const dir = await projetNpm();
  git(dir, "checkout", "-q", "-b", "travail");
  deposer(dir, npm("0.0.1", { pkg: { scripts: { test: "autre" } } }));
  commiter(dir, "script de la branche");
  const voulu = npm("9.9.9", { pkg: { scripts: { test: "autre" } } });
  deposer(dir, voulu);
  const avant = etatDuDepot(dir);
  const { message } = await refuse(dir);
  assert.match(
    message,
    /package\.json diffère entre la branche en cours et « master ».*git stash push -u -- package\.json.*git checkout master/,
  );
  assert.equal(etatDuDepot(dir), avant);
  assert.deepEqual(lus(dir), voulu);
  assert.equal(courante(dir), "travail");
  // Un fichier ignoré sur la branche en cours seulement : vu une fois la branche coupée, tout est remis en place.
  git(dir, "checkout", "-q", "--", ".");
  git(dir, "checkout", "-q", "-B", "travail", "master");
  appendFileSync(join(dir, ".gitignore"), "brouillon/\n");
  commiter(dir, "brouillon ignoré ici");
  mkdirSync(join(dir, "brouillon"));
  writeFileSync(join(dir, "brouillon/a.txt"), "à moi\n");
  deposer(dir, npm("9.9.9"));
  assert.match((await refuse(dir)).message, /arbre de travail n'est pas propre \(brouillon\/\)/);
  assert.equal(courante(dir), "travail");
  assert.equal(git(dir, "branch", "--list", "workstream/kit-update").stdout.trim(), "", "branche coupée puis retirée");
  assert.deepEqual(lus(dir), npm("9.9.9"));
  assert.equal(read(dir, "brouillon/a.txt"), "à moi\n");
});

test("QUA-237 : la barrière de la principale ne connaît pas encore la règle : kit commité seul, les deux fichiers laissés modifiés et expliqués ; la mise à jour suivante les commite", async () => {
  const dir = await projetNpm();
  barriereAncienne(dir);
  deposer(dir, npm("9.9.8"));
  const sortie = await lancer(dir);
  assert.deepEqual(
    modifies(dir),
    DEUX.toReversed().map((f) => ` M ${f}`),
    sortie,
  );
  assert.deepEqual(lus(dir), npm("9.9.8"), "contenu intact");
  assert.ok(fichiersDuCommit(dir).includes(".githooks/scope-gate-package.mjs"));
  for (const f of DEUX) assert.ok(!fichiersDuCommit(dir).includes(f), `${f} hors du commit`);
  assert.match(
    sortie,
    /`package\.json`, `package-lock\.json` laissé\(s\) modifié\(s\).*la barrière de périmètre déjà en place.*la CI.*mise à jour suivante/s,
  );
  assert.deepEqual(await rejeuDeLaPrincipale(dir), ["ok", []], "l'ancienne barrière admet le commit");
  // Fusionnée : `npm install -D` de la version suivante, et tout part ensemble.
  git(dir, "checkout", "-q", "master");
  git(dir, "merge", "-q", "--ff-only", "workstream/kit-update");
  git(dir, "branch", "-q", "-d", "workstream/kit-update");
  assert.deepEqual(lus(dir), npm("9.9.8"), "les changements suivent d'une branche à l'autre");
  // Rien de neuf dans le kit : les fichiers restent dans l'arbre, rien n'est perdu.
  const rien = await lancer(dir);
  assert.match(rien, /Kit déjà à jour/);
  assert.match(rien, /laissé\(s\) modifié\(s\) dans l'arbre : le kit ne change pas/);
  assert.equal(courante(dir), "master");
  assert.equal(git(dir, "branch", "--list", "workstream/kit-update").stdout.trim(), "");
  assert.deepEqual(lus(dir), npm("9.9.8"));
  writeFileSync(join(dir, ".drwil/install.json"), JSON.stringify({ format: 1, version: "0.0.2", firstVersion: "0.0.1" }));
  git(dir, "add", ".drwil/install.json");
  assert.equal(git(dir, "commit", "-q", "-m", "version antérieure").status, 1, "les hooks sont actifs");
  git(dir, "config", "--unset", "core.hooksPath");
  assert.equal(git(dir, "commit", "-q", "-m", "version antérieure").status, 0);
  git(dir, "config", "core.hooksPath", ".githooks");
  deposer(dir, npm("9.9.9"));
  const suivante = await lancer(dir);
  assert.deepEqual(modifies(dir), [], suivante);
  assert.deepEqual(lus(dir, "HEAD"), npm("9.9.9"));
  assert.deepEqual(await rejeuDeLaPrincipale(dir), ["ok", []]);
});

test("QUA-237 : commit refusé par un hook ou fichiers créés par npm sans mise à jour : package.json et le verrou restent dans l'arbre", async () => {
  const dir = await projetNpm();
  const cfg = config(dir);
  cfg.checks = [...(cfg.checks ?? []), { id: "rouge", name: "rouge", run: 'node -e "process.exit(1)"' }];
  writeFileSync(join(dir, ".drwil/ia-first.json"), JSON.stringify(cfg, null, 2));
  commiter(dir, "contrôle rouge");
  deposer(dir, npm("9.9.9"));
  const sortie = await lancer(dir);
  assert.match(sortie, /mais commit non fait/);
  assert.deepEqual(lus(dir), npm("9.9.9"));
  assert.doesNotMatch(sortie, /commité\(s\) avec le kit/);
  // Fichiers créés par npm dans un projet déjà à jour : laissés non suivis, tels quels.
  const neuf = await projetAncien();
  await lancer(neuf);
  git(neuf, "checkout", "-q", "master");
  git(neuf, "merge", "-q", "--ff-only", "workstream/kit-update");
  git(neuf, "branch", "-q", "-d", "workstream/kit-update");
  const seul = { "package.json": `${JSON.stringify({ devDependencies: { drwil: TGZ("9.9.9") } }, null, 2)}\n` };
  deposer(neuf, seul);
  assert.match(await lancer(neuf), /Kit déjà à jour/);
  assert.deepEqual(modifies(neuf), ["?? package.json"]);
  assert.equal(read(neuf, "package.json"), seul["package.json"]);
  assert.equal(courante(neuf), "master");
});

test("QUA-237 : package.json créé par npm et laissé hors du commit ne compte pas dans les chemins des contrôles, que l'ancienne barrière recalcule", async () => {
  const dir = await projetAncien();
  writeFileSync(join(dir, "a.py"), "a = 1\n");
  const cfg = config(dir);
  cfg.checks = [...(cfg.checks ?? []), { id: "coverage-root", name: "couverture", run: "true", paths: ["**"] }];
  writeFileSync(join(dir, ".drwil/ia-first.json"), JSON.stringify(cfg, null, 2));
  barriereAncienne(dir);
  deposer(dir, { "package.json": `${JSON.stringify({ devDependencies: { drwil: TGZ("9.9.9") } }, null, 2)}\n` });
  const sortie = await lancer(dir);
  assert.deepEqual(modifies(dir), ["?? package.json"], sortie);
  assert.deepEqual(await rejeuDeLaPrincipale(dir), ["ok", []]);
});

test("QUA-237 : une CI GitHub ajoutée dans la mise à jour depuis une version dont le contrôle de la carte l'exige : init recommande deux passes", async () => {
  for (const lang of ["fr", "en"]) {
    const dir = await projetNpm("0.0.1", lang);
    const carte = "docs/architecture.md";
    const controle = ".githooks/check-architecture.mjs";
    writeFileSync(join(dir, carte), "# Carte du projet\n");
    const actuel = read(dir, controle);
    const propose = async () => {
      const sortie = await lancer(dir, { ci: "github" });
      assert.equal(courante(dir), "workstream/kit-update", sortie);
      git(dir, "checkout", "-q", "master");
      git(dir, "branch", "-q", "-D", "workstream/kit-update");
      return sortie;
    };
    commiter(dir, "carte du projet");
    const deux = /git checkout master && git branch -D workstream\/kit-update.*npx drwil init --ci github/;
    assert.doesNotMatch(await propose(), deux, "contrôle actuel : une seule passe suffit");
    const ancien = actuel.replaceAll("installed-files.json", "absent.json");
    assert.notEqual(ancien, actuel);
    git(dir, "config", "--unset", "core.hooksPath");
    vieillir(dir, { [controle]: ancien });
    assert.match(await propose(), deux);
    git(dir, "config", "--unset", "core.hooksPath");
    writeFileSync(join(dir, ".drwil/ia-first.json"), JSON.stringify({ ...config(dir), newRequirements: "warning" }, null, 2));
    commiter(dir, "contrôle en avertissement");
    assert.doesNotMatch(await propose(), deux, "le contrôle n'est pas bloquant");
    git(dir, "config", "--unset", "core.hooksPath");
    writeFileSync(join(dir, ".drwil/ia-first.json"), JSON.stringify({ ...config(dir), newRequirements: "blocking" }, null, 2));
    writeFileSync(join(dir, carte), "# Carte du projet\n\n- `.github/workflows/` — CI\n");
    commiter(dir, "carte qui cite la CI");
    assert.doesNotMatch(await propose(), deux, "la carte cite déjà le dossier");
  }
});

// Jobs et stages du projet hors zone (QUA-283, D-c) : cas réel de marinade-poulet (kit 0.11.1, fichier balisé, sans zone
// `stages`), son job `build`, ses stages `build`/`deploy` et ses clés globales posées dans la zone `jobs`.
const BUILD = [
  "build:",
  "  stage: build",
  "  image: node:24",
  "  script:",
  "    - npm ci",
  "    - npm run build",
  '    - echo "Build successful"',
];
const BUILD_FIN = ["  artifacts:", "    expire_in: 1 hour", "    paths:", "      - build", "  only:", "    - main"];
const GLOBALES = ["variables:", '  ONNXRUNTIME_NODE_INSTALL: "skip"', "", "default:", "  before_script:", "    - npm ci"];
const marinade = (kit) =>
  poser(kit, "jobs", GLOBALES).replace(
    /^stages:\n(?:.*\n)*?\n/m,
    ["stages:", "  - test", "  - build", "  - deploy", "", ...BUILD, ...BUILD_FIN, "", ""].join("\n"),
  );

test("QUA-283 : GitLab balisé, job et stages du projet hors zone (cas marinade-poulet) : replacés et nommés, rien perdu, rejeu sans effet", async () => {
  const dir = await projetCi("gitlab");
  const chemin = join(dir, FICHIER_CI.gitlab);
  const kit = readFileSync(chemin, "utf8");
  assert.ok(zone(kit, "stages"), "le gabarit GitLab a une zone stages");
  writeFileSync(chemin, marinade(kit));
  const sortie = await sortieDe(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci: "gitlab", tools: "claude" }));
  const apres = readFileSync(chemin, "utf8");
  assert.deepEqual(
    zone(apres, "stages").filter((l) => !l.trim().startsWith("#")),
    ["  - build", "  - deploy"],
  );
  const jobs = zone(apres, "jobs").join("\n");
  for (const l of [...GLOBALES, ...BUILD, ...BUILD_FIN]) assert.ok(jobs.includes(l), `perdue : ${l}`);
  assert.equal(apres.match(/^ {2}- test$/gm).length, 1, "le stage test du kit n'est pas doublé");
  assert.match(sortie, /\.gitlab-ci\.yml : replacé\(s\) dans la zone du projet : build, stage build, stage deploy\./);
  assert.doesNotMatch(sortie, /branche de mise à jour/, "aucune branche : le message n'en cite pas");
  assert.doesNotMatch(
    await sortieDe(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci: "gitlab", tools: "claude" })),
    /replacé|réécrit hors/,
  );
  assert.equal(readFileSync(chemin, "utf8"), apres, "rejouer ne change rien");
});

test("QUA-283 : GitHub balisé, un job du projet hors zone est replacé dans la zone jobs", async () => {
  const dir = await projetCi("github");
  const chemin = join(dir, FICHIER_CI.github);
  const job = ["  deploiement-hors-zone:", "    runs-on: ubuntu-latest", "    steps:", "      - run: echo d"];
  writeFileSync(chemin, `${readFileSync(chemin, "utf8").trimEnd()}\n${job.join("\n")}\n`);
  const sortie = await sortieDe(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci: "github", tools: "claude" }));
  assert.match(sortie, /replacé\(s\) dans la zone du projet : deploiement-hors-zone/);
  assert.ok(zone(readFileSync(chemin, "utf8"), "jobs").join("\n").includes(job.join("\n")));
});

// Dépôt minimal (constat c) : son propre .gitlab-ci.yml, sans balises ; avant, l'installation refusait d'y toucher.
const CI_PROJET = [
  "stages:",
  "  - build",
  "  - test",
  "",
  "image: node:20",
  "",
  ...BUILD.slice(0, 2),
  "  script:",
  "    - npm run build",
  "",
  "unit:",
  "  stage: test",
  "  script:",
  "    - npm test",
  "",
];

test("QUA-283 : installation sur un dépôt existant au CI GitLab sans balises : kit installé, jobs et stages du projet dans la zone, commit sur la branche d'installation", async () => {
  const dir = depotExistant();
  writeFileSync(join(dir, ".gitlab-ci.yml"), CI_PROJET.join("\n"));
  git(dir, "add", "-A");
  assert.equal(git(dir, "commit", "-q", "-m", "ci du projet").status, 0);
  const sortie = await sortieDe(() => init({ lang: "fr", targetDir: dir, name: "demo", ci: "gitlab", tools: "claude" }));
  const apres = readFileSync(join(dir, ".gitlab-ci.yml"), "utf8");
  assert.match(apres, /^checks:$/m, sortie);
  assert.deepEqual(
    zone(apres, "stages").filter((l) => !l.trim().startsWith("#")),
    ["  - build"],
  );
  const jobs = zone(apres, "jobs").join("\n");
  for (const l of ["image: node:20", "build:", "    - npm run build", "unit:", "    - npm test"])
    assert.ok(jobs.includes(l), `perdue : ${l}`);
  assert.match(sortie, /replacé\(s\) dans la zone du projet : image, build, unit, stage build\./);
  assert.equal(git(dir, "status", "--porcelain").stdout.trim(), "", sortie);
});

test("QUA-283 : l'aperçu (init --dry-run) n'annonce plus le job checks manquant d'un CI qu'init réécrit ; il l'annonce si une clé en conflit garde le fichier", async () => {
  const dir = tmp();
  const chemin = join(dir, ".gitlab-ci.yml");
  const manqueCi = async () => {
    const a = await previewInit({ lang: "fr", targetDir: dir, ci: "gitlab", tools: "claude", git: false });
    return { gap: a.gaps.some((g) => g.kind === "ci"), texte: formatPreview(a) };
  };
  writeFileSync(chemin, CI_PROJET.join("\n"));
  const reecrit = await manqueCi();
  assert.equal(reecrit.gap, false, reecrit.texte);
  assert.doesNotMatch(reecrit.texte, /job `checks` absent/);
  writeFileSync(chemin, [...CI_PROJET, "", "workflow:", "  name: projet"].join("\n"));
  const garde = await manqueCi();
  assert.equal(garde.gap, true, garde.texte);
  assert.match(garde.texte, /job `checks` absent/);
});

// D-f : une clé globale définie par le projet et par le gabarit, de contenu différent : rien n'est réécrit.
const conflit = async (ci, avant) => {
  const dir = await projetCi(ci);
  const chemin = join(dir, FICHIER_CI[ci]);
  const texte = avant(readFileSync(chemin, "utf8"));
  writeFileSync(chemin, texte);
  const vus = await avertissements(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci, tools: "claude" }));
  assert.equal(readFileSync(chemin, "utf8"), texte, "fichier laissé tel quel");
  return vus.join("\n");
};

test("QUA-283 : clé globale en conflit (D-f), GitLab et GitHub, fichier balisé ou non : fichier tel quel, clé nommée et quoi faire", async () => {
  const sansBalises = (t) =>
    t
      .split("\n")
      .filter((l) => !l.includes("drwil-project-"))
      .join("\n");
  const workflow = (t) => t.replace("      when: never\n", "      when: always\n");
  assert.match(
    await conflit("gitlab", (t) => sansBalises(workflow(t))),
    /\.gitlab-ci\.yml : clé\(s\) workflow .*Rien n'a été changé.*relancer `npx drwil init`/s,
  );
  assert.match(await conflit("gitlab", (t) => poser(t, "jobs", ["workflow:", "  name: projet"])), /clé\(s\) workflow /);
  assert.match(
    await conflit("github", (t) => sansBalises(t).replace("on: [push, pull_request]", "on: push")),
    /ia-first\.yml : clé\(s\) on /,
  );
});

// Clé `concurrency` de premier niveau, signalée par un projet adoptant le 2026-11-28 : gardée telle quelle, sans conflit.
// Une expression GitHub, sans « ${ » littéral dans une chaîne (lint) : `${{ e }}`.
const EXPR = (e) => ["$", "{{ ", e, " }}"].join("");
const CONCURRENCE = ["concurrency:", `  group: ${EXPR("github.workflow")}-${EXPR("github.ref")}`, "  cancel-in-progress: true"];
const sansBalisesGh = (t) =>
  t
    .split("\n")
    .filter((l) => !l.includes("drwil-project-"))
    .join("\n");

test("QUA-283 : un workflow GitHub avec une clé concurrency de premier niveau, balisé ou non, est mis à jour ; la clé est gardée à l'identique, rejouer ne change rien", async () => {
  for (const [cas, avant] of [
    // Balisé, une ligne du kit d'une ancienne version : le fichier est bien mis à jour.
    [
      "balisé",
      (t) =>
        t
          .replace("on: [push, pull_request]\n", `on: [push, pull_request]\n${CONCURRENCE.join("\n")}\n`)
          .replace("node-version: 24", "node-version: 22"),
    ],
    ["sans balises", (t) => sansBalisesGh(t).replace("name: ia-first\n", `name: ia-first\n${CONCURRENCE.join("\n")}\n`)],
  ]) {
    const dir = await projetCi("github");
    const chemin = join(dir, FICHIER_CI.github);
    const gabarit = readFileSync(chemin, "utf8");
    writeFileSync(chemin, avant(gabarit));
    const vus = (
      await avertissements(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci: "github", tools: "claude" }))
    ).join("\n");
    const apres = readFileSync(chemin, "utf8");
    assert.doesNotMatch(vus, /Rien n'a été changé/, `${cas} : ${vus}`);
    assert.equal(apres, gabarit.replace("jobs:\n", `${CONCURRENCE.join("\n")}\njobs:\n`), `${cas} : clé gardée, le reste au gabarit`);
    assert.deepEqual(
      await avertissements(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci: "github", tools: "claude" })),
      [],
      cas,
    );
    assert.equal(readFileSync(chemin, "utf8"), apres, `${cas} : rejouer ne change rien`);
  }
});

test("QUA-283 : dans un fichier balisé, un on: différent de celui du gabarit est remplacé et init l'annonce", async () => {
  const dir = await projetCi("github");
  const chemin = join(dir, FICHIER_CI.github);
  const gabarit = readFileSync(chemin, "utf8");
  writeFileSync(chemin, gabarit.replace("on: [push, pull_request]", "on:\n  push:\n    branches: [main]"));
  const vus = (
    await avertissements(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci: "github", tools: "claude" }))
  ).join("\n");
  assert.equal(readFileSync(chemin, "utf8"), gabarit);
  assert.match(vus, /ia-first\.yml : clé\(s\) on du projet remplacée\(s\) par celle\(s\) du kit/);
  const r = placeProject("github", gabarit, gabarit.replace("on: [push, pull_request]", "on: push"));
  assert.deepEqual([r.content, r.replaced], [gabarit, ["on"]]);
});

test("QUA-283 : une autre clé GitHub de premier niveau sans place laisse le fichier tel quel, sans dire que le kit la définit", async () => {
  for (const avant of [
    (t) => t.replace("jobs:\n", "env:\n  A: b\njobs:\n"),
    (t) => sansBalisesGh(t).replace("jobs:\n", "defaults:\n  run: { shell: bash }\njobs:\n"),
  ]) {
    const vus = await conflit("github", avant);
    assert.match(
      vus,
      /ia-first\.yml : clé\(s\) (env|defaults) propre\(s\) au projet, sans place dans une zone du projet.*Rien n'a été changé/s,
    );
    assert.doesNotMatch(vus, /par le kit|définie\(s\) par/);
  }
  // Une clé du kit en conflit garde son message, dans le même fichier qu'une clé sans place.
  const vus = await conflit("github", (t) =>
    sansBalisesGh(t).replace("on: [push, pull_request]", "on: push").replace("jobs:\n", "env:\n  A: b\njobs:\n"),
  );
  assert.match(vus, /clé\(s\) on définie\(s\) par le projet et par le kit/);
  assert.match(vus, /clé\(s\) env propre\(s\) au projet/);
});

test("QUA-283 : mise à jour dans un dépôt git : le message nomme la branche principale qui garde l'ancienne version", async () => {
  const dir = tmp();
  git(dir, "init", "-q", "-b", "master");
  git(dir, "config", "core.autocrlf", "false");
  // `init` commite lui-même : sans identité locale, il refuse là où la machine n'en a pas de globale (runner de CI).
  git(dir, "config", "user.email", "t@t");
  git(dir, "config", "user.name", "t");
  await silence(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci: "gitlab", tools: "claude" }));
  enregistrer(dir, "0.0.1");
  const chemin = join(dir, FICHIER_CI.gitlab);
  writeFileSync(chemin, marinade(readFileSync(chemin, "utf8").replace("node:24", "node:99")));
  git(dir, "add", "-A");
  assert.equal(git(dir, "commit", "-q", "-m", "kit ancien").status, 0);
  const sortie = await sortieDe(() => init({ lang: "fr", targetDir: dir, name: "demo", ci: "gitlab", tools: "claude" }));
  assert.match(sortie, /réécrit hors de la zone du projet.*la branche « master » garde l'ancienne version/s);
  assert.match(sortie, /replacé\(s\) dans la zone du projet : build, stage build, stage deploy/);
  assert.equal(git(dir, "symbolic-ref", "--short", "HEAD").stdout.trim(), "workstream/kit-update");
  assert.equal(git(dir, "status", "--porcelain").stdout.trim(), "", sortie);
});

test("QUA-283 : stages en liste en ligne, guillemets, doublons et fins de ligne CRLF : chaque stage du projet une fois, fichier en CRLF", () => {
  const gabarit = [
    "stages:",
    "  - test",
    "  # drwil-project-begin stages",
    "  # drwil-project-end stages",
    "",
    "checks:",
    "  script:",
    "    - x",
    "    # drwil-project-begin steps",
    "    # drwil-project-end steps",
    "",
    "# drwil-project-begin jobs",
    "# drwil-project-end jobs",
    "",
  ].join("\n");
  const projet = ['stages: [test, "build", build, deploy]', "", "build:", "  script: [b]", ""].join("\r\n");
  const r = placeProject("gitlab", gabarit, projet);
  assert.deepEqual(r.moved, ["build", "stage build", "stage deploy"]);
  assert.match(r.content, /# drwil-project-begin stages\r\n {2}- build\r\n {2}- deploy\r\n {2}# drwil-project-end stages/);
  // Un gabarit dont une zone n'a pas ses zones exigées : la zone reste vide, sans erreur.
  const sansExigees = "jobs:\n  # drwil-project-begin setup\n  # drwil-project-end setup\n";
  assert.equal(placeProject("github", sansExigees, "jobs:\n").content, sansExigees);
  assert.deepEqual(placeProject("github", "name: x\non: push\n", "name: x\non: push\n"), {
    content: "name: x\non: push\n",
    moved: [],
    conflicts: [],
  });
});

test("QUA-237 : le commit de la mise à jour va au bout et montre la sortie des hooks ; un contrôle du projet à paths y est différé (QUA-325)", async () => {
  const dir = tmp();
  git(dir, "init", "-q", "-b", "master");
  git(dir, "config", "core.autocrlf", "false");
  git(dir, "config", "user.email", "t@t");
  git(dir, "config", "user.name", "t");
  await silence(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false }));
  enregistrer(dir, "0.0.1");
  // Contrôle du projet en échec à `paths: ["**"]` : rejoué sur le commit du kit, il le refusait (cliquet de couverture de marinade-poulet).
  const cfg = JSON.parse(readFileSync(join(dir, ".drwil/ia-first.json"), "utf8"));
  cfg.checks = [...(cfg.checks ?? []), { id: "lent", name: "lent", run: 'node -e "process.exit(1)"', paths: ["**"] }];
  writeFileSync(join(dir, ".drwil/ia-first.json"), JSON.stringify(cfg, null, 2));
  assert.equal(git(dir, "add", "-A").status, 0);
  assert.equal(git(dir, "commit", "-q", "-m", "kit ancien").status, 0);
  const r = cli(dir, "init", "--tools", "claude");
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Commit de la mise à jour en cours : les hooks du projet jouent leurs contrôles/);
  // Git envoie la sortie des hooks sur stderr : elle passe par celle d'init, plus capturée.
  assert.match(r.stderr, /^\[ia-first\] contrôles exécutés : OK/m, `sortie des hooks montrée\n${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /Fait : mise à jour du kit vers .* commitée/);
  assert.equal(git(dir, "status", "--porcelain").stdout.trim(), "", r.stdout);
  const journal = readFileSync(join(dir, ".drwil/evidence/run-checks.log"), "utf8");
  assert.match(journal, /non exécuté : lent \(commit du kit, reconnu par son manifeste/);
});

test("QUA-237 : un contrôle du projet sans paths en échec refuse le commit de la mise à jour : sortie des hooks montrée, mise à jour laissée dans l'arbre", async () => {
  const dir = tmp();
  git(dir, "init", "-q", "-b", "master");
  git(dir, "config", "core.autocrlf", "false");
  git(dir, "config", "user.email", "t@t");
  git(dir, "config", "user.name", "t");
  await silence(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false }));
  enregistrer(dir, "0.0.1");
  const cfg = JSON.parse(readFileSync(join(dir, ".drwil/ia-first.json"), "utf8"));
  cfg.checks = [...(cfg.checks ?? []), { id: "rouge", name: "rouge", run: 'node -e "process.exit(1)"' }];
  writeFileSync(join(dir, ".drwil/ia-first.json"), JSON.stringify(cfg, null, 2));
  assert.equal(git(dir, "add", "-A").status, 0);
  assert.equal(git(dir, "commit", "-q", "-m", "kit ancien").status, 0);
  const r = cli(dir, "init", "--tools", "claude");
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /✗ échec : rouge/, "un contrôle sans paths joue, sa sortie est montrée");
  assert.match(r.stderr, /Mise à jour appliquée sur la branche « workstream\/kit-update » mais commit non fait/);
  assert.notEqual(git(dir, "status", "--porcelain").stdout.trim(), "");
});

// La carte livrée cite toujours le fichier de CI du kit : `init` ne la réécrit jamais ensuite (QUA-040), et le
// contrôle de la carte, bloquant sur une installation neuve, exige le dossier `.github/workflows/`.
for (const [ci, avant] of [
  ["github", "none"],
  ["gitlab", "none"],
  ["github", "gitlab"],
])
  test(`QUA-237 : dans un projet sans code installé avec la CI « ${avant} », init --ci ${ci} commite la CI, carte du projet intacte ou modifiée`, async () => {
    for (const modifiee of [false, true]) {
      const dir = tmp();
      git(dir, "init", "-q", "-b", "main");
      git(dir, "config", "core.autocrlf", "false");
      git(dir, "config", "user.email", "t@t");
      git(dir, "config", "user.name", "t");
      await silence(() => init({ lang: "en", targetDir: dir, name: "demo", tools: "claude", ci: avant, git: false }));
      const carte = join(dir, "docs/architecture.md");
      if (modifiee) appendFileSync(carte, "\n- `notes/` — our own line\n");
      const contenu = readFileSync(carte, "utf8");
      assert.equal(git(dir, "add", "-A").status, 0);
      assert.equal(git(dir, "commit", "-q", "-m", "kit").status, 0);
      const r = cli(dir, "init", "--ci", ci);
      assert.equal(git(dir, "status", "--porcelain").stdout.trim(), "", r.stdout + r.stderr);
      assert.match(r.stdout, /^Done: kit update to .* committed on branch "workstream\/kit-update"/m);
      assert.ok(git(dir, "ls-files", FICHIER_CI[ci]).stdout.trim(), "fichier de CI commité");
      assert.equal(readFileSync(carte, "utf8"), contenu, "carte jamais réécrite");
    }
  });

// Workflow réel de drwil_walk (kit 0.10.0, sans balises), branche master le 2026-11-22 : quatre étapes du projet
// ajoutées dans le job checks du kit (D-c étendue). `\u0024` : le `$` des expressions GitHub, que le lint prendrait pour un
// gabarit de chaîne mal écrit.
const WALK = [
  "name: ia-first",
  "on: [push, pull_request]",
  "jobs:",
  "  checks:",
  "    runs-on: ubuntu-latest",
  "    steps:",
  "      - uses: actions/checkout@v7",
  "        with:",
  "          fetch-depth: 0",
  "      - uses: actions/setup-node@v7",
  "        with:",
  "          node-version: 24",
  '      # Without gitleaks the secrets check is "not run", which fails run-checks in CI (QUA-013).',
  "      # Pinned version, archive checked against its published sum; installed where the engine looks (~/.local/bin).",
  "      - name: Install gitleaks 8.21.2",
  "        run: |",
  "          curl -sSfL -o gitleaks.tar.gz https://github.com/gitleaks/gitleaks/releases/download/v8.21.2/gitleaks_8.21.2_linux_x64.tar.gz",
  '          echo "5bc41815076e6ed6ef8fbecc9d9b75bcae31f39029ceb55da08086315316e3ba  gitleaks.tar.gz" | sha256sum -c -',
  "          mkdir -p ~/.local/bin && tar -xzf gitleaks.tar.gz -C ~/.local/bin gitleaks && rm gitleaks.tar.gz",
  "          ~/.local/bin/gitleaks version",
  "      # Le contrôle coverage-diff-app (QUA-004) lit le rapport de c8 avec diff-cover, outil Python : sans lui,",
  "      # le contrôle serait « non exécuté » (QUA-013). Version épinglée ; pipx est fourni par ubuntu-latest.",
  "      # Il compare à origin/master : l'historique complet vient de fetch-depth: 0 ci-dessus.",
  "      - name: Install diff-cover 10.6.0",
  "        run: |",
  "          pipx install diff-cover==10.6.0",
  "          diff-cover --version",
  "      # Les contrôles de la couche app (coverage-app, typecheck-app, lint-app, licenses-app) tournent",
  "      # depuis app/ : sans ses dépendances, ils seraient « non exécutés », ce qui fait échouer",
  "      # run-checks en CI (QUA-013). npm ci : versions verrouillées par app/package-lock.json.",
  "      - name: Install the app layer's dependencies",
  "        run: npm ci",
  "        working-directory: app",
  "      # Le contrôle e2e (QUA-020) lance Playwright : sans navigateur, il serait « non exécuté » (QUA-013).",
  "      # Chromium seul, à la version épinglée par @playwright/test (app/package-lock.json), avec ses dépendances système.",
  "      - name: Install the e2e browser (Playwright Chromium)",
  "        run: npx playwright install --with-deps chromium",
  "        working-directory: app",
  "      - run: node .githooks/run-checks.mjs",
  "      # Les captures de l'accueil prises par l'e2e (QUA-020), à télécharger : le demandeur n'a pas de casque",
  "      # et juge le rendu dessus. Publiées même si un contrôle échoue, pour voir ce qui a été rendu.",
  "      - name: Publish the home screen captures",
  "        if: always()",
  "        uses: actions/upload-artifact@v4",
  "        with:",
  "          name: captures-accueil",
  "          path: dist/e2e-captures/",
  "          if-no-files-found: warn",
  "      # QUA-113: on a pull request, the checks are replayed with the main branch's hooks (its",
  "      # .githooks/, read through Git) and the PR's list of checks: a PR that weakens a hook or",
  "      # removes a check does not validate itself. The main branch's copy of base-checks.mjs runs;",
  "      # the PR's only while the main branch has none yet (kit adoption).",
  "      - name: Replay the checks with the main branch's hooks",
  "        if: github.event_name == 'pull_request'",
  "        env:",
  "          BASE_REF: \u0024{{ github.base_ref }}",
  "        run: |",
  '          base="origin/$BASE_REF"',
  '          if git cat-file -e "$base:.githooks/base-checks.mjs" 2>/dev/null; then',
  '            git show "$base:.githooks/base-checks.mjs" > "$RUNNER_TEMP/base-checks.mjs"',
  '            node "$RUNNER_TEMP/base-checks.mjs" --base "$base"',
  "          else",
  '            node .githooks/base-checks.mjs --base "$base"',
  "          fi",
  "  # No branch protection is possible on a private repository on the free plan",
  '  # (GitHub.com\'s "Merge" button stays unconditional): only an after-the-fact',
  "  # alert is possible. Triggers only on a push to the main branch (not on",
  "  # pull/merge requests) and only if `checks` failed; opens no duplicate if an",
  "  # equivalent issue is already open.",
  "  alert-if-ci-broken:",
  "    needs: checks",
  "    if: always() && github.event_name == 'push' && github.ref == format('refs/heads/{0}', github.event.repository.default_branch) && needs.checks.result == 'failure'",
  "    runs-on: ubuntu-latest",
  "    permissions:",
  "      issues: write",
  "    steps:",
  "      - name: Open an issue if CI breaks on the main branch",
  "        env:",
  "          GH_TOKEN: \u0024{{ github.token }}",
  "        run: |",
  '          title="CI broken on the main branch (run \u0024{{ github.run_id }})"',
  '          open=$(gh issue list --repo "\u0024{{ github.repository }}" --search "CI broken on the main branch in:title" --state open --json number --jq \'length\')',
  '          if [ "$open" = "0" ]; then',
  '            gh issue create --repo "\u0024{{ github.repository }}" --title "$title" \\',
  '              --body "The \\`checks\\` job failed on the main branch (\u0024{{ github.event.repository.default_branch }}). See \u0024{{ github.server_url }}/\u0024{{ github.repository }}/actions/runs/\u0024{{ github.run_id }}. To fix before any new workstream."',
  "          else",
  '            echo "A broken-CI issue is already open, no duplicate."',
  "          fi",
];
// Étapes du projet avant le pas du kit qui lance les contrôles (installations) et après (publication des captures).
const PREPA_WALK = WALK.slice(20, 38);
const FIN_WALK = WALK.slice(39, 48);
const avantFin = (texte, zone, lignes) => texte.replace(new RegExp(`(\\n\\s*# drwil-project-end ${zone}\\n)`), `\n${lignes.join("\n")}$1`);
const avantFinSteps = (texte, lignes) => avantFin(texte, "steps", lignes);
// GitHub : une étape du projet replacée dans le job checks suit le saut du plan, comme celles du kit (le job des tranches
// est déjà sauté au niveau du job).
const garde = (lignes) =>
  lignes.flatMap((x) => (/^ {6}- /.test(x) ? ["      - if: needs.plan.outputs.skip != 'true'", x.replace(/^ {6}- /, "        ")] : [x]));

test("QUA-283 : CI GitHub sans balises du kit 0.10.0 (workflow réel de drwil_walk) : étapes du projet du job checks replacées à l'identique, installations dans les zones de préparation de checks et de shards avant les contrôles, publication dans la zone steps, jobs du kit remis au gabarit, rejeu sans effet", async () => {
  const dir = await projetCi("github");
  const chemin = join(dir, FICHIER_CI.github);
  const gabarit = readFileSync(chemin, "utf8");
  writeFileSync(chemin, `${WALK.join("\n")}\n`);
  const sortie = await sortieDe(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci: "github", tools: "claude" }));
  const apres = readFileSync(chemin, "utf8");
  assert.doesNotMatch(sortie, /Rien n'a été changé/);
  assert.equal(
    apres,
    avantFin(avantFin(avantFin(gabarit, "setup", garde(PREPA_WALK)), "shard-setup", PREPA_WALK), "steps", FIN_WALK),
    "kit au gabarit (plan, tranches, checks, alerte), installations du projet dans les zones de préparation (saut du plan dans checks), publication dans la zone steps",
  );
  // La publication a sa propre condition (`if: always()`) : gardée telle quelle et nommée.
  assert.match(
    sortie,
    /ia-first\.yml : étape\(s\) du projet gardée\(s\) avec leur propre condition, sans le saut du plan : Publish the home screen captures/,
  );
  // Dans checks comme dans shards, les installations du projet passent avant le pas du kit qui lance les contrôles.
  const l = apres.split("\n");
  const [shards, checks] = ["  shards:", "  checks:"].map((j) => l.indexOf(j));
  const pas = (de, motif) => l.findIndex((x, i) => i > de && motif.test(x));
  for (const etape of ["Install diff-cover", "Install the app layer's dependencies", "Install the e2e browser"]) {
    // Le nom d'étape est cherché en texte brut : une expression régulière bâtie dessus devrait tout échapper.
    const nomme = { test: (x) => x.includes(etape) };
    const i = pas(checks, nomme);
    assert.ok(i > checks && i < pas(checks, /run-checks\.mjs --aggregate-shards/), `${etape} avant les contrôles de checks`);
    const j = pas(shards, nomme);
    assert.ok(j > shards && j < pas(shards, /- name: Play the slice/) && j < checks, `${etape} avant la tranche de shards`);
  }
  const publier = pas(checks, /Publish the home screen captures/);
  assert.ok(publier > pas(checks, /run-checks\.mjs --aggregate-shards/), "la publication des captures reste après les contrôles");
  assert.match(
    sortie,
    /ia-first\.yml : replacé\(s\) dans la zone du projet : step Install diff-cover 10\.6\.0, step Install the app layer's dependencies, step Install the e2e browser \(Playwright Chromium\), step Publish the home screen captures\./,
  );
  assert.doesNotMatch(
    await sortieDe(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci: "github", tools: "claude" })),
    /replacé|réécrit hors/,
  );
  assert.equal(readFileSync(chemin, "utf8"), apres, "rejouer ne change rien");
});

test("QUA-283 : une étape d'un job du kit qu'on ne peut établir (ni d'une version livrée ni ajoutée) laisse le fichier tel quel et est nommée", async () => {
  const change = {
    "          fetch-depth: 0": "          fetch-depth: 1",
    "          ~/.local/bin/gitleaks version": "          ~/.local/bin/gitleaks version --verbose",
    "      - run: node .githooks/run-checks.mjs": "      - run: node .githooks/run-checks.mjs --verbose",
  };
  const vus = await conflit("github", () => `${WALK.map((l) => change[l] ?? l).join("\n")}\n`);
  assert.match(
    vus,
    /ia-first\.yml : clé\(s\) checks \(actions\/checkout@v7, Install gitleaks 8\.21\.2, Install diff-cover 10\.6\.0, .*node \.githooks\/run-checks\.mjs --verbose, Publish the home screen captures\) .*Rien n'a été changé/s,
  );
});

// Chaque version livrée sans balises (GitHub et GitLab, lues dans les étiquettes git) : ses empreintes sont dans la table,
// son fichier tel qu'installé est remis au gabarit sans conflit, et une étape ajoutée au job checks va dans la zone steps.
const RACINE = fileURLToPath(new URL("../../..", import.meta.url));
const LIVREES = ["v0.1.0", "v0.4.0", "v0.6.0", "v0.8.0"];
// Copies figées des gabarits livrés : la CI clone sans les étiquettes, `git show <version>:…` y échouerait.
const livre = (version, forge) => readFileSync(join(RACINE, "packages/drwil/test/ci-livres", `${version}.${forge}.yml`), "utf8");
const GABARITS = { github: "common/ci/github/.github/workflows/ia-first.yml", gitlab: "common/ci/gitlab/.gitlab-ci.yml" };
const AJOUT_CHECKS = {
  github: ["      - name: Étape du projet", "        run: npm run e2e"],
  gitlab: ["    - npm run e2e"],
};

test("QUA-283 : le CI de chaque version livrée sans balises est du kit ; une étape ajoutée au job checks va dans la zone steps", () => {
  for (const [forge, rel] of Object.entries(GABARITS)) {
    const gabarit = readFileSync(join(RACINE, "packages/drwil/templates", rel), "utf8");
    for (const version of LIVREES) {
      const ancien = livre(version, forge);
      for (const p of shippedPrints(forge, ancien))
        assert.ok(SHIPPED_CI[forge].includes(p), `${forge} ${version} : empreinte absente de SHIPPED_CI : ${p}`);
      const place = (texte) => placeProject(forge, gabarit, texte, SHIPPED_CI[forge]);
      assert.deepEqual(place(ancien), { content: gabarit, moved: [], conflicts: [] }, `${forge} ${version}`);
      const lignes = ancien.split("\n");
      const apres = lignes.findIndex((l) => /^\s+- (run: )?node \.githooks\/run-checks\.mjs$/.test(l));
      lignes.splice(apres + 1, 0, ...AJOUT_CHECKS[forge]);
      const r = place(lignes.join("\n"));
      const ajout = forge === "github" ? garde(AJOUT_CHECKS.github) : AJOUT_CHECKS.gitlab;
      assert.equal(r.content, avantFinSteps(gabarit, ajout), `${forge} ${version} avec une étape`);
      assert.deepEqual(r.moved, [forge === "github" ? "step Étape du projet" : "step npm run e2e"]);
    }
  }
});

// Zone de préparation (QUA-283) : un fichier balisé avant elle (zone `steps` de fin seule) garde sa zone `steps` telle
// quelle, jamais perdue ; dans un fichier sans balises, une étape ajoutée avant le pas du kit qui lance les contrôles va
// dans la préparation de checks et de shards, une étape d'après dans la zone de fin.
const sansZone = (texte, zone) =>
  texte.replace(new RegExp(`\\n\\s*# drwil-project-begin ${zone}\\n[\\s\\S]*?# drwil-project-end ${zone}`), "");

test("QUA-283 : un CI balisé sans zone de préparation (zone steps de fin seule) garde sa zone steps telle quelle et reçoit les zones de préparation", () => {
  for (const [forge, rel] of Object.entries(GABARITS)) {
    const gabarit = readFileSync(join(RACINE, "packages/drwil/templates", rel), "utf8");
    const ancien = avantFinSteps(["setup", "shard-setup", "shard-steps"].reduce(sansZone, gabarit), AJOUT_CHECKS[forge]);
    assert.doesNotMatch(ancien, /drwil-project-begin (setup|shard-)/);
    const r = placeProject(forge, gabarit, ancien, SHIPPED_CI[forge]);
    assert.deepEqual(r, { content: avantFinSteps(gabarit, AJOUT_CHECKS[forge]), moved: [], conflicts: [] }, forge);
    assert.deepEqual(placeProject(forge, gabarit, r.content, SHIPPED_CI[forge]).content, r.content, `${forge} : rejeu sans effet`);
  }
});

test("QUA-283 : sans balises, une étape ajoutée avant le pas du kit qui lance les contrôles va dans la préparation de checks et de shards", () => {
  for (const [forge, rel] of Object.entries(GABARITS)) {
    const gabarit = readFileSync(join(RACINE, "packages/drwil/templates", rel), "utf8");
    const lignes = livre("v0.8.0", forge).split("\n");
    const avant = lignes.findIndex((l) => /^\s+- (run: )?node \.githooks\/run-checks\.mjs$/.test(l));
    const prepa = forge === "github" ? ["      - name: Préparer", "        run: npm ci"] : ["    - npm ci"];
    lignes.splice(avant + 1, 0, ...AJOUT_CHECKS[forge]);
    lignes.splice(avant, 0, ...prepa);
    const r = placeProject(forge, gabarit, lignes.join("\n"), SHIPPED_CI[forge]);
    const g = forge === "github" ? garde : (x) => x;
    assert.equal(
      r.content,
      avantFin(avantFin(avantFinSteps(gabarit, g(AJOUT_CHECKS[forge])), "setup", g(prepa)), "shard-setup", prepa),
      forge,
    );
    assert.equal(r.moved.length, 2, forge);
  }
});

// Fichier balisé (0.11.1 à 0.11.3) : les étapes que le projet a mises dans un job du kit, hors zone, reviennent dans les zones de
// ce job (QUA-283). Une étape du kit retouchée revient au gabarit, sans emporter celles du projet. Une version livrée de plus : sa copie
// ici, sinon une étape que le gabarit n'a plus passerait pour celle du projet.
const BALISEES = ["v0.11.1", "v0.11.2", "v0.11.3"];
// La 0.11.1 livrait un commentaire dans ses zones, gardé tel quel comme toute zone : ôté ici, il masquerait la comparaison au gabarit.
const balisee = (version, forge) => livre(version, forge).replace(/^ *# [\w ]+ of the project: kept as they are.*\n/gm, "");
const gabaritDe = (forge) => readFileSync(join(RACINE, "packages/drwil/templates", GABARITS[forge]), "utf8");
const placer = (forge, texte) => placeProject(forge, gabaritDe(forge), texte, SHIPPED_CI[forge]);
const inserer = (texte, motif, lignes, decalage = 0) => {
  const l = texte.split("\n");
  const i = l.findIndex((x) => motif.test(x));
  assert.ok(i > 0, `${motif}`);
  l.splice(i + decalage, 0, ...lignes);
  return l.join("\n");
};
const PREPARER = [
  "      # Dépendances de l'application.",
  "      - name: Préparer (npm)",
  "        # Versions verrouillées.",
  "        run: npm ci",
];
const PUBLIER = ["      - name: Publier", "        uses: actions/upload-artifact@v4", "        with: { name: captures, path: captures }"];
const SECRETE = ["      - uses: actions/setup-python@v5"];

test("QUA-283 : fichier balisé de chaque version livrée : rien n'y est pris pour le projet, ses étapes sont connues", () => {
  for (const forge of ["github", "gitlab"])
    for (const version of BALISEES) {
      const ancien = balisee(version, forge);
      for (const p of shippedPrints(forge, ancien)) assert.ok(SHIPPED_CI[forge].includes(p), `${forge} ${version} : ${p}`);
      assert.deepEqual(placer(forge, ancien), { content: gabaritDe(forge), moved: [], conflicts: [] }, `${forge} ${version}`);
    }
});

test("QUA-283 : GitHub balisé, étapes du projet dans checks et dans le job des tranches, une étape du kit retouchée : replacées avant ou après les contrôles, dans leur job, rejeu sans effet", () => {
  for (const version of BALISEES) {
    let texte = balisee(version, "github");
    texte = inserer(texte, /- name: Play the slice/, [...PREPARER, ...SECRETE]);
    texte = inserer(texte, /^ {2}# The job the branch protection requires/, PUBLIER);
    texte = inserer(texte, /# Without gitleaks the secrets check/, PREPARER);
    texte = inserer(texte, /# drwil-project-begin steps/, PUBLIER);
    // Retouche d'étapes du kit : `cache: npm`, et un envoi d'artefact réglé autrement.
    texte = texte.replaceAll(/node-version: 24/g, "node-version: 22").replace("overwrite: true", "overwrite: false");
    const r = placer("github", texte);
    let attendu = avantFin(gabaritDe("github"), "shard-setup", [...PREPARER, ...SECRETE]);
    attendu = avantFin(attendu, "shard-steps", PUBLIER);
    attendu = avantFin(avantFin(attendu, "setup", garde(PREPARER)), "steps", garde(PUBLIER));
    assert.equal(r.content, attendu, version);
    assert.deepEqual(r.moved, [
      "step Préparer (npm)",
      "step Publier",
      "step Préparer (npm)",
      "step actions/setup-python@v5",
      "step Publier",
    ]);
    assert.equal(placer("github", r.content).content, r.content, "rejeu sans effet");
  }
});

test("QUA-283 : GitHub balisé, au doute l'étape n'est pas replacée : étape du kit renommée, action du kit retouchée ; une seconde action semblable est au projet", () => {
  const ancien = balisee("v0.11.1", "github");
  assert.deepEqual(placer("github", ancien.replace("- name: Play the slice", "- name: Jouer la tranche")).moved, []);
  // Sans nom, `upload-artifact` est aussi une étape du kit : retouchée, elle revient au gabarit ; en plus de celle du kit, elle est au projet.
  assert.deepEqual(placer("github", ancien.replace("path: .drwil/evidence/shards,", "path: ailleurs,")).moved, []);
  const seconde = ["      - uses: actions/upload-artifact@v4", "        with: { name: captures, path: captures }"];
  const r = placer("github", inserer(ancien, /^ {2}# The job the branch protection requires/, seconde));
  assert.deepEqual(zone(r.content, "shard-steps"), seconde);
  // Sans nom ni action : la commande seule est au projet.
  const nue = placer("github", inserer(ancien, /- name: Play the slice/, ["      - run: npm ci"]));
  assert.deepEqual(zone(nue.content, "shard-setup"), ["      - run: npm ci"]);
  // Une étape qui suit déjà le saut du plan est gardée telle quelle, sans conseiller de l'y ajouter.
  const suit = ["      - name: Préparer", "        if: needs.plan.outputs.skip != 'true'", "        run: npm ci"];
  const deja = placer("github", inserer(ancien, /# Without gitleaks the secrets check/, suit));
  assert.deepEqual([zone(deja.content, "setup"), deja.unguarded], [suit, undefined]);
  // Un job du kit sans zone (le plan) : comme avant, la mise à jour nomme ce qu'elle remplace.
  assert.deepEqual(placer("github", inserer(ancien, /- name: Plan the slices/, ["      - run: npm ci"])).moved, []);
});

test("QUA-283 : GitLab balisé, une ligne du projet dans le script d'un job du kit intact est replacée ; job retouché : comme avant", () => {
  for (const version of BALISEES) {
    const texte = inserer(balisee(version, "gitlab"), /# drwil-project-begin steps/, ["    - npm run e2e"]);
    const r = placer("gitlab", texte);
    assert.equal(r.content, avantFinSteps(gabaritDe("gitlab"), ["    - npm run e2e"]), version);
    assert.deepEqual(r.moved, ["step npm run e2e"]);
    const retouche = texte.replace(
      " node .githooks/run-checks.mjs --aggregate-shards",
      " node .githooks/run-checks.mjs --verbose --aggregate-shards",
    );
    assert.notEqual(retouche, texte);
    assert.deepEqual(placer("gitlab", retouche).moved, []);
  }
});

test("QUA-283 : la mise à jour dit les étapes replacées et ne les compte plus parmi les lignes perdues", async () => {
  const dir = await projetCi("github");
  const chemin = join(dir, FICHIER_CI.github);
  writeFileSync(chemin, inserer(balisee("v0.11.3", "github"), /- name: Restore the gitleaks archive/, PREPARER));
  const sortie = await sortieDe(() => init({ lang: "fr", targetDir: dir, name: "demo", git: false, ci: "github", tools: "claude" }));
  assert.match(sortie, /replacé\(s\) dans la zone du projet : step Préparer \(npm\)\./);
  assert.doesNotMatch(sortie, /réécrit hors[^\n]*Préparer/);
});
