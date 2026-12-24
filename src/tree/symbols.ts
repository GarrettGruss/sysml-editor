/** Workspace symbols: the named elements of the workspace files, filtered by a quick-open query. No `vscode` import. */
import type { Element } from "../shared/model/types.js";
import type { ModelReader } from "../shared/model/reader.js";
import { workspaceUris } from "./tree-model.js";

export interface SymbolEntry {
  name: string;
  kind: string;
  /** Qualified name of the owner, "" at the top level. */
  container: string;
  /** Name of the matching `vscode.SymbolKind` member. */
  symbolKind: string;
  uri: string;
  line: number;
  column: number;
  /** Name of the project of the file; set only with several projects. */
  project?: string;
}

/** The `vscode.SymbolKind` member name for an element kind. */
export function symbolKindOf(kind: string): string {
  if (kind === "package") return "Package";
  if (kind.endsWith(" def")) return kind.startsWith("attribute") || kind.startsWith("enum") ? "Struct" : "Class";
  if (kind === "port" || kind === "attribute" || kind === "item" || kind === "part") return kind === "port" ? "Interface" : "Field";
  if (kind.startsWith("action") || kind.startsWith("calc") || kind.startsWith("state")) return "Function";
  if (kind.startsWith("requirement") || kind.startsWith("constraint")) return "Constant";
  return "Object";
}

/** Named elements whose name, short name or qualified name contains `query` (case-insensitive; empty matches all), up to `limit`. */
export function workspaceSymbols(index: ModelReader, query: string, limit = 200, projectName?: (uri: string) => string | undefined): SymbolEntry[] {
  const q = query.trim().toLowerCase();
  const out: SymbolEntry[] = [];
  const visit = (e: Element): void => {
    if (out.length >= limit) return;
    if (e.name && e.kind !== "import" && !e.nameImplicit) {
      const hay = `${e.name} ${e.shortName ?? ""} ${e.qualifiedName ?? ""}`.toLowerCase();
      if (!q || hay.includes(q)) {
        const r = e.nameRange ?? e.range;
        out.push({ name: e.name, kind: e.kind, symbolKind: symbolKindOf(e.kind), container: e.owner?.qualifiedName ?? "", uri: e.uri, line: r.start.line, column: r.start.column, ...(projectName?.(e.uri) ? { project: projectName(e.uri)! } : {}) });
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
