// `package.json` et `package-lock.json` dans le commit du kit (split from scope-gate-kit.mjs, QUA-238) : `npm install -D
// drwil` les modifie avec la mise à jour. La barrière compare elle-même leur contenu avant et après : seul drwil change,
// et, dans le verrou, ce que drwil seul amène dans l'arbre. C'est une règle de protection : au moindre doute, refusé.
// Elle ne juge pas d'où vient drwil (sa valeur, `resolved`, `integrity`, les dépendances qu'il déclare) : la revue de la
// pull request reste le garde. La même fonction sert à `init`, qui refuse avant d'écrire ce que la barrière refuserait.
import { spawnSync } from "node:child_process";

export const PACKAGE_FILES = ["package.json", "package-lock.json"];
const SECTIONS = ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"];
const DRWIL = "node_modules/drwil";
// Champs de l'entrée racine que npm réécrit à sa façon (`"bin": "./a.js"` → `{ "app": "a.js" }`).
const REWRITTEN = new Set(["bin", "funding", "license"]);
// Emplacement canonique seulement : ni `..`, ni `\`, qui désigneraient un autre paquet sous un autre nom.
const LOCATION = /^node_modules\/(@[\w~-][\w.~-]*\/)?[\w~-][\w.~-]*(\/node_modules\/(@[\w~-][\w.~-]*\/)?[\w~-][\w.~-]*)*$/;
const NAME = /^(@[^/]+\/)?[^/]+$/;

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const own = (o, k) => (isObject(o) && Object.hasOwn(o, k) ? o[k] : undefined);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const keys = (...objects) => [...new Set(objects.flatMap((o) => Object.keys(o ?? {})))];

/**
 * The object `text` holds, null if it is not one. `strict`: a duplicate key is refused too, since a reader of the diff sees
 * a value `JSON.parse` drops; the text, spaces aside, must be what npm writes (`JSON.stringify`).
 */
