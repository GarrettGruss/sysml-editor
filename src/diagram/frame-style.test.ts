import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import type { ServerIndex } from "../client/server-index.js";
import { parseDiagram, serializeDiagram, type DiagramDocument } from "../shared/diagram-format.js";
import { resolveDiagram } from "./resolve.js";
import { styleCommand, type StyleHost } from "./style-commands.js";
import { applyBanner, applyFrame, applyNodeStyle, isColor, nodeStyleOf } from "./style.js";
import { buildViewModel } from "./view-model.js";

const doc: DiagramDocument = {
  version: 1, kind: "general", root: "M", sources: [],
  nodes: [{ id: "n1", ref: "M::A", x: 0, y: 0 }, { id: "n2", ref: "M::B" }],
  edges: [],
};

describe("colours", () => {
  it("accepts hex and names and nothing that could carry markup", () => {
    for (const c of ["#fff", "#ffaa00", "#ffaa00cc", "red", "lightgray"]) expect(isColor(c), c).toBe(true);
    for (const c of ["", "#ff", "#12345", "red;fill:url(x)", "<x>", "rgb(1,2,3)", 5, undefined]) expect(isColor(c), String(c)).toBe(false);
  });
});

describe("node style", () => {
  it("sets fill, line, font colour and bold on the nodes asked and clears them", () => {
    const d = applyNodeStyle(doc, ["n1"], { fill: "#abcdef", line: "red", fontColor: "blue", bold: true })!;
    expect(d.nodes[0]!.style).toEqual({ fill: "#abcdef", line: "red", font: { color: "blue", bold: true } });
    expect(d.nodes[1]!.style).toBeUndefined();
    expect(nodeStyleOf(d.nodes[0]!)).toEqual({ fill: "#abcdef", line: "red", fontColor: "blue", bold: true });
    expect(applyNodeStyle(d, ["n1"], { fill: "#abcdef" })).toBeUndefined();
    const cleared = applyNodeStyle(d, ["n1"], { fill: null, line: null, fontColor: null, bold: null })!;
    expect("style" in cleared.nodes[0]!).toBe(false);
  });
  it("keeps other style keys and refuses an invalid colour", () => {
    const d = applyNodeStyle({ ...doc, nodes: [{ ...doc.nodes[0]!, style: { hiddenCompartments: ["doc"] } }, doc.nodes[1]!] }, ["n1"], { fill: "green" })!;
    expect(d.nodes[0]!.style).toEqual({ hiddenCompartments: ["doc"], fill: "green" });
    expect(applyNodeStyle(doc, ["n1"], { fill: "x;y" })).toBeUndefined();
  });
  it("ignores an invalid stored colour when reading", () => {
    expect(nodeStyleOf({ style: { fill: '"><script>', line: "red" } })).toEqual({ line: "red" });
  });
});

describe("frame and banner", () => {
  it("are set, trimmed and removed", () => {
    const f = applyFrame(doc, { title: " Overview ", kind: "ibd" })!;
    expect(f.frame).toEqual({ title: "Overview", kind: "ibd" });
    expect(applyFrame(f, { title: "Overview", kind: "ibd" })).toBeUndefined();
    expect("frame" in applyFrame(f, null)!).toBe(false);
    const b = applyBanner(f, "SECRET")!;
    expect(b.banner).toBe("SECRET");
    expect("banner" in applyBanner(b, "  ")!).toBe(false);
    expect(applyBanner(doc, null)).toBeUndefined();
  });
  it("round trip through the file and reach the view model", async () => {
    let d = applyFrame(doc, { title: "T", kind: "bdd" })!;
    d = applyBanner(d, "UNCLASSIFIED")!;
    d = applyNodeStyle(d, ["n1"], { fill: "#102030" })!;
    const back = parseDiagram(serializeDiagram(d));
    expect(back.ok).toBe(true);
    if (!back.ok) return;
    expect(back.doc.frame).toEqual({ title: "T", kind: "bdd" });
    expect(back.doc.banner).toBe("UNCLASSIFIED");
    const ix = await modelOf({ ["file:///w/m.sysml"]: "package M { part def A; part def B; }" });
    const vm = buildViewModel(back.doc, resolveDiagram(back.doc, ix), ix);
    expect(vm.frame).toEqual({ title: "T", kind: "bdd" });
    expect(vm.banner).toBe("UNCLASSIFIED");
    expect(vm.nodes[0]!.style).toEqual({ fill: "#102030" });
    expect(vm.nodes[1]!.style).toBeUndefined();
  });
  it("a bad frame or banner is a problem", () => {
    const r = parseDiagram(JSON.stringify({ version: 1, kind: "general", root: "M", sources: [], nodes: [], edges: [], frame: { title: 3 }, banner: 4 }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.problems.map((p) => p.path)).toEqual(["$.frame.title", "$.banner"]);
  });
});

describe("legend command", () => {
  const host = (answer: string | undefined, d: DiagramDocument) => {
    const edits: { doc: DiagramDocument; label: string }[] = [];
    const h: StyleHost = { ui: { notify() {}, pick: async () => undefined, input: async () => answer }, doc: d, selected: [], now: () => d, edit: (doc, label) => { edits.push({ doc, label }); } };
    return { h, edits };
  };
  it("sets, clears and ignores Escape", async () => {
    const framed = applyFrame(doc, { title: "T", kind: "bdd" })!;
    const set = host("Key", framed); await styleCommand(set.h, "legend");
    expect(set.edits[0]!.doc.frame).toEqual({ title: "T", kind: "bdd", legend: "Key" });
    const withLegend = set.edits[0]!.doc;
    const clear = host("", withLegend); await styleCommand(clear.h, "legend");
    expect(clear.edits[0]!.doc.frame).toEqual({ title: "T", kind: "bdd" });
    expect(clear.edits[0]!.label).toBe("Remove Legend");
    const esc = host(undefined, withLegend); await styleCommand(esc.h, "legend");
    expect(esc.edits).toEqual([]);
  });
  it("Set Frame keeps an existing legend and asks two questions", async () => {
    const d = applyFrame(doc, { title: "T", legend: "Key" })!;
    const answers = ["T2", "ibd"]; let asked = 0;
    const h: StyleHost = { ui: { notify() {}, pick: async () => undefined, input: async () => { asked++; return answers.shift(); } }, doc: d, selected: [], now: () => d, edit: (x) => { d.frame = x.frame; } };
    await styleCommand(h, "frame");
    expect(asked).toBe(2);
    expect(d.frame).toEqual({ title: "T2", kind: "ibd", legend: "Key" });
  });
});
