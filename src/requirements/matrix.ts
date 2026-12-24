/**
 * The requirements verification matrix (RVM), derived from the model: one row per requirement, nested and numbered by
 * ownership, with satisfied by, verification method, verified by and status. Pass/fail results are not part of it.
 * No `vscode`, no DOM.
 */
import type { Element } from "../shared/model/types.js";
import type { ModelReader } from "../shared/model/reader.js";
import { numbered } from "./document-model.js";
import { buildRelations, type Relations } from "./queries.js";
import { isRequirement } from "../shared/requirement-kind.js";
import { effectiveStatus, planIndex } from "./planning.js";
import { attributeValue, declaredAttributes, requirementDefinitionChain } from "./matrix-attributes.js";
import { usagesText, VERIFICATION_METHODS, type MatrixLink, type MatrixRow, type MatrixSummary, type MatrixVM, type MatrixStatus, type VerificationMethod } from "./matrix-shape.js";

export * from "./matrix-shape.js";
export { selectAttributes } from "./matrix-attributes.js";

const isPkg = (e: Element) => e.kind === "package" || e.kind === "library package";
const keyOf = (e: Element): string => `${e.uri}#${e.range.start.offset}`;
const labelOf = (e: Element | undefined, fallback: string): string => (e ? [e.shortName, e.name].filter(Boolean).join(" ") || fallback : fallback);
const textOf = (index: ModelReader, e: Element): string => index.getDocument(e.uri)?.text.slice(e.range.start.offset, e.range.end.offset) ?? "";

/** Source text without comments and string literals, so a word in a comment never counts. */
const code = (t: string): string => t.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, " ").replace(/"(?:[^"\\]|\\.)*"/g, '""');

const METHOD_DEF = "VerificationCases::VerificationMethod";

