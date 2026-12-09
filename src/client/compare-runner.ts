/**
 * One comparison pass of compare mode: the TypeScript core's diagnostics and tree against the Rust server's
 * `model/validate` and `model/tree`. Pure (no `vscode`): the TypeScript side comes in as plain data.
 */
import { diffDiagnostics, diffTree, formatPass, summarize, type CompareDiag, type CompareStats, type Difference } from "./compare.js";
import type { ModelRequests } from "./model-requests.js";

/** What the TypeScript core says about one workspace file. */
export interface TsFile {
  uri: string;
  syntaxErrors: boolean;
  diagnostics: CompareDiag[];
  /** Qualified names of the named top-level elements and their direct named members. */
  names: string[];
}

export interface PassResult {
  differences: Difference[];
  stats: CompareStats;
  lines: string[];
}

export async function comparePass(ts: readonly TsFile[], rust: Pick<ModelRequests, "tree" | "validate">): Promise<PassResult> {
  const validated = await rust.validate();
  const rustDiags = new Map<string, CompareDiag[]>();
  for (const f of validated.files) {
    rustDiags.set(
      f.uri,
      f.diagnostics.map((d) => ({ line: d.range.start.line, column: d.range.start.character, endLine: d.range.end.line, endColumn: d.range.end.character, severity: d.severity, message: d.message, code: d.code })),
    );
  }
  const rustNames = new Map<string, string[]>();
  const roots = await rust.tree();
  for (const r of roots.nodes) {
    if (!r.qualifiedName) continue;
    const list = rustNames.get(r.uri) ?? [];
    list.push(r.qualifiedName);
    if (r.hasChildren) for (const c of (await rust.tree(r.id)).nodes) if (c.qualifiedName) list.push(c.qualifiedName);
    rustNames.set(r.uri, list);
  }
  const differences: Difference[] = [];
  for (const f of ts) {
    differences.push(...diffDiagnostics(f.uri, f.diagnostics, rustDiags.get(f.uri) ?? [], f.syntaxErrors));
    // A file with syntax errors has no reliable tree on either side.
    if (!f.syntaxErrors) differences.push(...diffTree(f.uri, f.names, rustNames.get(f.uri) ?? []));
  }
  const stats = summarize(ts.length, differences);
  return { differences, stats, lines: formatPass(differences, stats) };
}
