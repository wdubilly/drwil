// Zones du projet du fichier de CI (QUA-283) : paires de marqueurs en commentaire (étapes du job `checks`, jobs, stages
// GitLab). `init` réécrit tout ce qui est hors zone, reprend les zones telles quelles et y replace ce qui n'est pas du kit
// (ci-zone-move.ts) ; ici, ce qu'il en dit.
import { CI_FILES } from "./config.js";
import { type Forge, itemsOf, placeProject, print, stagesOf, unitsOf, zonesOf } from "./ci-zone-move.js";
import { fill, projectLang, type MessageLang } from "./i18n.js";

export const isCiFile = (rel: string): boolean => Object.values(CI_FILES).some((f) => f.includes(rel));
const lines = (text: string): string[] => text.split(/\r?\n/);

/**
 * Prints (`shippedPrints`) of the keys of every shipped CI template without zones — v0.1.0, v0.4.0, v0.6.0 and v0.8.0
 * (to v0.11.0): in an old unmarked file, what is the kit's (D-c extended). Then those of the marked ones, v0.11.1 to v0.11.3:
 * in a job of the kit, which steps are the project's (ci-zone-steps.ts).
 */
export const SHIPPED_CI: Record<Forge, string[]> = {
  github: [
    "name f1076d28db32",
    "on 89183e1e047b",
    "checks 936a0876d146 6a4e22587a1c 9c5c10f32765 f048ad594b2e",
    "checks 936a0876d146 6a4e22587a1c 9c5c10f32765 d2dde8912b70 f048ad594b2e",
    "checks 936a0876d146 6a4e22587a1c 9c5c10f32765 d2dde8912b70 f048ad594b2e 2c12b2efe755",
    "alerter-si-ci-cassee 6113ef86a4bf b7faceb66831",
    "alert-if-ci-broken 56db01ed5abe 7931ce399d57",
    "plan 0d11237bf6d2 e712561d85b4 d45b7244be48 a517ec4af358 a40b98c48eac 30467ed327fc",
    "shards 6e89101ec7a0 e9efa7d548c5 b14826a88c1d 800b0c34a3bf 367ba2baaad9",
    "checks 87b28972db5a f77830ae931d 073d7e3fa2aa a5947dbf22f4 8fb7fe0edad0 ab23b421ca27 ed8395e4a466 883a80150ddc f4ee05ed3f62 285b99b52555 04e1508af10e eca116d48e11 77d2edec3069 d7252d62a392 d9ad334a0b5b",
    "plan 399700292218 a14ec3224782 d45b7244be48 05aac2d54c06 ae4ccf071f45 a40b98c48eac 16d7d91788e8",
    "shards 6e89101ec7a0 94e0569b9a5f 5cdfeed2d4a6 800b0c34a3bf 367ba2baaad9",
    "checks 87b28972db5a f77830ae931d 073d7e3fa2aa a5947dbf22f4 8fb7fe0edad0 68e0a653d8ac 847ca0390238 ff74a53ce9c8 006a6395f4bb f4ee05ed3f62 285b99b52555 f46a3fa94e3a 7b0ea5388233 04e1508af10e eca116d48e11 77d2edec3069 c3b39962ef3e 4ef7c684115d",
    "alert-if-ci-broken 063f0ce22017 b90a4b6e7cf3",
    "checks d451a627bd0b f77830ae931d 073d7e3fa2aa a5947dbf22f4 8fb7fe0edad0 68e0a653d8ac 847ca0390238 ff74a53ce9c8 006a6395f4bb f4ee05ed3f62 285b99b52555 f46a3fa94e3a 7b0ea5388233 04e1508af10e eca116d48e11 77d2edec3069 c3b39962ef3e 4ef7c684115d",
  ],
  gitlab: [
    "stage test",
    "stage alerte",
    "stage alert",
    "checks 69bb16e21458 b7cfbb7273e9",
    "checks 69bb16e21458 1f6df855c2f3 1c6160f423ef 0ee1cd49af34 b7cfbb7273e9",
    "checks 1b5cac5de937 1f6df855c2f3 1c6160f423ef 0ee1cd49af34 b7cfbb7273e9 1867193f04f8",
    "alerter-si-ci-cassee 2a5f2af734c7 ecdf3c606e60 641835cf3c7d",
    "alert-if-ci-broken a951286d8659 ecdf3c606e60 e7b3a5356fad",
    "workflow c7f8d507df8f",
    "stage plan",
    "stage slices",
    "plan 96bdefaa05e2 6322c2049ae0 319fab6f790e ef7e0632faf3 7b4aa04a6bd8",
    "shards 7f69824a44ec cba10938a71d",
    "checks 757886cf7bf2 de9b8683f7fb 9d0597f3030f e8546a93f462 0265013b8e62 319fab6f790e 53d003515e99 d6597916b15d",
    "plan 96bdefaa05e2 6322c2049ae0 319fab6f790e ef7e0632faf3 f36fb2f12b8f 7b4aa04a6bd8",
    "checks 757886cf7bf2 de9b8683f7fb 9d0597f3030f e8546a93f462 0265013b8e62 319fab6f790e 520bfa3f23e8 92fa64c08e5d d6597916b15d 95a31d9a7825",
  ],
};

