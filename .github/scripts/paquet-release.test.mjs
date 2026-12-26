// Tests du paquet joint à une release publiée sans lui (QUA-350 à QUA-355) : le script sur un vrai dépôt git
// temporaire avec `gh` et `npm` simulés, puis le workflow qui doit s'en servir — un script juste mais non branché ne prouve rien.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { joindrePaquet, Refus, systemesVerts } from "./paquet-release.mjs";

const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const OS = ["ubuntu-latest", "windows-latest", "macos-latest"];
const NOM = "drwil-1.2.3.tgz";
const DEPOT = "essai/depot";

const temporaires = [];
after(() => {
  for (const d of temporaires) rmSync(d, { recursive: true, force: true });
});
const tmp = () => {
  const d = mkdtempSync(join(tmpdir(), "paquet-release-test-"));
  temporaires.push(d);
  return d;
};
const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
const ecrire = (racine, chemin, contenu) => {
  mkdirSync(dirname(join(racine, chemin)), { recursive: true });
  writeFileSync(join(racine, chemin), contenu);
};

/** Dépôt dont le tag v1.2.3 est suivi d'un autre commit : construire sur HEAD au lieu du tag se verrait. */
function depot({ version = "1.2.3", exiges = OS } = {}) {
  const racine = tmp();
  git(racine, "init", "-q", "-b", "master");
  git(racine, "config", "user.email", "test@example.invalid");
  git(racine, "config", "user.name", "Test");
  ecrire(racine, ".drwil/ia-first.json", JSON.stringify({ release: { requiredOs: exiges } }));
  ecrire(racine, "packages/drwil/package.json", JSON.stringify({ name: "drwil", version }));
  ecrire(racine, "contenu.txt", "au tag");
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "-m", "version");
  git(racine, "tag", "-a", "v1.2.3", "-m", "v1.2.3");
  ecrire(racine, "contenu.txt", "après le tag");
  git(racine, "commit", "-q", "-am", "suite");
  return { racine, commit: git(racine, "rev-parse", "v1.2.3^{commit}") };
}

const job = (os, { conclusion = "success", etapes = "success", nom = `kit-tests (${os}) (push)` } = {}) => ({
  name: nom,
  conclusion,
  labels: [os],
  steps: [{ name: "Set up job", conclusion: "success" }, ...["npm ci", "npm test"].map((name) => ({ name, conclusion: etapes }))],
});
const runCi = (commit, plus = {}) => ({
  id: 7,
  head_branch: "v1.2.3",
  head_sha: commit,
  status: "completed",
  conclusion: "success",
  created_at: "2026-01-01T00:00:00Z",
  html_url: "https://exemple.invalid/7",
  ...plus,
});

/**
 * Forge simulée. `ci` : à chaque lecture de la CI, la liste de runs suivante (la dernière se répète ; une Error est
 * levée). `assets` : ceux de la release ; `apresCi` les change pendant l'attente.
 */
function forge({ racine, ci = [], jobs = OS.map((o) => job(o)), assets = [], apresCi = () => {} }) {
  const etat = { assets, joints: [], lectures: 0, envNpm: [], messages: [], pauses: 0, horloge: 0 };
  const run = (commande, args, options = {}) => {
    if (commande === "git") return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], ...options });
    if (commande === "npm") {
      etat.envNpm.push(options.env);
      if (args[0] === "ci") return "";
      assert.equal(args[0], "pack");
      const source = readFileSync(join(options.cwd, "contenu.txt"), "utf8");
      writeFileSync(join(args[args.indexOf("--pack-destination") + 1], NOM), source);
      return `${NOM}\n`;
    }
    assert.equal(commande, "gh");
    if (args[0] === "release") {
      assert.deepEqual([args[1], args[2], ...args.slice(4)], ["upload", "v1.2.3", "--repo", DEPOT]);
      etat.joints.push(readFileSync(args[3], "utf8"));
      return "";
    }
    assert.equal(args.length, 2, "gh api en lecture seule");
    const chemin = args[1];
    if (chemin === `repos/${DEPOT}/releases/tags/v1.2.3`) return JSON.stringify({ assets: etat.assets });
    if (chemin.startsWith(`repos/${DEPOT}/actions/workflows/ia-first.yml/runs?`)) {
      const lu = ci[Math.min(etat.lectures++, ci.length - 1)] ?? [];
      if (lu instanceof Error) throw lu;
      return JSON.stringify({ workflow_runs: lu });
    }
    if (chemin.startsWith(`repos/${DEPOT}/actions/runs/7/jobs?`)) {
      apresCi(etat);
      return JSON.stringify({ jobs });
    }
    throw new Error(`appel gh inattendu : ${args.join(" ")}`);
  };
  const joindre = (tag = "v1.2.3") =>
    joindrePaquet({
      tag,
      depot: DEPOT,
      racine,
      run,
      dire: (m) => etat.messages.push(m),
      pause: async (ms) => {
        etat.pauses++;
        etat.horloge += ms;
      },
      maintenant: () => etat.horloge,
    });
  return { etat, joindre };
}

