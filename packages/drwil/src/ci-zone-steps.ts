// Étapes que le projet a ajoutées dans un job de CI du kit (GitHub, fichier balisé, QUA-283) : reconnues une à une, car le
// projet a souvent retouché aussi une étape du kit, qui revient au gabarit. Au doute, l'étape n'est pas replacée, elle est nommée.
import { isComment } from "./ci-zone-keys.js";

const text = (item: string[]) => item.filter((l) => !isComment(l)).join("\n");

/** What a step is known by across versions: its name, up to a parenthesis, else the action it uses, without its version. */
export function stepId(item: string[]): string | null {
  const own = text(item);
  const name = /^ {6}- (?:\{ *)?name: *(.+)|^ {8}name: *(.+)/m.exec(own);
  if (name)
    return `name ${(name[1] ?? name[2])
      .replace(/^["']|["']$/g, "")
      .split(" (")[0]
      .trim()}`;
  const uses = /\buses: *["']?([\w./-]+)/.exec(own);
  return uses && `uses ${uses[1]}`;
}

/**
 * The project's steps among `items`, those of a kit job, apart from the kit's (`kit`: the template's steps; `shipped`: exactly
 * a step of some version): `before` the step that runs the checks, and `after` it.
 */
export function projectSteps(items: string[][], kit: string[][], shipped: (item: string[]) => boolean) {
  const count = (list: string[][], id: string) => list.filter((it) => stepId(it) === id).length;
  const intact = items.filter(shipped);
  const added = (it: string[]) => {
    // A step that calls the kit's scripts may be a kit step renamed by hand: played twice if moved.
    if (shipped(it) || /\.githooks\//.test(text(it))) return false;
    const id = stepId(it);
    // Known by the same action as a kit step: the project's only if the kit's own is all there, untouched.
    return id === null || count(intact, id) >= count(kit, id);
  };
  const run = items.findIndex((it) => /\.githooks\/run-checks\.mjs/.test(text(it)));
  return { before: items.filter((it, i) => i < run && added(it)), after: items.filter((it, i) => i > run && added(it)) };
}
