import { describe, expect, it } from "vitest";
import { ModelIndex } from "../model/index.js";
import { LIBRARY_URI_SCHEME } from "../shared/model/library-uri.js";
import { applyEdits, groupByUri } from "./text.js";
import { planExportPackage, planImportPackage } from "./export-package.js";
import { parseDiagram } from "../shared/diagram-format.js";
import type { PlanOk } from "./types.js";

const A = "file:///w/a.sysml";
const B = "file:///w/b.sysml";
const NEW = "file:///w/sub.sysml";

function setup(a: string, b = "package Other { part def X; }") {
  const ix = new ModelIndex();
  ix.setDocument(A, a);
  ix.setDocument(B, b);
  return ix;
}
function apply(ix: ModelIndex, plan: PlanOk): ModelIndex {
  const texts = new Map<string, string>();
  for (const [u, es] of groupByUri(plan.edits)) texts.set(u, applyEdits(ix.getDocument(u)!.text, es));
  for (const f of plan.newFiles ?? []) texts.set(f.uri, f.text);
  return ix.withTexts(texts);
}
const get = (ix: ModelIndex, qn: string) => ix.findByQualifiedName(qn)[0];

describe("planExportPackage", () => {
  it("moves a top-level package to a new file; references still resolve", () => {
    const ix = setup("package P { part def Engine; }\npackage Q { part e : P::Engine; }\n", "package R { private import P::*; part f : Engine; }");
    const plan = planExportPackage(ix, get(ix, "P")!, { targetUri: NEW });
    expect(plan.ok ? "" : plan.reason).toBe("");
    if (!plan.ok) return;
    expect(plan.newFiles![0]!.text).toContain("package P { part def Engine; }");
    const after = apply(ix, plan);
    expect(after.getDocument(A)!.text).not.toContain("package P");
    expect(get(after, "P::Engine")!.uri).toBe(NEW);
    expect(after.getDocument(B)!.errors).toHaveLength(0);
  });

  it("moves a nested package to the top level and rewrites qualified references", () => {
    const ix = setup("package Top {\n  package Sub { part def Engine; part def Car { part e : Engine; } }\n  part c : Sub::Car;\n}\n", "package R { private import Top::Sub::*; part d : Top::Sub::Car; }");
    const plan = planExportPackage(ix, get(ix, "Top::Sub")!, { targetUri: NEW });
    expect(plan.ok ? "" : plan.reason).toBe("");
    if (!plan.ok) return;
    const after = apply(ix, plan);
    expect(get(after, "Sub::Car")).toBeDefined();
    expect(after.getDocument(B)!.text).toContain("part d : Sub::Car;");
    expect(get(after, "Top::c")!.types).toEqual(["Sub::Car"]);
  });

  it("adds an import when the package uses names of its old owner", () => {
    const ix = setup("package Top {\n  part def Base;\n  package Sub { part def Car :> Base; }\n}\n");
    const plan = planExportPackage(ix, get(ix, "Top::Sub")!, { targetUri: NEW });
    expect(plan.ok ? "" : plan.reason).toBe("");
    if (!plan.ok) return;
    expect(plan.newFiles![0]!.text).toContain("private import Top::*;");
  });

  it("copies a nested package and leaves the original", () => {
    const ix = setup("package Top {\n  package Sub { part def Car; }\n}\n");
    const plan = planExportPackage(ix, get(ix, "Top::Sub")!, { targetUri: NEW, mode: "copy" });
    expect(plan.ok ? "" : plan.reason).toBe("");
    if (!plan.ok) return;
    expect(plan.edits).toHaveLength(0);
    const after = apply(ix, plan);
    expect(get(after, "Top::Sub::Car")).toBeDefined();
    expect(get(after, "Sub::Car")).toBeDefined();
  });

  it("refuses non-packages, existing targets, wrong extensions, top-level copies and name clashes", () => {
    const ix = setup("package Top { part def E; package Sub { } }\npackage Sub { }\n");
    const r = (qn: string, o: Parameters<typeof planExportPackage>[2]) => planExportPackage(ix, get(ix, qn)!, o);
    expect(r("Top::E", { targetUri: NEW }).ok).toBe(false);
    expect(r("Top", { targetUri: B }).ok).toBe(false);
    expect(r("Top", { targetUri: "file:///w/x.txt" }).ok).toBe(false);
    expect(r("Top", { targetUri: NEW, mode: "copy" })).toMatchObject({ ok: false, reason: expect.stringContaining("twice") });
    expect(r("Top", { targetUri: "sysml-library:///Lib.sysml" }).ok).toBe(false);
    expect(r("Top::Sub", { targetUri: NEW })).toMatchObject({ ok: false, reason: expect.stringContaining("clash") });
  });
});

describe("planImportPackage", () => {
  it("adds an import so names of another file's package resolve, and refuses a repeat", () => {
    const ix = setup("package P { part x : Engine; }", "package Lib { part def Engine; }");
    const plan = planImportPackage(ix, get(ix, "P")!, get(ix, "Lib")!);
    expect(plan.ok ? "" : plan.reason).toBe("");
    if (!plan.ok) return;
    const after = apply(ix, plan);
    expect(after.getDocument(A)!.text).toContain("private import Lib::*;");
    expect(get(after, "P::x")!.types).toEqual(["Engine"]);
    const again = planImportPackage(after, get(after, "P")!, get(after, "Lib")!);
    expect(again).toMatchObject({ ok: false, reason: expect.stringContaining("already imports") });
    expect(planImportPackage(ix, get(ix, "P")!, get(ix, "P")!).ok).toBe(false);
  });

  it("updates a diagram that shows the moved nested package's elements, as a rename does (#450)", () => {
    const ix = setup("package Top {\n  package Sub { part def Car; }\n}\n");
    const doc = { version: 1, kind: "general", root: "Top::Sub", sources: ["a.sysml"], nodes: [{ id: "n1", ref: "Top::Sub::Car" }], edges: [] };
    const text = JSON.stringify(doc);
    const parsed = parseDiagram(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const plan = planExportPackage(ix, get(ix, "Top::Sub")!, { targetUri: NEW, diagrams: [{ uri: "file:///w/d.sysmld", doc: parsed.doc, text }] });
    expect(plan.ok ? "" : plan.reason).toBe("");
    if (!plan.ok) return;
    expect(plan.diagramUpdates).toHaveLength(1);
    const out = plan.diagramUpdates![0]!.text;
    expect(out).toContain('"Sub::Car"');
    expect(out).not.toContain("Top::Sub");
  });

  it("refuses a name that clashes with a standard library package and says so (#450)", () => {
    const ix = setup("package Top {\n  package UseCases { part def Car; }\n}\n");
    ix.setDocument(`${LIBRARY_URI_SCHEME}:///UC.sysml`, "standard library package UseCases { part def Lib; }");
    const plan = planExportPackage(ix, get(ix, "Top::UseCases")!, { targetUri: NEW });
    expect(plan.ok).toBe(false);
    if (!plan.ok) expect(plan.reason).toMatch(/in the standard library/);
  });
});
