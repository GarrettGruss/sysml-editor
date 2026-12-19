import { describe, expect, it } from "vitest";
import { defaultDocumentParser, ModelIndex } from "../model/index.js";
import { parseDiagram } from "../shared/diagram-format.js";
import { applyEdits, groupByUri, planFindReplace, previewFindReplace, type PlanResult } from "./index.js";

const A = "file:///ws/a.sysml";
const B = "file:///ws/b.sysml";

function ws(files: Record<string, string>): ModelIndex {
  const ix = new ModelIndex();
  for (const [u, t] of Object.entries(files)) ix.setDocument(u, t);
  return ix;
}
function texts(ix: ModelIndex, plan: PlanResult): Record<string, string> {
  if (!plan.ok) throw new Error("plan failed: " + plan.reason);
  const out: Record<string, string> = {};
  for (const [uri, es] of groupByUri(plan.edits)) out[uri] = applyEdits(ix.getDocument(uri)!.text, es);
  return out;
}

const SRC = `package P {
  doc /* The Engine drives the car. */
  part def Engine;
  part def Car {
    doc /* Car has an Engine */
    part engine : Engine;
    part e2 : P::Engine;
  }
}`;

describe("previewFindReplace", () => {
  it("lists names only by default", () => {
    const ix = ws({ [A]: SRC });
    const r = previewFindReplace(ix, { find: "Engine", replace: "Motor", matchCase: true });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.items.map((i) => [i.kind, i.element, i.newText])).toEqual([["name", "P::Engine", "Motor"]]);
    expect(r.items[0]!.line).toBe(2);
  });
  it("matches case-insensitively by default, and respects matchCase and wholeWord", () => {
    const ix = ws({ [A]: SRC });
    const n = (o: object) => {
      const r = previewFindReplace(ix, { find: "engine", replace: "X", ...o });
      return r.ok ? r.items.map((i) => i.element) : r.reason;
    };
    expect(n({})).toEqual(["P::Engine", "P::Car::engine"]);
    expect(n({ matchCase: true })).toEqual(["P::Car::engine"]);
    expect(n({ wholeWord: true, matchCase: true, find: "eng" })).toEqual([]);
  });
  it("lists documentation only on request", () => {
    const ix = ws({ [A]: SRC });
    const r = previewFindReplace(ix, { find: "Engine", replace: "Motor", scope: "documentation" });
    if (!r.ok) throw new Error(r.reason);
    expect(r.items.map((i) => i.kind)).toEqual(["documentation", "documentation"]);
    expect(r.items[0]!.oldText).toBe("The Engine drives the car.");
    expect(r.items[0]!.newText).toBe("The Motor drives the car.");
  });
  it("counts matches in read-only files and skips files with syntax errors", () => {
    const ix = ws({ [A]: SRC, [B]: "package Q { part def Engine; part x : ; }" });
    ix.setDocument("sysml-library:///Lib.sysml", "package L { part def Engine; }");
    const r = previewFindReplace(ix, { find: "Engine", replace: "Motor", matchCase: true });
    if (!r.ok) throw new Error(r.reason);
    expect(r.items).toHaveLength(1);
    expect(r.skippedReadOnly).toBe(1);
    expect(r.items.every((i) => i.uri === A)).toBe(true);
  });
});

