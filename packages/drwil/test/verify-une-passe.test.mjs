// QUA-396 : `drwil verify` joue par le même moteur que les hooks ; lui aussi attend son tour dans un dossier.
import assert from "node:assert/strict";
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { verify } from "../dist/index.js";
import { cli, contrat, projetReprise, projetVerify, read } from "./kit-commun.mjs";

// La passe qui joue ces tests tient le verrou de ce dépôt, pas celui des projets temporaires.
delete process.env.DRWIL_PASS_LOCK;

const VERROU = ".drwil/evidence/passe.lock";
const prendre = async (dir, lang = "fr") =>
  (await import(pathToFileURL(join(dir, ".githooks", "engine.mjs")).href)).takePass(dir, lang, { DRWIL_PASS_ID: "premiere" });
const VERT = contrat("QUA-001", "**Contrôle** : `ok`");

test("QUA-396 : verify est refusé, sans rien juger, pendant qu'une passe tourne dans le dossier ; une fois finie, il joue et range derrière lui", async () => {
  const dir = await projetVerify(VERT);
  const tour = await prendre(dir);
  const joues = [];
  const v = await verify({ targetDir: dir, onCheck: (id) => joues.push(id) });
  assert.deepEqual([v.status, v.code, v.contracts, joues], ["ERROR", 2, [], []]);
  assert.match(v.errors[0], /^une autre passe de contrôles tourne déjà dans ce dossier \(processus \d+, depuis /);
  const dit = cli(dir, "verify", "--agent");
  assert.equal(dit.status, 2);
  assert.match(dit.stdout, /GOVERNANCE: VERIFY ERROR/);
  assert.match(dit.stdout, /une autre passe de contrôles tourne déjà/);
  tour.release();
  assert.equal((await verify({ targetDir: dir })).status, "PASS");
  assert.ok(!existsSync(join(dir, VERROU)));
  assert.ok(!existsSync(join(dir, ".drwil/evidence/passe")) || !readdirSync(join(dir, ".drwil/evidence/passe")).length);
  assert.ok(!existsSync(join(dir, ".drwil/evidence")), "verify n'écrit rien : le dossier créé pour le verrou part avec lui");
});

test("QUA-396 : verify qui reprend tous ses verdicts n'a pas de tour à attendre", async () => {
  const dir = await projetReprise(VERT);
  const tour = await prendre(dir);
  assert.equal((await verify({ targetDir: dir })).status, "PASS");
  assert.ok(existsSync(join(dir, VERROU)), "le verrou de l'autre passe reste");
  tour.release();
});

test("QUA-396 : avec un kit installé plus ancien, sans ce verrou, verify joue comme avant", async () => {
  const dir = await projetVerify(VERT);
  const moteur = ".githooks/engine.mjs";
  const ancien = read(dir, moteur).replace(/^export \{ takePass \}.*\n/m, "");
  assert.notEqual(ancien, read(dir, moteur));
  writeFileSync(join(dir, moteur), ancien);
  assert.equal((await verify({ targetDir: dir })).status, "PASS");
});
