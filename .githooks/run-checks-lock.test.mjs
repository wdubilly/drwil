// QUA-396 : une seule passe de contrôles à la fois dans un dossier, sur de vrais processus et de vrais verrous.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, afterEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { discard, LOCK, socketPath, takePass } from "./run-checks-lock.mjs";

// Voir scope-gate.test.mjs : des GIT_* hérités feraient agir les tests sur le dépôt qui les lance. Le verrou de la passe qui joue ces tests
// n'est pas le leur.
for (const nom of Object.keys(process.env)) if (nom.startsWith("GIT_") || nom === "DRWIL_PASS_LOCK") delete process.env[nom];

const SCRIPT = fileURLToPath(new URL("./run-checks.mjs", import.meta.url));
const MODULE = new URL("./run-checks-lock.mjs", import.meta.url).href;
const base = mkdtempSync(join(tmpdir(), "drwil-verrou-"));
after(() => rmSync(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
// Tués à la fin de chaque test, même en échec : un enfant qui reste empêcherait ce fichier de finir.
let enfants = [];
afterEach(() => {
  for (const e of enfants) e.kill("SIGKILL");
  enfants = [];
});
const vivant = (code, env = {}) => {
  enfants.push(spawn(process.execPath, ["-e", code], { stdio: "ignore", env: { ...process.env, ...env } }));
  return enfants.at(-1);
};
const PASSES = ".drwil/evidence/passe";
const PID_MORT = spawnSync(process.execPath, ["-e", "0"]).pid;
const json = (v) => JSON.stringify(v);

function poser(racine, f, texte) {
  mkdirSync(dirname(join(racine, f)), { recursive: true });
  writeFileSync(join(racine, f), texte);
}
const lire = (racine, f) => (existsSync(join(racine, f)) ? readFileSync(join(racine, f), "utf8") : "");

/** Projet temporaire dont le seul contrôle écrit une lettre, puis dure `ms`. */
function projet({ ms = 0, lang = "fr" } = {}) {
  const racine = mkdtempSync(join(base, "projet-"));
  const run = `node -e "require('fs').appendFileSync('joue.txt','x');setTimeout(()=>{},${ms})"`;
  poser(racine, ".drwil/ia-first.json", json({ lang, checks: [{ id: "long", name: "long", run }] }));
  for (const n of ["docs", "contract-tests", "architecture"]) poser(racine, `.githooks/check-${n}.mjs`, "");
  spawnSync("git", ["init", "-q", "-b", "travail"], { cwd: racine });
  return racine;
}
const environnement = (racine, env) => ({
  ...process.env,
  CI: "",
  DRWIL_HOOK: "",
  DRWIL_PUSH_REFS: "",
  DRWIL_PUSH_TAGS_ONLY: "",
  DRWIL_PUSH_NO_BRANCH: "",
  DRWIL_ROOT: racine,
  ...env,
});
/** Une passe, jusqu'à sa fin : `{ code, sortie }`. */
function passe(racine, env = {}) {
  const enfant = spawn(process.execPath, [SCRIPT], { cwd: racine, env: environnement(racine, env) });
  let sortie = "";
  for (const flux of [enfant.stdout, enfant.stderr]) flux.on("data", (d) => (sortie += d));
  return new Promise((resolve) => enfant.on("close", (code) => resolve({ code, sortie })));
}
async function jusqua(vrai) {
  for (let n = 0; n < 1500 && !vrai(); n++) await new Promise((r) => setTimeout(r, 20));
  assert.ok(vrai(), "jamais arrivé en 30 s");
}

test("QUA-396 : deux passes lancées ensemble dans le même dossier : l'une est jouée, l'autre refusée aussitôt, en clair, sans rien jouer", async () => {
  const racine = projet({ ms: 2500 });
  const fins = await Promise.all([passe(racine), passe(racine, { DRWIL_HOOK: "pre-commit" })]);
  const [jouee, refusee] = fins.sort((a, b) => a.code - b.code);
  assert.deepEqual([jouee.code, refusee.code], [0, 1], jouee.sortie + refusee.sortie);
  assert.match(
    refusee.sortie,
    /^\[ia-first\] ✗ une autre passe de contrôles tourne déjà dans ce dossier \(processus \d+, depuis [^)]+\) : rien n'est joué ici/,
  );
  assert.equal(lire(racine, "joue.txt"), "x", "une seule des deux a joué");
  assert.ok(!existsSync(join(racine, LOCK)), "verrou rendu à la fin");
  assert.equal((await passe(racine)).code, 0);
});

test("QUA-396 : tant qu'une passe tourne, même occupée, une autre est refusée, en CI et en anglais aussi, et ne touche aucun de ses fichiers", async () => {
  const racine = projet({ lang: "en" });
  const env = { DRWIL_PASS_ID: "premiere" };
  const tour = await takePass(racine, "en", env);
  poser(racine, `${PASSES}/premiere/resultat.json`, "{}");
  for (const CI of ["", "1"]) {
    // spawnSync : ce processus, bloqué, ne répond pas ; le système répond pour lui.
    const r = spawnSync(process.execPath, [SCRIPT], { cwd: racine, encoding: "utf8", env: environnement(racine, { CI }) });
    assert.equal(r.status, 1);
    assert.match(r.stdout, new RegExp(`another pass of checks is already running in this folder \\(process ${process.pid}, since `));
  }
  assert.equal(lire(racine, `${PASSES}/premiere/resultat.json`), "{}");
  assert.equal(lire(racine, "joue.txt") + lire(racine, ".drwil/evidence/run-checks.log"), "");
  tour.release();
  assert.equal(env.DRWIL_PASS_LOCK, undefined);
  assert.deepEqual(readdirSync(join(racine, PASSES)), [], "à sa fin, elle efface son dossier");
  const suivante = await takePass(racine, "en", env);
  assert.equal(suivante.busy, undefined);
  suivante.release();
});

test("QUA-396 : le verrou retire à sa fin les dossiers qu'il a créés, vides seulement ; un dossier d'avant ou qui sert reste", async () => {
  const neuf = (...dossiers) => {
    const racine = mkdtempSync(join(base, "neuf-"));
    for (const d of dossiers) mkdirSync(join(racine, d), { recursive: true });
    return racine;
  };
  const reste = (racine) => readdirSync(racine, { recursive: true }).map((f) => f.replaceAll("\\", "/"));
  for (const [avant, pendant, attendu] of [
    [[], null, []],
    [[".drwil"], null, [".drwil"]],
    [[".drwil/evidence"], null, [".drwil", ".drwil/evidence"]],
    [[], ".drwil/autre.txt", [".drwil", ".drwil/autre.txt"]],
    [[], ".drwil/evidence/preuve.json", [".drwil", ".drwil/evidence", ".drwil/evidence/preuve.json"]],
  ]) {
    const racine = neuf(...avant);
    const tour = await takePass(racine, "fr", {});
    assert.ok(existsSync(join(racine, LOCK)));
    if (pendant) poser(racine, pendant, "");
    tour.release();
    assert.deepEqual(reste(racine).sort(), attendu, json([avant, pendant]));
    // Rendu deux fois : ce qui a été recréé depuis n'est plus à lui.
    mkdirSync(join(racine, ".drwil/evidence"), { recursive: true });
    tour.release();
    assert.ok(existsSync(join(racine, ".drwil/evidence")));
  }
  // Sans appel à release : à l'arrêt du processus.
  const racine = neuf();
  const code = `import(${json(MODULE)}).then((m) => m.takePass(${json(racine)})).then(() => process.exit(require("fs").existsSync(${json(join(racine, LOCK))}) ? 0 : 1))`;
  assert.equal(spawnSync(process.execPath, ["-e", code]).status, 0);
  assert.deepEqual(reste(racine), []);
});

test("QUA-396 : une passe qui arrive pendant qu'une autre retire le dossier le recrée : chacune prend le verrou ou est refusée, sans erreur", async () => {
  const racine = mkdtempSync(join(base, "course-"));
  const code = `import(${json(MODULE)}).then(async (m) => {
    for (let n = 0; n < 300; n++) {
      const env = {};
      const tour = await m.takePass(${json(racine)}, "fr", env);
      if (!tour.busy && !env.DRWIL_PASS_LOCK) process.exit(3);
      tour.release?.();
    }
  })`;
  const fins = [1, 2, 3].map(() => new Promise((r) => vivant(code).on("close", r)));
  assert.deepEqual(await Promise.all(fins), [0, 0, 0]);
  assert.ok(!existsSync(join(racine, LOCK)));
});

test("QUA-396 : un contrôle de contrat n'efface pas le dossier d'une autre passe tant qu'un verrou est tenu", async () => {
  const racine = projet();
  poser(racine, "a.test.mjs", 'import { test } from "node:test"; test("APP-001 : a", () => {});\n');
  const jouer = () =>
    spawnSync(
      process.execPath,
      [fileURLToPath(new URL("./contract-tests.mjs", import.meta.url)), "--runner", "node", "APP-001", "a.test.mjs"],
      {
        cwd: racine,
        env: { ...process.env, DRWIL_PASS_ID: "seconde" },
      },
    );
  const tour = await takePass(racine, "fr", { DRWIL_PASS_ID: "premiere" });
  poser(racine, `${PASSES}/premiere/resultat.json`, "{}");
  assert.equal(jouer().status, 0);
  assert.deepEqual(readdirSync(join(racine, PASSES)).sort(), ["premiere", "seconde"]);
  tour.release();
  poser(racine, `${PASSES}/ancienne/resultat.json`, "{}");
  assert.equal(jouer().status, 0);
  assert.deepEqual(readdirSync(join(racine, PASSES)), ["seconde"]);
});

test("QUA-396 : une passe tuée ne bloque pas la suivante,qui efface ce qu'elle a laissé", {
  skip: process.platform === "win32" && "sous Windows, le tube nommé disparaît avec son processus",
}, async () => {
  const racine = projet();
  const code = `import(${json(MODULE)}).then((m) => m.takePass(${json(racine)})).then(() => setInterval(() => {}, 1000))`;
  const tuee = vivant(code, { DRWIL_PASS_ID: "tuee" });
  await jusqua(() => lire(racine, LOCK).endsWith("}"));
  const { socket } = JSON.parse(lire(racine, LOCK));
  poser(racine, `${PASSES}/tuee/resultat.json`, "{}");
  assert.equal((await passe(racine)).code, 1, "vivante : refusée");
  tuee.kill("SIGKILL");
  await new Promise((r) => tuee.on("close", r));
  assert.ok(existsSync(socket) && existsSync(join(racine, LOCK)), "elle n'a rien pu ranger");
  const r = await passe(racine);
  assert.equal(r.code, 0, r.sortie);
  assert.deepEqual([existsSync(socket), existsSync(join(racine, LOCK)), readdirSync(join(racine, PASSES))], [false, false, []]);
});

test("QUA-396 : la passe qu'un contrôle relance dans le même dossier fait partie de la première : ni refusée, ni nettoyage de ses fichiers", async () => {
  const racine = projet();
  const env = { DRWIL_PASS_ID: "dehors" };
  const tour = await takePass(racine, "fr", env);
  poser(racine, `${PASSES}/dehors/resultat.json`, "{}");
  const r = await passe(racine, { DRWIL_PASS_LOCK: env.DRWIL_PASS_LOCK });
  assert.equal(r.code, 0, r.sortie);
  assert.ok(existsSync(join(racine, LOCK)));
  assert.deepEqual(readdirSync(join(racine, PASSES)), ["dehors"]);
  // Dans un autre dossier, elle prend le verrou de celui-là, puis rend à la commande celui dont elle vient.
  const ailleurs = { DRWIL_PASS_LOCK: env.DRWIL_PASS_LOCK };
  const autre = await takePass(projet(), "fr", ailleurs);
  assert.notEqual(ailleurs.DRWIL_PASS_LOCK, env.DRWIL_PASS_LOCK);
  autre.release();
  assert.equal(ailleurs.DRWIL_PASS_LOCK, env.DRWIL_PASS_LOCK);
  tour.release();
});

test("QUA-396 : un verrou dont le socket ne répond plus est repris, même si son numéro de processus vit ; sans socket à interroger, le numéro récent décide", async () => {
  const at = new Date().toISOString();
  const vieux = new Date(Date.now() - 7 * 3600_000).toISOString();
  const fichier = join(base, "fichier");
  writeFileSync(fichier, "");
  const { pid } = vivant("setInterval(() => {}, 1000)");
  const mort = join(base, "drwil-pass-0123456789abcdef.sock");
  for (const [nom, verrou, pris] of [
    ["numéro redonné à un autre programme", { socket: mort, pid, at }, true],
    ["sans socket, processus vivant", { socket: null, pid, at }, false],
    ["sans socket, processus vivant, verrou ancien", { socket: null, pid, at: vieux }, true],
    ["sans socket, processus mort", { socket: null, pid: PID_MORT, at }, true],
    ["sans socket, son propre numéro après un redémarrage", { socket: null, pid: process.pid, at }, true],
    // Sous Windows, ce chemin impossible est dit absent : la passe est alors morte, comme pour un tube disparu.
    ["socket impossible à interroger, processus vivant", { socket: join(fichier, "x.sock"), pid, at }, process.platform === "win32"],
    ["écriture jamais finie", null, true],
  ]) {
    const racine = projet();
    poser(racine, LOCK, verrou ? json({ id: "ancien", ...verrou }) : "{");
    const tour = await takePass(racine, "fr", {});
    assert.equal(!tour.busy, pris, nom);
    const garde = JSON.parse(lire(racine, LOCK));
    assert.deepEqual(pris ? garde.pid : garde.id, pris ? process.pid : "ancien", nom);
    tour.release?.();
    assert.equal(existsSync(join(racine, LOCK)), !pris, nom);
  }
});

test("QUA-396 : sans socket à interroger, le processus d'un autre compte est dit vivant", async (t) => {
  t.mock.method(process, "kill", () => {
    throw Object.assign(new Error("refusé"), { code: "EPERM" });
  });
  const racine = projet();
  poser(racine, LOCK, json({ id: "autre", socket: null, pid: 1, at: new Date().toISOString() }));
  assert.match((await takePass(racine, "fr", {})).busy, /processus 1,/);
});

test("QUA-396 : deux passes qui reprennent le même verrou mort : celle qui arrive trop tard rend à l'autre le sien", () => {
  const racine = projet();
  const fichier = join(racine, LOCK);
  poser(racine, LOCK, "celui de l'autre");
  discard(fichier, { text: "le mort" });
  assert.equal(lire(racine, LOCK), "celui de l'autre");
  discard(fichier, { text: "celui de l'autre" });
  discard(fichier, { text: "déjà parti" });
  assert.deepEqual(readdirSync(dirname(fichier)), [], "rien ne traîne");
});

test("QUA-396 : un verrou impossible à prendre, ou un dossier impossible à effacer, n'arrête pas les contrôles", async () => {
  const racine = projet();
  // Un dossier à la place du verrou : ni lisible, ni remplaçable. Un octet nul : un nom que le système refuse d'effacer.
  poser(racine, `${LOCK}/x`, "");
  const env = { DRWIL_PASS_ID: "a\0b" };
  const tour = await takePass(racine, "fr", env);
  assert.deepEqual([tour.busy, env.DRWIL_PASS_LOCK], [undefined, undefined]);
  tour.release();
  assert.ok(existsSync(join(racine, LOCK, "x")));
});

test("QUA-396 : le socket a un chemin court partout, un tube nommé sous Windows ; refusé par le système, le verrou tient par son numéro", {
  skip: process.platform === "win32" && "le dossier temporaire n'entre pas dans le nom d'un tube",
}, async () => {
  assert.equal(socketPath("a", "win32"), "\\\\.\\pipe\\drwil-pass-a");
  assert.equal(socketPath("a", "darwin", "/var/folders/ab/T"), "/var/folders/ab/T/drwil-pass-a.sock");
  assert.equal(socketPath("a", "linux", `/tmp/${"x".repeat(80)}`), "/tmp/drwil-pass-a.sock");
  const { TMPDIR } = process.env;
  const racine = projet();
  process.env.TMPDIR = "/nulle-part";
  const tour = await takePass(racine, "fr", {});
  process.env.TMPDIR = TMPDIR ?? tmpdir();
  if (TMPDIR === undefined) delete process.env.TMPDIR;
  const verrou = JSON.parse(lire(racine, LOCK));
  assert.deepEqual([verrou.socket, verrou.pid], [null, process.pid]);
  assert.equal((await passe(racine)).code, 1);
  tour.release();
});
