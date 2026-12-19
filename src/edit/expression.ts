/**
 * Expressions as text spans (design D110): the value of a usage (`attribute a = 1 + 2;`), the body of a constraint
 * (`constraint c { x > 1 }`), the guard of a succession (`first a if g then b;`) and the guard of a transition. The
 * span is read from the declaration's tokens; `planSetExpression` replaces only that slice, and the edited file is
 * parsed again, so text that does not parse (or names something that does not exist) is refused. Nothing here imports `vscode`.
 */
import { type ModelIndex } from "../model/index.js";
import { type Element } from "../shared/model/types.js";
import { type ModelReader } from "../shared/model/reader.js";
import { checkElement, describeElement } from "./guard.js";
import { applyEdits, detectIndentUnit, isCode, lineIndent, tokenize, type Tok } from "./text.js";
import { fail, type PlanResult, type TextEdit } from "./types.js";
import { validatePlan } from "./validate.js";

export type ExpressionKind = "value" | "constraint" | "guard";

/** Where the expression of an element is (or would go). `text` is empty when `exists` is false. */
export interface ExpressionSpan {
  kind: ExpressionKind;
  exists: boolean;
  text: string;
  /** The replaced range, or the insertion point (start = end) when the expression does not exist yet. */
  start: number;
  end: number;
  /** What is written to create the expression: `${before}${text}${after}`. Only when `exists` is false. */
  before: string;
  after: string;
  /** Replace [start, end) with this too (the `;` of a constraint without a body). */
  wholeBody?: boolean;
  /** Guards: where the `if` keyword starts. */
  keywordStart?: number;
}

/** The code tokens of the header (up to the body or the end); only this slice is tokenized, so a tree of many elements stays cheap. */
function headerTokens(text: string, el: Element): Tok[] {
  const from = el.range.start.offset;
  const to = el.bodyRange ? el.bodyRange.start.offset : el.range.end.offset;
  return tokenize(text.slice(from, to)).map((t) => ({ ...t, start: t.start + from, end: t.end + from })).filter(isCode);
}

/** A refusal (no expression can be read or created here) is a string. */
export function expressionSpan(index: ModelReader, el: Element): ExpressionSpan | string {
  const state = index.getDocument(el.uri);
  if (!state) return "The element's file is not loaded.";
  const label = describeElement(el);
  const text = state.text;
  if (el.kind === "succession" || el.kind === "transition") {
    const toks = headerTokens(text, el);
    let depth = 0;
    let at = -1;
    let stop = -1;
    let insertBefore = -1;
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i]!.text;
      if (t === "(" || t === "[" || t === "{") depth++;
      else if (t === ")" || t === "]" || t === "}") depth--;
      else if (depth === 0) {
        if (t === "if" && at < 0) at = i;
        else if ((t === "do" || t === "then" || t === ";") && stop < 0 && at >= 0) stop = i;
        if ((t === "do" || t === "then") && insertBefore < 0) insertBefore = i;
      }
    }
    if (at >= 0) {
      const to = stop >= 0 ? stop : toks.length;
      const first = toks[at + 1];
      if (!first || at + 1 >= to) return { kind: "guard", exists: true, text: "", start: toks[at]!.end, end: toks[at]!.end, before: "", after: "", keywordStart: toks[at]!.start };
      return { kind: "guard", exists: true, text: text.slice(first.start, toks[to - 1]!.end), start: first.start, end: toks[to - 1]!.end, before: "", after: "", keywordStart: toks[at]!.start };
    }
    if (insertBefore < 0) return `${label} is written without \`then\` (the implicit form), so a guard cannot be placed in it; write \`first a if g then b;\`.`;
    const p = toks[insertBefore]!.start;
    return { kind: "guard", exists: false, text: "", start: p, end: p, before: "if ", after: " " };
  }
  if (el.kind.includes("constraint")) {
    if (el.bodyRange) {
      const open = el.bodyRange.start.offset + 1;
      const close = el.bodyRange.end.offset - 1;
      let from = open;
      for (const m of el.members) if (m.range.end.offset <= close && m.range.end.offset > from) from = m.range.end.offset;
      const raw = text.slice(from, close);
      const body = raw.trim();
      const lead = raw.length - raw.trimStart().length;
      return { kind: "constraint", exists: body !== "", text: body, start: from + (body === "" ? 0 : lead), end: body === "" ? close : from + lead + body.length, before: "", after: "", wholeBody: true };
    }
    const semi = headerTokens(text, el).filter((t) => t.text === ";").pop();
    if (!semi) return `Could not locate the declaration of ${label}.`;
    return { kind: "constraint", exists: false, text: "", start: semi.start, end: semi.end, before: " { ", after: " }" };
  }
  if (el.isUsage && el.ends.length === 0) {
    const toks = headerTokens(text, el);
    const eq = toks.findIndex((t) => t.text === "=" || t.text === ":=" || t.text === "default");
    const endTok: Tok | undefined = toks.length && toks[toks.length - 1]!.text === ";" ? toks[toks.length - 1] : undefined;
    const last = toks[endTok ? toks.length - 2 : toks.length - 1];
    if (eq >= 0) {
      const vi = toks[eq]!.text === "default" && (toks[eq + 1]?.text === "=" || toks[eq + 1]?.text === ":=") ? eq + 1 : eq;
      const first = toks[vi + 1];
      if (!first || !last || first.start > last.end) return `${label} has an empty value.`;
      return { kind: "value", exists: true, text: text.slice(first.start, last.end), start: first.start, end: last.end, before: "", after: "" };
    }
    if (!last) return `Could not locate the declaration of ${label}.`;
    return { kind: "value", exists: false, text: "", start: last.end, end: last.end, before: " = ", after: "" };
  }
  return `${label} is a ${el.kind}; expressions belong to a usage's value, a constraint, a succession or a transition.`;
}

