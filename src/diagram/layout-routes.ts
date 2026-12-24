import type { BarSummary, DiagramEdit } from "./protocol.js";

const count = (n: number, one: string): string => `${n} ${one}${n === 1 ? "" : "s"}`;
type Routes = Pick<BarSummary, "routesKept" | "routesRedrawn" | "routesCrossings" | "routesProblems">;

/** What a layout did with the lines the user routed by hand (#1073); undefined when the diagram had none. Pure, no `vscode`. */
export function routesSaid(bar: Routes | undefined): string | undefined {
  const kept = bar?.routesKept ?? 0, redrawn = bar?.routesRedrawn ?? 0, crossings = bar?.routesCrossings ?? 0, problems = bar?.routesProblems ?? 0;
  if (kept + redrawn === 0) return undefined;
  const again = `${redrawn === 1 ? "its route" : "their routes"} no longer fit${redrawn === 1 ? "s" : ""}`;
  const first = redrawn === 0 ? `Auto-layout kept ${count(kept, "line")} that you routed by hand.`
    : kept === 0 ? `Auto-layout drew ${count(redrawn, "line")} again that you had routed by hand: ${again}.`
    : `Auto-layout kept ${count(kept, "line")} that you routed by hand and drew ${redrawn} again: ${again}.`;
  if (kept === 0 || crossings + problems === 0) return first;
  const more = [...(crossings ? [count(crossings, "crossing")] : []), ...(problems ? [count(problems, "other problem")] : [])].join(" and ");
  return `${first} The drawing has ${more} more than without the kept ${kept === 1 ? "line" : "lines"}: Reset Route on a line, then Auto Layout, draws it anew.`;
}

/** What to tell the user after a layout edit; the layout of a part tells only the lines it drew again. */
export const layoutSaid = (edit: DiagramEdit): string | undefined =>
  edit.kind === "autoLayout" && edit.bar ? routesSaid(edit.bar) : edit.kind === "autoLayout" || edit.kind === "groups" ? routesSaid({ routesRedrawn: edit.redrawnRoutes ?? 0 }) : undefined;
