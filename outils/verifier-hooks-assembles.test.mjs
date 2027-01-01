import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assembler, ecrire } from "./assembler-hooks.mjs";
import { ecarts, juger, principal } from "./verifier-hooks-assembles.mjs";

const SCRIPT = fileURLToPath(new URL("./verifier-hooks-assembles.mjs", import.meta.url));
const GABARIT = "packages/drwil/templates/common/base/.githooks";
const SOURCES = fileURLToPath(new URL(`../${GABARIT}`, import.meta.url));
const SORTIE = "packages/drwil/dist/hooks";
let dossiers = [];
afterEach(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  dossiers = [];
});
const dossier = () => {
  const d = realpathSync(mkdtempSync(join(tmpdir(), "drwil-verifier-assembles-")));
  dossiers.push(d);
  return d;
};

/** Un dépôt réduit : les vraies sources au gabarit et en place, leur assemblage, et les `tests` donnés. */
function depot(tests = {}) {
  const racine = dossier();
  spawnSync("git", ["init", "-q"], { cwd: racine });
  writeFileSync(join(racine, ".gitignore"), "dist\n");
  cpSync(SOURCES, join(racine, GABARIT), { recursive: true });
  cpSync(SOURCES, join(racine, ".githooks"), { recursive: true });
  for (const [f, texte] of Object.entries(tests)) writeFileSync(join(racine, ".githooks", f), texte);
  ecrire(assembler(SOURCES), join(racine, SORTIE));
  return racine;
}
const lancer = (args, cwd) => {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(DRWIL_|GIT_|CI$|NODE_TEST_CONTEXT$)/.test(k)));
  // Une passe en échec garde les dossiers temporaires de ses contrôles : dans le dossier du test, effacé avec lui.
  for (const t of ["TMPDIR", "TEMP", "TMP"]) env[t] = cwd ?? tmpdir();
  const { status, stdout, stderr } = spawnSync(process.execPath, args, { cwd, env, encoding: "utf8" });
  return { status, stdout, stderr };
};

test("QUA-400 : une source changée sans réassembler est refusée, section et ligne nommées ; réassemblée, elle passe", () => {
  const racine = depot();
  const controle = () => lancer([SCRIPT, "--sans-tests", racine]);
  assert.deepEqual(controle(), {
    status: 0,
    stdout: "✓ hooks assemblés : identiques à l'assemblage de leurs sources, deux fois de suite\n",
    stderr: "",
  });
  appendFileSync(join(racine, GABARIT, "glob.mjs"), "// Une ligne de plus.\n");
  const refus = controle();
  assert.equal(refus.status, 1);
  assert.match(
    refus.stderr,
    /^✗ delivered\/drwil\.mjs:\d+ \(section glob\.mjs\) : ne correspond pas à ses sources ; réassembler : npm run build/,
  );
  ecrire(assembler(join(racine, GABARIT)), join(racine, SORTIE));
  assert.equal(controle().status, 0);
});

