/**
 * Compare mode (`sysml.core` = `compare`, D131): both cores answer, the TypeScript answer is used, and every difference
 * in diagnostics and tree is recorded here. Pure, no `vscode` import. Everything stays on this machine: the report is
 * written to an output channel and the workspace log only.
 */

export interface CompareDiag {
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
  severity: "error" | "warning";
  message: string;
  /** Rule code; only used to tell syntax errors apart (their messages differ by design between the parsers). */
  code?: string;
}

export interface Difference {
  area: "diagnostics" | "tree";
  uri: string;
  detail: string;
}

const key = (d: CompareDiag): string => `${d.line}:${d.column}-${d.endLine}:${d.endColumn} ${d.severity} ${d.message}`;

/**
 * Differences between the diagnostics of one file. Syntax-error messages differ by design (ANTLR against the
 * hand-written parser), so when either side reports a syntax error only the disagreement about having one counts.
 */
export function diffDiagnostics(uri: string, ts: readonly CompareDiag[], rust: readonly CompareDiag[], tsSyntaxErrors: boolean): Difference[] {
  const rustSyntax = rust.some((d) => d.code === "syntax-error");
  if (tsSyntaxErrors || rustSyntax) {
    if (tsSyntaxErrors === rustSyntax) return [];
    return [{ area: "diagnostics", uri, detail: tsSyntaxErrors ? "TypeScript reports syntax errors, Rust parses the file" : "Rust reports syntax errors, TypeScript parses the file" }];
  }
  const out: Difference[] = [];
  const remaining = new Map<string, number>();
  for (const d of rust) remaining.set(key(d), (remaining.get(key(d)) ?? 0) + 1);
  const at = (d: CompareDiag): string => `${d.line + 1}:${d.column + 1}`;
  for (const d of ts) {
    const n = remaining.get(key(d)) ?? 0;
    if (n > 0) remaining.set(key(d), n - 1);
    else out.push({ area: "diagnostics", uri, detail: `TypeScript only at ${at(d)}: ${d.message}` });
  }
  for (const d of rust) {
    const n = remaining.get(key(d)) ?? 0;
    if (n > 0) {
      remaining.set(key(d), n - 1);
      out.push({ area: "diagnostics", uri, detail: `Rust only at ${at(d)}: ${d.message}` });
    }
  }
  return out;
}

/** Differences between the named top-level elements (and their direct named members) of one file. Inputs are qualified names. */
export function diffTree(uri: string, ts: readonly string[], rust: readonly string[]): Difference[] {
  const a = new Set(ts);
  const b = new Set(rust);
  const out: Difference[] = [];
  for (const n of [...a].sort()) if (!b.has(n)) out.push({ area: "tree", uri, detail: `TypeScript only: ${n}` });
  for (const n of [...b].sort()) if (!a.has(n)) out.push({ area: "tree", uri, detail: `Rust only: ${n}` });
  return out;
}

/** Counts of one comparison pass. */
export interface CompareStats {
  files: number;
  differences: number;
  byArea: Record<Difference["area"], number>;
}

export function summarize(files: number, diffs: readonly Difference[]): CompareStats {
  const byArea = { diagnostics: 0, tree: 0 };
  for (const d of diffs) byArea[d.area]++;
  return { files, differences: diffs.length, byArea };
}

/** The log lines of one pass: one per difference, then the totals. */
export function formatPass(diffs: readonly Difference[], stats: CompareStats): string[] {
  const lines = diffs.map((d) => `[${d.area}] ${d.uri}: ${d.detail}`);
  lines.push(`compare: ${stats.files} files, ${stats.differences} differences (diagnostics ${stats.byArea.diagnostics}, tree ${stats.byArea.tree})`);
  return lines;
}