/** The project's own lines in the zones of a CI file (comments aside): `uninstall` never removes them with the kit. */
export const hasProjectLines = (text: string): boolean =>
  Object.values(zonesOf(text) ?? {}).some((zone) => zone.some((l) => l.trim() && !/^\s*#/.test(l)));

/** Prints (`key own step step…`: 12 hex digits of SHA-256 over the meaningful lines) of every key of a shipped CI file. */
export const shippedPrints = (forge: Forge, text: string): string[] =>
  [...unitsOf(forge, lines(text)).movable, ...unitsOf(forge, lines(text)).fixed].flatMap((b) =>
    b.key === "stages"
      ? stagesOf(b).map((s) => `stage ${s}`)
      : [b.key, print(itemsOf(forge, b).rest), ...itemsOf(forge, b).items.map(print)].join(" "),
  );

/**
 * Lines of `existing` that `incoming` does not have (a multiset: a line repeated once more counts). The dash of a list item
 * does not count: a step moved into `checks` receives a first line of its own.
 */
export function removedLines(incoming: string, existing: string): string[] {
  const bare = (l: string) => l.trimEnd().replace(/^( *)- /, "$1  ");
  const left = new Map<string, number>();
  for (const l of lines(incoming)) left.set(bare(l), (left.get(bare(l)) ?? 0) + 1);
  return lines(existing).filter((l) => {
    const n = left.get(bare(l)) ?? 0;
    if (n > 0) left.set(bare(l), n - 1);
    return n === 0 && l.trim() !== "";
  });
}

/** What the removed lines name: jobs, steps, then the number of other lines. */
export function namesOf(removed: string[]): string[] {
  const named = removed
    .map((l) => /^( {2})([\w.-]+):\s*$/.exec(l)?.[2] ?? /^\s*-\s+name:\s*(.+?)\s*$/.exec(l)?.[1] ?? /^([\w.-]+):\s*$/.exec(l)?.[1])
    .filter((n): n is string => !!n);
  const others = removed.length - named.length;
  return others > 0 ? [...named, `${others}`] : named;
}

const TEXTS = {
  fr: {
    outside: "⚠ {0} : réécrit hors de la zone du projet d'après le gabarit du kit, {1} ligne(s) qui en différaient remplacée(s) ({2}){3}.",
    kept: " ; la branche « {0} » garde l'ancienne version",
    moved: "{0} : replacé(s) dans la zone du projet : {1}.",
    conflict:
      "⚠ {0} : clé(s) {1} définie(s) par le projet et par le kit avec un contenu différent. Rien n'a été changé : ramener ces clés à la version du kit (gabarit) et porter le réglage du projet dans ses propres jobs ou dans la zone du projet, puis relancer `npx drwil init`.",
    unplaced:
      "⚠ {0} : clé(s) {1} propre(s) au projet, sans place dans une zone du projet. Rien n'a été changé : retirer ces clés de premier niveau ou porter leur réglage dans les jobs du projet (zone `jobs`), puis relancer `npx drwil init`.",
    replaced:
      "⚠ {0} : clé(s) {1} du projet remplacée(s) par celle(s) du kit, que drwil gère ; pour restreindre un job du projet, lui poser sa propre condition `if:`.",
    others: "{0} autre(s) ligne(s)",
    unguarded:
      "⚠ {0} : étape(s) du projet gardée(s) avec leur propre condition, sans le saut du plan : {1} — y ajouter `needs.plan.outputs.skip != 'true'` si elle(s) a(ont) besoin du dépôt.",
  },
  en: {
    outside: "⚠ {0}: rewritten outside the project zone from the kit's template, {1} line(s) that differed from it replaced ({2}){3}.",
    kept: '; branch "{0}" keeps the old version',
    moved: "{0}: moved into the project zone: {1}.",
    conflict:
      "⚠ {0}: key(s) {1} defined by the project and by the kit with different content. Nothing was changed: bring these keys back to the kit's version (template) and carry the project's setting into its own jobs or into the project zone, then run `npx drwil init` again.",
    unplaced:
      "⚠ {0}: key(s) {1} of the project's own, with no place in a project zone. Nothing was changed: remove these top-level keys or carry their setting into the project's jobs (`jobs` zone), then run `npx drwil init` again.",
    replaced:
      "⚠ {0}: the project's key(s) {1} replaced by the kit's, which drwil manages; to restrict a project job, give it its own `if:` condition.",
    others: "{0} other line(s)",
    unguarded:
      "⚠ {0}: project step(s) kept with their own condition, without the plan's skip: {1} — add `needs.plan.outputs.skip != 'true'` to it if it needs the repository.",
  },
};

export const describe = (names: string[], lang: "fr" | "en") =>
  names.map((n, i) => (i === names.length - 1 && /^\d+$/.test(n) ? fill(TEXTS[lang].others, n) : n)).join(", ");

/** The messages' language, and the branch of the commit `init` makes (absent: none), whose main branch keeps the old version. */
export type CiContext = { lang: MessageLang; commit?: { branch: string; main: string } };

/**
 * What `init` writes over an existing CI file, or null to keep it (undefined: not a CI file). The kit's part from the
 * template, the project's zones kept and what is not the kit's moved into them, said; a conflicting key keeps the file,
 * named. An unmarked file as installed (`pristine`) is the template. A preview (`simulation`) says nothing.
 */
export async function ciContent(
  dir: string,
  rel: string,
  incoming: string,
  existing: string,
  pristine: boolean,
  w: { ci?: CiContext; simulation?: unknown },
): Promise<string | null | undefined> {
  if (!isCiFile(rel)) return undefined;
  if (pristine && !zonesOf(existing)) return incoming;
  const forge = rel.endsWith(".gitlab-ci.yml") ? "gitlab" : "github";
  const placed = placeProject(forge, incoming, existing, SHIPPED_CI[forge]);
  if (w.simulation) return placed.content;
  const lang = w.ci?.lang ?? projectLang(dir);
  const T = TEXTS[lang];
  if (placed.content === null) {
    if (placed.conflicts.length) console.warn(fill(T.conflict, rel, placed.conflicts.join(", ")));
    if (placed.unplaced) console.warn(fill(T.unplaced, rel, placed.unplaced.join(", ")));
    return null;
  }
  if (placed.replaced) console.warn(fill(T.replaced, rel, placed.replaced.join(", ")));
  if (placed.moved.length) console.log(fill(T.moved, rel, placed.moved.join(", ")));
  if (placed.unguarded) console.warn(fill(T.unguarded, rel, placed.unguarded.join(", ")));
  const removed = removedLines(placed.content, existing);
  const kept = w.ci?.commit ? fill(T.kept, w.ci.commit.main) : "";
  if (removed.length) console.warn(fill(T.outside, rel, removed.length, describe(namesOf(removed), lang), kept));
  return placed.content;
}
