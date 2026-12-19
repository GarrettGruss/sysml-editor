/** The family of declarations that nest into each other by dropping. No `vscode`, no model imports. */
export type NestFamily = "state" | "action" | "part";

/** The family of declarations that nest into each other, or undefined for kinds that do not nest by dropping. */
export function nestFamily(kind: string): NestFamily | undefined {
  if (kind === "state" || kind === "state def" || kind.endsWith(" state")) return "state";
  if (kind === "action" || kind === "action def" || kind.endsWith(" action")) return "action";
  if (kind === "part" || kind === "part def") return "part";
  return undefined;
}
