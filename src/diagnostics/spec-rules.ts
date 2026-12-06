/**
 * A first set of SysML v2 specification validation constraints (design D119), named after the
 * constraints of the specification. `vscode`-free. Every rule is conservative: it reports only what
 * the model can judge reliably, so the standard library and the release examples yield nothing.
 *
 * Rules: validateFeatureTypingType, validateRedefinitionDirectionConformance,
 * validateRedefinitionFeaturingTypes, validateRedefinitionMultiplicityConformance,
 * validateSubsettingMultiplicityConformance, validateMultiplicityBounds, validatePortUsageNestedPorts,
 * validateFeatureDirectionConjugation, validateConnectorEnds, and validateRedefinitionComplete (one error
 * for a redefinition with no target; the other redefinition and subsetting rules wait until it is fixed).
 */
import { type Element, type ModelIndex } from "../model/index.js";
import { declaredNames } from "../agent-tools/unresolved.js";
import { inheritedMembers, supertypesOf } from "../model/inherited.js";

export const SPEC_RULES = [
  "validateFeatureTypingType",
  "validateRedefinitionDirectionConformance",
  "validateRedefinitionFeaturingTypes",
  "validateRedefinitionMultiplicityConformance",
  "validateSubsettingMultiplicityConformance",
  "validateMultiplicityBounds",
  "validatePortUsageNestedPorts",
  "validateFeatureDirectionConjugation",
  "validateConnectorEnds",
  "validateRedefinitionComplete",
] as const;
export type SpecRuleId = (typeof SPEC_RULES)[number];

export interface SpecDiagnostic {
  rule: SpecRuleId;
  severity: "error" | "warning";
  /** Qualified name of the element, or `kind@line` when it has none. */
  element: string;
  /** 0-based. */
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
  message: string;
}

const SEG = String.raw`(?:[A-Za-z_][A-Za-z0-9_]*|'(?:[^'\\]|\\.)*')`;
const SIMPLE = new RegExp(`^${SEG}$`);

const unquote = (n: string) => (n.startsWith("'") ? n.slice(1, -1).replace(/\\(.)/gs, "$1") : n);

interface Bounds {
  lower: number;
  upper: number; // Infinity for *
}
function bounds(m: string | undefined): Bounds | undefined {
  const r = m?.match(/^\[(\d+|\*)(?:\.\.(\d+|\*))?\]$/);
  if (!r) return undefined;
  const val = (s: string) => (s === "*" ? Infinity : Number(s));
  const a = val(r[1]!);
  return r[2] === undefined ? (a === Infinity ? { lower: 0, upper: Infinity } : { lower: a, upper: a }) : { lower: a === Infinity ? 0 : a, upper: val(r[2]) };
}

const FEATURE_KINDS_WITH_DEF = new Set(["part", "item", "attribute", "port", "action", "state", "calc", "constraint", "requirement", "connection", "interface", "allocation", "view", "viewpoint", "rendering", "metadata", "occurrence", "enum", "analysis", "verification", "use case", "concern", "flow"]);
const NOT_PORT = new Set(["part", "item", "attribute", "action", "state", "calc", "constraint", "requirement"]);
const COMPOSITE_IN_PORT = new Set(["part", "item", "action", "state", "occurrence", "calc", "constraint"]);

/** The qualified name, or kind@line. */
const label = (e: Element) => e.qualifiedName ?? `${e.kind}@${e.range.start.line + 1}`;

/** The element's supertypes, all of them; `complete` is false when one cannot be resolved (nothing can then be said). */
function closure(index: ModelIndex, el: Element): { all: Set<Element>; complete: boolean } {
  const all = new Set<Element>([el]);
  let complete = true;
  const visit = (e: Element, depth: number) => {
    if (depth > 32) return;
    const texts = [...e.typeNames, ...e.specializes, ...e.subsets];
    const found = supertypesOf(index, e);
    if (found.length < new Set(texts).size) complete = false;
    for (const s of found) if (!all.has(s)) (all.add(s), visit(s, depth + 1));
  };
  visit(el, 0);
  return { all, complete };
}

/** What a redefinition or subsetting name refers to: the element, "none" when it cannot be found and the owner's supertypes are all known, or "unknown". */
function target(index: ModelIndex, el: Element, name: string): Element | "none" | "unknown" {
  if (!SIMPLE.test(name)) return index.resolve(name, el) ?? "unknown";
  const owner = el.owner;
  if (!owner) return "unknown";
  const n = unquote(name);
  const named = (m: Element) => m !== el && (m.name === n || m.shortName === n);
  for (const sup of supertypesOf(index, owner)) {
    const direct = sup.members.find(named);
    if (direct) return direct;
    const inh = inheritedMembers(index, sup).find((m) => named(m.member));
    if (inh) return inh.member;
  }
  const lexical = index.resolve(name, owner);
  if (lexical && lexical !== el) return lexical;
  return closure(index, owner).complete ? "none" : "unknown";
}

