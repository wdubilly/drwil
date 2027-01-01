// Un projet dont les seuls contrôles déclarés sont ceux du kit : `init`, `doctor` et `verify` disent que rien ne teste son
// code (QUA-387), une passe de contrôles le compte et l'écrit dans son détail (QUA-388).
import { test } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { doctor, init, verify, verdictJson, formatForAgent, formatVerdict } from "../dist/index.js";
import { AUDIT_ID, KIT_CHECKS, noOwnCheck, testsNothing } from "../dist/own-checks.js";
import { capture, checks, config, contrat, GABARIT, projetVerify, quiet, tmp } from "./kit-commun.mjs";

const FR = /Rien ne teste encore le code de ce projet : .*`\.drwil\/ia-first\.json` → `checks`.*"run": "npm test".*`npx drwil guarantees`/;
const EN = /Nothing tests this project's code yet: .*`\.drwil\/ia-first\.json` → `checks`.*"run": "npm test".*`npx drwil guarantees`/;
const TESTS = { id: "tests", name: "tests", run: 'node -e "process.exit(0)"' };

const regler = (dir, reglages) =>
  writeFileSync(join(dir, ".drwil/ia-first.json"), `${JSON.stringify({ ...config(dir), ...reglages }, null, 2)}\n`);
const installer = (dir, options = {}) =>
  capture(() => init({ lang: "fr", targetDir: dir, git: false, ci: "none", tools: "claude", ...options }));
const neuf = async (options) => {
  const dir = tmp();
  await quiet(() => installer(dir, options));
  return dir;
};
const point = async (dir) => {
  const d = await doctor({ targetDir: dir, exec: () => ({ status: 1, stdout: "" }) });
  return { code: d.code, point: d.points.find((p) => p.id === "own-checks") };
};

/** Un projet dont le seul contrat est prouvé par le contrôle du kit : le verdict ne dépend que de lui. */
const juge = async (reglages) => {
  const dir = await projetVerify(contrat("QUA-001", "**Contrôle** : `taille-kit`"));
  regler(dir, { checks: KIT_CHECKS, ...reglages });
  return dir;
};

test("QUA-387 : init finit par dire que rien ne teste le code, avec et sans code, en français et en anglais", async () => {
  const vide = await installer(tmp());
  assert.match(vide.at(-1), FR, vide.join("\n"));
  assert.ok(vide.at(-1).startsWith("⚠ "));
  const dir = tmp();
  writeFileSync(join(dir, "package.json"), '{ "name": "demo" }\n');
  writeFileSync(join(dir, "index.js"), "export const deux = 2;\n");
  const avecCode = await installer(dir, { lang: "en" });
  assert.match(avecCode.at(-1), EN, avecCode.join("\n"));
});

test("QUA-387 : init relancé se tait une fois un contrôle du projet déclaré, ou les garanties imposées", async () => {
  const dir = await neuf();
  assert.match((await installer(dir)).at(-1), FR, "rien n'a changé : toujours dit");
  regler(dir, { checks: [...KIT_CHECKS, TESTS] });
  assert.doesNotMatch((await installer(dir)).join("\n"), FR);
  regler(dir, { checks: KIT_CHECKS, guarantees: { enforced: true } });
  assert.doesNotMatch((await installer(dir)).join("\n"), FR);
});

test("QUA-387 : doctor avertit sans changer son code, et se tait avec un contrôle du projet ou les garanties imposées", async () => {
  const dir = await neuf();
  const averti = await point(dir);
  assert.equal(averti.point?.state, "warning");
  assert.match(averti.point.detail, FR);
  regler(dir, { lang: "en" });
  assert.match((await point(dir)).point.detail, EN);
  regler(dir, { checks: [...KIT_CHECKS, TESTS] });
  assert.deepEqual(await point(dir), { code: averti.code, point: undefined });
  regler(dir, { checks: KIT_CHECKS, guarantees: { enforced: true } });
  assert.equal((await point(dir)).point, undefined);
});

test("QUA-387 : verify le dit sans changer son verdict ni son code ; rien dans la sortie d'agent", async () => {
  const averti = await verify({ targetDir: await juge() });
  assert.match(formatVerdict(averti), new RegExp(`^- ${FR.source}`, "m"));
  assert.match(verdictJson(averti).notices.join("\n"), FR);
  assert.doesNotMatch(formatForAgent(verdictJson(averti)), FR);
  const teste = await verify({ targetDir: await juge({ checks: [...KIT_CHECKS, TESTS] }) });
  assert.doesNotMatch(formatVerdict(teste), FR);
  assert.deepEqual([averti.status, averti.code, averti.errors], [teste.status, teste.code, teste.errors]);
  assert.equal(averti.status, "PASS");
  assert.match(formatVerdict(await verify({ targetDir: await juge({ lang: "en" }) })), EN);
  const impose = await verify({ targetDir: await juge({ guarantees: { enforced: true } }) });
  assert.doesNotMatch(formatVerdict(impose), FR, "les garanties obligatoires prennent le relais");
});

test("QUA-387 : aucun contrôle à lui : liste absente, vide ou du kit seul ; un seul contrôle du projet suffit", () => {
  for (const cfg of [{}, { checks: [] }, { checks: KIT_CHECKS }, { checks: KIT_CHECKS, guarantees: {} }])
    assert.match(noOwnCheck(cfg, "fr") ?? "", FR, JSON.stringify(cfg));
  for (const cfg of [{ checks: [TESTS] }, { checks: [{ run: "make test" }] }, { guarantees: { enforced: true } }])
    assert.equal(noOwnCheck(cfg, "fr"), null, JSON.stringify(cfg));
});

test("QUA-388 : la copie livrée des contrôles du kit et du texte est celle du paquet", async () => {
  const livre = await import(pathToFileURL(join(GABARIT, "base/.githooks/run-checks-texts.mjs")).href);
  for (const id of [...KIT_CHECKS.map((c) => c.id), AUDIT_ID, `${AUDIT_ID}-go`, `${AUDIT_ID}x`, "tests", "", undefined, null])
    assert.equal(livre.testsNothing(id), testsNothing(id), String(id));
  for (const { id } of KIT_CHECKS) assert.ok(testsNothing(id), id);
  for (const lang of ["fr", "en"]) assert.equal(livre.TEXTS[lang].noOwnCheck, noOwnCheck({}, lang));
});

test("QUA-388 : sur un projet neuf, la passe installée l'écrit dans son détail et réussit ; un test déclaré la fait taire", async () => {
  const dir = await neuf();
  const averti = checks(dir);
  assert.equal(averti.status, 0, averti.stdout + averti.stderr);
  assert.match(averti.stdout, new RegExp(`^\\[ia-first\\] ⚠ ${FR.source}`, "m"));
  regler(dir, { checks: [...KIT_CHECKS, TESTS] });
  const teste = checks(dir);
  assert.equal(teste.status, 0, teste.stdout + teste.stderr);
  assert.doesNotMatch(teste.stdout, FR);
});
