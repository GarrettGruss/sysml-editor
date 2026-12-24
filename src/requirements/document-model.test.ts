import { describe, expect, test } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { buildDocumentModel, sectionLabel } from "./document-model.js";
import { listRequirements } from "./queries.js";
import { parseMarkdown, inlineText } from "./markdown.js";
import { documentToMarkdown } from "./document-markdown.js";

const URI = "file:///w/spec.sysml";
async function model(text: string, root: string) {
  const ix = await modelOf({ [URI]: text });
  expect(ix.getDocument(URI)!.errors).toEqual([]);
  return { ix, doc: buildDocumentModel(ix, ix.findByQualifiedName(root)[0]!) };
}

const ANNOTATED = `package VehicleSpec {
  private import DocumentAnnotations::*;
  @DocumentRoot { title = "Vehicle SRS"; version = "1.2"; }
  package 'Performance Requirements' {
    doc /* Scope of performance. */
    comment /* Second paragraph. */
    requirement <'R3'> accel { doc /* Acceleration. */ }
    part def TestRig;
    package Sub { requirement <'R4'> top; }
  }
  package Glossary { @Appendix; doc /* Terms. */ }
  package Safety;
  package Index { @Appendix; }
}`;

describe("DocumentModel", () => {
  test("annotated source renders as a document", async () => {
    const { doc } = await model(ANNOTATED, "VehicleSpec");
    expect(doc.title).toBe("Vehicle SRS");
    expect(doc.version).toBe("1.2");
    expect(doc.annotated).toBe(true);
    expect(doc.sections.map((s) => sectionLabel(s))).toEqual(["1 Performance Requirements", "2 Safety"]);
    expect(doc.appendices.map((s) => sectionLabel(s))).toEqual(["Appendix A Glossary", "Appendix B Index"]);
    expect(doc.toc.filter((t) => t.kind === "section").map((t) => `${t.number} ${t.heading}`)).toEqual(["1 Performance Requirements", "1.2 Sub", "2 Safety", "A Glossary", "B Index"]);
  });
  test("section content: paragraphs in order, requirement items, model elements", async () => {
    const { doc } = await model(ANNOTATED, "VehicleSpec");
    const s = doc.sections[0]!;
    expect(s.blocks.map((b) => b.kind)).toEqual(["paragraph", "paragraph", "item", "elements"]);
    const [p1, p2, item, els] = s.blocks as [any, any, any, any];
    expect(p1.text).toBe("Scope of performance.");
    expect(p2.source).toBe("comment");
    expect(item.info.shortName).toBe("R3");
    expect(item.info.name).toBe("accel");
    expect(item.info.text).toBe("Acceleration.");
    expect(els.items.map((i: any) => i.name)).toEqual(["TestRig"]);
    expect(s.children[0]!.level).toBe(2);
  });
  test("unannotated package: title is the package name, nested packages are sections, no appendices", async () => {
    const { doc } = await model("package Plain { package A; package B { package C; } }", "Plain");
    expect(doc.title).toBe("Plain");
    expect(doc.annotated).toBe(false);
    expect(doc.sections.map((s) => s.number)).toEqual(["1", "2"]);
    expect(doc.sections[1]!.children[0]!.number).toBe("2.1");
    expect(doc.appendices).toEqual([]);
  });
  test("reordering renumbers and the text has no numbers", async () => {
    const a = (await model("package D { package One; package Two; package Three; }", "D")).doc;
    const b = (await model("package D { package One; package Three; package Two; }", "D")).doc;
    expect(a.toc.map((t) => `${t.number}${t.heading}`)).toEqual(["1One", "2Two", "3Three"]);
    expect(b.toc.map((t) => `${t.number}${t.heading}`)).toEqual(["1One", "2Three", "3Two"]);
  });
  test("the comment terminator convention is shown as the terminator", async () => {
    const { doc } = await model("package D { package S { doc /* use *\\/ here */ } }", "D");
    expect((doc.sections[0]!.blocks[0] as any).text).toBe("use */ here");
  });
  test("relationship summaries on items and requirement listing", async () => {
    const text = `package D { private import RequirementDerivation::*;
      requirement a; requirement b; part v;
      satisfy a by v;
      verification def t { objective { verify a; } }
      #derivation connection { end #original ::> a; end #derive ::> b; }
    }`;
    const { ix, doc } = await model(text, "D");
    const items = doc.blocks.filter((b) => b.kind === "item") as any[];
    expect(items[0].summary).toEqual({ satisfiedBy: ["v"], verifiedBy: ["t"], derivedFrom: [], derives: ["b"] });
    expect(items[1].summary.derivedFrom).toEqual(["a"]);
    const rows = listRequirements(ix, ix.findByQualifiedName("D")[0]!);
    expect(rows.map((r) => [r.name, r.satisfiedBy.length, r.verifiedBy.length])).toEqual([["a", 1, 1], ["b", 0, 0]]);
    // the derivation connection and the statements are not model elements
    expect(doc.blocks.find((b) => b.kind === "elements")?.kind).toBe("elements");
    expect((doc.blocks.find((b) => b.kind === "elements") as any).items.map((i: any) => i.name)).toEqual(["v", "t"]);
  });
});