export function checkSpecRules(index: ModelIndex, uri: string): SpecDiagnostic[] {
  const doc = index.getDocument(uri);
  if (!doc || doc.stale || doc.detailsPending) return [];
  const out: SpecDiagnostic[] = [];
  const report = (rule: SpecRuleId, el: Element, message: string, severity: "error" | "warning" = "error") => {
    const r = el.nameRange ?? el.range;
    out.push({ rule, severity, element: label(el), line: r.start.line, column: r.start.column, endLine: r.end.line, endColumn: r.end.column, message: `${message} [${rule}]` });
  };

  const walk = (el: Element) => {
    if (el.kind === "unknown") return;
    const isFeature = el.isUsage && el.kind !== "import" && el.kind !== "expose";

    // validateMultiplicityBounds
    const mb = bounds(el.multiplicity);
    if (mb && mb.lower > mb.upper) report("validateMultiplicityBounds", el, `Multiplicity ${el.multiplicity} has a lower bound above its upper bound`);

    // validateFeatureTypingType: a usage is typed by a definition, not by another usage
    if (isFeature && FEATURE_KINDS_WITH_DEF.has(el.kind))
      for (const t of el.typeNames) {
        const ty = SIMPLE.test(t) || /::/.test(t) ? index.resolve(t, el.owner ?? el) : undefined;
        if (ty && ty.isUsage && !ty.isDefinition && ty !== el && ty.kind !== "unknown") report("validateFeatureTypingType", el, `'${el.name ?? el.kind}' is typed by '${t}', which is a ${ty.kind} usage; a feature is typed by a definition`);
      }

    // validateFeatureDirectionConjugation: only a port is typed by a conjugated port definition
    if (isFeature)
      el.typeConjugated.forEach((c, i) => {
        if (!c) return;
        const ty = index.resolve(el.typeNames[i]!, el.owner ?? el);
        if (NOT_PORT.has(el.kind) || (el.kind === "port" && ty && ty.kind !== "port def" && ty.kind !== "unknown")) report("validateFeatureDirectionConjugation", el, `Conjugated typing '~${el.typeNames[i]}' is only valid for a port typed by a port definition`);
      });

    // validatePortUsageNestedPorts
    if ((el.kind === "port def" || el.kind === "port") && !el.isReference)
      for (const m of el.members)
        if (COMPOSITE_IN_PORT.has(m.kind) && !m.isReference && m.direction === undefined) report("validatePortUsageNestedPorts", m, `'${m.name ?? m.kind}' is a composite ${m.kind} nested in a port; the features of a port are references or ports`);

    // validateConnectorEnds
    if ((el.kind === "connect" || el.kind === "bind" || el.kind === "binding") && el.ends.length === 1) report("validateConnectorEnds", el, `A ${el.kind} connector needs two ends, it has one`);

    // redefinition and subsetting
    if (isFeature && el.owner && (el.redefines.length || el.subsets.length)) {
      let incomplete = false;
      for (const r of el.redefines) {
        if (!SIMPLE.test(r)) continue;
        // Judged only when no element anywhere is named like the target: inheritance through implicit and library supertypes is not followed completely.
        if (target(index, el, r) === "none" && !declaredNames(index).has(unquote(r))) {
          incomplete = true;
          report("validateRedefinitionComplete", el, `Incomplete redefinition: '${el.name ?? r}' redefines '${r}', but no feature with that name exists. Complete the redefinition or remove it`);
        }
      }
      if (!incomplete) {
        // Directions flip inside a conjugated port: not judged there.
        const conjugatedOwner = el.owner.typeConjugated.some(Boolean);
        const own = bounds(el.multiplicity);
        const ownerClosure = closure(index, el.owner);
        for (const r of el.redefines) {
          const t = target(index, el, r);
          if (t === "none" || t === "unknown") continue;
          if (el.direction && t.direction && el.direction !== t.direction && !conjugatedOwner) report("validateRedefinitionDirectionConformance", el, `'${el.name ?? r}' is ${el.direction} but redefines '${r}', which is ${t.direction}`);
          const tb = bounds(t.multiplicity);
          if (own && tb && (own.lower < tb.lower || own.upper > tb.upper)) report("validateRedefinitionMultiplicityConformance", el, `Multiplicity ${el.multiplicity} of '${el.name ?? r}' is not within ${t.multiplicity} of the redefined '${r}'`);
          if (!SIMPLE.test(r) && t.owner && ownerClosure.complete && el.owner.isDefinition && t.owner.isDefinition && !ownerClosure.all.has(t.owner)) report("validateRedefinitionFeaturingTypes", el, `'${el.name ?? r}' redefines a feature of '${t.owner.name ?? t.owner.kind}', which '${el.owner.name ?? el.owner.kind}' does not specialize`);
        }
        for (const s of el.subsets) {
          const t = SIMPLE.test(s) ? target(index, el, s) : "unknown";
          if (t === "none" || t === "unknown") continue;
          const tb = bounds(t.multiplicity);
          if (own && tb && own.upper > tb.upper) report("validateSubsettingMultiplicityConformance", el, `Multiplicity ${el.multiplicity} of '${el.name ?? s}' exceeds ${t.multiplicity} of the subsetted '${s}'`);
        }
      }
    }
    for (const m of el.members) walk(m);
  };
  for (const r of doc.model.roots) walk(r);
  return out;
}
