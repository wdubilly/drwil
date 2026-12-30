// QUA-364 : « rien n'est affaibli », ou la liste nommée des affaiblissements, sur de vrais dépôts git temporaires.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { main, weakenings } from "./weakening.mjs";
import { commandChange, configFindings, packageFindings, pathsReduced } from "./weakening-checks.mjs";
import { ciFindings } from "./weakening-ci.mjs";
import { contractFindings } from "./weakening-contracts.mjs";
import { testFindings } from "./weakening-tests.mjs";
import { TEXTS } from "./weakening-texts.mjs";

const dossiers = [];
after(() => {
  for (const d of dossiers) rmSync(d, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});
const git = (racine, ...args) => {
  const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t.invalid", "-c", "core.hooksPath=/dev/null", ...args], {
    cwd: racine,
    encoding: "utf8",
  });
  assert.equal(r.status, 0, `git ${args.join(" ")} : ${r.stderr}`);
  return r.stdout.trim();
};
const texte = (...lignes) => `${lignes.join("\n")}\n`;
/** Écrit les fichiers (`null` : supprimé) et commite ; rend le commit. */
const commit = (racine, fichiers) => {
  for (const [f, contenu] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(racine, f)), { recursive: true });
    if (contenu === null) rmSync(join(racine, f));
    else writeFileSync(join(racine, f), typeof contenu === "string" ? contenu : JSON.stringify(contenu));
  }
  git(racine, "add", "-A");
  git(racine, "commit", "-q", "--allow-empty", "-m", "c");
  return git(racine, "rev-parse", "HEAD");
};
const depot = () => {
  const racine = mkdtempSync(join(tmpdir(), "drwil-affaibli-"));
  dossiers.push(racine);
  git(racine, "init", "-q", "-b", "master");
  return racine;
};
/** Verdict entre deux états d'un dépôt : `{ weakened, toJudge }` en genres, plus le résultat brut. */
const comparer = (avant, apres) => {
  const racine = depot();
  const a = commit(racine, avant);
  const brut = weakenings(racine, a, commit(racine, apres));
  return { brut, racine, weakened: brut.weakened.map((x) => x.kind), toJudge: brut.toJudge.map((x) => x.kind) };
};
const genres = (liste) => liste.map((x) => `${x.weak ? "affaibli" : "à juger"} ${x.kind}`);
const affaiblis = (liste) => liste.filter((x) => x.weak).map((x) => [x.kind, x.detail]);