describe("Markdown subset", () => {
  test("the comment terminator convention stays text", async () => {
    const [p] = parseMarkdown("Comments end with */ and start with /*.");
    expect(inlineText((p as any).c)).toBe("Comments end with */ and start with /*.");
    expect((p as any).c.every((n: any) => n.t === "text")).toBe(true);
    expect(inlineText((parseMarkdown("a * b * c")[0] as any).c)).toBe("a * b * c");
    expect((parseMarkdown("*em* and **strong** and _u_")[0] as any).c.map((n: any) => n.t)).toEqual(["em", "text", "strong", "text", "em"]);
  });
  test("a bulleted list", async () => {
    const b = parseMarkdown("Intro\n\n- one\n- two *em*\n\n1. first\n2. second");
    expect(b.map((x) => x.t)).toEqual(["p", "ul", "ol"]);
    expect((b[1] as any).items.map((i: any) => inlineText(i))).toEqual(["one", "two em"]);
  });
  test("emphasis, strong, code and safe links only", async () => {
    const [p] = parseMarkdown("**b** *i* `c` [ok](https://example.com/a) [bad](javascript:alert(1)) <script>x</script>");
    const kinds = (p as any).c.map((n: any) => n.t);
    expect(kinds).toContain("strong");
    expect(kinds).toContain("em");
    expect(kinds).toContain("code");
    expect((p as any).c.filter((n: any) => n.t === "link")).toHaveLength(1);
    expect(inlineText((p as any).c)).toContain("<script>x</script>"); // text, never markup
    expect(JSON.stringify(p)).not.toContain("javascript:");
  });
});

const MINING = `package MiningFrigate {
  requirement def MiningFrigateRequirementsDef {
    doc /* The owner. */
    requirement <'MFRQ01'> OreExtractionEfficiencyRequirement {
      doc /* The Mining Frigate shall extract ore at 85 percent. */
      requirement <'MFRQ01_1'> Yield { doc /* Yield. */ }
      requirement <'MFRQ01_2'> Wear { doc /* Wear. */ requirement <'W1'> Deep; }
    }
    requirement <'MFRQ02'> Cargo { doc /* Cargo. */ }
  }
  package Section { requirement <'S1'> One; package Sub { requirement <'S2'> Two; } }
}`;

describe("requirement hierarchy and numbering", () => {
  test("a plain requirement definition is the document: owner heading, requirements as items with computed numbers", async () => {
    const { doc } = await model(MINING, "MiningFrigate::MiningFrigateRequirementsDef");
    expect(doc.title).toBe("MiningFrigateRequirementsDef");
    expect(doc.annotated).toBe(false);
    const items = doc.blocks.filter((b) => b.kind === "item") as any[];
    expect(items.map((i) => [i.number, i.info.shortName, i.info.name])).toEqual([["1", "MFRQ01", "OreExtractionEfficiencyRequirement"], ["2", "MFRQ02", "Cargo"]]);
    expect(items[0].info.text).toContain("85 percent");
    expect(items[0].children.map((c: any) => c.number)).toEqual(["1.1", "1.2"]);
    expect(items[0].children[1].children.map((c: any) => c.number)).toEqual(["1.2.1"]);
    // the owner's own doc is a paragraph of the document, not a requirement
    expect(doc.blocks.filter((b) => b.kind === "paragraph")).toHaveLength(1);
  });
  test("numbers are never part of the text", async () => {
    const { doc } = await model(MINING, "MiningFrigate::MiningFrigateRequirementsDef");
    expect(JSON.stringify(doc.blocks.filter((b) => b.kind === "item").map((b: any) => b.info.text))).not.toMatch(/1\.1/);
  });
  test("the table of contents has the requirement headings, nested, in document order", async () => {
    const { doc } = await model(MINING, "MiningFrigate::MiningFrigateRequirementsDef");
    expect(doc.toc.map((t) => `${t.kind}:${t.number} ${t.heading}:${t.level}`)).toEqual([
      "requirement:1 MFRQ01 : OreExtractionEfficiencyRequirement:1",
      "requirement:1.1 MFRQ01_1 : Yield:2",
      "requirement:1.2 MFRQ01_2 : Wear:2",
      "requirement:1.2.1 W1 : Deep:3",
      "requirement:2 MFRQ02 : Cargo:1",
    ]);
  });
  test("one counter in source order shared by sections and requirements", async () => {
    const { doc } = await model(MINING, "MiningFrigate");
    // the requirement definition is member 1 of the package, the section member 2
    expect(doc.blocks.filter((b) => b.kind === "item").map((b: any) => b.number)).toEqual(["1"]);
    expect(doc.sections.map((s) => s.number)).toEqual(["2"]);
    const s = doc.sections[0]!;
    expect((s.blocks.find((b) => b.kind === "item") as any).number).toBe("2.1");
    expect(s.children[0]!.number).toBe("2.2");
  });
  test("adding a member shifts only the numbers after it", async () => {
    const text = "package P {\n  requirement <'A'> a;\n  package S { requirement <'B'> b; }\n  requirement <'C'> c;\n}";
    const before = (await model(text, "P")).doc.toc.map((t) => `${t.number} ${t.heading}`);
    const after = (await model(text.replace("  package S", "  requirement <'N'> n;\n  package S"), "P")).doc.toc.map((t) => `${t.number} ${t.heading}`);
    expect(before).toEqual(expect.arrayContaining(["1 A : a", "2 S", "2.1 B : b", "3 C : c"]));
    expect(after).toEqual(expect.arrayContaining(["1 A : a", "2 N : n", "3 S", "3.1 B : b", "4 C : c"]));
  });
});

