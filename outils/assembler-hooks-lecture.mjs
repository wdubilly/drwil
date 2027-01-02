// Lecture d'une source des hooks et écriture de sa section, pour outils/assembler-hooks.mjs (QUA-400) : l'arbre syntaxique de TypeScript, déjà dépendance du
// dépôt, dit quoi remplacer et où ; le reste du texte n'est jamais touché. Une forme que l'assembleur ne sait pas rendre à
// l'identique est refusée par son nom : jamais traduite à peu près. Aussi, la pose sur le disque d'un fichier assemblé.
import { readFileSync, renameSync, rmSync } from "node:fs";
import ts from "typescript";

/** Si `chemin` porte déjà `texte` ; absent, ou illisible pendant qu'un autre le remplace : non. */
export function porte(chemin, texte) {
  try {
    return readFileSync(chemin, "utf8") === texte;
  } catch {
    return false;
  }
}

/** Met `neuf` à la place de `chemin`. Windows le refuse tant qu'un autre le tient ouvert (des tests assemblent ensemble) : 2 s d'essais. */
export function remplacer(neuf, chemin, texte, renommer = renameSync) {
  for (let reste = 39; ; reste--) {
    try {
      return renommer(neuf, chemin);
    } catch (e) {
      const fait = porte(chemin, texte);
      if (!fait && reste && ["EPERM", "EACCES", "EBUSY"].includes(e.code)) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
      else {
        rmSync(neuf, { force: true });
        if (fait) return;
        throw e;
      }
    }
  }
}

/** Comparaison de chemins réels qui dit « lancé directement » (QUA-044) : faite une fois pour toutes dans le fichier commun. */
const DIRECT = "realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))";
const CHEMIN = /^\.githooks\/([\w-]+\.mjs)$/;
const RESERVE = /^\$(node_\w+|section|sections|modules|entry|depth|circles|use|link|load|url|dir|direct|exports|commands|m)$/;
/** Le titre d'une section, que les lecteurs cherchent en début de ligne : une source qui en porterait un serait coupée en deux. */
const TITRE = /^\/\/ ════════ /m;

/** Nom, dans le fichier commun, d'un module chargé hors des sections (`node:fs`, `./base-checks.mjs`). */
export const alias = (de) => `$node_${de.replace(/^node:|^\.\/|\.mjs$/g, "").replace(/\W/g, "_")}`;

