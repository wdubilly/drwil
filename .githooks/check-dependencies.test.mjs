// Audit des dépendances livré à tout projet (QUA-389) ; un audit qui n'a pas pu tourner n'est jamais un succès (QUA-013).
// Les sorties sont celles relevées avec npm 10 et 11 et pip-audit 2.10, réduites aux champs lus.
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { itself, pythonInputs, run, severities } from "./check-dependencies.mjs";

const SCRIPT = fileURLToPath(new URL("./check-dependencies.mjs", import.meta.url));
let dossiers = [];
afterEach(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  dossiers = [];
});
function dossier(fichiers = {}) {
  const dir = mkdtempSync(join(tmpdir(), "drwil-audit-"));
  dossiers.push(dir);
  for (const [nom, contenu] of Object.entries(fichiers)) writeFileSync(join(dir, nom), contenu);
  return dir;
}

/** Sortie de `npm audit --json` pour les failles données ({ paquet: gravité }). */
function rapportNpm(failles) {
  const comptes = { info: 0, low: 0, moderate: 0, high: 0, critical: 0 };
  for (const g of Object.values(failles)) comptes[g] = (comptes[g] ?? 0) + 1;
  const vulnerabilities = Object.fromEntries(Object.entries(failles).map(([name, severity]) => [name, { name, severity }]));
  return JSON.stringify({ auditReportVersion: 2, vulnerabilities, metadata: { vulnerabilities: comptes } });
}
const rapportPython = (...dependencies) => JSON.stringify({ dependencies, fixes: [] });
const faille = (id, ghsa, ...fix_versions) => ({ id, fix_versions, aliases: ["CVE-2024-1", ...(ghsa ? [ghsa] : [])], description: "…" });

/** Lance l'audit de `cible` avec des outils simulés : `outil` répond pour npm ou pip-audit, `gravites` pour OSV. */
function auditer(cible, outil, { gravites = {}, appels = [], ...options } = {}) {
  const exec = (commande, args, o) => {
    appels.push([commande, ...args]);
    if (args.includes("--severities")) {
      assert.equal(o.env.NODE_USE_ENV_PROXY, "1", "le mandataire du poste est suivi");
      return { stdout: typeof gravites === "string" ? gravites : JSON.stringify(gravites) };
    }
    return typeof outil === "function" ? outil(args, o) : outil;
  };
  return run([cible], { env: {}, ...options, exec });
}
const npm = (stdout, options) => auditer(`npm:${dossier()}`, { stdout }, options);
const python = (stdout, options, fichiers = { "requirements.txt": "jinja2==2.10\n" }) =>
  auditer(`python:${dossier(fichiers)}`, { stdout, stderr: "" }, options);

