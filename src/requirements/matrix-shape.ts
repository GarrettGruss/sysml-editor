/** The shape of the verification matrix and its filters: shared with the webview, so no model imports. */
export type VerificationMethod = "inspect" | "analyze" | "demo" | "test";
export const VERIFICATION_METHODS: readonly VerificationMethod[] = ["inspect", "analyze", "demo", "test"];

export type MatrixStatus = "not satisfied" | "partly satisfied" | "no verification" | "no method" | "covered" | "open";

/** An element named in a cell. `qn` navigates to its declaration; `statementKey` removes the statement that links it. */
export interface MatrixLink {
  label: string;
  qn?: string;
  /** The `satisfy` or `verify` statement (`uri#offset`), when it is this row's own. */
  statementKey?: string;
  /** Satisfaction counted from a parent requirement (or a usage of the definition): the parent's label. */
  via?: string;
  /** The verification case stands inside this row's requirement: the document shows it as a scenario (D274). */
  inside?: true;
}

export interface MatrixRow {
  kind: "section" | "requirement";
  /** Generated from ownership and order (1, 1.1, 1.1.2); never stored. */
  number: string;
  depth: number;
  qn: string;
  id: string;
  name: string;
  satisfiedBy: MatrixLink[];
  /** A definition (or a requirement it owns) with usages: how many of them are satisfied. */
  usages?: { satisfied: number; total: number };
  methods: VerificationMethod[];
  verifiedBy: MatrixLink[];
  /** Requirement rows only. */
  status?: MatrixStatus;
  /** Values of the attribute columns (`MatrixVM.attributeColumns`): the requirement's redefined value, else the definition default. A column without a value is absent. Left out when there are none. */
  attributes?: Record<string, string>;
  /** Requirement rows only: the requirement's doc text, as the document view shows it. Left out when there is none. */
  text?: string;
  editable: boolean;
}

export interface MatrixSummary {
  total: number;
  covered: number;
  noVerification: number;
  /** Satisfied and verified, but a case inside the requirement, or every case, names no `VerificationMethod`: a gap. */
  noMethod: number;
  notSatisfied: number;
  partlySatisfied: number;
  /** Requirements whose `StatusInfo` (own, or the nearest owner's) says `open`: counted neither as covered nor as a gap. */
  open: number;
  /** Whole percent of the requirements that are not open and are covered (0 when there are none). */
  percentCovered: number;
}

export interface MatrixVM {
  rows: MatrixRow[];
  summary: MatrixSummary;
  /** Attributes declared on the requirements' definitions (union over the rows, in declaration order). Left out when there are none. */
  attributeColumns?: string[];
}

export type MatrixFilter = "all" | "gaps" | MatrixStatus;

/** The rows to show for a filter. A filter other than "all" shows requirement rows only. */
export function filterRows(rows: readonly MatrixRow[], filter: MatrixFilter): MatrixRow[] {
  if (filter === "all") return [...rows];
  return rows.filter((r) => r.kind === "requirement" && (filter === "gaps" ? r.status !== "covered" && r.status !== "open" : r.status === filter));
}


/** "1 of 2 usages": how many usages of a requirement definition are satisfied; "1 of 2 child requirements" when the satisfaction is rolled up from the children (every link via "children"). */
export const usagesText = (u: { satisfied: number; total: number }, links: readonly { via?: string }[] = []): string =>
  `${u.satisfied} of ${u.total} ${links.length > 0 && links.every((l) => l.via === "children") ? "child requirement" : "usage"}${u.total === 1 ? "" : "s"}`;

/** Table-only state of the matrix: which rows are removed from the table and whether rows nest by ownership. Never written to the model. */
export interface TableState {
  hidden: ReadonlySet<string>;
  hierarchy: boolean;
}

/**
 * The rows to draw: removed rows are dropped; with the hierarchy off the table is flat (no section rows, no indent).
 * Removing a row does not remove the rows nested in it; they move up to the depth of the removed row.
 */
export function tableRows(rows: readonly MatrixRow[], st: TableState): MatrixRow[] {
  if (!st.hierarchy) return rows.filter((r) => r.kind === "requirement" && !st.hidden.has(r.qn)).map((r) => ({ ...r, depth: 0 }));
  const out: MatrixRow[] = [];
  const hiddenDepths: number[] = [];
  for (const r of rows) {
    while (hiddenDepths.length && hiddenDepths[hiddenDepths.length - 1]! >= r.depth) hiddenDepths.pop();
    if (st.hidden.has(r.qn)) {
      hiddenDepths.push(r.depth);
      continue;
    }
    out.push(hiddenDepths.length ? { ...r, depth: r.depth - hiddenDepths.length } : r);
  }
  return out;
}