const sansPrefixe = (de) => de.replace(/^\.\//, "");

/** `{ a, b: c }` d'un import, tel qu'une déstructuration l'écrit. */
const noms = (elements) => elements.map((e) => (e.propertyName ? `${e.propertyName.text}: ${e.name.text}` : e.name.text)).join(", ");

/**
 * Une source : `dehors` (modules chargés hors des sections), `statiques` et `dynamiques` (sections dont elle dépend), `exports`
 * ([nom, expression]), `attend` (await de premier niveau), `coupes` ([début, fin, texte ou import à écrire]).
 * `lanceurs` : sources qui gardent un fichier à leur nom ; `entiers` : livrées telles quelles, hors des sections.
 */
export function lireSource(nom, texte, { lanceurs, entiers }) {
  const source = ts.createSourceFile(nom, texte, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const s = { nom, texte, dehors: new Set(), statiques: [], dynamiques: [], exports: [], attend: false, coupes: [] };
  const refuser = (n, quoi) => {
    const { line } = source.getLineAndCharacterOfPosition(n.getStart(source));
    throw new Error(`${nom}:${line + 1} : ${quoi}, forme que l'assembleur ne sait pas rendre`);
  };
  const titre = texte.search(TITRE);
  if (titre >= 0) throw new Error(`${nom}:${texte.slice(0, titre).split("\n").length} : titre de section dans une source`);
  const couper = (n, par) => s.coupes.push([n.getStart(source), n.getEnd(), par]);
  const interne = (de) => de.startsWith("./") && !entiers.includes(sansPrefixe(de));

  // Node charge tous les imports avant le corps, dans l'ordre du texte : un réexport écrit plus bas est chargé en tête.
  let finDesImports = source.statements[0]?.getStart(source) ?? 0;
  let corps = false;
  const tardifs = [];
  const charger = (st, cible, par) => {
    if (corps) tardifs.push(`\n$use("${cible}");`);
    else finDesImports = st.getEnd();
    couper(st, corps ? "" : par);
  };

  const importer = (st) => {
    const de = st.moduleSpecifier.text;
    const liaisons = st.importClause?.namedBindings;
    if (!liaisons || st.importClause.name) refuser(st, "import par défaut ou sans nom");
    if (corps) refuser(st, "import écrit après du code");
    if (interne(de)) s.statiques.push(sansPrefixe(de));
    else s.dehors.add(de);
    const objet = ts.isNamespaceImport(liaisons);
    charger(st, sansPrefixe(de), {
      de: interne(de) ? sansPrefixe(de) : de,
      interne: interne(de),
      objet: objet && liaisons.name.text,
      noms: objet ? "" : noms(liaisons.elements),
      variables: objet ? [] : liaisons.elements.map((e) => e.name.text),
    });
  };

  const exporterListe = (st) => {
    if (!st.exportClause || !ts.isNamedExports(st.exportClause)) refuser(st, "export de tout un module");
    const de = st.moduleSpecifier?.text;
    if (de && !interne(de)) refuser(st, "réexport d'un module hors des sections");
    for (const e of st.exportClause.elements) {
      const valeur = (e.propertyName ?? e.name).text;
      s.exports.push([e.name.text, de ? `$use("${sansPrefixe(de)}").${valeur}` : valeur]);
    }
    if (!de) return couper(st, "");
    s.statiques.push(sansPrefixe(de));
    charger(st, sansPrefixe(de), `$use("${sansPrefixe(de)}");`);
  };

  const exporterDeclaration = (st, mot) => {
    const defaut = st.modifiers.find((m) => m.kind === ts.SyntaxKind.DefaultKeyword);
    const liste = st.declarationList;
    if (liste && !(liste.flags & ts.NodeFlags.Const)) refuser(st, "export d'une variable qui peut changer");
    const declares = liste ? liste.declarations.map((d) => d.name) : [st.name];
    for (const n of declares) {
      if (!n || !ts.isIdentifier(n)) refuser(st, "export sans nom simple");
      s.exports.push([defaut ? "default" : n.text, n.text]);
    }
    s.coupes.push([mot.getStart(source), (defaut ?? mot).getEnd() + 1, ""]);
  };

  for (const st of source.statements) {
    const mot = st.modifiers?.find((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    if (ts.isImportDeclaration(st)) importer(st);
    else if (ts.isExportDeclaration(st)) exporterListe(st);
    else {
      if (ts.isExportAssignment(st)) refuser(st, "export par défaut d'une expression");
      if (mot) exporterDeclaration(st, mot);
      corps = true;
    }
  }
  if (tardifs.length) s.coupes.push([finDesImports, finDesImports, tardifs.join("")]);

  const visiter = (n, dansFonction) => {
    if (ts.isIdentifier(n) && RESERVE.test(n.text)) refuser(n, `nom ${n.text} réservé au fichier commun`);
    if (!dansFonction && (ts.isAwaitExpression(n) || n.awaitModifier)) s.attend = true;
    if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const de = n.arguments[0].text;
      if (de !== undefined && interne(de)) {
        s.dynamiques.push(sansPrefixe(de));
        return couper(n, `$load("${sansPrefixe(de)}")`);
      }
    }
    // Un hook lancé par son chemin et qui n'a plus de fichier : le fichier commun, et le nom de sa section.
    const lance = ts.isArrayLiteralExpression(n) && CHEMIN.exec(n.elements[0]?.text ?? "")?.[1];
    if (lance && !lanceurs.includes(lance) && !entiers.includes(lance))
      couper(n.elements[0], `".githooks/drwil.mjs", "${lance.replace(/\.mjs$/, "")}"`);
    if (ts.isBinaryExpression(n) && n.getText(source).replace(/\s+/g, " ") === DIRECT) return couper(n, `$direct("${nom}")`);
    if (ts.isPropertyAccessExpression(n) && n.getText(source) === "import.meta.url")
      return lanceurs.includes(nom) ? couper(n, `$url("${nom}")`) : undefined;
    ts.forEachChild(n, (e) => visiter(e, dansFonction || ts.isFunctionLike(n)));
  };
  visiter(source, false);
  return s;
}

function importer(s, { de, interne, objet, noms, variables }, groupe) {
  const vers = interne ? `$use("${de}")` : alias(de);
  if (objet) return `const ${objet} = ${vers};`;
  if (!interne || groupe.get(de) !== groupe.get(s.nom)) return `const { ${noms} } = ${vers};`;
  // Import en rond : les noms sont liés tout de suite si l'autre section est prête, sinon dès qu'elle l'est.
  return `let ${variables.join(", ")};\n$link("${de}", ($m) => ({ ${noms} } = $m));`;
}

/** La section d'une source lue, sous le titre qui permet de la retrouver ; `groupe` : rendu par `cercles`. */
export function ecrireSection(s, groupe) {
  let corps = s.texte;
  for (const [debut, fin, par] of s.coupes.toSorted((a, b) => b[0] - a[0] || b[1] - a[1]))
    corps = corps.slice(0, debut) + (typeof par === "string" ? par : importer(s, par, groupe)) + corps.slice(fin);
  const table = s.exports.map(([n, v]) => `${n}: () => ${v}`).join(", ");
  const debut = `$section("${s.nom}", ${s.attend ? "async " : ""}($exports) => {\n$exports({ ${table} });\n`;
  return `// ════════ ${s.nom} ════════\n${debut}${corps.replace(/^#!.*\n/, "").trimEnd()}\n});\n`;
}

/** Les sources qui s'importent en rond (Tarjan) : nom → numéro de groupe, propre à elle seule hors d'un cercle. */
export function cercles(sources) {
  const [rang, bas, pile, groupe] = [new Map(), new Map(), [], new Map()];
  const aller = (v) => {
    rang.set(v, rang.size);
    bas.set(v, rang.get(v));
    pile.push(v);
    const s = sources.get(v);
    for (const w of [...s.statiques, ...s.dynamiques]) {
      if (!sources.has(w)) throw new Error(`${v} : module ${w} absent des sources`);
      if (!rang.has(w)) aller(w);
      if (!groupe.has(w)) bas.set(v, Math.min(bas.get(v), bas.get(w)));
    }
    if (bas.get(v) !== rang.get(v)) return;
    for (let w = null; w !== v; ) {
      w = pile.pop();
      groupe.set(w, rang.get(v));
    }
  };
  for (const v of sources.keys()) if (!rang.has(v)) aller(v);
  return groupe;
}

/** Une source qui attend au premier niveau n'est chargée que par un lanceur ou en dernier : jamais importée (QUA-248, QUA-249). */
export function refuserAttentes(sources) {
  for (const s of sources.values())
    for (const w of [...s.statiques, ...s.dynamiques])
      if (sources.get(w).attend) throw new Error(`${w} : await de premier niveau dans une source importée par ${s.nom} (QUA-249)`);
}
