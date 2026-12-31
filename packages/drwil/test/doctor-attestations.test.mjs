// `drwil doctor` et les attestations : celles que grouper un contrôle ferait tomber, celles que `--fix` a fait tomber (QUA-318).
import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { attest, doctor, verify } from "../dist/index.js";
import { cli, config, contrat, git, projetVerify, read } from "./kit-commun.mjs";

const RISQUE = "attestations-at-risk";
const TOMBEES = "attestations-fallen";
const ecrire = (dir, f, texte) => {
  mkdirSync(dirname(join(dir, f)), { recursive: true });
  writeFileSync(join(dir, f), texte);
};
const regler = (dir, modifier) => {
  const cfg = config(dir);
  modifier(cfg);
  writeFileSync(join(dir, ".drwil/ia-first.json"), `${JSON.stringify(cfg, null, 2)}\n`);
};
const diagnostic = async (dir, fix = false) => (await doctor({ targetDir: dir, exec: () => ({ status: 1, stdout: "" }), fix })).points;
const detail = (points, id) => points.find((p) => p.id === id)?.detail;
const statuts = async (dir) => Object.fromEntries((await verify({ targetDir: dir })).contracts.map((k) => [k.id, k.status]));
const attestations = (dir) => {
  const dossier = join(dir, ".drwil/evidence/attestations");
  return readdirSync(dossier).map((f) => [f, readFileSync(join(dossier, f), "utf8")]);
};

/** Un projet à ces contrats et contrôles, `atteste` déjà attestés ; Vitest y est un faux qui passe toujours. */
async function projet(contrats, checks, atteste) {
  const dir = await projetVerify(contrats.join("\n"));
  git(dir, "init", "-q");
  ecrire(dir, "node_modules/vitest/package.json", JSON.stringify({ name: "vitest", version: "4.0.0", bin: "faux.mjs" }));
  ecrire(dir, "node_modules/vitest/faux.mjs", "");
  ecrire(dir, "node_modules/.bin/vitest", "#!/bin/sh\nexit 0\n");
  ecrire(dir, "node_modules/.bin/vitest.cmd", "@exit /b 0\r\n");
  chmodSync(join(dir, "node_modules/.bin/vitest"), 0o755);
  ecrire(dir, "package.json", "{}\n");
  regler(dir, (cfg) => cfg.checks.push(...checks));
  for (const id of atteste) {
    const r = await attest({ targetDir: dir, id, confirm: async () => true });
    assert.equal(r.code, 0, r.message);
  }
  return dir;
}