const CONTRAT = (id, ...champs) => texte(`## ${id} — titre`, "**Règle** : la règle.", ...champs);
const REGISTRE = `# Contrats\n\n${CONTRAT("QUA-1", "**Contrôle** : `tests-1`", "**Tests** : `a.test.mjs`, `b.test.mjs`")}\n${CONTRAT("QUA-2", "**Manuel** : relire", "**Couvre** : `src/**`")}`;
const T1 = ['test("QUA-1 : un", () => {', "  assert.equal(a, 1);", "  assert.equal(b, 2);", "});"];
const T2 = ['test("QUA-1 : deux", () => {', "  assert.ok(c);", "});"];

test("QUA-364 : un ajout de contrat, de contrôle, de test et de code ne s'appelle pas un affaiblissement", () => {
  const cfg = { checks: [{ id: "x", run: "node x.mjs" }] };
  const { brut } = comparer(
    { "docs/contracts.md": REGISTRE, ".drwil/ia-first.json": cfg, "a.test.mjs": texte(...T1), "src/a.ts": "1" },
    {
      "docs/contracts.md": `${REGISTRE}\n${CONTRAT("QUA-3", "**Contrôle** : `y`")}`,
      ".drwil/ia-first.json": { checks: [...cfg.checks, { id: "y", run: "node y.mjs" }] },
      "c.test.mjs": texte(...T2),
      "src/a.ts": "2",
    },
  );
  assert.deepEqual(brut, { weakened: [], toJudge: [], others: 1 });
});

test("QUA-364 : un test de contrat retiré, à moins d'assertions, mis en commentaire ou sauté est nommé", () => {
  const avant = texte(...T1, ...T2);
  const cas = (...lignes) => affaiblis(testFindings("a.test.mjs", avant, texte(...lignes)));
  assert.deepEqual(cas(...T1), [["testGone", "QUA-1 : deux"]]);
  assert.deepEqual(cas(...T1.filter((l) => !l.includes("b, 2")), ...T2), [["testFewer", "QUA-1 : un"]]);
  assert.deepEqual(cas(...T1.map((l) => l.replace("  assert.equal(b", "  // assert.equal(b")), ...T2), [["testFewer", "QUA-1 : un"]]);
  for (const saut of ["{ skip: true }, ", "{ todo: true }, ", "{ only: true }, ", "{ skip }, ", '{ ["skip"]: 1 }, ']) {
    const ligne = T1[0].replace("() =>", `${saut}() =>`);
    assert.deepEqual(cas(ligne, ...T1.slice(1), ...T2), [["testSkipped", ligne]], saut);
  }
  assert.deepEqual(cas(...T1, T2[0], "  t.skip();", ...T2.slice(1)), [["testSkipped", "t.skip();"]]);
  const [genre] = cas(T1[0].replace("test(", "test.skip("), ...T1.slice(1), ...T2);
  assert.equal(genre[0], "testSkipped");
  assert.deepEqual(genres(testFindings("a.test.mjs", avant, null)), ["affaibli testFileGone"]);
});

test("QUA-364 : un saut déplacé sur un autre test est vu, un saut déjà là ne l'est pas", () => {
  const saute = (t) => [t[0].replace("test(", "test.skip("), ...t.slice(1)];
  assert.deepEqual(affaiblis(testFindings("a.test.mjs", texte(...saute(T1), ...T2), texte(...T1, ...saute(T2)))), [
    ["testSkipped", saute(T2)[0]],
  ]);
  assert.deepEqual(affaiblis(testFindings("a.test.mjs", texte(...saute(T1)), texte("// note", ...saute(T1)))), []);
});

test("QUA-364 : seul un test nouveau peut se sauter lui-même sans rien affaiblir ; un doute reste nommé", () => {
  const avant = texte(...T1);
  const cas = (...lignes) => genres(testFindings("a.test.mjs", avant, avant + texte(...lignes)));
  assert.deepEqual(cas(T2[0].replace("() =>", '{ skip: process.platform === "win32" }, () =>'), ...T2.slice(1)), [
    "à juger testNewSkip",
    "à juger testChanged",
  ]);
  const nomme = ["affaibli testSkipped", "à juger testChanged"];
  assert.deepEqual(cas(T2[0].replace("test(", "test.only("), ...T2.slice(1)), nomme, "only écarte les autres tests");
  assert.deepEqual(cas('describe.skip("groupe", () => {', "});"), nomme, "un groupe peut envelopper un test déjà là");
  assert.deepEqual(cas(...T2, "const options = { skip: true };"), nomme, "hors d'un test, un autre peut le lire");
  assert.deepEqual(cas('const etape = "if: x.skip != 1";'), ["à juger testChanged"], "comparer n'est pas sauter");
  assert.deepEqual(genres(testFindings("test/ci.yml", null, "skip: true\n")), [], "un fichier de données ne saute aucun test");
});

test("QUA-364 : un test d'un autre langage ou au nom sur la ligne suivante est lu aussi", () => {
  const cas = (avant, apres) => affaiblis(testFindings("x", avant, apres));
  assert.deepEqual(cas("def test_a():\n  assert x\n\ndef test_b():\n  assert y\n", "def test_a():\n  assert x\n"), [
    ["testGone", "test_b"],
  ]);
  assert.deepEqual(cas("func TestA(t *T) {\n t.Error(1)\n}\n", "func TestA(t *T) {\n}\n"), [["testFewer", "TestA"]]);
  assert.deepEqual(cas("def test_a():\n  assert x\n", "@pytest.mark.skipif(True)\ndef test_a():\n  assert x\n"), [
    ["testSkipped", "@pytest.mark.skipif(True)"],
  ]);
  assert.deepEqual(cas('test(\n  "QUA-1 : long",\n  () => {\n    expect(a).toBe(1);\n  });\n', "\n"), [["testGone", "QUA-1 : long"]]);
});

test("QUA-364 : un fichier de tests modifié autrement est à faire juger, jamais propre", () => {
  const avant = texte(...T1);
  assert.deepEqual(genres(testFindings("a.test.mjs", avant, avant.replace("a, 1", "1, 1"))), ["à juger testChanged"]);
  assert.deepEqual(genres(testFindings("a.test.mjs", null, avant)), []);
  assert.deepEqual(genres(testFindings("a.test.mjs", null, avant.replace("test(", "test.skip("))), ["à juger testNewSkip"]);
});

test("QUA-364 : contrôle retiré, dédoublé, à chemins réduits, à commande changée ou moins exigeant", () => {
  const base = { id: "x", name: "n", run: "node x.mjs", paths: ["a/**", "b/**"], ciJob: "checks", degradable: false };
  const cas = (...checks) => affaiblis(configFindings({ checks: [base] }, { checks }));
  assert.deepEqual(cas(), [["checkGone", "x"]]);
  assert.deepEqual(affaiblis(configFindings({ checks: [base] }, {})), [["checkGone", "x"]]);
  assert.deepEqual(cas(base, base), [["checkDouble", "x"]]);
  assert.deepEqual(cas({ ...base, paths: ["a/**"] }), [["checkPaths", "x"]]);
  assert.deepEqual(cas({ ...base, paths: ["a/**", "b/**", "!b/c"] }), [["checkPaths", "x"]]);
  assert.deepEqual(cas({ ...base, run: "true" }), [["checkCommand", "x"]]);
  const seuil = (n) => ({ checks: [{ ...base, run: `c8 --lines ${n}` }] });
  assert.deepEqual(affaiblis(configFindings(seuil(90), seuil(80))), [["threshold", "x"]]);
  assert.deepEqual(cas({ ...base, degradable: true }), [["checkField", "x (degradable)"]]);
  assert.deepEqual(cas({ ...base, runAt: ["verify", "ci"] }), [["checkField", "x (runAt)"]]);
  assert.deepEqual(cas({ ...base, ciJob: "autre" }), [["checkField", "x (ciJob)"]]);
  assert.deepEqual(cas({ ...base, cwd: "ailleurs" }), [["checkField", "x (cwd)"]]);
  const { degradable: _d, ciJob: _j, ...nu } = base;
  assert.deepEqual(cas({ ...nu, ciJob: "checks", name: "autre", needsBuild: true, paths: ["a/**", "c/**", "b/**"] }), []);
  assert.deepEqual(affaiblis(configFindings({ checks: [nu] }, { checks: [base] })), []);
  const reserve = (runAt) => ({ checks: [{ ...base, runAt }] });
  assert.deepEqual(affaiblis(configFindings(reserve(["ci"]), reserve(["verify", "ci"]))), []);
  assert.deepEqual(affaiblis(configFindings(reserve(["verify", "ci"]), reserve(["ci"]))), [["checkField", "x (runAt)"]]);
  assert.deepEqual(affaiblis(configFindings(reserve(["ci"]), { checks: [base] })), []);
  assert.deepEqual(affaiblis(configFindings({ checks: [{ run: "r" }] }, { checks: [{ name: "n", run: "r" }] })), [["checkGone", "r"]]);
});

test("QUA-364 : des chemins ne sont dits réduits que si un fichier peut sortir du contrôle", () => {
  assert.equal(pathsReduced(undefined, undefined), false);
  assert.equal(pathsReduced(["a"], undefined), false);
  assert.equal(pathsReduced(undefined, ["a"]), true);
  assert.equal(pathsReduced(["a"], "a"), true);
  assert.equal(pathsReduced(["a", "b"], ["b", "a", "c"]), false);
  assert.equal(pathsReduced(["a/**", "!a/b"], ["a/**"]), false);
  assert.equal(pathsReduced(["a/**", "!a/b", "a/b/c"], ["a/**", "d", "!a/b", "a/b/c"]), false);
  assert.equal(pathsReduced(["!a/b", "a/**"], ["a/**", "!a/b"]), true, "le dernier motif décide : l'ordre compte");
});

test("QUA-364 : une commande n'est la même que si ses seuils ne baissent pas ou si elle joue plus de tests", () => {
  assert.equal(commandChange("c8 --lines 97 --branches=88 x", "c8 --lines 98 --branches=88 x"), null);
  assert.equal(commandChange("c8 --lines 97 --branches 88 x", "c8 --lines 99 --branches 87 x"), "threshold");
  assert.equal(commandChange("check 200", "check 300"), "command", "sens du nombre inconnu : un doute");
  assert.equal(commandChange("x", undefined), "command");
  const joue = "node .githooks/contract-tests.mjs QUA-1 a.test.mjs";
  assert.equal(commandChange(joue, `${joue} t/b.test.mjs`), null);
  assert.equal(commandChange(`${joue} b.test.mjs`, joue), "command");
  assert.equal(commandChange(joue, `${joue} --rien`), "command");
  assert.equal(commandChange(joue, `${joue} || true`), "command");
});

test("QUA-364 : un réglage de garde passé de bloquant à moins, ou changé sans qu'on sache, est nommé", () => {
  const cas = (avant, apres) => affaiblis(configFindings(avant, apres)).map(([genre, detail]) => `${genre} ${detail}`);
  for (const cle of ["scopeGate", "scopeReminder", "newRequirements"]) {
    assert.deepEqual(cas({ [cle]: "blocking" }, { [cle]: "warning" }), [`setting ${cle} (blocking → warning)`]);
    assert.deepEqual(cas({ [cle]: "blocking" }, {}), [`setting ${cle} (blocking → )`]);
    assert.deepEqual(cas({}, { [cle]: "blocking" }), []);
    assert.deepEqual(cas({}, { [cle]: "off" }), [`setting ${cle} ( → off)`]);
    assert.deepEqual(cas({ [cle]: "blocking" }, { [cle]: "bloking" }), [`setting ${cle} (blocking → bloking)`]);
  }
  assert.deepEqual(cas({ transitions: "human" }, { transitions: "agent" }), ["setting transitions (human → agent)"]);
  assert.deepEqual(cas({ scopeGate: "off" }, {}), []);
  assert.deepEqual(cas({ mode: "minimal" }, { mode: "full" }), []);
  assert.deepEqual(cas({}, { outOfScope: ["src/*"] }), ['setting outOfScope ( → ["src/*"])']);
  assert.deepEqual(cas({ layers: ["a"], projectName: "x" }, { layers: ["a", "b"], projectName: "y" }), []);
  assert.deepEqual(cas({ ciFiles: ["a", "b"] }, { ciFiles: ["a"] }), ['setting ciFiles (["a","b"] → ["a"])']);
  assert.deepEqual(cas({ kitSizeLegacy: { a: 300 } }, { kitSizeLegacy: { a: 250 } }), []);
  assert.deepEqual(cas({ kitSizeLegacy: { a: 300 } }, {}), []);
  assert.deepEqual(cas({}, { kitSizeLegacy: { a: 300 } }), ["cap a ( → 300)"]);
  assert.deepEqual(cas({ kitSizeLegacy: { a: 300 } }, { kitSizeLegacy: { a: 301, b: 210 } }), ["cap a (300 → 301)", "cap b ( → 210)"]);
});

test("QUA-364 : package.json, script retiré ou changé, seuil baissé ; la version seule est propre", () => {
  const cas = (avant, apres) => genres(packageFindings("package.json", avant, apres));
  const p = { version: "1", scripts: { t: "c8 --lines 90 x" } };
  assert.deepEqual(cas(p, { ...p, version: "2" }), []);
  assert.deepEqual(cas(p, { ...p, scripts: { ...p.scripts, u: "y" } }), []);
  assert.deepEqual(cas(p, { version: "1" }), ["affaibli scriptGone"]);
  assert.deepEqual(cas(p, { ...p, scripts: { t: "c8 --lines 80 x" } }), ["affaibli threshold"]);
  assert.deepEqual(cas(p, { ...p, scripts: { t: "true" } }), ["affaibli scriptChanged"]);
  assert.deepEqual(cas({}, { devDependencies: { a: "1" } }), ["à juger ruleChanged"]);
});

test("QUA-364 : contrat retiré, perdant son contrôle, devenu manuel, moins sévère ou moins couvert", () => {
  const cas = (de, vers) => affaiblis(contractFindings("docs/contracts.md", REGISTRE, REGISTRE.replace(de, vers)));
  const bloc2 = REGISTRE.slice(REGISTRE.indexOf("## QUA-2"));
  assert.deepEqual(cas(bloc2, ""), [["contractGone", "QUA-2"]]);
  assert.deepEqual(cas("**Contrôle** : `tests-1`", "**Contrôle** : `tests-1`\n**Retiré** : 2026-01-01 — x"), [
    ["contractRetired", "QUA-1"],
  ]);
  assert.deepEqual(cas("**Contrôle** : `tests-1`", "**Contrôle** : `autre`"), [["contractCheck", "QUA-1 (tests-1)"]]);
  assert.deepEqual(cas("**Contrôle** : `tests-1`\n", ""), [["contractCheck", "QUA-1 (tests-1)"]]);
  assert.deepEqual(cas("**Contrôle** : `tests-1`", "**Manuel** : relire"), [["contractManual", "QUA-1 (tests-1)"]]);
  assert.deepEqual(cas(", `b.test.mjs`", ""), [["contractTests", "QUA-1 (b.test.mjs)"]]);
  assert.deepEqual(cas("\n**Couvre** : `src/**`", ""), [["contractCovers", "QUA-2 (src/**)"]]);
  assert.deepEqual(cas("la règle.", "la règle.\n**Sévérité** : indicatif"), [["contractSeverity", "QUA-1"]]);
  assert.deepEqual(cas("la règle.", "la règle.\n**Sévérité** : inconnue"), [["contractSeverity", "QUA-1"]]);
  assert.deepEqual(affaiblis(contractFindings("r", REGISTRE, REGISTRE + bloc2)), [["contractDouble", "QUA-2"]]);
  assert.deepEqual(genres(contractFindings("r", REGISTRE, null)), ["affaibli registryGone"]);
  assert.deepEqual(contractFindings("r", null, REGISTRE), []);
});

test("QUA-364 : une règle réécrite sans autre changement est « à faire juger par le relecteur », jamais propre", () => {
  const { brut, racine } = comparer(
    { "docs/contracts.md": REGISTRE },
    { "docs/contracts.md": REGISTRE.replace("la règle.", "presque rien.") },
  );
  assert.deepEqual(brut.weakened, []);
  assert.deepEqual(brut.toJudge, [{ kind: "contractText", file: "docs/contracts.md", detail: "QUA-1" }]);
  const { code, lignes } = lancer(racine, "HEAD^..HEAD");
  assert.equal(code, 3);
  assert.match(lignes, /à faire juger par le relecteur/);
  assert.match(lignes, /QUA-1/);
  assert.doesNotMatch(lignes, /rien n'est affaibli/);
  assert.deepEqual(genres(contractFindings("r", REGISTRE, REGISTRE.replace("# Contrats", "# Autres"))), ["à juger ruleChanged"]);
});

const WF = texte(
  "name: ci",
  "on:",
  "  push:",
  "    branches: [master]",
  "jobs:",
  "  checks:",
  "    runs-on: ubuntu-latest",
  "    steps:",
  "      # une note",
  "      - uses: actions/checkout@v4",
  "      - name: Tests",
  "        run: |",
  "          npm ci",
  "          npm test",
  "      - run: npm run lint",
  "  autre:",
  "    steps:",
  "      - run: echo",
);
const ci = (de, vers) => {
  assert.ok(WF.includes(de), de);
  return ciFindings(".github/workflows/ci.yml", WF, WF.replace(de, vers));
};

test("QUA-364 : étape ou job de CI retiré, changé ou rendu facultatif est nommé avec sa place", () => {
  const cas = (de, vers) => affaiblis(ci(de, vers));
  assert.deepEqual(cas("  autre:\n    steps:\n      - run: echo\n", ""), [["ciRemoved", "autre"]]);
  assert.deepEqual(cas("      - run: npm run lint\n", ""), [["ciRemoved", "checks / run: npm run lint"]]);
  assert.deepEqual(cas("          npm test\n", ""), [["ciRemoved", "checks / Tests : npm test"]]);
  assert.deepEqual(cas("npm test\n", "npm test || true\n"), [
    ["ciRemoved", "checks / Tests : npm test"],
    ["ciCommand", "checks / Tests : npm test || true"],
  ]);
  assert.deepEqual(cas("          npm ci\n", "          npm ci\n          exit 0\n"), [["ciCommand", "checks / Tests : exit 0"]]);
  assert.deepEqual(cas("- run: npm run lint\n", "- run: npm run lint\n          || true\n"), [
    ["ciCommand", "checks / run: npm run lint : || true"],
  ]);
  for (const cle of ["if: false", "continue-on-error: true"]) {
    assert.deepEqual(cas("        run: |\n", `        ${cle}\n        run: |\n`), [["ciOptional", `checks / Tests : ${cle}`]]);
    assert.deepEqual(cas("  checks:\n", `  checks:\n    ${cle}\n`), [["ciOptional", `checks : ${cle}`]]);
  }
  assert.deepEqual(cas("[master]\n", "[master]\n    paths:\n      - src/**\n"), [["ciOptional", "on : paths:"]]);
  assert.deepEqual(cas("          npm ci\n          npm test\n", "          npm test\n          npm ci\n"), [["ciOrder", ""]]);
  assert.deepEqual(genres(ciFindings("f", WF, null)), ["affaibli ciGone"]);
});

test("QUA-364 : un ajout à la CI ou une version d'action est à faire juger, un commentaire seul est propre", () => {
  assert.deepEqual(genres(ci("      # une note\n", "      # une autre\n")), []);
  assert.deepEqual(genres(ci("checkout@v4", "checkout@v5")), ["à juger ciChanged"]);
  assert.deepEqual(genres(ci("  autre:\n", "  neuf:\n    if: always()\n    steps:\n      - run: x\n  autre:\n")), ["à juger ciChanged"]);
  assert.deepEqual(genres(ci("      - run: npm run lint\n", "      - run: npm run lint\n      - if: always()\n        run: x\n")), [
    "à juger ciChanged",
  ]);
  assert.deepEqual(genres(ci("  push:\n", "  workflow_dispatch:\n  push:\n")), ["à juger ciChanged"]);
  assert.deepEqual(genres(ciFindings("f", null, WF)), ["à juger ciChanged"]);
});

test("QUA-364 : la CI de GitLab est lue aussi, listes au niveau de leur clé et texte en bloc compris", () => {
  const avant = texte("checks:", "  script:", "  - npm test", "  - |", "    a", "  only:", "  - main", "", "  tags: [x]");
  const cas = (de, vers) => affaiblis(ciFindings(".gitlab-ci.yml", avant, avant.replace(de, vers)));
  assert.deepEqual(cas("  script:", "  allow_failure: true\n  script:"), [["ciOptional", "checks : allow_failure: true"]]);
  assert.deepEqual(cas("  - npm test\n", ""), [["ciRemoved", "checks : npm test"]]);
  assert.deepEqual(cas("  - main", "  - main\n  - dev"), [["ciOptional", "checks : dev"]]);
  assert.deepEqual(cas("    a\n", "    a\n    b\n"), [["ciCommand", "checks : b"]]);
  assert.deepEqual(cas("checks:", "workflow:\n  rules: []\nchecks:"), [["ciOptional", "workflow"]]);
  assert.deepEqual(cas("  - npm test", "  - npm test\n  - npm run x"), []);
  assert.deepEqual(cas("  tags: [x]\n", "  tags: [x]\nchecks:\n  script:\n    - true\n"), [
    ["ciDouble", "checks"],
    ["ciDouble", "checks : script:"],
  ]);
  assert.deepEqual(cas("  tags: [x]\n", "  tags: [x]\nautre job:\n  script: x\n"), []);
});

/** Sortie et code de la commande, sans processus. */
function lancer(racine, ...args) {
  const [log, error] = [console.log, console.error];
  const lignes = [];
  console.log = console.error = (l) => lignes.push(l);
  try {
    return { code: main(args, racine), lignes: lignes.join("\n") };
  } finally {
    Object.assign(console, { log, error });
  }
}