test("QUA-389 : npm, aucune faille : vert ; moyenne ou faible : vert, affichée et comptée en avertissement", () => {
  const rien = npm(rapportNpm({}));
  assert.equal(rien.code, 0);
  assert.match(rien.lines[0], /^audit des dépendances \(npm, .+\) : aucune faille grave .* \(0 critical, 0 high, 0 moderate, 0 low\)$/);
  const moyennes = npm(rapportNpm({ b: "low", a: "moderate", c: "info" }));
  assert.equal(moyennes.code, 0);
  assert.match(
    moyennes.lines[0],
    /^\[ia-first-warning\] audit .* ; à corriger sans urgence — a \(moderate\), b \(low\) \(0 critical, 0 high, 1/,
  );
});

test("QUA-389 : npm, une faille grave ou critique bloque, au commit aussi, paquets nommés ; une gravité inconnue bloque", () => {
  const r = npm(rapportNpm({ zeta: "high", alpha: "critical", m: "moderate" }), { env: { DRWIL_HOOK: "pre-commit" } });
  assert.equal(r.code, 1);
  assert.match(
    r.lines[0],
    /^✗ audit .* : 2 faille\(s\) grave\(s\) .* — alpha \(critical\), zeta \(high\) ; à corriger sans urgence — m \(moderate\) \(1 critical, 1 high, 1 moderate, 0 low\)$/,
  );
  assert.match(npm(rapportNpm({ x: "extreme" })).lines[0], /^✗ .*x \(gravité non lue/);
  const sansListe = npm(JSON.stringify({ metadata: { vulnerabilities: { high: 2 } } }));
  assert.equal(sansListe.code, 1, "les comptes font foi quand la liste des paquets manque");
  assert.match(sansListe.lines[0], /npm \(high\) \(0 critical, 2 high, 0 moderate, 0 low\)$/);
});

test("QUA-389 : Python, la gravité de chaque faille est lue une fois par son identifiant public ; grave ou critique bloque", () => {
  const sortie = rapportPython(
    {
      name: "jinja2",
      version: "2.10",
      vulns: [faille("PYSEC-1", "GHSA-aaaa", "2.10.1"), faille("PYSEC-1", "GHSA-aaaa", "2.10.1"), faille("GHSA-bbbb", null, "2.11", "3.0")],
    },
    { name: "markupsafe", version: "3.0.4", vulns: [] },
  );
  const appels = [];
  const r = python(sortie, { gravites: { "GHSA-aaaa": "critical", "GHSA-bbbb": "moderate" }, appels });
  assert.equal(r.code, 1);
  assert.match(
    r.lines[0],
    /1 faille\(s\) .* — jinja2 2\.10 PYSEC-1 \(critical, corrigé en 2\.10\.1\) ; à corriger sans urgence — jinja2 2\.10 GHSA-bbbb \(moderate, corrigé en 2\.11, 3\.0\)$/,
  );
  assert.deepEqual(appels[0], ["pip-audit", "--format", "json", "--progress-spinner", "off", "-r", "requirements.txt"]);
  assert.deepEqual(appels[1].slice(-3), ["--severities", "GHSA-aaaa", "GHSA-bbbb"]);
  const moyenne = python(sortie, { gravites: { "GHSA-aaaa": "low", "GHSA-bbbb": "moderate" } });
  assert.equal(moyenne.code, 0);
  assert.match(moyenne.lines[0], /^\[ia-first-warning\] /);
});

test("QUA-389 : Python, une gravité qui ne se lit pas compte comme grave, et le dit", () => {
  const une = (v) => rapportPython({ name: "x", version: "1", vulns: [v] });
  for (const [sortie, gravites] of [
    [une(faille("PYSEC-1", "GHSA-aaaa")), {}],
    [une(faille("PYSEC-1", "GHSA-aaaa")), "pas du json"],
    [une(faille("PYSEC-1", "GHSA-aaaa")), { "GHSA-aaaa": "undefined" }],
    [une(faille("PYSEC-1", null)), {}],
    [une({ id: "PYSEC-1" }), {}],
  ]) {
    const r = python(sortie, { gravites });
    assert.equal(r.code, 1);
    assert.match(r.lines[0], /x 1 PYSEC-1 \(gravité non lue sur api\.osv\.dev, comptée comme grave\)$/);
  }
});

test("QUA-389 : Python, sans faille : vert ; un paquet inconnu du registre public est nommé, non audité", () => {
  const appels = [];
  const r = python(rapportPython({ name: "a", version: "1", vulns: [] }), { appels });
  assert.deepEqual([r.code, appels.length], [0, 1], "aucune gravité demandée");
  assert.doesNotMatch(r.lines[0], /ia-first-warning/);
  const prive = python(rapportPython({ name: "maison", skip_reason: "Dependency not found on PyPI" }));
  assert.equal(prive.code, 0);
  assert.match(prive.lines[0], /^\[ia-first-warning\] .*non audité\(s\) : maison$/);
});

test("QUA-389 : Python, ce que pip-audit lit : chaque requirements, le verrou pylock, le pyproject qui déclare des dépendances", () => {
  const projet = '[project]\nname = "x"\n';
  const reglages = "[tool.ruff]\n";
  for (const [fichiers, attendu] of [
    [{ "requirements.txt": "", "requirements-dev.txt": "" }, [["-r", "requirements-dev.txt", "-r", "requirements.txt"]]],
    [{ "requirements.txt": "", "pyproject.toml": reglages }, [["-r", "requirements.txt"]]],
    [{ "requirements.txt": "", "pyproject.toml": projet }, [["-r", "requirements.txt"], ["."]]],
    [{ "requirements-dev.txt": "", "pyproject.toml": reglages }, [["-r", "requirements-dev.txt"], ["."]]],
    [{ "pylock.toml": "", "pyproject.toml": projet }, [["--locked", "."]]],
    [{ "pyproject.toml": projet }, [["."]]],
    [{ "setup.py": "" }, []],
  ])
    assert.deepEqual(pythonInputs(dossier(fichiers)), attendu, JSON.stringify(fichiers));
});

test("QUA-389 : la gravité vient d'OSV ; une réponse en échec ou sans gravité laisse l'identifiant de côté", async () => {
  const reponses = { "GHSA-1": { database_specific: { severity: "HIGH" } }, "GHSA-2": {} };
  const demandes = [];
  const lire = async (url) => {
    demandes.push(url);
    const id = url.split("/").at(-1);
    if (!reponses[id]) throw new Error("injoignable");
    return { json: async () => reponses[id] };
  };
  assert.deepEqual(await severities(["GHSA-1", "GHSA-2", "GHSA-3"], lire), { "GHSA-1": "high" });
  assert.equal(demandes[0], "https://api.osv.dev/v1/vulns/GHSA-1");
});

test("QUA-389 : plusieurs cibles, une ligne chacune : une seule en échec fait échouer ; en anglais aussi", () => {
  const [a, b] = [dossier(), dossier({ "requirements.txt": "" })];
  const exec = (commande) => ({ stdout: commande === "npm" ? rapportNpm({ x: "high" }) : rapportPython(), stderr: "" });
  const r = run([`npm:${a}`, `python:${b}`], { env: {}, lang: "en", exec });
  assert.equal(r.code, 1);
  assert.match(r.lines[0], /^✗ dependency audit \(npm, .+\): 1 high or critical flaw\(s\) — x \(high\)/);
  assert.match(r.lines[1], /^dependency audit \(python, .+\): no high or critical flaw$/);
  const sortie = rapportPython({ name: "x", version: "1", vulns: [faille("PYSEC-1", null, "2")] }, { name: "own", skip_reason: "…" });
  assert.match(
    python(sortie, { lang: "en" }).lines[0],
    /x 1 PYSEC-1 \(severity not read on api\.osv\.dev, counted as high, fixed in 2\) ; unknown to the public registry, not audited: own$/,
  );
  assert.match(npm(rapportNpm({ m: "moderate" }), { lang: "en" }).lines[0], /to fix without urgency — m \(moderate\)/);
  assert.match(npm("{}", { lang: "en" }).lines[0], /not run: npm audit gave no result: unreadable output — run `npm audit` in this folder/);
  const absent = auditer(`python:${b}`, { error: new Error("ENOENT") }, { lang: "en" });
  assert.match(absent.lines[0], /not run: pip-audit missing or not launchable \(ENOENT\) — install it/);
});

const HORS_CI = { DRWIL_HOOK: "pre-commit" };
const REFUS = [{}, { CI: "true" }, { DRWIL_HOOK: "pre-push" }, { ...HORS_CI, CI: "true" }];
const REQUIS = { "requirements.txt": "" };
/** Réponse de `npm audit --json` quand l'appel au registre échoue. */
const echecNpm = (message) => ({ stdout: JSON.stringify({ message, error: { summary: "", detail: "" } }) });
const appelNpm = (cause) => echecNpm(`request to https://registry.npmjs.org/-/npm/v1/security/audits/quick failed, reason: ${cause}`);
/** pip-audit quand pip échoue : sa propre erreur ne dit pas pourquoi, seul le journal de pip (PIP_LOG) le dit. */
const echecPip = (cause, suite) => (_, o) => {
  const reprise = `2027-01-01T01:44:54,855 WARNING: Retrying (Retry(total=0, connect=None, read=None, redirect=None, status=None))`;
  const fin = suite ?? "2027-01-01T01:44:54,856 Could not fetch URL https://pypi.org/simple/wheel/: connection error: … - skipping";
  writeFileSync(o.env.PIP_LOG, `${reprise} after connection broken by '${cause}': /simple/wheel/\n${fin}\n`);
  return { stdout: "", stderr: "ERROR:pip_audit._cli:Failed to upgrade `pip`: ['/tmp/x/bin/python3', '-m', 'pip', 'install']\n" };
};
/** pip-audit sur un verrou pylock : il interroge pypi.org lui-même. */
const echecPylock = (erreur) => ({ stdout: "", stderr: `Traceback (most recent call last):\n  File "x"\nrequests.exceptions.${erreur}\n` });
const MAX = "HTTPSConnectionPool(host='pypi.org', port=443): Max retries exceeded with url: /pypi/a/1/json (Caused by";
const DNS = `NameResolutionError("HTTPSConnection(host='pypi.org', port=443): Failed to resolve 'pypi.org' ([Errno -3] Temporary failure)")`;
const REFUSEE = `NewConnectionError("HTTPSConnection(host='127.0.0.1', port=9): Failed to establish a new connection: [Errno 111] Connection refused")`;

test("QUA-013 : registre injoignable : « non exécuté », refusé en CI et à l'envoi, seul cas qui laisse passer un commit hors ligne", () => {
  for (const [nom, outil, fichiers, reponse] of [
    ["npm, nom non résolu", "npm", {}, appelNpm("getaddrinfo EAI_AGAIN registry.npmjs.org")],
    ["npm, nom inconnu", "npm", {}, appelNpm("getaddrinfo ENOTFOUND registry.npmjs.org")],
    ["npm, connexion refusée", "npm", {}, appelNpm("connect ECONNREFUSED 127.0.0.1:9")],
    ["npm, délai", "npm", {}, echecNpm("network timeout at: https://registry.npmjs.org/-/npm/v1/security/audits/quick")],
    ["pip, nom non résolu", "python", REQUIS, echecPip(DNS)],
    ["pip, connexion refusée", "python", REQUIS, echecPip(REFUSEE)],
    ["pylock, nom non résolu", "python", { "pylock.toml": "" }, echecPylock(`ConnectionError: ${MAX} ${DNS})`)],
    [
      "pylock, mandataire refusé",
      "python",
      { "pylock.toml": "" },
      echecPylock(`ProxyError: ${MAX} ProxyError('Unable to connect to proxy', ${REFUSEE}))`),
    ],
  ]) {
    const cible = `${outil}:${dossier(fichiers)}`;
    for (const env of REFUS) {
      const r = auditer(cible, reponse, { env });
      assert.equal(r.code, 1, `${nom} ${JSON.stringify(env)}`);
      assert.match(r.lines[0], /^✗ audit .* : non exécuté : registre injoignable \(hors ligne \?\) : ./, nom);
    }
    const commit = auditer(cible, reponse, { env: HORS_CI });
    assert.equal(commit.code, 0, nom);
    assert.match(commit.lines[0], /^\[ia-first-warning\] audit .* : non exécuté : registre injoignable/, nom);
  }
  assert.match(
    npm(appelNpm("connect ECONNREFUSED 127.0.0.1:9").stdout, { lang: "en" }).lines[0],
    /not run: registry unreachable \(offline\?\): request to/,
  );
});

test("QUA-013 : tout autre audit non exécuté refuse partout, au commit aussi, et dit quoi faire", () => {
  const introuvable = { error: new Error("spawn ENOENT") };
  const rejouer = /: sortie illisible — lancer `(npm audit|pip-audit -r requirements\.txt)` dans ce dossier/;
  for (const [nom, outil, fichiers, reponse, motif] of [
    ["mandataire npm 403", "npm", {}, echecNpm("403 Forbidden - POST https://registry.npmjs.org/… - ECONNREFUSED"), /: 403 Forbidden/],
    ["npm, autorité inconnue", "npm", {}, appelNpm("self-signed certificate in certificate chain"), /: request to .* self-signed/],
    ["npm, connexion coupée", "npm", {}, appelNpm("socket hang up"), /: request to .* socket hang up/],
    ["npm, portail", "npm", {}, echecNpm("invalid json response body at https://registry.npmjs.org/ reason: …"), /: invalid json/],
    ["erreur résumée", "npm", {}, { stdout: JSON.stringify({ error: { summary: "EUSAGE" } }) }, /: EUSAGE — lancer/],
    ["aucun résultat", "npm", {}, { stdout: "{}" }, rejouer],
    ["sortie npm illisible", "npm", {}, { stdout: "pas du json" }, rejouer],
    ["sortie absente", "npm", {}, {}, rejouer],
    ["verrou npm absent", "npm", {}, { stdout: JSON.stringify({ error: { code: "ENOLOCK" } }) }, /verrou absent.*--package-lock-only/],
    ["npm absent", "npm", {}, introuvable, /npm introuvable ou non lançable \(spawn ENOENT\) — l'installer avec Node\.js/],
    ["pip-audit absent", "python", REQUIS, introuvable, /pip-audit introuvable .*`pip install pip-audit`.* dans la CI$/],
    ["mandataire pip 403", "python", REQUIS, echecPip("OSError('Tunnel connection failed: 403 Non')"), /: ERROR:pip_audit.* — lancer/],
    ["pip, coupure passagère puis autre échec", "python", REQUIS, echecPip(DNS, "ERROR: ResolutionImpossible"), /: ERROR:pip_audit/],
    [
      "mandataire pylock 403",
      "python",
      { "pylock.toml": "" },
      echecPylock(`ProxyError: ${MAX} ProxyError('Unable to connect to proxy', OSError('Tunnel connection failed: 403 Non')))`),
      /: requests\.exceptions\.ProxyError/,
    ],
    [
      "requirements illisible",
      "python",
      REQUIS,
      { stdout: "", stderr: "WARNING:x\nERROR:pip_audit._cli:invalid specifier at line 1\n    ===\n    ^\n" },
      /: ERROR:pip_audit\._cli:invalid specifier at line 1 — lancer/,
    ],
    ["sortie Python illisible", "python", REQUIS, { stdout: "{}", stderr: "" }, rejouer],
    ["rien à lire", "python", { "setup.py": "" }, introuvable, /ni requirements\*\.txt/],
  ]) {
    const cible = `${outil}:${dossier(fichiers)}`;
    for (const env of [...REFUS, HORS_CI]) {
      const r = auditer(cible, reponse, { env });
      assert.equal(r.code, 1, `${nom} ${JSON.stringify(env)}`);
      assert.match(r.lines[0], /^✗ audit .* : non exécuté : /, nom);
      assert.match(r.lines[0], motif, nom);
    }
  }
});

test("QUA-013 : npm réglé hors ligne rend « aucune faille » sans rien demander : l'audit l'interroge quand même", () => {
  const appels = [];
  npm(rapportNpm({}), { appels });
  assert.deepEqual(appels, [["npm", "audit", "--json", "--offline=false"]]);
});

test("QUA-013 : le journal de pip lu par l'audit ne reste pas dans le dossier temporaire", () => {
  const journaux = [];
  const reponse = (args, o) => {
    journaux.push(o.env.PIP_LOG);
    return echecPip(DNS)(args, o);
  };
  auditer(`python:${dossier({ "requirements.txt": "", "pyproject.toml": "[project]\n" })}`, reponse);
  assert.equal(new Set(journaux).size, 2, "un journal par lancement");
  for (const j of journaux) assert.equal(existsSync(dirname(j)), false);
});

test("QUA-013 : une cible absente, mal écrite ou dont le dossier manque n'est jamais un audit réussi, au commit non plus", () => {
  for (const [cibles, motif] of [
    [[], /\(\?, \?\) : non exécuté : aucune cible lisible/],
    [["cargo:."], /\(\?, cargo:\.\) : non exécuté : aucune cible lisible/],
    [["npm:absent"], /\(npm, absent\) : non exécuté : dossier absent — corriger la cible/],
  ])
    for (const env of [{}, HORS_CI]) {
      const r = run(cibles, { env });
      assert.equal(r.code, 1);
      assert.match(r.lines[0], motif);
    }
  assert.match(run([], { env: {}, lang: "en" }).lines[0], /not run: no readable target/);
});

test("QUA-013 : en ligne de commande, sans npm : échec dit en clair, dans la langue du projet, au commit aussi", () => {
  const dir = dossier();
  const env = { ...process.env, PATH: "", Path: "" };
  for (const k of ["CI", "DRWIL_HOOK"]) delete env[k];
  const lancer = (plus) => spawnSync(process.execPath, [SCRIPT, "npm:."], { cwd: dir, encoding: "utf8", env: { ...env, ...plus } });
  const fr = lancer();
  assert.equal(fr.status, 1);
  assert.match(fr.stderr, /^✗ audit des dépendances \(npm, \.\) : non exécuté/);
  const commit = lancer(HORS_CI);
  assert.deepEqual([commit.status, commit.stdout], [1, ""]);
  assert.match(commit.stderr, /^✗ audit .* non exécuté/);
  mkdirSync(join(dir, ".drwil"));
  writeFileSync(join(dir, ".drwil/ia-first.json"), '{ "lang": "en" }');
  assert.match(lancer().stderr, /^✗ dependency audit \(npm, \.\): not run/);
});

test("QUA-013 : en ligne de commande, npm réel et registre injoignable : avertissement au commit, refus à l'envoi", () => {
  const dependencies = { minimist: "1.2.8" };
  const packages = { "": { name: "demo", dependencies }, "node_modules/minimist": { version: "1.2.8" } };
  const dir = dossier({
    "package.json": JSON.stringify({ name: "demo", dependencies }),
    "package-lock.json": JSON.stringify({ name: "demo", lockfileVersion: 3, packages }),
  });
  // Un port fermé ; `offline` compris, qui ferait répondre à npm « aucune faille » sans rien demander.
  const env = { ...process.env, npm_config_registry: "http://127.0.0.1:9", npm_config_fetch_retries: "0", npm_config_offline: "true" };
  delete env.CI;
  const lancer = (DRWIL_HOOK) =>
    spawnSync(process.execPath, [SCRIPT, "npm:."], { cwd: dir, encoding: "utf8", env: { ...env, DRWIL_HOOK } });
  const commit = lancer("pre-commit");
  assert.deepEqual([commit.status, commit.stderr], [0, ""]);
  assert.match(commit.stdout, /^\[ia-first-warning\] audit .* non exécuté : registre injoignable/);
  const envoi = lancer("pre-push");
  assert.deepEqual([envoi.status, envoi.stdout], [1, ""]);
  assert.match(envoi.stderr, /^✗ audit .* non exécuté : registre injoignable/);
});

test("QUA-389 : en ligne de commande, la lecture des gravités sans réseau rend une liste vide, jamais une faille rassurante", () => {
  const env = {
    ...process.env,
    NODE_USE_ENV_PROXY: "1",
    HTTPS_PROXY: "http://127.0.0.1:9",
    https_proxy: "http://127.0.0.1:9",
    NO_PROXY: "",
  };
  const r = spawnSync(process.execPath, [SCRIPT, "--severities", "GHSA-462w-v97r-4m45"], {
    encoding: "utf8",
    env: { ...env, no_proxy: "" },
  });
  assert.deepEqual([r.status, r.stdout.trim()], [0, "{}"], r.stderr);
});

test("QUA-389 : l'audit se relance par son fichier, ou par le fichier commun des hooks et son nom quand il y est assemblé", () => {
  assert.deepEqual(itself(join("p", ".githooks", "check-dependencies.mjs")), [join("p", ".githooks", "check-dependencies.mjs")]);
  assert.deepEqual(itself(join("p", ".githooks", "drwil.mjs")), [join("p", ".githooks", "drwil.mjs"), "check-dependencies"]);
});