const SCENARIOS = `package Cli {
  part def Impl;
  part impl : Impl;
  requirement <'CLI-04'> ExitCodes {
    doc /* The exit code SHALL tell a script what went wrong. */
    verification <'CLI-04.1'> UnknownOption {
        doc /* WHEN an unknown option is given THEN the exit code is 2 */
        @VerificationMethod { kind = VerificationMethodKind::test; }
        @CodeRef { path = "crates/sysml-cli/tests/exit.rs"; symbol = "unknown_option_exits_2"; 'language' = "rust"; }
        objective { verify ExitCodes; }
    }
  }
  requirement <'CLI-05'> Quiet {
    doc /* Quiet SHALL print nothing. */
    verification <'CLI-05.1'> NoMethod {
      doc /* WHEN quiet is given THEN nothing is printed */
      objective { verify Quiet; }
    }
  }
  verification <'V1'> Elsewhere { objective { verify ExitCodes; } }
  satisfy ExitCodes by impl;
  satisfy Quiet by impl;
}`;

describe("scenarios (D274)", () => {
  test("a case inside a requirement is a scenario below it; a case elsewhere is only named", async () => {
    const { doc } = await model(SCENARIOS, "Cli");
    const item = doc.blocks.find((b) => b.kind === "item")!;
    if (item.kind !== "item") throw new Error("item");
    expect(item.scenarios.map((s) => [s.shortName, s.name, s.text, s.methods, s.test])).toEqual([
      ["CLI-04.1", "UnknownOption", "WHEN an unknown option is given THEN the exit code is 2", ["test"], { path: "crates/sysml-cli/tests/exit.rs", symbol: "unknown_option_exits_2" }],
    ]);
    // not named a second time under "Verified by"; the case that stands elsewhere is
    expect(item.summary.verifiedBy).toEqual(["Elsewhere"]);
  });

  test("the exported Markdown is the one of the Rust tool (parity)", async () => {
    const { doc } = await model(SCENARIOS, "Cli");
    expect(documentToMarkdown(doc).text).toBe(`# Cli <!-- qn: Cli -->

1 **CLI-04 ExitCodes** (requirement) <!-- qn: Cli::ExitCodes -->

The exit code SHALL tell a script what went wrong.

- Satisfied by: impl
- Verified by: Elsewhere

Scenarios:

- **CLI-04.1 UnknownOption** <!-- qn: Cli::ExitCodes::UnknownOption -->
  WHEN an unknown option is given THEN the exit code is 2
  Method: test; test: crates/sysml-cli/tests/exit.rs unknown_option_exits_2

2 **CLI-05 Quiet** (requirement) <!-- qn: Cli::Quiet -->

Quiet SHALL print nothing.

- Satisfied by: impl

Scenarios:

- **CLI-05.1 NoMethod** <!-- qn: Cli::Quiet::NoMethod -->
  WHEN quiet is given THEN nothing is printed
  Method: none

Model elements: part def Impl, part impl, verification Elsewhere
`);
  });
});