describe("planFindReplace names", () => {
  it("renames declarations and references in several files as one plan", () => {
    const ix = ws({ [A]: SRC, [B]: "package Q { part x : P::Engine; part y : P::Car; }" });
    const plan = planFindReplace(ix, { find: "Engine", replace: "Motor", matchCase: true });
    const t = texts(ix, plan);
    expect(t[A]).toContain("part def Motor;");
    expect(t[A]).toContain("part engine : Motor;");
    expect(t[A]).toContain("part e2 : P::Motor;");
    expect(t[A]).toContain("The Engine drives the car.");
    expect(t[B]).toContain("part x : P::Motor;");
    expect(defaultDocumentParser(A, t[A]!).errors).toEqual([]);
  });
  it("renames several elements at once, including a qualified reference through both", () => {
    const ix = ws({ [A]: "package P { package Old { part def Old1; } part x : Old::Old1; }" });
    const plan = planFindReplace(ix, { find: "Old", replace: "New" });
    expect(texts(ix, plan)[A]).toBe("package P { package New { part def New1; } part x : New::New1; }");
  });
  it("quotes names that need it", () => {
    const ix = ws({ [A]: "package P { part def Engine; part a : Engine; }" });
    expect(texts(ix, planFindReplace(ix, { find: "Engine", replace: "Big Motor" }))[A]).toBe("package P { part def 'Big Motor'; part a : 'Big Motor'; }");
  });
  it("applies only the checked items", () => {
    const ix = ws({ [A]: "package P { part def Engine; part def Engine2; part a : Engine2; }" });
    const plan = planFindReplace(ix, { find: "Engine", replace: "Motor", matchCase: true }, { only: new Set(["name:P::Engine2"]) });
    expect(texts(ix, plan)[A]).toBe("package P { part def Engine; part def Motor2; part a : Motor2; }");
  });
  it("refuses a clash with an existing sibling and lists it", () => {
    const ix = ws({ [A]: "package P { part def Engine; part def Motor; }" });
    const pre = previewFindReplace(ix, { find: "Engine", replace: "Motor", matchCase: true });
    expect(pre.ok).toBe(false);
    if (!pre.ok) expect(pre.clashes?.[0]).toMatch(/Motor/);
    const plan = planFindReplace(ix, { find: "Engine", replace: "Motor", matchCase: true });
    expect(plan.ok).toBe(false);
  });
  it("refuses two siblings that would get the same name", () => {
    const ix = ws({ [A]: "package P { part def AEngine; part def BEngine; }" });
    const r = previewFindReplace(ix, { find: "AEngine", replace: "Z" });
    expect(r.ok).toBe(true);
    const both = previewFindReplace(ix, { find: "Engine", replace: "" });
    expect(both.ok).toBe(true); // A and B stay distinct
    const same = ws({ [A]: "package P { part def Ax; part def Bx; }" });
    const c = previewFindReplace(same, { find: "x", replace: "" });
    expect(c.ok).toBe(true);
    const clash = ws({ [A]: "package P { part def Ab; part def AB; }" });
    const d = previewFindReplace(clash, { find: "b", replace: "" });
    expect(d.ok).toBe(false);
    if (!d.ok) expect(d.clashes?.[0]).toMatch(/both be named/);
  });
  it("refuses a rename that would capture another reference", () => {
    const ix = ws({ [A]: "package P { part def Motor; package Q { part def Engine; part a : Motor; } }" });
    expect(planFindReplace(ix, { find: "Engine", replace: "Motor", matchCase: true }).ok).toBe(false);
  });
  it("updates diagram files", () => {
    const ix = ws({ [A]: "package P { part def Engine; }" });
    const text = JSON.stringify({ version: 1, kind: "general", root: "P", sources: [], nodes: [{ id: "n1", ref: "P::Engine", x: 0, y: 0 }], edges: [] });
    const parsed = parseDiagram(text);
    if (!parsed.ok) throw new Error(parsed.problems[0]?.message);
    const plan = planFindReplace(ix, { find: "Engine", replace: "Motor", matchCase: true }, { diagrams: [{ uri: "file:///ws/d.sysmld", doc: parsed.doc, text }] });
    expect(plan.ok).toBe(true);
    if (plan.ok) expect(plan.diagramUpdates?.[0]?.text).toContain("P::Motor");
  });
});

describe("planFindReplace documentation", () => {
  it("changes only text inside doc comments", () => {
    const ix = ws({ [A]: SRC });
    const plan = planFindReplace(ix, { find: "Engine", replace: "Motor", scope: "documentation" });
    const t = texts(ix, plan)[A]!;
    expect(t).toContain("doc /* The Motor drives the car. */");
    expect(t).toContain("doc /* Car has an Motor */");
    expect(t).toContain("part def Engine;");
    expect(t).toContain("part engine : Engine;");
  });
  it("does not touch delimiters or margins", () => {
    const ix = ws({ [A]: "package P {\n  doc /*\n   * star * and doc\n   */\n  part a;\n}" });
    const plan = planFindReplace(ix, { find: "*", replace: "+", scope: "documentation" });
    expect(texts(ix, plan)[A]).toBe("package P {\n  doc /*\n   * star + and doc\n   */\n  part a;\n}");
  });
  it("escapes the comment terminator in the replacement", () => {
    const ix = ws({ [A]: "package P { doc /* use X here */ part a; }" });
    const plan = planFindReplace(ix, { find: "X", replace: "*/", scope: "documentation" });
    const t = texts(ix, plan)[A]!;
    expect(t).toBe("package P { doc /* use *\\/ here */ part a; }");
    expect(defaultDocumentParser(A, t).errors).toEqual([]);
  });
  it("does not form a comment terminator from a match next to * or /", () => {
    const ix = ws({ [A]: "package P { doc /* rate 2*x/y */ part a; }" });
    const plan = planFindReplace(ix, { find: "x", replace: "", scope: "documentation" });
    const t = texts(ix, plan)[A]!;
    expect(t).toBe("package P { doc /* rate 2*\\/y */ part a; }");
    expect(defaultDocumentParser(A, t).errors).toEqual([]);
  });
  it("matches and previews the displayed text, not the escaped one", () => {
    const ix = ws({ [A]: "package P { doc /* a *\\/ b */ part a; }" });
    const pre = previewFindReplace(ix, { find: "\\", replace: "", scope: "documentation" });
    expect(pre.ok && pre.items.length).toBe(0);
    const p2 = previewFindReplace(ix, { find: "b", replace: "c", scope: "documentation" });
    if (!p2.ok) throw new Error(p2.reason);
    expect(p2.items[0]!.oldText).toBe("a */ b");
    expect(p2.items[0]!.newText).toBe("a */ c");
    const t = texts(ix, planFindReplace(ix, { find: "b", replace: "c", scope: "documentation" }))[A]!;
    expect(t).toBe("package P { doc /* a *\\/ c */ part a; }");
  });
  it("both scopes change names and documentation in one plan", () => {
    const ix = ws({ [A]: SRC });
    const plan = planFindReplace(ix, { find: "Engine", replace: "Motor", scope: "both", matchCase: true });
    const t = texts(ix, plan)[A]!;
    expect(t).toContain("part def Motor;");
    expect(t).toContain("The Motor drives");
    if (plan.ok) expect(plan.description).toMatch(/name.*documentation/);
  });
});
