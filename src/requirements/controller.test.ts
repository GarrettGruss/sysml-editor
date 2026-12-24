import { describe, expect, test } from "vitest";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { RequirementsController, type RequirementsUi, type PickItem } from "./controller.js";
import { buildState } from "./view-model.js";

const URI = "file:///w/spec.sysml";
const MODEL = `package VehicleSpec {
    private import DocumentAnnotations::*;
    @DocumentRoot { title = "Vehicle SRS"; }
    package 'Performance Requirements' {
        doc /* Scope. */
        requirement <'R1'> massLimit {
            doc /* The mass shall be small. */
        }
        requirement <'R2'> chassisMass;
        part vehicle;
    }
    package Safety;
    package Glossary {
        @Appendix;
    }
}
`;

async function setup(script: Partial<{ confirm: boolean; one: string; many: string[]; verification: { existing: string } | { create: string }; name: string }> = {}, model = MODEL) {
  const host = new FakeHost();
  await host.addDocument(URI, model);
  const service = new ModelService(host);
  const reports: string[] = [];
  const nav: string[] = [];
  const ui: RequirementsUi = {
    confirm: async (m, d) => { reports.push(`confirm: ${m} | ${d}`); return script.confirm ?? true; },
    pickOne: async (items: PickItem[]) => script.one ?? items[0]?.id,
    pickMany: async () => script.many,
    pickVerification: async () => script.verification,
    inputName: async () => script.name,
    report: (r) => { if (!r.ok) reports.push(`refused: ${r.reason}`); },
  };
  const ctl = new RequirementsController(service, host.index, ui, { revealInTree: (e) => nav.push("tree " + e.qualifiedName), goToText: (e) => nav.push("text " + e.qualifiedName), showInDiagram: (e) => nav.push("diagram " + e.qualifiedName), openArtifact: async (a) => (nav.push("artifact " + a.path), a.path.startsWith("..") ? "refused" : undefined) }, () => "VehicleSpec::'Performance Requirements'");
  const state = () => buildState(host.index, { kind: "package", qualifiedName: "VehicleSpec" });
  return { host, ctl, reports, nav, state };
}
const PR = "VehicleSpec::'Performance Requirements'";

