/** Doc-comment terminator escaping, shared by the editors and the model. No `vscode`, no model imports. */

/**
 * Text as it is stored: a backslash is added to each run of backslashes between `*` and `/` (`*` `/` becomes `*\/`,
 * `*\/` becomes `*\\/`), so that reading (which removes one) restores the original.
 */
export const escapeTerminator = (s: string): string => s.replace(/\*(\\*)\//g, "*\\$1/");
/** Text as it is shown: one backslash is removed from each run of backslashes between `*` and `/`. */
export const unescapeTerminator = (s: string): string => s.replace(/\*\\(\\*)\//g, "*$1/");
