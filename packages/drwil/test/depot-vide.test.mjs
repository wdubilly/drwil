// `drwil init` dans un dépôt git sans aucun commit (QUA-206) : traité comme un dossier neuf, refusé avant d'écrire quand le
// commit serait impossible, et débloqué quand une version précédente y a laissé le kit sans commit, hooks actifs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { envTest, read, tmp } from "./kit-commun.mjs";

const BIN = fileURLToPath(new URL("../bin/drwil.js", import.meta.url));
const INSTALLATION = "workstream/kit-installation";

/** Un poste : son réglage git global, avec ou sans identité, jamais celui de la machine qui lance la suite. */
function poste({ identite = true } = {}) {
  const env = {
    ...envTest,
    GIT_CONFIG_GLOBAL: join(tmp(), "gitconfig"),
    GIT_CONFIG_NOSYSTEM: "1",
    // Sans ce réglage, git déduirait une identité du nom d'utilisateur et de la machine.
    GIT_CONFIG_COUNT: "1",
    GIT_CONFIG_KEY_0: "user.useConfigOnly",
    GIT_CONFIG_VALUE_0: "true",
  };
  const git = (dir, ...args) => spawnSync("git", args, { cwd: dir, encoding: "utf8", env });
  const init = (dir, ...args) =>
    spawnSync(process.execPath, [BIN, "init", "--tools", "claude", "--lang", "fr", "--name", "demo", ...args], {
      cwd: dir,
      encoding: "utf8",
      env,
    });
  const identifier = () => {
    for (const [cle, valeur] of [
      ["user.name", "t"],
      ["user.email", "t@exemple.invalid"],
    ])
      assert.equal(git(dirname(BIN), "config", "--global", cle, valeur).status, 0);
  };
  if (identite) identifier();
  return { env, git, init, identifier };
}

const ecrire = (dir, f, contenu) => {
  mkdirSync(dirname(join(dir, f)), { recursive: true });
  writeFileSync(join(dir, f), contenu);
};
const sortie = (r) => r.stdout + r.stderr;
const branches = (p, dir) => p.git(dir, "branch", "--format=%(refname:short)").stdout.split("\n").filter(Boolean).sort();
const suivis = (p, dir) => p.git(dir, "ls-tree", "-r", "--name-only", "HEAD").stdout.split("\n").filter(Boolean);
const depot = (p, branche = "main") => {
  const dir = tmp();
  assert.equal(p.git(dir, "init", "-q", "-b", branche).status, 0);
  return dir;
};

/** Le kit est commité sur la seule branche d'installation, l'arbre est propre, les hooks sont actifs. */
function installe(p, dir, r) {
  assert.equal(r.status, 0, sortie(r));
  assert.equal(p.git(dir, "symbolic-ref", "--short", "HEAD").stdout.trim(), INSTALLATION, sortie(r));
  assert.deepEqual(branches(p, dir), [INSTALLATION], "rien n'est commité sur la branche principale");
  assert.equal(p.git(dir, "rev-list", "--count", "HEAD").stdout.trim(), "1", sortie(r));
  assert.equal(p.git(dir, "status", "--porcelain").stdout, "", sortie(r));
  assert.ok(suivis(p, dir).includes(".githooks/state.mjs"), "kit suivi");
  assert.equal(p.git(dir, "config", "core.hooksPath").stdout.trim(), ".githooks");
}

