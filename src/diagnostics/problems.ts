import type { ModelIndex } from "../model/index.js";
import { findUnresolvedNames } from "../agent-tools/unresolved.js";
import { checkSpecRules, type SpecRuleId } from "./spec-rules.js";

/** A problem in one file. Lines and columns are 0-based; the end is exclusive. */
export interface FileProblem {
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
  severity: "error" | "warning";
  message: string;
  /** The specification rule violated (spec-rules.ts), and the element it concerns. */
  rule?: SpecRuleId;
  element?: string;
}

export interface FileProblems {
  problems: FileProblem[];
  /** Syntax error details are still being computed; the errors are provisional. */
  detailsPending: boolean;
}

/**
 * The one validator behind both the Problems panel and `sysml_validate`: syntax errors, then
 * (only when the file parses) unresolved names. Reflects the index, so unsaved editor content.
 */
export function computeFileProblems(index: ModelIndex, uri: string, opts: { spec?: boolean } = {}): FileProblems {
  const doc = index.getDocument(uri);
  if (!doc) return { problems: [], detailsPending: false };
  const problems: FileProblem[] = [];
  for (const e of doc.errors)
    problems.push({ line: e.line, column: e.column, endLine: e.line, endColumn: e.column + 1, severity: "error", message: e.message });
  for (const u of findUnresolvedNames(index, uri))
    problems.push({ line: u.line, column: u.column, endLine: u.line, endColumn: u.column + u.name.length, severity: "warning", message: u.message });
  if (opts.spec !== false && doc.errors.length === 0) problems.push(...computeSpecProblems(index, uri));
  return { problems, detailsPending: doc.detailsPending };
}

/** The specification rule diagnostics of one file (design D119), as problems. A library file has none. */
export function computeSpecProblems(index: ModelIndex, uri: string): FileProblem[] {
  if (index.isReadOnly(uri)) return [];
  return checkSpecRules(index, uri).map((d) => ({ line: d.line, column: d.column, endLine: d.endLine, endColumn: d.endColumn, severity: d.severity, message: d.message, rule: d.rule, element: d.element }));
}
