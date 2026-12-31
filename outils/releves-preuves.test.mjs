// QUA-339, QUA-348 : les relevés que couvrent ces attestations sont extraits de la CI et du code, et tenus à jour.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { appelsDuGeste, appelsForge, controlesCi, HORS_GESTE, modulesAtteints, releves } from "./releves-preuves.mjs";

const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..");
const lire = (f) => readFileSync(join(RACINE, f), "utf8");
const aJour = (f) =>
  assert.deepEqual(JSON.parse(lire(f)), JSON.parse(JSON.stringify(releves()[f])), `${f} : node outils/releves-preuves.mjs --ecrire`);

test("QUA-339 : le relevé versionné des noms, conditions et déclencheurs des jobs est celui des deux CI GitHub", () => {
  aJour("outils/releve-controles-ci.json");
});

test("QUA-339 : un nom, une condition, une dépendance, une matrice ou un déclencheur changé change le relevé ; une étape, non", () => {
  const ci = `on: [push, pull_request]
jobs:
  checks:
    name: checks
    if: always()
    needs: [plan]
    steps:
      - run: a
  tests:
    strategy: { matrix: { os: [linux] } }
    steps: []
`;
  const avant = controlesCi(ci);
  assert.deepEqual(avant.jobs.checks, { name: "checks", if: "always()", needs: ["plan"], matrix: null });
  for (const [de, vers] of [
    ["name: checks", "name: controles"],
    ["if: always()", "if: success()"],
    ["needs: [plan]", "needs: []"],
    ["os: [linux]", "os: [windows]"],
    ["on: [push, pull_request]", "on: [push]"],
    ["  tests:", "  essais:"],
  ])
    assert.notDeepEqual(controlesCi(ci.replace(de, vers)), avant, vers);
  assert.deepEqual(controlesCi(ci.replace("run: a", "run: b")), avant);
});

test("QUA-348 : le relevé versionné des appels à GitHub et à GitLab est celui du code atteint par le geste de release", () => {
  aJour("outils/releve-appels-forges.json");
  const appels = releves()["outils/releve-appels-forges.json"];
  assert.ok(appels["release-gesture-forge.mjs"].includes("pr merge … --merge --match-head-commit …"));
  assert.ok(appels["release-gesture-gitlab.mjs"].some((a) => a.startsWith("api --method PUT projects/:id/merge_requests/")));
  assert.ok(appels["create-release-version.mjs"].some((a) => a.startsWith("release create ")));
});

test("QUA-348 : chaque forme d'appel est lue dans le code : client, fonction qui transmet, liste à part, chemin REST, commande d'une chaîne", () => {
  const cas = {
    'gh(["pr", "close", pr]);': ["pr close …"],
    'run("glab", ["mr", "close", String(mr)]);': ["mr close …"],
    'const args = ["release", "create", v, ...fichiers];\nexecFileSync(outil, args);': ["release create … …"],
    'function json(a) { return gh(a); }\nconst projet = (c) => json(["api", `projects/:id${c}`]);\nprojet(`/releases/${v}`);': [
      "/releases/…",
      "api projects/:id…",
    ],
    'client.api("repos/{owner}/{repo}");': ["repos/{owner}/{repo}"],
    "execSync(`gh api ${chemin}`);": ["gh api …"],
    'gh(["pr", "view", ...(pr ? [pr] : []), "--json", "state"]);': ["pr view (…|) --json state"],
    'git(["push", "origin", tag]);': ["push origin …"],
    'console.log("gh pr close 3"); const x = ["poll", "agree"]; f(["--logs", d]);': [],
  };
  for (const [source, attendu] of Object.entries(cas)) assert.deepEqual(appelsForge(source), attendu, source);
});

test("QUA-348 : un appel ajouté, retiré ou à l'option changée change le relevé ; une variable renommée, un message ou un calcul, non", () => {
  const source = lire(".githooks/release-gesture-forge.mjs");
  const avant = appelsForge(source);
  for (const [de, vers] of [
    ['"--match-head-commit", ', ""],
    ['gh(["pr", "close", pr])', "fermer(pr)"],
    ["state,mergeCommit", "state"],
    ['tool: "gh",', 'tool: "gh", neuf: () => gh(["api", "user"]),'],
  ]) {
    assert.ok(source.includes(de), de);
    assert.notDeepEqual(appelsForge(source.replace(de, vers)), avant, de);
  }
  assert.deepEqual(appelsForge(source.replaceAll("sha", "commit_").replace("short(", "court(")), avant);
});

test("QUA-348 : un module atteint qui appelle une forge entre au relevé ; seul un écart nommé, et encore utile, l'en sort", () => {
  const fichiers = {
    "a.mjs": 'import { b } from "./b.mjs";\nconst c = await import("./c.mjs");',
    "b.mjs": 'import "./a.mjs";\ngh(["pr", "list"]);',
    "c.mjs": 'gh(["issue", "list"]);',
  };
  const modules = modulesAtteints(["a.mjs"], (f) => fichiers[f]);
  assert.deepEqual(appelsDuGeste(modules, {}), { "b.mjs": ["pr list"], "c.mjs": ["issue list"] });
  assert.deepEqual(appelsDuGeste(modules, { "c.mjs": "raison" }), { "b.mjs": ["pr list"] });
  assert.throws(() => appelsDuGeste(modules, { "a.mjs": "raison" }), /a\.mjs : écarté/);
  for (const raison of Object.values(HORS_GESTE)) assert.ok(raison);
});