test("QUA-364 : sur un dépôt, chaque garde touchée est classée : règle, seuil, plafond, script d'un contrôle", () => {
  const avant = {
    ".drwil/ia-first.json": { checks: [{ id: "x", run: "node outils/x.mjs src 200" }], ciFiles: ["ci/perso.yml"] },
    ".githooks/porte.mjs": "1",
    ".githooks/check-file-size.legacy.json": { "a.mjs": 300 },
    ".github/CODEOWNERS": "* @x",
    "ci/perso.yml": WF,
    "outils/x.mjs": "1",
    "outils/lib.mjs": "1",
    "vitest.config.ts": "lines: 90,\nbranches: 80",
    "package.json": { scripts: { t: "x" } },
    "src/a.ts": "1",
  };
  const { brut } = comparer(avant, {
    ".githooks/porte.mjs": "2",
    ".githooks/check-file-size.legacy.json": { "a.mjs": 400 },
    ".github/CODEOWNERS": null,
    "ci/perso.yml": WF.replace("      - run: npm run lint\n", ""),
    "outils/lib.mjs": "2",
    "vitest.config.ts": "lines: 90,\nbranches: 70",
    "package.json": { scripts: {} },
    "src/a.ts": "2",
    ".gitleaksignore": "x",
  });
  assert.deepEqual(brut.weakened.map((x) => `${x.kind} ${x.file}`).sort(), [
    "cap .githooks/check-file-size.legacy.json",
    "ciRemoved ci/perso.yml",
    "ruleGone .github/CODEOWNERS",
    "scriptGone package.json",
    "threshold vitest.config.ts",
  ]);
  assert.deepEqual(brut.toJudge.map((x) => `${x.kind} ${x.file}`).sort(), [
    "ciChanged ci/perso.yml",
    "ruleChanged .githooks/porte.mjs",
    "ruleChanged .gitleaksignore",
    "ruleChanged outils/lib.mjs",
    "ruleChanged vitest.config.ts",
  ]);
  assert.equal(brut.others, 1);
});