function parse(text, strict) {
  try {
    const v = JSON.parse(text.replace(/^\uFEFF/, ""));
    const plain = () => text.replace(/("[^"\\]*(?:\\.[^"\\]*)*")|\s+/g, "$1");
    return isObject(v) && (!strict || JSON.stringify(v) === plain()) ? v : null;
  } catch {
    return null;
  }
}

/** What changes in `package.json` besides the value of `drwil`; the order npm gives sections and names does not count. */
function manifestProblems(old, now) {
  const out = [];
  for (const key of keys(old, now)) {
    const [a, b] = [own(old, key), own(now, key)];
    if (same(a, b)) continue;
    if (!SECTIONS.includes(key) || ![a ?? {}, b ?? {}].every(isObject)) out.push(key);
    else
      for (const name of keys(a, b))
        if (!same(own(a, name), own(b, name)) && !(name === "drwil" && SECTIONS.indexOf(key) < 2)) out.push(`${key}.${name}`);
  }
  const values = [now.dependencies, now.devDependencies].map((s) => own(s, "drwil")).filter((v) => v !== undefined);
  // `npm:` names another package under drwil's name.
  if (!values.length || values.some((v) => typeof v !== "string" || /^\s*npm:/i.test(v))) out.push("drwil");
  return out;
}

/** Location of the package `name` resolves to from `from`, as Node looks it up; null if the lock file has none. */
function resolved(packages, from, name) {
  const key = `${from && `${from}/`}node_modules/${name}`;
  if (own(packages, key)) return key;
  return from ? resolved(packages, from.slice(0, Math.max(0, from.lastIndexOf("/"))), name) : null;
}

/** Every location reached from `starts` through the dependencies, never through `stop`. */
function reach(packages, starts, stop) {
  const seen = new Set([stop]);
  const todo = [...starts];
  while (todo.length) {
    const key = todo.pop();
    if (seen.has(key) || !own(packages, key)) continue;
    seen.add(key);
    // A link (workspace, local folder): its target carries the dependencies.
    todo.push(`${packages[key].resolved}`);
    for (const s of SECTIONS) todo.push(...keys(own(packages[key], s)).map((name) => resolved(packages, key, name)));
  }
  seen.delete(stop);
  return seen;
}

/** A lock file's tree: its entries, those the project reaches without drwil, those drwil reaches; the older tree flattened. */
function tree(lock) {
  const packages = own(lock, "packages") ?? {};
  const names = SECTIONS.flatMap((s) => keys(own(packages[""], s))).filter((n) => n !== "drwil");
  // Workspaces and links belong to the project, cited by its dependencies or not.
  const locals = Object.keys(packages).filter((k) => k && (!k.includes("node_modules/") || (packages[k].link && k !== DRWIL)));
  const project = reach(packages, [...names.map((n) => resolved(packages, "", n)), ...locals], DRWIL);
  const legacy = {};
  const flatten = (deps, at) => {
    for (const name of keys(deps)) {
      const { dependencies, ...entry } = isObject(deps[name]) ? deps[name] : {};
      const key = NAME.test(name) && isObject(deps[name]) ? `${at}node_modules/${name}` : `?${at}${name}`;
      legacy[key] = entry;
      flatten(dependencies, `${key}/`);
    }
  };
  flatten(own(lock, "dependencies"), "");
  return { packages, project, drwil: reach(packages, [DRWIL]), legacy };
}

/** The lock file's own keys and its root entry: unchanged, or what `package.json` says. */
function headProblems(old, now, pkg) {
  const out = [];
  const named = (key, v) => same(v, own(pkg, key)) || (key === "name" && own(pkg, "name") === undefined && typeof v === "string");
  for (const key of keys(old, now)) {
    if (["packages", "dependencies"].includes(key)) continue;
    const v = own(now, key);
    const fresh = !old && ((key === "requires" && v === true) || key === "lockfileVersion");
    if (!same(own(old, key), v) && !fresh && !(["name", "version"].includes(key) && named(key, v))) out.push(key);
  }
  const [was, root] = [own(own(old, "packages"), ""), own(now.packages, "")];
  for (const key of new Set([...SECTIONS, ...keys(was, root)])) {
    const [v, p] = [own(root, key), own(pkg, key)];
    if (SECTIONS.includes(key)) {
      if (!isObject(v ?? {}) || keys(v, p).some((name) => !same(own(v, name), own(p, name)))) out.push(`packages[""].${key}`);
    } else if (!same(v, own(was, key)) && !same(v, p) && key !== "hasInstallScript" && !(REWRITTEN.has(key) && p !== undefined))
      out.push(`packages[""].${key}`);
  }
  return out;
}

/** What changes in the lock file besides drwil and the packages drwil alone brings, before as after. */
function lockProblems(old, now, pkg) {
  const version = now.lockfileVersion;
  if (![2, 3].includes(version) || (old && old.lockfileVersion !== version)) return ["lockfileVersion"];
  if (![old ?? { packages: {} }, now].every((l) => isObject(l.packages) && Object.values(l.packages).every(isObject))) return ["packages"];
  const [a, b] = [tree(old), tree(now)];
  const out = headProblems(old, now, pkg);
  const drwil = own(b.packages, DRWIL);
  if (!drwil || drwil.link || !["drwil", undefined].includes(drwil.name)) out.push(DRWIL);
  const foreign = (key, where) =>
    !LOCATION.test(key) || [a, b].some((t) => t.project.has(key) || (own(t[where], key) && !t.drwil.has(key)));
  for (const where of ["packages", "legacy"])
    for (const key of keys(a[where], b[where]))
      if (key && !same(own(a[where], key), own(b[where], key)) && foreign(key, where) && !out.includes(key)) out.push(key);
  return out;
}

/**
 * For each of the two files, what keeps it out of the kit's commit (keys, locations; "JSON": unreadable, a duplicate key
 * included); empty: only drwil changes. `before`, `after`: `{ "package.json": text, "package-lock.json": text }`, null
 * for an absent file. The lock file is judged only against a `package.json` admitted.
 */
export function packageProblems(before, after) {
  const [manifest, lock] = PACKAGE_FILES;
  const read = (f) => [before[f] === null ? undefined : parse(before[f], false), after[f] === null ? null : parse(after[f], true)];
  const [oldPkg, pkg] = read(manifest);
  const ofManifest = oldPkg === null || pkg === null ? ["JSON"] : manifestProblems(oldPkg, pkg);
  if (before[lock] === null && after[lock] === null) return { [manifest]: ofManifest, [lock]: [] };
  const [oldLock, now] = read(lock);
  const ofLock = oldLock === null || now === null ? ["JSON"] : ofManifest.length ? [manifest] : lockProblems(oldLock, now, pkg);
  return { [manifest]: ofManifest, [lock]: ofLock };
}

/** Text of `file` in `rev` (null: the index): null when absent, "" (never valid) for a link or when git does not answer. */
export function packageText(root, rev, file) {
  // Own reading: a lock file often exceeds the 1 MB `spawnSync` keeps by default.
  const git = (args) => spawnSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 1 << 30 });
  const listed = git(rev === null ? ["ls-files", "-s", "-z", "--", file] : ["ls-tree", "-z", "--full-tree", rev, "--", file]);
  if (listed.status === 0 && !listed.stdout) return null;
  // A symbolic link's content is a path: only a regular file is read.
  return listed.status === 0 && listed.stdout.startsWith("100") ? git(["show", `${rev ?? ""}:${file}`]).stdout : "";
}

/** The two files' texts in `rev`, `null` being the index. */
export const packageTexts = (root, rev) => Object.fromEntries(PACKAGE_FILES.map((f) => [f, packageText(root, rev, f)]));