const filtre = (id, option = "") => ({ id: id.toLowerCase(), run: `npx vitest run ${option}-t "${id}"` });
const humain = (id, ...controles) =>
  contrat(id, `**Contrôle** : ${controles.map((c) => `\`${c}\``).join(", ")}\n**Manuel** : relecture\n**Couvre** : aucun — jugement`);

const complet = async () => {
  const dir = await projet(
    [
      humain("APP-001", "app-001"),
      humain("APP-002", "app-002"),
      humain("APP-003", "app-003"),
      humain("APP-004", "app-004"),
      humain("APP-005", "ok"),
      humain("APP-009", "ok", "app-001"),
      contrat("APP-010", "**Contrôle** : `app-001`"),
    ],
    [filtre("APP-001"), filtre("APP-002"), filtre("APP-003"), filtre("APP-004", "--config v.config.ts ")],
    ["APP-001", "APP-002", "APP-004", "APP-005", "APP-009"],
  );
  // APP-002 : sa règle change après l'attestation, déjà obsolète. APP-003 : jamais attesté.
  writeFileSync(join(dir, "docs/contracts.md"), read(dir, "docs/contracts.md").replace("exigence APP-002", "autre exigence APP-002"));
  return dir;
};

test("QUA-318 sans --fix : l'attestation valide que le groupement ferait tomber est dite, contrat d'un autre ID compris ; ni l'obsolète, ni l'absente ; rien d'écrit", async () => {
  const dir = await complet();
  const [avant, preuves] = [read(dir, ".drwil/ia-first.json"), attestations(dir)];
  const points = await diagnostic(dir);
  const fr = detail(points, RISQUE);
  assert.match(fr, /^grouper `app-001` : APP-001, APP-009 ; grouper `app-004` : APP-004 — .*`npx drwil attest <ID>`/);
  assert.doesNotMatch(fr, /APP-002|APP-003|APP-005|APP-010/);
  assert.equal(points.find((p) => p.id === RISQUE).state, "warning");
  assert.equal(detail(points, TOMBEES), undefined, "rien n'est tombé");
  assert.equal(read(dir, ".drwil/ia-first.json"), avant);
  assert.deepEqual(attestations(dir), preuves);
  regler(dir, (cfg) => {
    cfg.lang = "en";
  });
  assert.match(
    detail(await diagnostic(dir), RISQUE),
    /^grouping `app-001`: APP-001, APP-009 ; grouping `app-004`: APP-004 — .*to attest again/,
  );
});

test("QUA-318 --fix : réécrit, puis nomme les attestations tombées de son fait, celles que verify juge tombées ; aucune écrite ; un second --fix ne dit rien", async () => {
  const dir = await complet();
  const preuves = attestations(dir);
  const avant = await statuts(dir);
  const points = await diagnostic(dir, true);
  assert.match(detail(points, "fixed"), /`app-001` groupé ; `app-002` groupé ; `app-003` groupé/);
  assert.match(detail(points, TOMBEES), /^APP-001, APP-009 — .*`npx drwil attest <ID>`/);
  assert.equal(points.find((p) => p.id === TOMBEES).state, "warning");
  assert.match(detail(points, RISQUE), /^grouper `app-004` : APP-004 — /, "le contrôle laissé à la main reste annoncé");
  const apres = await statuts(dir);
  // Le faux Vitest ne rend aucun résultat à la forme groupée : seuls comptent les statuts qui ne sont plus ATTESTED.
  const tombes = Object.keys(avant).filter((id) => avant[id] === "ATTESTED" && apres[id] !== "ATTESTED");
  assert.deepEqual(tombes, ["APP-001", "APP-009"], "le même jugement que verify");
  assert.deepEqual(attestations(dir), preuves);
  const ecrit = read(dir, ".drwil/ia-first.json");
  assert.equal(detail(await diagnostic(dir, true), TOMBEES), undefined);
  assert.equal(read(dir, ".drwil/ia-first.json"), ecrit);
});

test("QUA-318 attestations : un contrôle cité après l'attestation ne la fait pas tomber ; une configuration couverte tombe ; un contrat retiré est ignoré", async () => {
  const dir = await projet(
    [humain("APP-001", "ok"), humain("APP-002", "ok"), humain("APP-003", "app-001")],
    [filtre("APP-001")],
    ["APP-001", "APP-002", "APP-003"],
  );
  const registre = read(dir, "docs/contracts.md");
  const cite = registre.replace("**Contrôle** : `ok`", "**Contrôle** : `ok`, `app-001`");
  writeFileSync(join(dir, "docs/contracts.md"), cite);
  assert.match(detail(await diagnostic(dir), RISQUE), /^grouper `app-001` : APP-003 — /);
  // APP-002 couvre la configuration elle-même : toute réécriture la fait tomber, sans citer le contrôle.
  writeFileSync(
    join(dir, "docs/contracts.md"),
    cite.replace(/(## APP-002[\s\S]*?\*\*Couvre\*\* : )aucun — jugement/, "$1`.drwil/ia-first.json`"),
  );
  assert.equal((await attest({ targetDir: dir, id: "APP-002", confirm: async () => true })).code, 0);
  assert.match(detail(await diagnostic(dir), RISQUE), /^grouper `app-001` : APP-002, APP-003 — /);
  assert.match(detail(await diagnostic(dir, true), TOMBEES), /^APP-002, APP-003 — /);
  assert.match(cli(dir, "doctor").stdout, /drwil doctor/);
  writeFileSync(join(dir, "docs/contracts.md"), registre.replaceAll("**Manuel** : relecture\n", "**Retiré** : 2026-12-31 — essai\n"));
  assert.equal(detail(await diagnostic(dir), RISQUE), undefined);
});

test("QUA-318 --fix : une attestation tombée par des paths posés est nommée aussi", async () => {
  const dir = await projet([humain("APP-001", "lent")], [{ id: "lent", run: 'node -e "process.exit(0)"' }], ["APP-001"]);
  regler(dir, (cfg) => {
    cfg.checks.find((c) => c.id === "lent").runAt = ["ci"];
  });
  assert.equal(detail(await diagnostic(dir), RISQUE), undefined, "aucun contrôle à grouper");
  assert.match(detail(await diagnostic(dir, true), TOMBEES), /^APP-001 — /);
});