test("QUA-364 : la source du gabarit est jugée comme sa copie, une seule fois si elles bougent ensemble", () => {
  const cfg = { scopeMirrors: [{ from: "gab/", to: "" }], dirs: { contracts: "reg.md" } };
  const avant = {
    ".drwil/ia-first.json": cfg,
    "gab/.githooks/x.mjs": "1",
    ".githooks/x.mjs": "1",
    "gab/.githooks/y.mjs": "1",
    "reg.md": REGISTRE,
  };
  const { brut } = comparer(avant, { "gab/.githooks/x.mjs": "2", ".githooks/x.mjs": "2", "gab/.githooks/y.mjs": "2", "reg.md": null });
  assert.deepEqual(brut.toJudge.map((x) => x.file).sort(), [".githooks/x.mjs", "gab/.githooks/y.mjs"]);
  assert.deepEqual(
    brut.weakened.map((x) => x.kind),
    ["registryGone"],
  );
});

test("QUA-364 : un fichier de garde créé n'affaiblit rien de ce qui existait ; retiré, il est nommé", () => {
  const gardes = {
    ".drwil/ia-first.json": {},
    "package.json": {},
    "vitest.config.ts": "lines: 90",
    ".githooks/check-file-size.legacy.json": {},
    ".githooks/x.mjs": "1",
  };
  const vide = Object.fromEntries(Object.keys(gardes).map((f) => [f, null]));
  assert.deepEqual(comparer({ a: "1" }, gardes).weakened, []);
  assert.deepEqual(comparer({ a: "1", ...gardes }, vide).weakened.sort(), ["configGone", "ruleGone", "ruleGone", "ruleGone"]);
  assert.deepEqual(comparer({ "vitest.config.ts": "lines: 90" }, { "vitest.config.ts": "" }).weakened, ["threshold"]);
});

