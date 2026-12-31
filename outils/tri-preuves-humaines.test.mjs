// QUA-374 : chaque contrat à preuve humaine du registre porte sa décision de tri (outils/tri-des-preuves-humaines.md).
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { readContracts } from "../.githooks/contracts.mjs";

const RACINE = join(dirname(fileURLToPath(import.meta.url)), "..");
const TRI = "outils/tri-des-preuves-humaines.md";
const DECISIONS = ["gardé", "devenu test", "part humaine à retirer", "à retirer"];

/** Lignes du tableau : `{ id, objet, decision, raison, suite }`. */
function lignes(texte) {
  return texte
    .split(/\r?\n/)
    .filter((l) => /^\| `/.test(l))
    .map((l) => {
      const [contrat, decision, raison, suite] = l
        .slice(1, -1)
        .split("|")
        .map((c) => c.trim());
      const [, id, objet] = /^`([A-Z][A-Z0-9]*-\d+)`\s*(.*)$/.exec(contrat) ?? [];
      return { id, objet, decision, raison, suite };
    });
}

/** Ce qui manque au tri `tri` du registre `registre`, en clair ; vide : tout est trié. */
function problemes(registre, tri) {
  const humains = readContracts(registre)
    .filter((c) => !c.retired && (c.manual || c.checks === null))
    .map((c) => c.id);
  const triees = lignes(tri);
  const ids = triees.map((l) => l.id);
  return [
    ...humains.filter((id) => !ids.includes(id)).map((id) => `${id} : preuve humaine sans décision de tri`),
    ...ids.filter((id) => !humains.includes(id)).map((id) => `${id} : trié, mais sans preuve humaine au registre`),
    ...ids.filter((id, i) => ids.indexOf(id) !== i).map((id) => `${id} : trié deux fois`),
    ...triees.filter((l) => !DECISIONS.includes(l.decision)).map((l) => `${l.id} : décision inconnue « ${l.decision} »`),
    ...triees.filter((l) => !l.objet || !l.raison || !l.suite).map((l) => `${l.id} : objet, raison ou suite absente`),
  ];
}

const REGISTRE = `## QUA-001 — humain
**Règle** : r.
**Manuel** : relire

## QUA-002 — automatique
**Règle** : r.
**Contrôle** : \`ok\`

## QUA-003 — retiré
**Manuel** : relire
**Retiré** : 2026-12-01 — remplacé

## SEC-001 — historique, sans contrôle
**Règle** : r.
`;
const ligne = (id, decision = "gardé", raison = "lisibilité") => `| \`${id}\` objet | ${decision} | ${raison} | Rien. |\n`;

test("QUA-374 : un contrat à preuve humaine sans décision, en trop, en double, sans raison ou à la décision inconnue est nommé", () => {
  const complet = ligne("QUA-001") + ligne("SEC-001", "à retirer", "sans objet");
  assert.deepEqual(problemes(REGISTRE, complet), []);
  assert.deepEqual(problemes(REGISTRE, ligne("QUA-001")), ["SEC-001 : preuve humaine sans décision de tri"]);
  assert.deepEqual(problemes(REGISTRE, complet + ligne("QUA-002")), ["QUA-002 : trié, mais sans preuve humaine au registre"]);
  assert.deepEqual(problemes(REGISTRE, complet + ligne("QUA-003")), ["QUA-003 : trié, mais sans preuve humaine au registre"]);
  assert.deepEqual(problemes(REGISTRE, complet + ligne("QUA-001")), ["QUA-001 : trié deux fois"]);
  assert.deepEqual(problemes(REGISTRE, ligne("QUA-001", "à voir") + ligne("SEC-001")), ["QUA-001 : décision inconnue « à voir »"]);
  assert.deepEqual(problemes(REGISTRE, ligne("QUA-001", "gardé", "") + ligne("SEC-001")), ["QUA-001 : objet, raison ou suite absente"]);
});

test("QUA-374 : dans ce dépôt, chaque contrat à preuve humaine porte sa décision de tri et sa raison", () => {
  assert.ok(existsSync(join(RACINE, TRI)), `${TRI} absent`);
  const lire = (f) => readFileSync(join(RACINE, f), "utf8");
  assert.deepEqual(problemes(lire("docs/contracts.md"), lire(TRI)), []);
});