test("QUA-350 : une release sans paquet reçoit celui construit sur le commit de son tag, empreinte affichée, sans jeton donné à npm", async (t) => {
  const { racine, commit } = depot();
  const avant = process.env.GH_TOKEN;
  process.env.GH_TOKEN = "jeton-factice";
  t.after(() => {
    if (avant === undefined) delete process.env.GH_TOKEN;
    else process.env.GH_TOKEN = avant;
  });
  const { etat, joindre } = forge({ racine, ci: [[runCi(commit)]], assets: [{ name: "autre.txt", state: "uploaded" }] });
  assert.equal(await joindre(), "joint");
  assert.deepEqual(etat.joints, ["au tag"]);
  const empreinte = createHash("sha256").update("au tag").digest("hex");
  assert.ok(etat.messages.some((m) => m.includes(`sha256:${empreinte}`) && m.includes(commit)));
  assert.equal(etat.envNpm.length, 2);
  for (const env of etat.envNpm) {
    assert.ok(env.PATH ?? env.Path, "npm garde le reste de l'environnement");
    assert.ok(!("GH_TOKEN" in env) && !("GITHUB_TOKEN" in env));
  }
  assert.equal(git(racine, "worktree", "list").split("\n").length, 1, "la copie de construction est retirée");
});

test("QUA-351 : une release qui porte déjà le paquet n'est pas touchée, sans lire la CI ni construire", async () => {
  const { racine } = depot();
  const { etat, joindre } = forge({ racine, assets: [{ name: NOM, state: "uploaded", digest: "sha256:abc" }] });
  assert.equal(await joindre(), "présent");
  assert.deepEqual([etat.joints, etat.lectures, etat.envNpm], [[], 0, []]);
  assert.match(etat.messages.join("\n"), /déjà sur la release v1\.2\.3 : rien n'est modifié \(sha256:abc\)/);
});

test("QUA-351 : un paquet joint par quelqu'un d'autre pendant l'attente est gardé, jamais doublé", async () => {
  const { racine, commit } = depot();
  const apresCi = (etat) => {
    etat.assets = [{ name: NOM, state: "uploaded" }];
  };
  const { etat, joindre } = forge({ racine, ci: [[runCi(commit)]], apresCi });
  assert.equal(await joindre(), "présent");
  assert.deepEqual(etat.joints, []);
});

test("QUA-351 : un envoi resté incomplet à ce nom n'est ni remplacé ni annoncé présent", async () => {
  const { racine } = depot();
  const { etat, joindre } = forge({ racine, assets: [{ name: NOM, state: "starter" }] });
  await assert.rejects(joindre(), (e) => e instanceof Refus && /incomplet/.test(e.message));
  assert.deepEqual(etat.joints, []);
});

test("QUA-352 : un tag dont la version n'est pas celle du paquet ne reçoit rien, et le refus dit les deux", async () => {
  const { racine, commit } = depot({ version: "1.2.4" });
  const { etat, joindre } = forge({ racine, ci: [[runCi(commit)]] });
  await assert.rejects(joindre(), (e) => e instanceof Refus && /v1\.2\.3.*1\.2\.4.*package\.json/.test(e.message));
  assert.deepEqual([etat.joints, etat.envNpm], [[], []]);
});

test("QUA-352 : un tag qui n'est pas vX.Y.Z est refusé avant toute commande", async () => {
  const { racine } = depot();
  const run = () => assert.fail("aucune commande ne doit partir");
  for (const tag of ["v1.2.3-rc.1", "1.2.3", "--help", "v1.2.3\n::notice::x", "$(id)", "", undefined])
    await assert.rejects(
      joindrePaquet({ tag, depot: DEPOT, racine, run }),
      (e) => e instanceof Refus && !e.message.includes("\n"),
      String(tag),
    );
});

test("QUA-353 : le job attend la CI du tag (absente, illisible, en cours), puis joint le paquet", async () => {
  const { racine, commit } = depot();
  const enCours = runCi(commit, { status: "in_progress", conclusion: null });
  // Les runs d'une branche ou d'un autre commit, même verts, ne sont pas la CI du tag.
  const etrangers = [runCi(commit, { head_branch: "master" }), runCi("f".repeat(40))];
  const { etat, joindre } = forge({ racine, ci: [[], etrangers, new Error("HTTP 502"), [enCours], [runCi(commit)]] });
  assert.equal(await joindre(), "joint");
  assert.deepEqual([etat.lectures, etat.pauses, etat.joints.length], [5, 4, 1]);
  const dits = etat.messages.join("\n");
  for (const attendu of [/aucune CI pour v1\.2\.3/, /CI illisible/, /CI en cours/, /CI du tag verte/]) assert.match(dits, attendu);
});

test("QUA-353 : une CI du tag rouge ou annulée ne joint rien, même après un ancien passage vert", async () => {
  for (const conclusion of ["failure", "cancelled", "timed_out"]) {
    const { racine, commit } = depot();
    const ancien = runCi(commit, { created_at: "2025-12-31T00:00:00Z" });
    const { etat, joindre } = forge({ racine, ci: [[ancien, runCi(commit, { conclusion })]] });
    await assert.rejects(joindre(), (e) => e instanceof Refus && e.message.includes(conclusion));
    assert.deepEqual([etat.joints, etat.envNpm], [[], []]);
  }
});

test("QUA-353 : un système exigé qui n'a pas vraiment joué la suite ne joint rien, et il est nommé", async () => {
  const autres = [job(OS[0]), job(OS[1])];
  for (const macos of [
    [],
    [job("macos-latest", { etapes: "skipped" })],
    [job("macos-latest", { nom: "autre job" })],
    [{ ...job("ubuntu-latest"), name: "kit-tests (macos-latest)" }],
  ]) {
    const { racine, commit } = depot();
    const { etat, joindre } = forge({ racine, ci: [[runCi(commit)]], jobs: [...autres, ...macos] });
    await assert.rejects(joindre(), (e) => e instanceof Refus && /non jouée sur macos-latest/.test(e.message));
    assert.deepEqual(etat.joints, []);
  }
  assert.deepEqual([...systemesVerts(OS.map((o) => job(o)))], OS);
});

test("QUA-353 : une CI jamais verte finit en échec à la limite, et aucun système exigé est un refus", async () => {
  const { racine } = depot();
  const { etat, joindre } = forge({ racine, ci: [[]] });
  await assert.rejects(joindre(), (e) => e instanceof Refus && /toujours pas verte après 90 minutes : aucune CI/.test(e.message));
  assert.deepEqual(etat.joints, []);
  await assert.rejects(
    forge({ racine: depot({ exiges: [] }).racine }).joindre(),
    (e) => e instanceof Refus && /requiredOs/.test(e.message),
  );
});

const posix = { skip: process.platform === "win32" ? "outils factices en scripts sh" : false };

test("QUA-354 : lancé avec un tag déjà publié, le script joint le paquet ; un refus sort en échec avec sa raison", posix, () => {
  const { racine, commit } = depot();
  // Le script et ce qu'il importe, à leur place dans le dépôt d'essai : il lit la racine de son propre emplacement.
  for (const f of [".githooks", ".github/scripts/paquet-release.mjs"]) cpSync(join(RACINE, f), join(racine, f), { recursive: true });
  const outils = tmp();
  const outil = (nom, corps) => {
    writeFileSync(join(outils, nom), `#!/bin/sh\n${corps}\n`);
    chmodSync(join(outils, nom), 0o755);
  };
  outil(
    "gh",
    `echo "$*" >> "${outils}/gh.log"
case "$*" in
  *releases/tags/v1.2.3) echo '{"assets":[]}' ;;
  *ia-first.yml/runs*) echo '${JSON.stringify({ workflow_runs: [runCi(commit)] })}' ;;
  *runs/7/jobs*) echo '${JSON.stringify({ jobs: OS.map((o) => job(o)) })}' ;;
  "release upload"*) ;;
  *) exit 1 ;;
esac`,
  );
  outil("npm", `[ "$1" = ci ] && exit 0\nfor d; do :; done\ncp contenu.txt "$d/${NOM}"\necho ${NOM}`);
  const lancer = (TAG) =>
    spawnSync(process.execPath, [join(racine, ".github/scripts/paquet-release.mjs")], {
      encoding: "utf8",
      env: { ...process.env, PATH: `${outils}${delimiter}${process.env.PATH}`, TAG, GITHUB_REPOSITORY: DEPOT },
    });
  const joint = lancer("v1.2.3");
  assert.equal(joint.status, 0, joint.stderr);
  assert.match(joint.stdout, /drwil-1\.2\.3\.tgz joint à la release v1\.2\.3/);
  assert.match(readFileSync(join(outils, "gh.log"), "utf8"), /^release upload v1\.2\.3 \S+drwil-1\.2\.3\.tgz --repo essai\/depot$/m);
  rmSync(join(outils, "gh.log"));
  const refus = lancer("v1.2");
  assert.equal(refus.status, 1);
  assert.match(refus.stderr, /^::error::Aucun paquet joint : le tag "v1\.2" n'est pas une version vX\.Y\.Z/m);
  assert.ok(!existsSync(join(outils, "gh.log")));
});

const WORKFLOWS = join(RACINE, ".github", "workflows");
const lire = (nom) => parse(readFileSync(join(WORKFLOWS, nom), "utf8"));
const workflow = lire("paquet-release.yml");

test("QUA-350 : le workflow part à la publication d'une release et lance le script avec son tag", () => {
  assert.deepEqual(workflow.on.release, { types: ["published"] });
  const [nom, ...reste] = Object.keys(workflow.jobs);
  assert.deepEqual([nom, reste], ["joindre-paquet", []]);
  const etapes = workflow.jobs[nom].steps;
  // Tout l'historique : sans lui, le tag à construire serait absent de la copie.
  assert.equal(etapes[0].with["fetch-depth"], 0);
  assert.equal(etapes.at(-1).run, "node .github/scripts/paquet-release.mjs");
  assert.equal(etapes.at(-1).env.TAG, `$\{{ github.event.release.tag_name || inputs.tag }}`);
  for (const e of [workflow.jobs[nom], ...etapes]) assert.ok(!e.if && !e["continue-on-error"], "rien n'est sauté ni toléré");
});

test("QUA-354 : le workflow se relance à la main pour un tag obligatoire", () => {
  assert.deepEqual(Object.keys(workflow.on).sort(), ["release", "workflow_dispatch"]);
  const { tag } = workflow.on.workflow_dispatch.inputs;
  assert.deepEqual([tag.required, tag.type], [true, "string"]);
});

test("QUA-355 : seul le job qui joint le paquet peut écrire sur les releases ; les autres workflows gardent leurs droits", () => {
  const droits = {};
  for (const f of readdirSync(WORKFLOWS).sort()) {
    const w = lire(f);
    if (w.permissions !== undefined) droits[f] = w.permissions;
    for (const [nom, j] of Object.entries(w.jobs)) if (j.permissions !== undefined) droits[`${f} ${nom}`] = j.permissions;
  }
  assert.deepEqual(droits, {
    "banc.yml": { contents: "read" },
    "codeql.yml analyze": { contents: "read", "security-events": "write" },
    "ia-first.yml alert-if-ci-broken": { issues: "write" },
    "ia-first.yml shards": { contents: "read" },
    "paquet-release.yml": { contents: "read" },
    "paquet-release.yml joindre-paquet": { contents: "write", actions: "read" },
  });
});

test("QUA-355 : aucune donnée de la release n'est interpolée dans une commande, et le jeton n'est pas laissé dans la copie", () => {
  const { steps } = workflow.jobs["joindre-paquet"];
  for (const e of steps) assert.doesNotMatch(e.run ?? "", /\$\{\{/);
  assert.equal(steps[0].with["persist-credentials"], false);
  // Titre et note de la release ne sont lus nulle part ; le tag seul, par la variable TAG.
  const texte = readFileSync(join(WORKFLOWS, "paquet-release.yml"), "utf8");
  for (const [, champ] of texte.matchAll(/github\.event\.release\.(\w+)/g)) assert.equal(champ, "tag_name");
});

test("QUA-355 : le job ne compte pas comme un système testé par la barrière de release (QUA-268)", () => {
  assert.ok(!OS.includes(workflow.jobs["joindre-paquet"]["runs-on"]));
});
