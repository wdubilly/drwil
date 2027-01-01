// The checks the kit declares itself, and the warning of a project that declares no other (QUA-387).
import type { DiagnosisPoint } from "./doctor.js";
import type { GuaranteeConfig } from "./guarantees-table.js";
import type { MessageLang } from "./i18n.js";

/** Declared in every project by `init`, they judge the kit, never the project's code. */
export const KIT_CHECKS = [
  {
    id: "taille-kit",
    name: "taille des fichiers du kit : un dépassement avertit, il ne bloque pas",
    run: "node .githooks/check-kit-size.mjs",
  },
];

/** The dependency audit, set by `drwil guarantees` or proposed by `drwil doctor`, never by `init` (QUA-389, QUA-390). */
export const AUDIT_ID = "audit-dependances";

/**
 * A check that does not test the project's code: the kit's own ones, a dependency audit (`audit-dependances-<stack>` too).
 * The delivered hook, which cannot read it, keeps a copy of it and of the text (`run-checks-texts.mjs`), compared by a test.
 */
export const testsNothing = (id: unknown): boolean =>
  KIT_CHECKS.some((k) => k.id === id) || id === AUDIT_ID || String(id).startsWith(`${AUDIT_ID}-`);

const TEXTS = {
  fr: {
    label: "Tests du projet",
    noOwnCheck:
      'Rien ne teste encore le code de ce projet : drwil n\'y joue que ses propres contrôles. Quoi faire : déclarer la commande de tests dans `.drwil/ia-first.json` → `checks`, par exemple `{ "id": "tests", "name": "tests", "run": "npm test" }` ; ou, une fois la pile choisie, lancer `npx drwil guarantees`, qui pose les contrôles de couverture.',
  },
  en: {
    label: "Project tests",
    noOwnCheck:
      'Nothing tests this project\'s code yet: drwil only runs its own checks here. What to do: declare the test command in `.drwil/ia-first.json` → `checks`, for example `{ "id": "tests", "name": "tests", "run": "npm test" }`; or, once the stack is chosen, run `npx drwil guarantees`, which sets the coverage checks.',
  },
};

/**
 * The warning, null when a check of the project is declared, or once the mandatory guarantees are enforced: they then say
 * themselves what is missing. It never changes a verdict nor an exit code.
 */
export function noOwnCheck(cfg: GuaranteeConfig, lang: MessageLang): string | null {
  const declared: { id?: unknown }[] = Array.isArray(cfg.checks) ? cfg.checks : [];
  const own = declared.some((c) => !testsNothing(c?.id));
  return own || cfg.guarantees?.enforced === true ? null : TEXTS[lang].noOwnCheck;
}

/** Point `own-checks` of `drwil doctor`: a warning, none otherwise. */
export function ownChecksPoints(cfg: GuaranteeConfig, lang: MessageLang): DiagnosisPoint[] {
  const detail = noOwnCheck(cfg, lang);
  return detail ? [{ id: "own-checks", label: TEXTS[lang].label, state: "warning", detail }] : [];
}