describe("requirements table", () => {
  test("lists requirements with counts of nested packages", async () => {
    const { state } = await setup();
    const rows = state().table.rows;
    expect(rows.map((r) => [r.id, r.name, r.text, r.satisfy, r.verify])).toEqual([["R1", "massLimit", "The mass shall be small.", 0, 0], ["R2", "chassisMass", "", 0, 0]]);
    expect(rows[0]!.owner).toBe(PR);
  });
  test("edit text, id and name; add and delete", async () => {
    const { host, ctl, state } = await setup();
    expect((await ctl.handle({ type: "setCell", qn: `${PR}::massLimit`, field: "text", value: "Vehicle mass shall not exceed 2000 kg", expected: "The mass shall be small." })).ok).toBe(true);
    expect(host.buffers.get(URI)).toContain("doc /* Vehicle mass shall not exceed 2000 kg */");
    expect((await ctl.handle({ type: "setCell", qn: `${PR}::massLimit`, field: "id", value: "R7", expected: "R1" })).ok).toBe(true);
    expect(host.buffers.get(URI)).toContain("requirement <'R7'> massLimit");
    expect((await ctl.handle({ type: "setCell", qn: `${PR}::massLimit`, field: "name", value: "massCap", expected: "massLimit" })).ok).toBe(true);
    expect(state().table.rows[0]!.name).toBe("massCap");
    expect((await ctl.handle({ type: "addRequirement", kind: "requirement", id: "R2x", name: "rangeReq" })).ok).toBe(true);
    expect(host.buffers.get(URI)).toContain("requirement <'R2x'> rangeReq;");
    expect((await ctl.handle({ type: "deleteRequirement", qn: `${PR}::rangeReq` })).ok).toBe(true);
    expect(host.buffers.get(URI)).not.toContain("rangeReq");
  });
  test("delete needs confirmation", async () => {
    const { host, ctl } = await setup({ confirm: false });
    const before = host.buffers.get(URI);
    expect((await ctl.handle({ type: "deleteRequirement", qn: `${PR}::massLimit` })).message).toBe("cancelled");
    expect(host.buffers.get(URI)).toBe(before);
  });
  test("satisfy, verify (new case), derivation, and removal; counts update", async () => {
    const { host, ctl, state } = await setup({ one: `${PR}::vehicle`, name: "weighVehicle" });
    await ctl.handle({ type: "addSatisfy", qn: `${PR}::massLimit` });
    expect(host.buffers.get(URI)).toContain("satisfy massLimit by vehicle;");
    expect(state().table.rows[0]!.satisfy).toBe(1);
    await ctl.handle({ type: "addVerify", qn: `${PR}::massLimit` }); // no case exists: asks for a name
    expect(host.buffers.get(URI)).toContain("verification weighVehicle {");
    expect(state().table.rows[0]!.verify).toBe(1);
    const c2 = await setup({ one: `${PR}::massLimit` });
    await c2.ctl.handle({ type: "addDerivedFrom", qn: `${PR}::chassisMass` });
    expect(c2.host.buffers.get(URI)).toMatch(/#derivation connection \{\n\s+end #original ::> massLimit;\n\s+end #derive ::> chassisMass;/);
    const rows = c2.state().table.rows;
    expect(rows[1]!.derivedFrom).toHaveLength(1);
    expect(rows[0]!.derives).toHaveLength(1);
    await c2.ctl.handle({ type: "removeDerivation", connectionKey: rows[1]!.derivedFrom[0]!.connectionKey!, derivedQn: `${PR}::chassisMass` });
    expect(c2.host.buffers.get(URI)).not.toContain("#derivation");
    const s = state().table.rows[0]!;
    await ctl.handle({ type: "removeSatisfy", key: s.satisfiedBy[0]!.key });
    await ctl.handle({ type: "removeVerify", key: state().table.rows[0]!.verifiedBy[0]!.key });
    expect(state().table.rows[0]).toMatchObject({ satisfy: 0, verify: 0 });
  });
  test("removing one derivation never takes the others of its connection with it (#982)", async () => {
    const { host, ctl, state } = await setup();
    await host.addDocument(URI, MODEL.replace("part vehicle;", "requirement third;\n        #derivation connection {\n            end #original ::> massLimit;\n            end #derive ::> chassisMass;\n            end #derive ::> third;\n            end #derive ::> missing;\n        }"));
    const derives = state().table.rows[0]!.derives;
    expect(derives.map((d) => [d.label, d.removeBlocked !== undefined])).toEqual([["R2 chassisMass", false], ["third", false], ["missing", true]]);
    const before = host.buffers.get(URI);
    const key = derives[0]!.connectionKey!;
    expect((await ctl.handle({ type: "removeDerivation", connectionKey: key, derivedQn: `${PR}::renamed` })).ok).toBe(false);
    expect(host.buffers.get(URI)).toBe(before);
    await ctl.handle({ type: "removeDerivation", connectionKey: key, derivedQn: `${PR}::chassisMass` });
    expect(host.buffers.get(URI)).not.toContain("::> chassisMass");
    expect(host.buffers.get(URI)).toContain("::> third");
  });
  test("verify into an existing case; navigation", async () => {
    const { host, ctl, nav } = await setup({ verification: { existing: `${PR}::weigh` } });
    await host.addDocument(URI, MODEL.replace("part vehicle;", "part vehicle;\n        verification def weigh;"));
    await ctl.handle({ type: "addVerify", qn: `${PR}::massLimit` });
    expect(host.buffers.get(URI)).toContain("verify massLimit;");
    await ctl.handle({ type: "navigate", qn: `${PR}::massLimit`, to: "tree" });
    await ctl.handle({ type: "navigate", qn: `${PR}::massLimit`, to: "text" });
    await ctl.handle({ type: "navigate", qn: `${PR}::massLimit`, to: "diagram" });
    expect(nav).toEqual([`tree ${PR}::massLimit`, `text ${PR}::massLimit`, `diagram ${PR}::massLimit`]);
  });
});

describe("document view operations", () => {
  test("document view state", async () => {
    const { state } = await setup();
    const d = state().document!;
    expect(d.title).toBe("Vehicle SRS");
    expect(d.sections.map((s) => `${s.number} ${s.heading}`)).toEqual(["1 Performance Requirements", "2 Safety"]);
    expect(d.appendices.map((s) => `${s.number} ${s.heading}`)).toEqual(["A Glossary"]);
    expect(d.sections[0]!.canMoveUp).toBe(false);
    expect(d.sections[0]!.canMoveDown).toBe(true);
  });
  test("add section after, rename with spaces, move, delete with the contents named", async () => {
    const { host, ctl, state, reports } = await setup();
    await ctl.handle({ type: "addSection", parentQn: "VehicleSpec", name: "Reliability", afterQn: PR });
    expect(host.buffers.get(URI)).toContain("package Reliability;");
    expect(state().document!.sections.map((s) => s.heading)).toEqual(["Performance Requirements", "Reliability", "Safety"]);
    await ctl.handle({ type: "setHeading", qn: "VehicleSpec::Reliability", value: "Functional Safety", expected: "Reliability" });
    expect(host.buffers.get(URI)).toContain("package 'Functional Safety';");
    await ctl.handle({ type: "moveSection", qn: "VehicleSpec::Safety", how: "up" });
    expect(state().document!.sections.map((s) => s.heading)).toEqual(["Performance Requirements", "Safety", "Functional Safety"]);
    expect(host.buffers.get(URI)).not.toMatch(/package '?[0-9]/);
    expect((await ctl.handle({ type: "moveSection", qn: "VehicleSpec::Glossary", how: "up" })).message).toContain("cannot move further");
    await ctl.handle({ type: "deleteSection", qn: PR });
    expect(reports.join("\n")).toContain("It contains 1 paragraph, 2 requirements, 1 other element, which are removed");
    expect(host.buffers.get(URI)).not.toContain("Performance Requirements");
    expect(state().document!.sections.map((s) => s.number)).toEqual(["1", "2"]);
  });
  test("appendix and paragraphs", async () => {
    const { host, ctl, state } = await setup();
    await ctl.handle({ type: "addSection", parentQn: "VehicleSpec", name: "Index", appendix: true });
    expect(state().document!.appendices.map((s) => `${s.number} ${s.heading}`)).toEqual(["A Glossary", "B Index"]);
    expect(host.buffers.get(URI)!.match(/DocumentAnnotations::\*/g)).toHaveLength(1);
    await ctl.handle({ type: "addParagraph", pkgQn: "VehicleSpec::Safety", text: "Safety matters.\n- one\n- two" });
    await ctl.handle({ type: "addParagraph", pkgQn: "VehicleSpec::Safety", text: "Contains */ here" });
    const sec = state().document!.sections[1]!;
    expect(sec.blocks.map((b) => (b.kind === "paragraph" ? `${b.source}:${b.text}` : b.kind))).toEqual(["paragraph:" + "Safety matters.\n- one\n- two", "paragraph:Contains */ here"].map((s, i) => (i === 0 ? "doc:" + s.slice(10) : "comment:" + s.slice(10))));
    const para = sec.blocks[1]! as { key: string };
    await ctl.handle({ type: "setParagraph", key: para.key, value: "Edited */ text", expected: "Contains */ here" });
    expect(host.buffers.get(URI)).toContain("Edited *\\/ text");
    expect(state().document!.sections[1]!.blocks[1]).toMatchObject({ text: "Edited */ text" });
  });
});

describe("conflicts and stable paragraph keys", () => {
  const SAFETY = "VehicleSpec::Safety";
  test("a stale expected text is a conflict and nothing is applied; overwrite with the new expected applies", async () => {
    const { host, ctl } = await setup();
    const before = host.buffers.get(URI);
    const r = await ctl.handle({ type: "setCell", qn: `${PR}::massLimit`, field: "text", value: "mine", expected: "something older" });
    expect(r).toMatchObject({ ok: false, conflict: { fieldKey: `${PR}::massLimit|text`, current: "The mass shall be small." } });
    expect(host.buffers.get(URI)).toBe(before);
    const h = await ctl.handle({ type: "setHeading", qn: SAFETY, value: "Safe", expected: "Old" });
    expect(h.conflict).toEqual({ fieldKey: `${SAFETY}|heading`, current: "Safety" });
    expect((await ctl.handle({ type: "setCell", qn: `${PR}::massLimit`, field: "text", value: "mine", expected: "The mass shall be small." })).ok).toBe(true);
    expect(host.buffers.get(URI)).toContain("doc /* mine */");
  });
  test("a paragraph key survives text inserted above, and a stale expected text is a conflict", async () => {
    const { host, ctl, state } = await setup();
    await ctl.handle({ type: "addParagraph", pkgQn: SAFETY, text: "First." });
    await ctl.handle({ type: "addParagraph", pkgQn: SAFETY, text: "Second." });
    const key = (state().document!.sections[1]!.blocks[1] as { key: string }).key;
    // Insert lines at the top of the file: every offset moves, the key does not.
    await host.addDocument(URI, "// header\n// header 2\n" + host.buffers.get(URI)!);
    const again = state().document!.sections[1]!.blocks[1] as { key: string; text: string };
    expect(again.key).toBe(key);
    expect(again.text).toBe("Second.");
    expect((await ctl.handle({ type: "setParagraph", key, value: "Changed.", expected: "Second." })).ok).toBe(true);
    expect(host.buffers.get(URI)).toContain("Changed.");
    expect(host.buffers.get(URI)).toContain("First.");
    const r = await ctl.handle({ type: "setParagraph", key, value: "Again.", expected: "Second." });
    expect(r.conflict).toMatchObject({ fieldKey: key, current: "Changed." });
    expect((await ctl.handle({ type: "setParagraph", key: key.replace(/\|1$/, "|7"), value: "x", expected: "" })).ok).toBe(false);
  });
});

describe("requirements authoring: add and move", () => {
  const MF = `package MF {
    requirement def Owner {
        requirement <'MFRQ01'> First {
            doc /* One. */
        }
        // about the second
        requirement <'MFRQ02'> Second {
            doc /* Two. */
        }
        requirement <'MFRQ03'> Third;
    }
}
`;
  async function mf() {
    const host = new FakeHost();
    await host.addDocument(URI, MF);
    const service = new ModelService(host);
    const ui: RequirementsUi = { confirm: async () => true, pickOne: async () => undefined, pickMany: async () => undefined, pickVerification: async () => undefined, inputName: async () => undefined, report: () => undefined };
    const ctl = new RequirementsController(service, host.index, ui, { revealInTree: () => undefined, goToText: () => undefined, showInDiagram: () => undefined, openArtifact: async () => undefined }, () => "MF::Owner");
    return { host, ctl, text: () => host.buffers.get(URI)!, order: () => [...host.buffers.get(URI)!.matchAll(/<'(MFRQ\d+)'>/g)].map((m) => m[1]) };
  }
  test("add above a requirement, at the end, and as a child inside a requirement body", async () => {
    const { ctl, text, order } = await mf();
    expect((await ctl.handle({ type: "addRequirement", kind: "requirement", id: "MFRQ00", name: "Zero", ownerQn: "MF::Owner", beforeQn: "MF::Owner::First" })).ok).toBe(true);
    expect(order()).toEqual(["MFRQ00", "MFRQ01", "MFRQ02", "MFRQ03"]);
    expect((await ctl.handle({ type: "addRequirement", kind: "requirement", id: "MFRQ04", name: "Fourth", ownerQn: "MF::Owner" })).ok).toBe(true);
    expect(order().at(-1)).toBe("MFRQ04");
    expect((await ctl.handle({ type: "addRequirement", kind: "requirement", id: "MFRQ01_1", name: "Child", ownerQn: "MF::Owner::First" })).ok).toBe(true);
    expect(text()).toMatch(/<'MFRQ01'> First \{[\s\S]*<'MFRQ01_1'> Child[\s\S]*\}\s*\/\/ about the second/);
    expect((await ctl.handle({ type: "addRequirement", kind: "requirement", id: "X", name: "Nope", ownerQn: "MF::Owner", beforeQn: "MF::Owner::Missing" })).ok).toBe(false);
  });
  test("a comment above the target stays attached: the new requirement goes above the comment", async () => {
    const { ctl, text } = await mf();
    await ctl.handle({ type: "addRequirement", kind: "requirement", id: "N", name: "New", ownerQn: "MF::Owner", beforeQn: "MF::Owner::Second" });
    expect(text()).toMatch(/<'N'> New;?[\s\S]*\/\/ about the second\s*\n\s*requirement <'MFRQ02'>/);
  });
  test("move up, down, to a gap; the leading comment travels with it", async () => {
    const { ctl, text, order } = await mf();
    expect((await ctl.handle({ type: "moveRequirement", qn: "MF::Owner::Second", how: "up" })).ok).toBe(true);
    expect(order()).toEqual(["MFRQ02", "MFRQ01", "MFRQ03"]);
    expect(text()).toMatch(/\/\/ about the second\s*\n\s*requirement <'MFRQ02'>/);
    expect((await ctl.handle({ type: "moveRequirement", qn: "MF::Owner::First", how: "down" })).ok).toBe(true);
    expect(order()).toEqual(["MFRQ02", "MFRQ03", "MFRQ01"]);
    expect((await ctl.handle({ type: "moveRequirement", qn: "MF::Owner::Third", how: { ownerQn: "MF::Owner", beforeQn: "MF::Owner::Second" } })).ok).toBe(true);
    expect(order()).toEqual(["MFRQ03", "MFRQ02", "MFRQ01"]);
    expect((await ctl.handle({ type: "moveRequirement", qn: "MF::Owner::Third", how: "up" })).ok).toBe(false);
  });
  test("dropping onto a requirement nests it, creating { } when it has none; dragging out un-nests", async () => {
    const { ctl, text, order } = await mf();
    const r = await ctl.handle({ type: "moveRequirement", qn: "MF::Owner::Second", how: { ownerQn: "MF::Owner::Third" } });
    expect(r.ok).toBe(true);
    expect(text()).toMatch(/<'MFRQ03'> Third \{[\s\S]*<'MFRQ02'> Second[\s\S]*\}/);
    expect(order()).toEqual(["MFRQ01", "MFRQ03", "MFRQ02"]);
    expect((await ctl.handle({ type: "moveRequirement", qn: "MF::Owner::Third::Second", how: { ownerQn: "MF::Owner", beforeQn: "MF::Owner::First" } })).ok).toBe(true);
    expect(order()).toEqual(["MFRQ02", "MFRQ01", "MFRQ03"]);
    expect((await ctl.handle({ type: "moveRequirement", qn: "MF::Owner::First", how: { ownerQn: "MF::Owner::First" } })).ok).toBe(false);
  });
  test("a move that would change what a name resolves to is refused with a reason, and nothing changes", async () => {
    const host = new FakeHost();
    const text = "package D {\n    package A {\n        requirement <'RA'> X;\n    }\n    package B {\n        requirement <'RB'> X;\n    }\n    package C {\n        private import A::*;\n        part y : X;\n    }\n}\n";
    await host.addDocument(URI, text);
    const service = new ModelService(host);
    const ui: RequirementsUi = { confirm: async () => true, pickOne: async () => undefined, pickMany: async () => undefined, pickVerification: async () => undefined, inputName: async () => undefined, report: () => undefined };
    const ctl = new RequirementsController(service, host.index, ui, { revealInTree: () => undefined, goToText: () => undefined, showInDiagram: () => undefined, openArtifact: async () => undefined }, () => "D");
    const r = await ctl.handle({ type: "moveRequirement", qn: "D::B::X", how: { ownerQn: "D::C" } });
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/refer to|resolve/i);
    expect(host.buffers.get(URI)).toBe(text);
  });
  test("a gap anchor that is not in the target owner is refused, here and in the plan", async () => {
    const { ctl, text } = await mf();
    const t0 = text();
    const r = await ctl.handle({ type: "moveRequirement", qn: "MF::Owner::Third", how: { ownerQn: "MF::Owner::First", beforeQn: "MF::Owner::Second" } });
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/not in that owner/);
    expect(text()).toBe(t0);
    const a = await ctl.handle({ type: "addRequirement", kind: "requirement", id: "Z", name: "Zed", ownerQn: "MF::Owner::First", beforeQn: "MF::Owner::Second" });
    expect(a.ok).toBe(false);
    expect(text()).toBe(t0);
  });
  test("a move is refused when the owner cannot hold the kind, or lies outside the open document", async () => {
    const host = new FakeHost();
    await host.addDocument(URI, "package MF {\n    requirement def D1 {\n        requirement <'A'> a;\n    }\n    requirement def D2 {\n        requirement <'B'> b;\n    }\n}\n");
    const service = new ModelService(host);
    const ui: RequirementsUi = { confirm: async () => true, pickOne: async () => undefined, pickMany: async () => undefined, pickVerification: async () => undefined, inputName: async () => undefined, report: () => undefined };
    const ctl = new RequirementsController(service, host.index, ui, { revealInTree: () => undefined, goToText: () => undefined, showInDiagram: () => undefined, openArtifact: async () => undefined }, () => "MF::D1");
    const t0 = host.buffers.get(URI)!;
    const out = await ctl.handle({ type: "moveRequirement", qn: "MF::D1::a", how: { ownerQn: "MF::D2" } });
    expect(out.ok).toBe(false);
    expect(out.message).toMatch(/only be moved within the document/);
    const add = await ctl.handle({ type: "addRequirement", kind: "requirement", id: "C", name: "c", ownerQn: "MF::D2" });
    expect(add.ok).toBe(false);
    expect(host.buffers.get(URI)).toBe(t0);
  });
  test("a requirement definition cannot be moved into a requirement", async () => {
    const host = new FakeHost();
    await host.addDocument(URI, "package MF {\n    requirement def D1;\n    requirement def D2;\n    requirement r;\n}\n");
    const service = new ModelService(host);
    const ui: RequirementsUi = { confirm: async () => true, pickOne: async () => undefined, pickMany: async () => undefined, pickVerification: async () => undefined, inputName: async () => undefined, report: () => undefined };
    const ctl = new RequirementsController(service, host.index, ui, { revealInTree: () => undefined, goToText: () => undefined, showInDiagram: () => undefined, openArtifact: async () => undefined }, () => "MF");
    const r = await ctl.handle({ type: "moveRequirement", qn: "MF::D1", how: { ownerQn: "MF::r" } });
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/cannot be moved into/);
  });
  test("renaming the heading of a requirement-rooted document renames with references, and a stale heading is a conflict", async () => {
    const host = new FakeHost();
    await host.addDocument(URI, "package MF {\n    requirement def Owner {\n        requirement <'A'> a;\n    }\n    part def H {\n        ref requirement x : Owner;\n    }\n}\n");
    const service = new ModelService(host);
    const ui: RequirementsUi = { confirm: async () => true, pickOne: async () => undefined, pickMany: async () => undefined, pickVerification: async () => undefined, inputName: async () => undefined, report: () => undefined };
    const ctl = new RequirementsController(service, host.index, ui, { revealInTree: () => undefined, goToText: () => undefined, showInDiagram: () => undefined, openArtifact: async () => undefined }, () => "MF::Owner");
    const stale = await ctl.handle({ type: "setHeading", qn: "MF::Owner", value: "Boss", expected: "Old" });
    expect(stale.conflict).toEqual({ fieldKey: "MF::Owner|heading", current: "Owner" });
    expect((await ctl.handle({ type: "setHeading", qn: "MF::Owner", value: "Boss", expected: "Owner" })).ok).toBe(true);
    const t = host.buffers.get(URI)!;
    expect(t).toContain("requirement def Boss");
    expect(t).toContain("x : Boss");
  });
});

