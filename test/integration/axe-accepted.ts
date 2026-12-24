/**
 * The accepted axe-core findings (D203, D204): a table in `docs/accessibility.md`, one row per rule with the surfaces it holds for and the reason.
 * A finding that is not listed fails the integration test. No `vscode`, so a unit test can read it.
 */

export const SURFACES = ["diagram", "requirements", "properties", "preview"] as const;
export type Surface = (typeof SURFACES)[number];

export interface Accepted { rule: string; surfaces: string[]; reason: string }

/** The rows of the table under the heading "Accepted axe findings": `| \`rule\` | surfaces or all | reason |`. */
export function parseAccepted(markdown: string): Accepted[] {
  const start = markdown.indexOf("## Accepted axe findings");
  if (start < 0) return [];
  const rest = markdown.slice(start + 3);
  const end = rest.search(/\n## /);
  const section = end < 0 ? rest : rest.slice(0, end);
  const out: Accepted[] = [];
  for (const line of section.split("\n")) {
    const cells = line.split("|").map((c) => c.trim());
    const rule = /^`([a-z0-9-]+)`$/.exec(cells[1] ?? "")?.[1];
    if (rule === undefined) continue;
    out.push({ rule, surfaces: (cells[2] ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean), reason: cells[3] ?? "" });
  }
  return out;
}

/** The violations that are not accepted for `surface`. */
export function unaccepted<V extends { id: string }>(violations: readonly V[], surface: Surface, accepted: readonly Accepted[]): V[] {
  return violations.filter((v) => !accepted.some((a) => a.rule === v.id && (a.surfaces.includes("all") || a.surfaces.includes(surface))));
}