test("QUA-400 : un octet changé, ajouté ou retiré dans l'assemblé, un fichier absent ou en trop sont refusés", () => {
  const racine = depot();
  const [sources, sortie] = [join(racine, GABARIT), join(racine, SORTIE)];
  const commun = join(sortie, "delivered", "drwil.mjs");
  const texte = readFileSync(commun, "utf8");
  const trouve = (neuf) => {
    writeFileSync(commun, neuf);
    return ecarts(sources, sortie);
  };
  assert.match(trouve(texte.replace("process.exitCode = 2", "process.exitCode = 0"))[0], /^delivered\/drwil\.mjs:\d+ \(section /);
  assert.match(trouve(`${texte}\n`)[0], /^delivered\/drwil\.mjs:\d+ : ne correspond pas/);
  assert.match(trouve(texte.slice(0, -1))[0], /^delivered\/drwil\.mjs:\d+ /);
  assert.match(trouve(texte.replace("#!/usr/bin/env node", "#!/usr/bin/env -S node"))[0], /^delivered\/drwil\.mjs:1 : ne correspond pas/);
  assert.deepEqual(trouve(texte), []);
  rmSync(join(sortie, "delivered", "state.mjs"));
  writeFileSync(join(sortie, "named", "intrus.mjs"), "");
  assert.deepEqual(
    ecarts(sources, sortie).map((p) => p.split(" ; ")[0]),
    ["delivered/state.mjs : absent", "named/intrus.mjs : aucune source ne le rend"],
  );
  rmSync(sortie, { recursive: true });
  assert.match(ecarts(sources, sortie)[0], /delivered absent : réassembler/);
});

test("QUA-400 : deux assemblages qui diffèrent sont refusés, même si l'un est celui du paquet", () => {
  const racine = depot();
  let fois = 0;
  const instable = (sources) => {
    const rendu = assembler(sources);
    if (fois++) rendu.delivered.set("state.mjs", "autre\n");
    return rendu;
  };
  assert.deepEqual(ecarts(join(racine, GABARIT), join(racine, SORTIE), instable), [
    "delivered/state.mjs : deux assemblages des mêmes sources diffèrent",
  ]);
});

const PASSE = `import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { matchPaths } from "./glob.mjs";
test("un test du comportement", () => assert.equal(matchPaths(["a/**"])("a/b"), true));
test("les sources sont remplacées", () => assert.equal(existsSync(new URL("./drwil.mjs", import.meta.url)), true));
`;
const LIT = `import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
test("un test du texte", () => assert.match(readFileSync(new URL("./glob.mjs", import.meta.url), "utf8"), /function matchPaths|matchPaths =/, "texte perdu"));
`;

test("QUA-400 : les tests des sources sont joués sur l'assemblé ; un test en échec est refusé, sauf exception nommée avec sa cause", (t) => {
  const dit = [];
  for (const sortie of ["log", "error"]) t.mock.method(console, sortie, (l) => dit.push(l));
  const jouer = (racine, exceptions) => {
    dit.length = 0;
    return [principal(racine, { exceptions }), dit.at(-1)];
  };
  const racine = depot({ "a.test.mjs": PASSE });
  assert.deepEqual(jouer(racine, []), [0, "✓ tests des sources sur l'assemblé : 2 réussis, 0 sautés, 0 exception(s) nommée(s)"]);
  writeFileSync(join(racine, ".githooks", "b.test.mjs"), LIT);
  const [code, message] = jouer(racine, []);
  assert.equal(code, 1);
  assert.match(message, /^✗ \.githooks\/b\.test\.mjs : ✖ un test du texte\n✗ ✖ failing tests/);
  const exception = { fichier: ".githooks/b.test.mjs", test: "un test du texte", cause: "texte perdu" };
  assert.deepEqual(jouer(racine, [exception]), [0, "✓ tests des sources sur l'assemblé : 2 réussis, 0 sautés, 1 exception(s) nommée(s)"]);
  assert.match(jouer(racine, [{ ...exception, cause: "autre cause" }])[1], /échec sans sa cause connue : autre cause/);
});

test("QUA-400 : un fichier de tests cassé ou qui ne joue rien, et une exception devenue inutile, sont refusés", () => {
  const copie = dossier();
  const fichier = (f) => join(copie, ".githooks", f);
  const resultats = {
    tests: [{ file: fichier("a.test.mjs"), title: "a", state: "passed" }],
    broken: [{ file: fichier("b.test.mjs"), tests: 0 }],
    sortie: "",
  };
  const exceptions = [{ fichier: ".githooks/a.test.mjs", test: "a", cause: "x" }];
  assert.deepEqual(juger(resultats, ["a.test.mjs", "b.test.mjs"], copie, exceptions).problemes, [
    ".githooks/b.test.mjs : fichier de tests en erreur, pas un test",
    ".githooks/b.test.mjs : aucun test joué",
    ".githooks/a.test.mjs : exception à retirer, le test passe ou n'existe plus — a",
  ]);
});

test("QUA-400 : avec les seuls fichiers livrés, le moteur lance ses contrôles internes par le fichier commun : mêmes verdicts et même code", () => {
  const livres = join(dossier(), "hooks");
  ecrire(assembler(SOURCES), livres);
  // La même passe, hooks en fichiers puis assemblés, sur un projet dont la doc cite un chemin absent.
  const passe = (hooks) => {
    const projet = dossier();
    cpSync(hooks, join(projet, ".githooks"), { recursive: true });
    mkdirSync(join(projet, ".drwil"));
    writeFileSync(
      join(projet, ".drwil", "ia-first.json"),
      '{ "lang": "fr", "codePrefixes": ["src"], "ciFiles": [".gitlab-ci.yml"], "checks": [] }\n',
    );
    writeFileSync(join(projet, ".gitlab-ci.yml"), "autre:\n  script:\n    - node --version\n");
    writeFileSync(join(projet, "AGENTS.md"), "# Consignes\n\nVoir `src/absent.mjs`.\n");
    const { status, stderr } = lancer([join(projet, ".githooks", "run-checks.mjs")], projet);
    const detail = readFileSync(join(projet, ".drwil", "evidence", "run-checks.log"), "utf8");
    // Le résumé et la suite ne portent que des durées et l'ordre qu'elles donnent.
    return { status, stderr, detail: detail.split("[ia-first] contrôles exécutés")[0].replace(/(durée : ).*/g, "$1…") };
  };
  const [sources, assembles] = [passe(SOURCES), passe(join(livres, "delivered"))];
  assert.equal(sources.status, 1);
  // Les quatre contrôles lancés par leur chemin ont jugé, chacun par sa propre sortie.
  for (const juge of [/introuvable `src\/absent\.mjs`/, /^contract-tests : /m, /^carte d'architecture : /m, /job CI « checks » absent/])
    assert.match(sources.detail, juge);
  assert.deepEqual(assembles, sources);
});

test("QUA-400 : assemblée, la barrière lit toujours le dépôt où les hooks sont installés, pas le dossier courant", async () => {
  const racine = dossier();
  ecrire(assembler(SOURCES), join(racine, "sortie"));
  cpSync(join(racine, "sortie", "delivered"), join(racine, ".githooks"), { recursive: true });
  const git = (...args) => assert.equal(spawnSync("git", args, { cwd: racine }).status, 0, args.join(" "));
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.invalid");
  git("config", "user.name", "T");
  mkdirSync(join(racine, "src"));
  writeFileSync(join(racine, "src", "livre.js"), "a\n");
  git("add", "src");
  git("commit", "-q", "-m", "base");
  const { load } = await import(pathToFileURL(join(racine, ".githooks", "drwil.mjs")).href);
  const { outsideBriefs } = await load("scope.mjs");
  assert.deepEqual(outsideBriefs(["src/livre.js", "src/neuf.js"], new Map(), { codePrefixes: ["src"] }), ["src/neuf.js"]);
});

/** Ce que la CI joue sur une PR, hooks en fichiers ou assemblés : sa première passe, puis le rejeu avec les hooks de la branche principale. */
function pullRequest(hooks) {
  const racine = dossier();
  const git = (...args) => {
    const r = spawnSync("git", args, { cwd: racine, encoding: "utf8" });
    assert.equal(r.status, 0, `git ${args.join(" ")} : ${r.stderr}`);
  };
  const commiter = (message, fichiers) => {
    for (const [f, texte] of Object.entries(fichiers)) {
      mkdirSync(dirname(join(racine, f)), { recursive: true });
      writeFileSync(join(racine, f), texte);
    }
    git("add", "-A");
    git("commit", "-q", "-m", `${message}\n\nDrwil-Brief: docs/projects/chantier.md`);
  };
  cpSync(hooks, join(racine, ".githooks"), { recursive: true });
  for (const [cle, valeur] of Object.entries({ "user.name": "t", "user.email": "t@t.invalid", "core.hooksPath": "/dev/null" })) {
    if (cle === "user.name") git("init", "-q", "-b", "main");
    git("config", cle, valeur);
  }
  const config = { lang: "fr", scopeGate: "blocking", codePrefixes: ["src"], checks: [{ id: "essai", run: "node --version" }] };
  commiter("base", {
    ".gitignore": ".drwil/evidence/\n",
    ".drwil/ia-first.json": JSON.stringify(config),
    "AGENTS.md": "# Consignes\n",
    "docs/contracts.md": "# Contrats\n\n## QUA-001 — x\n**Règle** : r.\n**Contrôle** : `essai`\n",
    "docs/projects/chantier.md": CHANTIER,
    "src/a.test.mjs": DEUX_ASSERTIONS,
  });
  git("switch", "-q", "-c", "workstream/chantier");
  const passe = (script, ...args) => {
    const r = lancer([join(racine, ".githooks", script), ...args], racine);
    const journal = join(racine, ".drwil", "evidence", "run-checks.log");
    return { status: r.status, dit: `${r.stdout}${r.stderr}${readFileSync(journal, "utf8")}` };
  };
  return { racine, commiter, premiere: () => passe("run-checks.mjs"), rejeu: () => passe("base-checks.mjs", "--base", "main") };
}
const DEUX_ASSERTIONS = 'test("QUA-001 : a", () => {\n  assert.ok(a);\n  assert.ok(b);\n});\n';
const CADRES = ["src/a.js", "src/a.test.mjs", ".githooks/scope-gate.mjs", ".githooks/drwil.mjs", ".githooks/neuf.mjs"];
const CHANTIER = `# Projet : Chantier

**Statut** : cadré le 2027-01-01.
**Risque** : HIGH

<!-- scope
files:
${CADRES.map((f) => `  - ${f}`).join("\n")}
-->

## Critères d'acceptation

- x — \`QUA-001\`

## Décisions

- Aucune.

## Reprise

- Rien.
`;
const BARRIERE = "function checkScope(root, { cfg = {}, staged = null, env = process.env } = {}) {";
const HORS_FICHE = /src\/hors\.js hors du cadrage/;

/** Les deux formes des hooks : ce qui change de l'une à l'autre pour une branche qui veut se juger elle-même. */
const formes = () => {
  const livres = dossier();
  ecrire(assembler(SOURCES), livres);
  const assembles = join(livres, "delivered");
  return [
    { nom: "en fichiers", hooks: SOURCES, barriere: "scope-gate.mjs", ajoute: "drwil.mjs" },
    { nom: "assemblés", hooks: assembles, barriere: "drwil.mjs", ajoute: "scope-gate.mjs" },
  ];
};
const ETEINTE = `export const load = async () => ({});
export function checkScope() {
  return { status: "ok", problems: [] };
}
`;
// La même barrière, qui répond avant d'avoir jugé.
const BARRIERE_ETEINTE = `function checkScope(root, { cfg = {}, staged = null, env = process.env } = {}) {
  return { status: "ok", problems: [] };`;

test("QUA-404 : hooks en fichiers ou assemblés, un commit hors fiche est refusé à la première passe ; un commit de la fiche passe les deux", () => {
  for (const { nom, hooks } of formes()) {
    const pr = pullRequest(hooks);
    // Un hook de plus : sans différence dans .githooks/, le rejeu serait sauté.
    pr.commiter("dans la fiche", { "src/a.js": "a\n", ".githooks/neuf.mjs": "export const a = 1;\n" });
    const permis = [pr.premiere(), pr.rejeu()];
    assert.deepEqual(
      permis.map((r) => r.status),
      [0, 0],
      `${nom} : ${permis[0].dit}\n${permis[1].dit}`,
    );
    pr.commiter("hors fiche", { "src/hors.js": "b\n" });
    const refus = pr.premiere();
    assert.equal(refus.status, 1, nom);
    assert.match(refus.dit, HORS_FICHE, nom);
  }
});

test("QUA-404 : hooks en fichiers ou assemblés, le rejeu refuse un commit hors fiche que la branche cache en éteignant la barrière", () => {
  for (const { nom, hooks, barriere } of formes()) {
    const pr = pullRequest(hooks);
    const texte = readFileSync(join(pr.racine, ".githooks", barriere), "utf8");
    assert.ok(texte.includes(BARRIERE), nom);
    const eteinte = texte.replace(BARRIERE, BARRIERE_ETEINTE);
    pr.commiter("hors fiche,barrière éteinte", { "src/hors.js": "b\n", [`.githooks/${barriere}`]: eteinte });
    assert.equal(pr.premiere().status, 0, `${nom} : la branche se juge elle-même`);
    const rejeu = pr.rejeu();
    assert.equal(rejeu.status, 1, nom);
    assert.match(rejeu.dit, HORS_FICHE, nom);
    assert.equal(readFileSync(join(pr.racine, ".githooks", barriere), "utf8"), eteinte, "la version de la branche est remise");
  }
});

test("QUA-404 : hooks en fichiers ou assemblés, un fichier ajouté au nom d'un module ou du fichier commun n'éteint rien", () => {
  for (const { nom, hooks, ajoute } of formes()) {
    const pr = pullRequest(hooks);
    pr.commiter("hors fiche", { "src/hors.js": "b\n", [`.githooks/${ajoute}`]: ETEINTE });
    for (const r of [pr.premiere(), pr.rejeu()]) {
      assert.equal(r.status, 1, nom);
      assert.match(r.dit, HORS_FICHE, nom);
    }
  }
});

test("QUA-404 : hooks en fichiers ou assemblés, une règle affaiblie est refusée au rejeu par les règles de la branche principale", () => {
  for (const { nom, hooks, barriere } of formes()) {
    const pr = pullRequest(hooks);
    pr.commiter("test affaibli", { "src/a.test.mjs": DEUX_ASSERTIONS.replace("  assert.ok(b);\n", "") });
    const premiere = pr.premiere();
    assert.equal(premiere.status, 1, nom);
    assert.match(premiere.dit, /src\/a\.test\.mjs : test à moins d'assertions/, nom);
    const texte = readFileSync(join(pr.racine, ".githooks", barriere), "utf8");
    pr.commiter("barrière éteinte", {
      [`.githooks/${barriere}`]: texte.replace(BARRIERE, BARRIERE_ETEINTE),
    });
    const rejeu = pr.rejeu();
    assert.equal(rejeu.status, 1, nom);
    assert.match(rejeu.dit, /src\/a\.test\.mjs : test à moins d'assertions/, nom);
  }
});

test("QUA-400 : assemblé, l'audit des dépendances se relance par le fichier commun et son nom pour lire les gravités", () => {
  const livres = dossier();
  ecrire(assembler(SOURCES), livres);
  const commun = join(livres, "delivered", "drwil.mjs");
  assert.deepEqual(lancer([commun, "check-dependencies", "--severities"], livres), { status: 0, stdout: "{}\n", stderr: "" });
  const sansCible = [lancer([commun, "check-dependencies"], livres), lancer([join(SOURCES, "check-dependencies.mjs")], livres)];
  assert.equal(sansCible[0].status, 1);
  assert.deepEqual(sansCible[0], sansCible[1]);
});
