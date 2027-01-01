// Arbres installés selon les outils IA choisis (QUA-064), à part de config.ts, que presque chaque chantier touche.

/**
 * Copilot CLI reads .claude/ (settings, hooks, skills) itself: the tree is installed for it too. Gemini CLI
 * runs the same hook scripts (one set for every tool) from its own .gemini/settings.json.
 */
export const usesClaudeTree = (tools: readonly string[]): boolean => ["claude", "copilot", "gemini"].some((t) => tools.includes(t));