/** The expression text of an element (undefined when it has none or cannot have one). */
export function expressionText(index: ModelReader, el: Element): string | undefined {
  const s = expressionSpan(index, el);
  return typeof s === "string" || !s.exists ? undefined : s.text.replace(/\s*\r?\n\s*/g, " ").trim();
}

/** Why `text` cannot be one expression, or undefined. */
export function expressionProblem(kind: ExpressionKind, text: string): string | undefined {
  const t = text.trim();
  if (kind !== "constraint" && /[\r\n]/.test(t)) return "The expression must be on one line.";
  const toks = tokenize(t).filter(isCode);
  const bad = toks.find((k) => k.text === ";" || k.text === "{" || k.text === "}");
  if (bad) return `The expression must be a single expression: '${bad.text}' is not allowed in it.`;
  if (/\/\*|\*\//.test(t)) return "The expression must not contain a comment.";
  return undefined;
}

/**
 * Set the expression of an attribute value, constraint, succession or transition. Empty text removes a guard; a value or
 * a constraint body is not removed this way. Only the expression text changes. The result is parsed with the plan: text
 * that does not parse, or names that do not resolve, refuse it with the reason.
 */
export function planSetExpression(index: ModelIndex, el: Element, newText: string): PlanResult {
  const c = checkElement(index, el);
  if (!c.ok) return c;
  const span = expressionSpan(index, el);
  if (typeof span === "string") return fail(span);
  const t = newText.trim();
  const label = describeElement(el);
  if (t === "" && span.kind !== "guard") return fail(span.kind === "value" ? "Give the value expression; to remove a value use sysml_set_element_properties with value null." : "Give the constraint expression.");
  const bad = t === "" ? undefined : expressionProblem(span.kind, t);
  if (bad) return fail(bad);
  const text = c.state.text;
  let edit: TextEdit;
  if (span.kind === "guard" && t === "") {
    if (!span.exists) return fail(`${label} has no guard to remove.`);
    const from = span.keywordStart ?? span.start;
    let to = span.end;
    while (text[to] === " " || text[to] === "\t") to++;
    edit = { uri: el.uri, range: { start: from, end: to }, newText: "" };
  } else if (span.kind === "constraint" && span.wholeBody) {
    const indent = lineIndent(text, el.range.start.offset);
    const multi = t.includes("\n");
    const close = el.bodyRange!.end.offset - 1;
    // The text between the last member and the closing brace is replaced.
    const body = multi ? `\n${t.split(/\r?\n/).map((l) => indent + detectIndentUnit(text) + l.trim()).join("\n")}\n${indent}` : ` ${t} `;
    edit = { uri: el.uri, range: { start: span.start, end: close }, newText: span.exists && !multi ? `${t} ` : body };
  } else {
    if (span.exists && span.text === t) return fail("Nothing to change: the expression already has this text.");
    edit = { uri: el.uri, range: { start: span.start, end: span.end }, newText: span.exists ? t : `${span.before}${t}${span.after}` };
  }
  const plan = validatePlan(index, { ok: true, edits: [edit], description: `Set the ${span.kind === "guard" ? "guard" : "expression"} of ${label}` });
  if (!plan.ok) return plan;
  return resolveCheck(index, el, plan, t === "" ? undefined : { start: edit.range.start, end: edit.range.start + edit.newText.length });
}

/** Every name the new text mentions must resolve; the file is parsed again with the edit applied. */
function resolveCheck(index: ModelIndex, el: Element, plan: PlanResult, written: { start: number; end: number } | undefined): PlanResult {
  if (!plan.ok || !written) return plan;
  const text = applyEdits(index.getDocument(el.uri)!.text, plan.edits);
  let scratch: ModelIndex;
  try {
    scratch = index.withTexts(new Map([[el.uri, text]]));
  } catch {
    return plan;
  }
  const doc = scratch.getDocument(el.uri);
  if (!doc) return plan;
  let found: Element | undefined;
  const walk = (e: Element): void => {
    if (e.kind === el.kind && e.range.start.offset === el.range.start.offset) found = e;
    for (const m of e.members) walk(m);
  };
  for (const r of doc.model.roots) walk(r);
  const f = found as Element | undefined;
  if (!f) return plan;
  const known = new Set<string>();
  for (let x: Element | undefined = f; x; x = x.owner) for (const n of x.scopeNames ?? []) known.add(n);
  const missing: string[] = [];
  const refs = [...(f.expressionRefs ?? []), ...f.members.flatMap((m) => m.expressionRefs ?? [])];
  for (const r of refs) {
    if (r.range.start.offset < written.start || r.range.end.offset > written.end) continue;
    const head = r.name.split("::")[0]!;
    if (known.has(head) || missing.includes(r.name)) continue;
    if (!scratch.resolve(r.name, f)) missing.push(r.name);
  }
  if (missing.length) return fail(`The expression names ${missing.map((m) => `'${m}'`).join(", ")}, which ${missing.length === 1 ? "does" : "do"} not resolve from ${describeElement(el)}; nothing was changed.`);
  return plan;
}
