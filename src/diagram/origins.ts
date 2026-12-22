/**
 * Remembered origins of drill-down (D185): where the user came from when Open Inside opened a diagram, one per tab. In memory only; no
 * `vscode` import. A tab is known by its panel object, which stays the same when the tab moves to another editor group or the groups are
 * numbered again. The origin holds no model element (see `Origin` in `inside.ts`).
 */
import type { Origin } from "./inside.js";

export class Origins {
  private readonly byTab = new WeakMap<object, Origin>();
  /** Origins of tabs that are being opened, by editor group and diagram, until the tab exists. */
  private readonly opening = new Map<string, Origin>();

  get(tab: object): Origin | undefined {
    return this.byTab.get(tab);
  }

  /** What the tab remembers from now on: a later Open Inside into the same tab replaces the earlier one, `undefined` forgets it. */
  set(tab: object, origin: Origin | undefined): void {
    if (origin) this.byTab.set(tab, origin);
    else this.byTab.delete(tab);
  }

  /** The next tab of `uri` in `group` gets this origin (none: it gets none). */
  expect(group: string, uri: string, origin: Origin | undefined): void {
    if (origin) this.opening.set(`${group}\n${uri}`, origin);
    else this.opening.delete(`${group}\n${uri}`);
  }

  /** The tab of `uri` in `group` exists now. */
  arrived(tab: object, group: string, uri: string): void {
    const origin = this.opening.get(`${group}\n${uri}`);
    if (!origin) return;
    this.opening.delete(`${group}\n${uri}`);
    this.byTab.set(tab, origin);
  }
}

/**
 * Go Up (or a path level) reached `to` from a diagram with `origin`: `to` takes back the origin it had then, found along the chain.
 * "keep" when the chain does not name `to`: it was reached as the diagram of an owner, and its tab keeps what it remembers.
 */
export function originAfterGoUp(origin: Origin | undefined, to: string): Origin | undefined | "keep" {
  for (let o = origin; o; o = o.parent) if (o.uri === to) return o.parent;
  return "keep";
}

/** The origin after files were renamed or moved; `renamed` gives the new URI of a diagram, or undefined when it kept its own. */
export function followRenames(origin: Origin, renamed: (uri: string) => string | undefined): Origin {
  const uri = renamed(origin.uri) ?? origin.uri;
  const parent = origin.parent && followRenames(origin.parent, renamed);
  return uri === origin.uri && parent === origin.parent ? origin : { ...origin, uri, ...(parent ? { parent } : {}) };
}