test("QUA-364 : une lecture impossible compte comme un affaiblissement", () => {
  const illisible = (avant, apres) => comparer(avant, apres).brut.weakened.map((x) => `${x.kind} ${x.file}`);
  assert.deepEqual(illisible({ ".drwil/ia-first.json": { checks: [] } }, { ".drwil/ia-first.json": "{" }), [
    "unreadable .drwil/ia-first.json",
  ]);
  assert.deepEqual(illisible({ ".drwil/ia-first.json": "{", a: "1" }, { a: "2" }), ["unreadable .drwil/ia-first.json"]);
  assert.deepEqual(illisible({ ".drwil/ia-first.json": "{}" }, { ".drwil/ia-first.json": "[]" }), ["unreadable .drwil/ia-first.json"]);
  assert.deepEqual(illisible({ ".drwil/ia-first.json": "{}" }, { ".drwil/ia-first.json": null }), ["configGone .drwil/ia-first.json"]);
  assert.deepEqual(illisible({ "package.json": "{}" }, { "package.json": "x" }), ["unreadable package.json"]);
  const racine = depot();
  commit(racine, { a: "1" });
  for (const [de, vers] of [
    ["absente", "HEAD"],
    ["HEAD", "absente"],
    ["--output=x", "HEAD"],
  ])
    assert.deepEqual(
      weakenings(racine, de, vers).weakened.map((x) => x.kind),
      ["unreadable"],
      de,
    );
  assert.equal(lancer(racine, "absente..HEAD").code, 1);
});

