/**
 * Remembered origins of drill-down (D185): where the user came from when Open Inside opened a diagram, by editor group and diagram URI.
 * In memory only; no `vscode` import. The origin holds no model element (see `Origin` in `inside.ts`).
 */
import type { Origin } from "./inside.js";

export class Origins {
  private readonly byKey = new Map<string, Origin>();

  private key(group: string, uri: string): string {
    return `${group}\n${uri}`;
  }

  get(group: string, uri: string): Origin | undefined {
    return this.byKey.get(this.key(group, uri));
  }

  /** Open Inside opened `uri` in `group`: a later one into the same tab replaces the earlier one. */
  set(group: string, uri: string, origin: Origin): void {
    this.byKey.set(this.key(group, uri), origin);
  }

  /** One of our commands (other than Back, Forward and Go Up) opened `uri`, or the tab closed. */
  drop(group: string, uri: string): void {
    this.byKey.delete(this.key(group, uri));
  }

  /** Keep only the origins of tabs that are still open; `open` holds `group`, `uri` pairs. */
  retain(open: readonly (readonly [string, string])[]): void {
    const keep = new Set(open.map(([g, u]) => this.key(g, u)));
    for (const k of [...this.byKey.keys()]) if (!keep.has(k)) this.byKey.delete(k);
  }

  /**
   * Go Up (or a path level) reached `to` from `from`: the diagram that was left forgets its origin, and `to` takes back the origin it had,
   * which is the origin's own origin (found along the chain when `to` is further up). A diagram reached otherwise has none.
   */
  goUp(group: string, from: string, to: string, origin: Origin | undefined): void {
    this.drop(group, from);
    let o = origin;
    while (o && o.uri !== to) o = o.parent;
    if (o?.parent) this.set(group, to, o.parent);
    else this.drop(group, to);
  }
}