/** Whether the type written in a metadata annotation is `VerificationMethod` (resolved, through aliases and specializations), or, unresolved, named like it. */
function isMethodType(index: ModelReader, m: Element, ref: string, seen = new Set<Element>()): boolean {
  const def = index.resolve(ref, m);
  if (!def) return ref.replace(/'/g, "").split("::").pop() === "VerificationMethod";
  const walk = (d: Element): boolean => {
    if (seen.has(d)) return false;
    seen.add(d);
    if (d.qualifiedName === METHOD_DEF) return true;
    if (d.aliasFor !== undefined) {
      const target = index.resolve(d.aliasFor, d.owner ?? d);
      return target ? walk(target) : d.aliasFor.replace(/'/g, "").split("::").pop() === "VerificationMethod";
    }
    return [...d.specializes, ...d.typeNames].some((n) => {
      const next = index.resolve(n, d.owner ?? d);
      return next !== undefined && walk(next);
    });
  };
  return walk(def);
}

/**
 * The methods named by `VerificationMethod` metadata (`@VerificationMethod { kind = VerificationMethodKind::test; }`,
 * `metadata vm : VerificationMethod { ... }`, a qualified or aliased type) on a verification case, on the definitions it
 * is typed by or specializes (each visited once). The model keeps no attribute values, so `kind` is read from the
 * annotation's own text with comments and strings removed.
 */
export function verificationMethodsOf(index: ModelReader, verifier: Element): VerificationMethod[] {
  const out = new Set<VerificationMethod>();
  const seen = new Set<Element>();
  const read = (e: Element) => {
    if (seen.has(e)) return;
    seen.add(e);
    for (const m of e.members) {
      if (m.kind !== "metadata") continue;
      const t = code(textOf(index, m));
      const head = /^(?:@|metadata\b)\s*([A-Za-z_'][\w':]*)/.exec(t);
      const named = /^(?:@|metadata\b)\s*(?:'(?:[^']|\\.)*'|[A-Za-z_]\w*)\s*:\s*([A-Za-z_'][\w':]*)/.exec(t);
      const ref = named?.[1] ?? head?.[1];
      if (!ref || !isMethodType(index, m, ref)) continue;
      const at = t.search(/\bkind\b/);
      if (at < 0) continue;
      const stmt = t.slice(at).split(";")[0]!;
      for (const x of stmt.matchAll(/\b(?:VerificationMethodKind\s*::\s*)?(inspect|analyze|demo|test)\b/g)) out.add(x[1] as VerificationMethod);
    }
    for (const n of [...e.typeNames, ...e.specializes]) {
      const def = index.resolve(n, e.owner ?? e);
      if (def) read(def);
    }
  };
  read(verifier);
  return VERIFICATION_METHODS.filter((m) => out.has(m));
}

const CLAIM_KINDS = new Set(["doc", "constraint", "require constraint", "require", "assume constraint", "assume", "frame concern", "frame"]);

/**
 * Whether a requirement usage claims more or something else than its definition: it redefines or subsets another
 * requirement, or adds a constraint, a concern, a nested requirement, an attribute value or text of its own. Its
 * verification is then not that of its definition.
 */
const hasOwnClaim = (e: Element): boolean =>
  e.redefines.length > 0 ||
  e.subsets.length > 0 ||
  e.members.some((m) => CLAIM_KINDS.has(m.kind) || isRequirement(m) || (m.kind === "attribute" && m.name !== undefined) || (m.kind === "ref" && m.name !== undefined && m.redefines.length > 0));

/** Build the matrix of a scope: a package (and everything nested in it) or the documents of a file. */
export function buildMatrix(index: ModelReader, scope: Element | string, editable: (uri: string) => boolean, rel: Relations = buildRelations(index)): MatrixVM {
  const plan = planIndex(index);
  // Usages of a requirement definition: the definition counts as satisfied only when every usage is.
  const usagesOf = new Map<Element, Element[]>();
  const collect = (e: Element) => {
    if (e.kind === "requirement") {
      for (const n of e.typeNames) {
        const def = index.resolve(n, e.owner ?? e);
        if (def && isRequirement(def)) {
          const list = usagesOf.get(def);
          if (list) list.push(e);
          else usagesOf.set(def, [e]);
        }
      }
    }
    e.members.forEach(collect);
  };
  for (const u of index.uris()) if (!index.isReadOnly(u)) index.getDocument(u)?.model.roots.forEach(collect);

  const openMemo = new Map<Element, boolean>();
  /** `open` by its own status, else the nearest owner's, else because every usage of the definition is: neither covered nor a gap (D267). */
  const isOpen = (e: Element): boolean => {
    let o = openMemo.get(e);
    if (o === undefined) openMemo.set(e, (o = effectiveStatus(index, e, plan) === "open"));
    return o;
  };
  /** Of the usages or children that are not open: how many are satisfied. The total counts all of them when every one is open (0 of n). */
  const usagesCount = (satisfied: number, counted: number, all: number) => ({ satisfied, total: counted || all });

  const via = (links: MatrixLink[], by: Element): MatrixLink[] =>
    links.map((l): MatrixLink => ({ label: l.label, ...(l.qn ? { qn: l.qn } : {}), via: l.via ?? labelOf(by, by.name ?? "") }));
  const ownSatisfy = (e: Element): MatrixLink[] =>
    (rel.satisfy.get(e) ?? []).filter((s) => !s.negated).map((s) => ({ label: labelOf(s.byElement, s.by), ...(s.byElement?.qualifiedName ? { qn: s.byElement.qualifiedName } : {}), statementKey: keyOf(s.statement) }));

  interface Sat { links: MatrixLink[]; usages?: { satisfied: number; total: number } }
  const satMemo = new Map<Element, Sat>();
  /** Own `satisfy`; else, for a definition, its usages (all must be satisfied); else the owning requirement's. */
  const satisfyOf = (e: Element, depth = 0): Sat => {
    const hit = satMemo.get(e);
    if (hit) return hit;
    let r: Sat = { links: [] };
    const own = ownSatisfy(e);
    const usages = usagesOf.get(e) ?? [];
    if (own.length) r = { links: own };
    else if (usages.length && depth < 20) {
      const per = usages.filter((u) => !isOpen(u)).map((u) => ({ u, sat: satisfyOf(u, depth + 1) }));
      const ok = per.filter((x) => x.sat.links.length > 0);
      r = { links: ok.flatMap((x) => via(x.sat.links, x.u)), usages: usagesCount(ok.length, per.length, usages.length) };
    } else if (e.owner && isRequirement(e.owner) && depth < 20) {
      const p = satisfyOf(e.owner, depth + 1);
      r = { links: via(p.links, e.owner), ...(p.usages ? { usages: p.usages } : {}) };
    }
    satMemo.set(e, r);
    return r;
  };

  /** A parent with no satisfaction of its own: what its child requirements (and theirs, when they have none) are satisfied by, each link once, with how many children are satisfied. */
  const rollUp = (e: Element, depth = 0): Sat => {
    const all = e.members.filter(isRequirement);
    const kids = all.filter((k) => !isOpen(k));
    const links: MatrixLink[] = [];
    let ok = 0;
    for (const k of kids) {
      // A child counts as satisfied however it is: own link, usages, or its own children.
      let own: MatrixLink[] = satisfyOf(k).links;
      if (!own.length && depth < 20) own = rollUp(k, depth + 1).links;
      if (own.length) ok++;
      for (const l of own) if (!links.some((x) => x.label === l.label && x.qn === l.qn)) links.push({ label: l.label, ...(l.qn ? { qn: l.qn } : {}), via: "children" });
    }
    return ok ? { links, usages: usagesCount(ok, kids.length, all.length) } : { links: [] };
  };

  const verifyOwn = (e: Element): MatrixLink[] => {
    const seen = new Set<Element>();
    const out: MatrixLink[] = [];
    for (const v of rel.verify.get(e) ?? []) {
      if (seen.has(v.verifier)) continue;
      seen.add(v.verifier);
      out.push({ label: v.verifier.name ?? v.verifier.qualifiedName ?? "verification", ...(v.verifier.qualifiedName ? { qn: v.verifier.qualifiedName } : {}), statementKey: keyOf(v.statement), ...(v.verifier.owner === e ? { inside: true } : {}) });
    }
    return out;
  };
  /** Own verification; else the owning requirement's (a requirement's constraint includes its nested requirements). */
  const verifyOf = (e: Element, depth = 0): { links: MatrixLink[]; verifiers: Element[]; from: Element } => {
    const own = rel.verify.get(e) ?? [];
    if (own.length) return { links: verifyOwn(e), verifiers: [...new Set(own.map((v) => v.verifier))], from: e };
    // A usage counts the verification of its definition, like `satisfy`, unless it says something of its own: then it is a different claim (#1054).
    if (e.kind === "requirement" && depth < 20 && !hasOwnClaim(e)) {
      for (const n of e.typeNames) {
        const def = index.resolve(n, e.owner ?? e);
        if (!def || !isRequirement(def)) continue;
        const p = verifyOf(def, depth + 1);
        if (p.verifiers.length) return { links: via(p.links, def), verifiers: p.verifiers, from: p.from };
      }
    }
    if (e.owner && isRequirement(e.owner) && depth < 20) {
      const p = verifyOf(e.owner, depth + 1);
      return { links: via(p.links, e.owner), verifiers: p.verifiers, from: p.from };
    }
    return { links: [], verifiers: [], from: e };
  };

  const methodCache = new Map<Element, VerificationMethod[]>();
  const methodsOf = (v: Element): VerificationMethod[] => {
    let m = methodCache.get(v);
    if (!m) methodCache.set(v, (m = verificationMethodsOf(index, v)));
    return m;
  };

  const rows: MatrixRow[] = [];
  const attributeColumns: string[] = [];
  const requirements: { row: MatrixRow; e: Element; chain: Element[] }[] = [];
  const addReq = (e: Element, number: string, depth: number) => {
    let sat = satisfyOf(e);
    if (!sat.links.length && !sat.usages) sat = rollUp(e);
    const ver = verifyOf(e);
    const methods = new Set<VerificationMethod>();
    for (const v of ver.verifiers) methodsOf(v).forEach((m) => methods.add(m));
    // A case inside the requirement is a scenario that has to hold, so each of them needs a method (D274); so do those of
    // the owner whose verification is counted here. Of the cases elsewhere one with a method is enough.
    const noMethod = methods.size === 0 || [...new Set([e, ver.from])].some((r) => r.members.some((m) => m.kind === "verification" && methodsOf(m).length === 0));
    const full = sat.links.length > 0 && (!sat.usages || sat.usages.satisfied === sat.usages.total);
    const chain = requirementDefinitionChain(index, e);
    for (const a of declaredAttributes(chain, e)) if (!attributeColumns.includes(a)) attributeColumns.push(a);
    const row: MatrixRow = {
      kind: "requirement",
      number,
      depth,
      qn: e.qualifiedName ?? e.name ?? "",
      id: e.shortName ?? "",
      name: e.name ?? "",
      satisfiedBy: sat.links,
      ...(sat.usages ? { usages: sat.usages } : {}),
      methods: VERIFICATION_METHODS.filter((m) => methods.has(m)),
      verifiedBy: ver.links,
      status: isOpen(e) ? "open" : !sat.links.length ? "not satisfied" : !full ? "partly satisfied" : ver.links.length === 0 ? "no verification" : noMethod ? "no method" : "covered",
      editable: editable(e.uri),
    };
    rows.push(row);
    requirements.push({ row, e, chain });
  };
  const walk = (owner: Element, prefix: string, depth: number, root = false) => {
    const nums = numbered(index, owner, prefix, root); // the same numbers as the document view
    for (const m of owner.members) {
      if (!isRequirement(m) && !(isPkg(m) && hasRequirement(m))) continue;
      const number = nums.get(m) ?? "";
      if (isRequirement(m)) {
        addReq(m, number, depth);
        walk(m, number, depth + 1);
      } else {
        rows.push({ kind: "section", number, depth, qn: m.qualifiedName ?? m.name ?? "", id: "", name: m.name ?? "", satisfiedBy: [], methods: [], verifiedBy: [], editable: editable(m.uri) });
        walk(m, number, depth + 1);
      }
    }
  };
  if (typeof scope === "string") walk({ members: index.getDocument(scope)?.model.roots ?? [] } as unknown as Element, "", 0, true);
  else {
    const decls = scope.qualifiedName !== undefined ? index.findByQualifiedName(scope.qualifiedName).filter((d) => d === scope || d.kind === scope.kind) : [scope];
    walk({ members: (decls.includes(scope) ? decls : [scope, ...decls]).flatMap((d) => d.members) } as unknown as Element, "", 0, true);
  }
  for (const { row, e, chain } of requirements) {
    const attributes: Record<string, string> = {};
    for (const a of attributeColumns) {
      const v = attributeValue(index, e, chain, a);
      if (v !== undefined) attributes[a] = v;
    }
    if (Object.keys(attributes).length) row.attributes = attributes;
  }
  return { rows, summary: summarize(rows), ...(attributeColumns.length ? { attributeColumns } : {}) };
}

function hasRequirement(p: Element): boolean {
  return p.members.some((m) => isRequirement(m) || (isPkg(m) && hasRequirement(m)));
}

export function summarize(rows: readonly MatrixRow[]): MatrixSummary {
  const reqs = rows.filter((r) => r.kind === "requirement");
  const count = (s: MatrixStatus) => reqs.filter((r) => r.status === s).length;
  const covered = count("covered");
  const open = count("open");
  const counted = reqs.length - open;
  return { total: reqs.length, covered, noVerification: count("no verification"), noMethod: count("no method"), notSatisfied: count("not satisfied"), partlySatisfied: count("partly satisfied"), open, percentCovered: counted === 0 ? 0 : Math.round((covered / counted) * 100) };
}

// ------------------------------------------------------------------ export and the trace line

/** The header of an attribute column: an attribute named like a fixed column (`status`) would read as a second one. */
export const attributeHeader = (a: string): string => (MATRIX_COLUMNS.some((c) => c.toLowerCase() === a.toLowerCase()) ? `${a} (attribute)` : a);
export const MATRIX_COLUMNS = ["Number", "Id", "Name", "Satisfied by", "Verification method", "Verified by", "Status"] as const;

const names = (l: readonly MatrixLink[]) => l.map((x) => (x.via ? `${x.label} (via ${x.via})` : x.label)).join("; ");
const satisfiers = (r: MatrixRow): string => [names(r.satisfiedBy), r.usages ? `[${usagesText(r.usages, r.satisfiedBy)}]` : ""].filter(Boolean).join(" ");

/** The cells of a row, as exported. Section rows have a number and a name only. */
export function rowCells(r: MatrixRow, attributes: readonly string[] = []): string[] {
  return [r.number, r.id, r.name, satisfiers(r), r.methods.join(", "), names(r.verifiedBy), r.status ?? "", ...attributes.map((a) => r.attributes?.[a] ?? "")];
}

/** Quote a field; a cell that starts like a spreadsheet formula gets a leading `'` so it is shown, not run. */
const csvField = (raw: string) => {
  const s = /^[=+\-@\t\r]/.test(raw) ? "'" + raw : raw;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function matrixToCsv(rows: readonly MatrixRow[], attributes: readonly string[] = []): string {
  return [[...MATRIX_COLUMNS, ...attributes.map(attributeHeader)].map(csvField).join(","), ...rows.map((r) => rowCells(r, attributes).map(csvField).join(","))].join("\r\n") + "\r\n";
}

const mdCell = (s: string) => s.replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/[\r\n]+/g, " ");

export function matrixToMarkdown(rows: readonly MatrixRow[], attributes: readonly string[] = []): string {
  const line = (cells: readonly string[]) => `| ${cells.map(mdCell).join(" | ")} |`;
  const head = [...MATRIX_COLUMNS, ...attributes.map(attributeHeader)];
  return [line(head), line(head.map(() => "---")), ...rows.map((r) => line(rowCells(r, attributes)))].join("\n") + "\n";
}

/**
 * "Satisfied by: a, b · Verified by: c" with plain words for gaps, shown under a requirement in the document view. A case
 * inside the requirement is not named: the document shows it as a scenario, as in the export.
 */
export function traceLine(r: MatrixRow): string {
  const partly = r.usages && r.usages.satisfied < r.usages.total && r.satisfiedBy.length > 0;
  const list = (l: readonly MatrixLink[]) => names(l).replace(/; /g, ", ");
  // An open requirement is not true yet: what is missing is not a gap, so the line does not name it as one (D267).
  const open = r.status === "open";
  const sat = !r.satisfiedBy.length ? (open ? undefined : "Not satisfied yet") : partly ? `Partly satisfied (${usagesText(r.usages!, r.satisfiedBy)}) by ${list(r.satisfiedBy)}` : `Satisfied by: ${list(r.satisfiedBy)}`;
  const elsewhere = r.verifiedBy.filter((l) => !l.inside);
  const ver = !r.verifiedBy.length ? (open ? undefined : "Not verified yet") : elsewhere.length ? `Verified by: ${list(elsewhere)}` : undefined;
  const gap = r.status === "no method" ? "Verification method missing" : undefined;
  return [sat, ver, gap].filter((x) => x !== undefined).join(" · ") || (open ? "Open: not counted as a gap" : "");
}