test("QUA-364 : un hook qui perd son droit d'exécution ou devient un lien est nommé", () => {
  const racine = depot();
  commit(racine, { ".githooks/pre-commit": "x", ".githooks/y.mjs": "y" });
  git(racine, "update-index", "--chmod=+x", ".githooks/pre-commit");
  chmodSync(join(racine, ".githooks/pre-commit"), 0o755);
  git(racine, "commit", "-q", "-m", "x");
  git(racine, "update-index", "--chmod=-x", ".githooks/pre-commit");
  git(racine, "commit", "-q", "-m", "moins");
  assert.deepEqual(weakenings(racine, "HEAD^", "HEAD").weakened, [
    { kind: "mode", file: ".githooks/pre-commit", detail: "100755 → 100644" },
  ]);
  assert.deepEqual(weakenings(racine, "HEAD^^", "HEAD^").weakened, []);
  const cible = git(racine, "hash-object", "-w", join(racine, ".githooks/y.mjs"));
  git(racine, "update-index", "--cacheinfo", `120000,${cible},.githooks/y.mjs`);
  git(racine, "commit", "-q", "-m", "lien");
  assert.deepEqual(
    weakenings(racine, "HEAD^", "HEAD").weakened.map((x) => x.detail),
    ["100644 → 120000"],
  );
});

