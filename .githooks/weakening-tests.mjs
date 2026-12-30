// Tests of the weakening check (QUA-364): a test removed, skipped or with fewer assertions, in any language whose tests are declared
// by a name. `weakenedTests` (QUA-117) reads the contract tests of the kit's own form; the reading below adds the other forms.
// What stays (a value changed in an assertion, an early return) is not read: any change of an existing file is to be judged.
import { weakenedTests } from "./detour-rules.mjs";

const TEST_FILE =
  /(^|\/)(tests?|__tests__|__snapshots__|specs?|e2e|cypress)\/|[._-](test|spec)s?\.[^./]+$|(^|\/)test_[^/]*\.py$|Tests?\.(java|kt|cs|php|swift|scala)$/;
export const isTestFile = (f) => TEST_FILE.test(f);

const COMMENT = /^\s*(\/\/|\/\*|\*|#(?!\[))/;
const DECLARED = [
  /\b(?:test|it|describe|suite|scenario|context)(?:\.\w+)*\s*\(\s*(["'`])((?:\\.|(?!\1)[^\\\n])*)\1/g,
  /\b(?:def|func|function|fun)\s+()(test\w*)/gi,
  /\bvoid\s+()(\w+)\s*\(/g,
];
const ASSERTION = /\b(?:assert\w*|expect\w*|should\w*|verify\w*|require\.\w+|t\.(?:Error|Fatal)f?)\b/gi;
const SKIP = [
  /\.\s*(?:skip\w*|only|todo|fixme|failing|xfail)\b(?!\s*[!=]==?)/i, // `x.skip != …` reads a value, it skips nothing
  /\b(?:skip|only|todo)\s*:/,
  /[{,]\s*(?:skip|only|todo)\s*[,}]/,
  /["'`](?:skip|only|todo)["'`]/,
  /\b(?:xit|xtest|xdescribe|xcontext|fit|fdescribe|fcontext)\s*\(/,
  /@(?:Disabled|Ignore|skip)|#\[ignore|\[(?:Ignore|Skip)\b|\b(?:skipTest|SkipTest|markTestSkipped)\b/,
];
// Restricts the other tests of the file, or may hold them: never a matter of the new test alone.
const EXCLUSIVE = /\bonly\b|\b(?:fit|fdescribe|fcontext)\s*\(/;
const GROUP = /^(?:describe|suite|scenario|context)\b/;
const DATA = /\.(?:ya?ml|json|md|txt|snap|html|csv)$/;

/** The text without its comment lines: an assertion commented out no longer counts. */
const bare = (text) =>
  text
    .split(/\r?\n/)
    .filter((l) => !COMMENT.test(l))
    .join("\n");

/** Declared tests in order: `{ name, at, end, group }`, `end` at the next one or at the first brace closed at the margin. */
function declarations(text) {
  const found = DECLARED.flatMap((re) => [...text.matchAll(re)].map((m) => ({ name: m[2], at: m.index, group: GROUP.test(m[0]) })));
  found.sort((a, b) => a.at - b.at);
  return found.map((d, i) => {
    const next = found[i + 1]?.at ?? text.length;
    const closed = text.indexOf("\n}", d.at);
    return { ...d, next, end: closed < 0 ? next : Math.min(closed, next) };
  });
}

/** Assertions per declared name (the same name twice adds up): from its declaration to the next one. */
function declaredTests(text) {
  const map = new Map();
  for (const { name, at, next } of declarations(text))
    map.set(name, (map.get(name) ?? 0) + (text.slice(at, next).match(ASSERTION) ?? []).length);
  return map;
}

/** Lines that skip or restrict: `{ line, owner }`, `owner` the declared test they are written in, if any; none in a data file. */
function skips(file, text) {
  if (DATA.test(file)) return [];
  const tests = declarations(text);
  const out = [];
  let start = 0;
  for (const raw of text.split("\n")) {
    const [from, to] = [start, start + raw.length];
    start = to + 1;
    if (SKIP.some((re) => re.test(raw))) out.push({ line: raw.trim(), owner: tests.findLast((d) => d.at <= to && from <= d.end) });
  }
  return out;
}

/** Findings `{ weak, kind, file, detail }` of the test file `file`; `before` or `after` null when it does not exist. */
export function testFindings(file, before, after) {
  const weak = (kind, detail = "") => ({ weak: true, kind, file, detail });
  const judge = (kind, detail = "") => ({ weak: false, kind, file, detail });
  if (after === null) return [weak("testFileGone")];
  const next = bare(after);
  if (before === null) return skips(file, next).map((s) => judge("testNewSkip", s.line));
  const old = bare(before);
  const [was, now] = [declaredTests(old), declaredTests(next)];
  const known = skips(file, old).map((s) => s.line);
  const added = skips(file, next).filter(({ line }) => {
    const i = known.indexOf(line);
    if (i >= 0) known.splice(i, 1);
    return i < 0;
  });
  // A new test that skips itself takes nothing away; anywhere else, or in doubt, an existing one may be skipped.
  const own = ({ line, owner }) => owner && !owner.group && !was.has(owner.name) && !EXCLUSIVE.test(line);
  const fewer = [...was].filter(([name, n]) => (now.get(name) ?? -1) < n).map(([name]) => name);
  // `test.skip(` is no longer the kit's form: said once, by its line.
  const kit = weakenedTests(old, next).filter((name) => !added.some((s) => s.line.includes(name)));
  return [
    ...[...new Set([...kit, ...fewer])].map((name) => weak(now.has(name) ? "testFewer" : "testGone", name)),
    ...added.map((s) => (own(s) ? judge("testNewSkip", s.line) : weak("testSkipped", s.line))),
    judge("testChanged"),
  ];
}