/** Refus avant d'écrire : le dossier est tel qu'avant, et le message rendu dit quoi faire. */
function refuse(dir, r, avant) {
  assert.equal(r.status, 1, sortie(r));
  assert.match(r.stderr, /Installation refusée, rien n'a été modifié/);
  assert.deepEqual(readdirSync(dir).sort(), avant, "rien n'a été écrit");
  return r.stderr;
}

/** L'état laissé par les versions qui ne commitaient pas : kit écrit, aucun commit, hooks drwil actifs. */
function bloque(p, dir) {
  assert.equal(p.init(dir, "--no-git").status, 0);
  p.git(dir, "config", "core.hooksPath", ".githooks");
  p.git(dir, "add", "-A");
}

for (const branche of ["main", "master"])
  test(`QUA-206 : git init vide sur ${branche} : le kit est commité sur la branche d'installation, arbre propre`, () => {
    const p = poste();
    const dir = depot(p, branche);
    const r = p.init(dir);
    installe(p, dir, r);
    assert.match(r.stdout, /Kit commité sur la branche « workstream\/kit-installation »/);
  });

test("QUA-206 : git init avec un README pas encore commité : commité avec le kit, comme dans un dossier neuf", () => {
  const p = poste();
  const dir = depot(p);
  ecrire(dir, "README.md", "# à moi\n");
  installe(p, dir, p.init(dir));
  assert.equal(p.git(dir, "show", "HEAD:README.md").stdout, "# à moi\n");
});

test("QUA-206 : clone d'un dépôt distant vide : le kit est commité sur la branche d'installation, arbre propre", () => {
  const p = poste();
  const distant = tmp();
  p.git(distant, "init", "-q", "--bare", "-b", "main");
  const dir = join(tmp(), "clone");
  assert.equal(p.git(distant, "clone", "-q", distant, dir).status, 0);
  installe(p, dir, p.init(dir));
  assert.equal(p.git(distant, "for-each-ref").stdout, "", "rien n'est envoyé");
});

/** Ce que laissent `npm init -y` puis `npm install -D` de drwil. */
function parcoursNpm(dir) {
  const devDependencies = { drwil: "file:drwil.tgz" };
  const scripts = { test: 'echo "Error: no test specified" && exit 1' };
  ecrire(dir, "package.json", JSON.stringify({ name: "demo", version: "1.0.0", main: "index.js", scripts, devDependencies }, null, 2));
  ecrire(dir, "package-lock.json", JSON.stringify({ name: "demo", lockfileVersion: 3, packages: { "": { devDependencies } } }, null, 2));
  ecrire(dir, "node_modules/drwil/bin/drwil.js", "// paquet installé\n");
}

test("QUA-206 : git init puis le parcours npm du README : package.json et verrou commités avec le kit, node_modules jamais", () => {
  const p = poste();
  const dir = depot(p);
  parcoursNpm(dir);
  installe(p, dir, p.init(dir));
  const fichiers = suivis(p, dir);
  for (const f of ["package.json", "package-lock.json"]) assert.ok(fichiers.includes(f), f);
  assert.ok(!fichiers.some((f) => f.startsWith("node_modules/")));
});

test("QUA-206 : dépôt sans commit dont le .gitignore laisse passer node_modules : refus avant d'écrire, la ligne à ajouter est donnée", () => {
  const p = poste();
  const dir = depot(p);
  parcoursNpm(dir);
  ecrire(dir, ".gitignore", "*.log\n");
  const message = refuse(dir, p.init(dir), [".git", ".gitignore", "node_modules", "package-lock.json", "package.json"]);
  assert.match(message, /ajouter la ligne `node_modules\/` au `\.gitignore`/);
  ecrire(dir, ".gitignore", "*.log\nnode_modules/\n");
  installe(p, dir, p.init(dir));
});

test("QUA-206 : git init sans identité git : refus avant d'écrire, puis installation une fois l'identité réglée", () => {
  const p = poste({ identite: false });
  const dir = depot(p);
  ecrire(dir, "README.md", "# à moi\n");
  assert.match(refuse(dir, p.init(dir), [".git", "README.md"]), /git config --global user\.name.*git config --global user\.email/);
  const anglais = p.init(dir, "--lang", "en");
  assert.match(anglais.stderr, /Installation refused, nothing was changed: no git identity/);
  p.identifier();
  installe(p, dir, p.init(dir));
});

test("QUA-206 : dossier sans dépôt git ni identité : refus avant d'écrire, aucun dépôt créé, puis installation une fois l'identité réglée", () => {
  const p = poste({ identite: false });
  const dir = tmp();
  assert.match(refuse(dir, p.init(dir), []), /aucune identité git/);
  p.identifier();
  installe(p, dir, p.init(dir));
});

test("QUA-206 : sans identité, ce que init ne commite pas ne change pas : --no-git, ou du code dans un dossier sans dépôt git", () => {
  const p = poste({ identite: false });
  const sansGit = tmp();
  assert.equal(p.init(sansGit, "--no-git").status, 0);
  assert.ok(existsSync(join(sansGit, ".githooks")) && !existsSync(join(sansGit, ".git")));
  const code = tmp();
  ecrire(code, "go.mod", "module demo\n");
  const r = p.init(code);
  assert.equal(r.status, 0, sortie(r));
  assert.match(r.stderr, /pas de dépôt git : hooks non activés/);
});

for (const [cas, fichiers] of [
  ["une pile détectée", { "package.json": '{ "dependencies": { "express": "^4" } }\n', "src/index.js": "// à moi\n" }],
  ["du code sans pile détectée", { "src/calcul.py": "# à moi\n" }],
])
  test(`QUA-206 : dépôt sans commit avec ${cas} : refus avant d'écrire ; la commande donnée, puis init, aboutissent et rattachent le code (QUA-110)`, () => {
    const p = poste();
    const dir = depot(p);
    for (const [f, contenu] of Object.entries(fichiers)) ecrire(dir, f, contenu);
    const message = refuse(dir, p.init(dir), [".git", ...Object.keys(fichiers).map((f) => f.split("/")[0])].sort());
    const [, commande] = /`(git add -A && git commit [^`]+)`/.exec(message);
    const fait = spawnSync(commande, { cwd: dir, encoding: "utf8", env: p.env, shell: true });
    assert.equal(fait.status, 0, sortie(fait));
    const principale = p.git(dir, "rev-parse", "main").stdout;
    const r = p.init(dir);
    assert.equal(r.status, 0, sortie(r));
    assert.deepEqual(branches(p, dir), ["main", INSTALLATION]);
    assert.equal(p.git(dir, "rev-parse", "main").stdout, principale);
    assert.equal(p.git(dir, "status", "--porcelain").stdout, "", sortie(r));
    const source = Object.keys(fichiers).at(-1);
    if (cas === "une pile détectée") assert.match(read(dir, "docs/projects/existing-code.md"), new RegExp(`^  - ${source}$`, "m"));
    assert.ok(!p.git(dir, "show", "--name-only", "--format=", "HEAD").stdout.includes(source), "jamais dans le commit du kit");
  });

test("QUA-206 : dépôt bloqué par une version précédente : relancer init commite le kit sous les hooks, les autres fichiers restent et sont nommés", () => {
  const p = poste();
  const dir = depot(p);
  ecrire(dir, "README.md", "# à moi\n");
  ecrire(dir, "src/index.js", "// à moi\n");
  bloque(p, dir);
  const refus = p.git(dir, "commit", "-m", "Premier commit");
  assert.notEqual(refus.status, 0, "l'état bloqué est reproduit");
  assert.match(sortie(refus), /travail direct sur la branche principale/);
  const r = p.init(dir);
  assert.equal(r.status, 0, sortie(r));
  assert.deepEqual(branches(p, dir), [INSTALLATION], sortie(r));
  assert.match(p.git(dir, "log", "-1", "--format=%B").stdout, /^Installation du kit drwil[\s\S]*^Drwil-Kit-Update: \d+\.\d+\.\d+$/m);
  assert.deepEqual(p.git(dir, "status", "--porcelain").stdout.split("\n").filter(Boolean), ["?? README.md", "?? src/"]);
  assert.ok(suivis(p, dir).includes(".drwil/ia-first.json"));
  assert.match(r.stdout, /README\.md, src\//, "les fichiers laissés sont nommés");
  assert.match(sortie(r), /contrôles exécutés/, "le commit est passé par les hooks");
  assert.equal(read(dir, "README.md"), "# à moi\n");
});

test("QUA-206 : dépôt bloqué sans rien d'autre que le kit, ou sur une autre branche sans commit : relancer init laisse un arbre propre, en anglais aussi", () => {
  const p = poste();
  const dir = depot(p, "travail");
  bloque(p, dir);
  const r = p.init(dir, "--lang", "en");
  installe(p, dir, r);
  assert.match(r.stdout, /Kit committed on branch "workstream\/kit-installation"/);
});

test("QUA-206 : dépôt bloqué dont un réglage coupe une garde : rien n'est commité, la cause est dite", () => {
  const p = poste();
  const dir = depot(p);
  bloque(p, dir);
  const reglages = JSON.parse(read(dir, ".drwil/ia-first.json"));
  writeFileSync(join(dir, ".drwil/ia-first.json"), JSON.stringify({ ...reglages, scopeGate: "off" }, null, 2));
  const r = p.init(dir);
  assert.deepEqual(branches(p, dir), [], sortie(r));
  assert.match(r.stderr, /non commité[\s\S]*\.drwil\/ia-first\.json/);
});

test("QUA-206 : dépôt sans commit et gestionnaire de hooks tiers : ses hooks jugent le commit, son réglage est gardé ; un refus se dit et se rejoue", () => {
  const p = poste();
  const dir = depot(p);
  ecrire(dir, ".husky/pre-commit", "#!/bin/sh\n[ -f autorise ] || { echo refus-tiers >&2; exit 1; }\n");
  chmodSync(join(dir, ".husky/pre-commit"), 0o755);
  p.git(dir, "config", "core.hooksPath", ".husky");
  const refus = p.init(dir);
  assert.deepEqual(branches(p, dir), []);
  assert.match(refus.stderr, /refus-tiers.*relancer `npx drwil init`/);
  ecrire(dir, "autorise", "");
  const r = p.init(dir);
  assert.deepEqual(branches(p, dir), [INSTALLATION], sortie(r));
  assert.equal(p.git(dir, "config", "core.hooksPath").stdout.trim(), ".husky");
});

test("QUA-206 : branche orpheline (une autre branche, locale ou distante, a des commits) : comportement gardé, rien n'est commité", () => {
  const p = poste();
  const source = depot(p);
  ecrire(source, "README.md", "# projet\n");
  p.git(source, "add", "-A");
  p.git(source, "commit", "-q", "-m", "projet");
  p.git(source, "checkout", "-q", "--orphan", "neuve");
  const distante = depot(p, "neuve");
  p.git(distante, "remote", "add", "origin", source);
  for (const dir of [source, distante]) {
    const r = p.init(dir);
    assert.equal(r.status, 0, sortie(r));
    assert.equal(p.git(dir, "symbolic-ref", "--short", "HEAD").stdout.trim(), "neuve");
    assert.notEqual(p.git(dir, "rev-parse", "--verify", "--quiet", "HEAD").status, 0, "aucun commit");
    assert.ok(existsSync(join(dir, ".githooks/state.mjs")));
  }
});

/** Un dépôt dont le code est déjà commité sur `trunk`, sa seule branche : ni `main`, ni `master`, ni `origin/HEAD`. */
function depotTrunk(p) {
  const dir = depot(p, "trunk");
  ecrire(dir, "index.js", "export const deux = 2;\n");
  p.git(dir, "add", "-A");
  assert.equal(p.git(dir, "commit", "-q", "-m", "code").status, 0);
  return dir;
}

test("QUA-206 : premier commit sur une branche d'un autre nom : le kit est commité sur sa branche, coupée de la branche en cours, qui ne bouge pas", () => {
  const p = poste();
  const dir = depotTrunk(p);
  const avant = p.git(dir, "rev-parse", "trunk").stdout;
  const r = p.init(dir);
  assert.equal(r.status, 0, sortie(r));
  assert.deepEqual(branches(p, dir), ["trunk", INSTALLATION], sortie(r));
  assert.equal(p.git(dir, "symbolic-ref", "--short", "HEAD").stdout.trim(), INSTALLATION);
  assert.equal(p.git(dir, "rev-parse", "trunk").stdout, avant, "rien n'est commité sur la branche du projet");
  assert.equal(p.git(dir, "rev-parse", "HEAD~1").stdout, avant);
  assert.equal(p.git(dir, "status", "--porcelain").stdout, "", sortie(r));
  assert.match(p.git(dir, "log", "-1", "--format=%B").stdout, /^Drwil-Kit-Update: \d+\.\d+\.\d+$/m);
  assert.match(r.stdout, /créée depuis « trunk »[\s\S]*gh pr create --base trunk/);
  const suite = p.init(dir, "--ci", "github");
  assert.equal(p.git(dir, "rev-list", "--count", "HEAD").stdout.trim(), "3", sortie(suite));
  assert.equal(p.git(dir, "status", "--porcelain").stdout, "");
});

test("QUA-206 : branche d'un autre nom : HEAD détachée, ou kit déjà sur une autre branche : rien n'est commité, init le dit comme avant", () => {
  const p = poste();
  const detachee = depotTrunk(p);
  p.git(detachee, "checkout", "-q", "--detach");
  const equipee = depotTrunk(p);
  assert.equal(p.init(equipee).status, 0);
  p.git(equipee, "branch", "-m", INSTALLATION, "develop");
  p.git(equipee, "checkout", "-q", "trunk");
  for (const dir of [detachee, equipee]) {
    const avant = p.git(dir, "for-each-ref").stdout;
    const r = p.init(dir);
    assert.equal(r.status, 0, sortie(r));
    assert.match(r.stderr, /branche principale introuvable/);
    assert.equal(p.git(dir, "for-each-ref").stdout, avant, "aucune branche créée ni déplacée");
  }
});

test("QUA-206 : une fois le kit installé, le premier commit direct sur la branche principale reste refusé (QUA-017)", () => {
  const p = poste();
  const dir = depot(p);
  installe(p, dir, p.init(dir));
  p.git(dir, "symbolic-ref", "HEAD", "refs/heads/main");
  const r = p.git(dir, "commit", "-m", "Premier commit");
  assert.notEqual(r.status, 0);
  assert.match(sortie(r), /travail direct sur la branche principale \(main\)/);
  assert.ok(!branches(p, dir).includes("main"));
  assert.match(readFileSync(join(dir, ".git/HEAD"), "utf8"), /refs\/heads\/main/);
});