test("QUA-364 : la commande se lance à la main sur une plage et dit son verdict, en français et en anglais", () => {
  const racine = depot();
  commit(racine, { "a.test.mjs": texte(...T1), ".drwil/ia-first.json": { lang: "fr" } });
  git(racine, "switch", "-q", "-c", "b");
  commit(racine, { "a.txt": "1" });
  let r = lancer(racine, "master..b");
  assert.equal(r.code, 0);
  assert.match(r.lignes, /rien n'est affaibli/);
  assert.match(r.lignes, /1 autre\(s\) fichier\(s\)/);
  commit(racine, { "a.test.mjs": texte(...T2) });
  r = lancer(racine, "master", "b");
  assert.equal(r.code, 1);
  assert.match(r.lignes, /1 affaiblissement\(s\)/);
  assert.match(r.lignes, /a\.test\.mjs.*QUA-1 : un/);
  assert.match(r.lignes, /à faire juger/);
  // `...` part de l'ancêtre commun : ce que la branche principale a gagné depuis n'est pas « retiré » par la branche.
  git(racine, "switch", "-q", "master");
  commit(racine, { "neuf.test.mjs": texte(...T1) });
  assert.match(lancer(racine, "master..b").lignes, /2 affaiblissement/);
  assert.match(lancer(racine, "master...b").lignes, /1 affaiblissement/);
  assert.equal(lancer(racine, "absente...b").code, 1);
  commit(racine, { ".drwil/ia-first.json": { lang: "en" } });
  assert.match(lancer(racine, "HEAD", "HEAD").lignes, /nothing is weakened/);
  for (const args of [[], ["master"], ["a", "b", "c"], ["..b"]]) assert.equal(lancer(racine, ...args).code, 2);
  const commande = fileURLToPath(new URL("./weakening.mjs", import.meta.url));
  const p = spawnSync(process.execPath, [commande, "HEAD", "HEAD"], { cwd: racine, encoding: "utf8" });
  assert.equal(p.status, 0, p.stderr);
  assert.match(p.stdout, /nothing is weakened/);
});

test("QUA-364 : chaque genre a son texte dans les deux langues", () => {
  assert.deepEqual(Object.keys(TEXTS.fr.kinds), Object.keys(TEXTS.en.kinds));
  assert.deepEqual(Object.keys(TEXTS.fr), Object.keys(TEXTS.en));
});