describe("scenarios", () => {
  const SC = `package VehicleSpec { requirement <'R1'> r { doc /* Shall. */ verification <'R1.1'> v { doc /* WHEN a THEN b */ objective { verify r; } } } }`;
  test("the text of a scenario is edited as documentation; its name is not", async () => {
    const { host, ctl, state } = await setup({}, SC);
    const item = () => (state().document!.blocks[0] as { scenarios: { text: string; qn: string }[] });
    expect(item().scenarios.map((x) => [x.qn, x.text])).toEqual([["VehicleSpec::r::v", "WHEN a THEN b"]]);
    expect((await ctl.handle({ type: "setCell", qn: "VehicleSpec::r::v", field: "text", value: "WHEN a THEN c", expected: "WHEN a THEN b" })).ok).toBe(true);
    expect(host.buffers.get(URI)).toContain("doc /* WHEN a THEN c */");
    expect((await ctl.handle({ type: "setCell", qn: "VehicleSpec::r::v", field: "name", value: "w", expected: "v" })).ok).toBe(false);
  });
  test("quotes, a comment end, several lines and an empty text are kept as typed", async () => {
    const { host, ctl, state } = await setup({}, SC);
    const text = () => (state().document!.blocks[0] as { scenarios: { text: string }[] }).scenarios[0]!.text;
    let before = "WHEN a THEN b";
    for (const value of [`WHEN "a" is 'b' THEN \\ stays`, "WHEN a */ b THEN c", "WHEN a\nAND b\nTHEN c", "", "WHEN again THEN there"]) {
      expect((await ctl.handle({ type: "setCell", qn: "VehicleSpec::r::v", field: "text", value, expected: before })).ok, value).toBe(true);
      expect(text(), host.buffers.get(URI)).toBe(value);
      expect(host.buffers.get(URI)).toContain("objective { verify r; }");
      before = value;
    }
  });
  test("nothing is written into a file with a syntax error", async () => {
    const { host, ctl } = await setup({}, SC + "\npackage Broken { part def ; ;; }}");
    const was = host.buffers.get(URI);
    expect((await ctl.handle({ type: "setCell", qn: "VehicleSpec::r::v", field: "text", value: "x", expected: "WHEN a THEN b" })).ok).toBe(false);
    expect(host.buffers.get(URI)).toBe(was);
  });
  test("a definition shows its scenarios; its usages do not repeat them", async () => {
    const { state } = await setup({}, `package VehicleSpec { requirement def D { doc /* Shall. */ verification v { doc /* WHEN a THEN b */ objective { verify D; } } } requirement a : D; requirement b : D; }`);
    expect(state().document!.blocks.map((x) => [(x as { name: string }).name, (x as { scenarios?: unknown[] }).scenarios?.length ?? 0])).toEqual([["D", 1], ["a", 0], ["b", 0]]);
  });
});
