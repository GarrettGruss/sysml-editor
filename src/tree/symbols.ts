/** Workspace symbols: the named elements of the workspace files, filtered by a quick-open query. No `vscode` import. */
import type { Element, ModelIndex } from "../model/index.js";
import { workspaceUris } from "./tree-model.js";

export interface SymbolEntry {
  name: string;
  kind: string;
  /** Qualified name of the owner, "" at the top level. */
  container: string;
  uri: string;
  line: number;
  column: number;
}

/** Named elements whose name, short name or qualified name contains `query` (case-insensitive; empty matches all), up to `limit`. */
export function workspaceSymbols(index: ModelIndex, query: string, limit = 200): SymbolEntry[] {
  const q = query.trim().toLowerCase();
  const out: SymbolEntry[] = [];
  const visit = (e: Element): void => {
    if (out.length >= limit) return;
    if (e.name && e.kind !== "import" && !e.nameImplicit) {
      const hay = `${e.name} ${e.shortName ?? ""} ${e.qualifiedName ?? ""}`.toLowerCase();
      if (!q || hay.includes(q)) {
        const r = e.nameRange ?? e.range;
        out.push({ name: e.name, kind: e.kind, container: e.owner?.qualifiedName ?? "", uri: e.uri, line: r.start.line, column: r.start.column });
      }
    }
    for (const m of e.members) visit(m);
  };
  for (const uri of workspaceUris(index)) {
    const doc = index.getDocument(uri);
    if (!doc) continue;
    for (const r of doc.model.roots) visit(r);
  }
  return out;
}
