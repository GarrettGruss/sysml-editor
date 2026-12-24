import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, test } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { buildDocumentModel } from "./document-model.js";
import { documentToMarkdown } from "./document-markdown.js";
import { buildMatrix } from "./matrix.js";
import { buildState } from "./view-model.js";
import type { BlockVM } from "./protocol.js";
import { annotations, artifactsOf, effectiveStatus, ownAttributeValues, planned } from "./planning.js";
import { leavesByLink, readInside, resolveArtifactPath } from "./artifact-path.js";

const URI = "file:///w/pl.sysml";
// The same model as `PLANNED` in crates/sysml-core/tests/tools_service.rs: both sides give the same text.
const PLANNED = `package Pl {
    private import ScalarValues::*;
    item def Artifact { attribute path : String; attribute role : String; }
    requirement def Risky { attribute risk : String; attribute other : String = "fallback"; }
    item sch : Artifact {
        attribute :>> path = "a/b.json";
        attribute :>> role = "contract";
        @StatusInfo { status = StatusKind::tbc; }
    }
    requirement <'PL-1'> New : Risky {
        doc /* The new text. */
        @StatusInfo { status = StatusKind::open; }
        @Rationale { text = "Because \\"x\\" and a \\\\ slash."; }
        @Issue { text = "Who decides?"; }
        attribute :>> risk = "high";
        verification <'PL-1.1'> Case { doc /* WHEN a THEN b */ @StatusInfo { status = StatusKind::open; } @Rationale { text = "not yet"; } }
        requirement Kid;
        requirement Built { @StatusInfo { status = StatusKind::done; } }
    }
    requirement Finished { @StatusInfo { status = StatusKind::done; } }
    metadata Rationale about New { text = "Second reason."; }
    dependency from New to sch;
    requirement <'PL-2'> Old { doc /* The old text. */ }
    part impl;
    satisfy Old by impl;
}
`;
async function setup(src = PLANNED) {
  const ix = await modelOf({ [URI]: src });
  expect(ix.getDocument(URI)!.errors).toEqual([]);
  return ix;
}

describe("planning values", () => {
  test("annotation values are read without quotes and escapes, several of them, and the about form", async () => {
    const ix = await setup();
    const n = ix.findByQualifiedName("Pl::New")[0]!;
    const notes = annotations(ix, n);
    expect(notes.map((a) => [a.name, a.about])).toEqual([["StatusInfo", false], ["Rationale", false], ["Issue", false], ["Rationale", true]]);
    expect(notes[1]!.values).toEqual([["text", 'Because "x" and a \\ slash.']]);
    const p = planned(ix, n);
    expect(p).toEqual({ status: "open", rationale: ['Because "x" and a \\ slash.', "Second reason."], issue: ["Who decides?"] });
  });
  test("an annotation without values has none, and an element without annotations is empty", async () => {
    const ix = await setup("package A { metadata def Tag; part x { @Tag; } }");
    const x = ix.findByQualifiedName("A::x")[0]!;
    expect(annotations(ix, x).map((a) => [a.name, a.values])).toEqual([["Tag", []]]);
    expect(planned(ix, x)).toEqual({ rationale: [], issue: [] });
  });
  test("attributes that an element gives a value, and artifacts by their path and role", async () => {
    const ix = await setup();
    expect(ownAttributeValues(ix, ix.findByQualifiedName("Pl::sch")[0]!)).toEqual([["path", "a/b.json"], ["role", "contract"]]);
    expect(artifactsOf(ix, ix.findByQualifiedName("Pl::New")[0]!).map((a) => [a.name, a.role, a.status, a.path])).toEqual([["sch", "contract", "tbc", "a/b.json"]]);
    expect(artifactsOf(ix, ix.findByQualifiedName("Pl::Old")[0]!)).toEqual([]);
  });
});

describe("document and matrix show planned work", () => {
  test("the export shows status, reasons, attributes, artifacts and scenario status; an element without any looks as before", async () => {
    const ix = await setup();
    const t = documentToMarkdown(buildDocumentModel(ix, ix.findByQualifiedName("Pl")[0]!)).text;
    expect(t).toContain("**PL-1 New** (requirement, open) <!-- qn: Pl::New -->");
    expect(t).toContain('- Rationale: Because "x" and a \\ slash.');
    expect(t).toContain("- Rationale: Second reason.");
    expect(t).toContain("- Issue: Who decides?");
    expect(t).toContain("- risk: high");
    expect(t).toContain("- **sch** (contract, waits for approval) a/b.json <!-- qn: Pl::sch -->");
    expect(t).toContain("- **PL-1.1 Case** <!-- qn: Pl::New::Case -->");
    expect(t).toContain("  Rationale: not yet");
    // A child has the status of its owner; `done` is said only below one that is not done.
    expect(t).toContain("**Kid** (requirement, open)");
    expect(t).toContain("**Built** (requirement, done)");
    expect(t).toContain("**Finished** (requirement) ");
    // A default stands at the definition that gives it, not at each usage.
    expect(t.split("- other: fallback").length).toBe(2);
    expect(t).toContain("**PL-2 Old** (requirement) <!-- qn: Pl::Old -->");
    expect(t).not.toContain("Status");
  });
  test("an open requirement is neither covered nor a gap, and counted by itself", async () => {
    let src = "package M {\n";
    for (let i = 1; i <= 12; i++) src += `requirement <'M-${i}'> R${i} { verification V${i} { @VerificationMethod { kind = VerificationMethodKind::test; } objective { verify R${i}; } } }\n part p${i};\n satisfy R${i} by p${i};\n`;
    src += "requirement <'M-13'> Open1 { @StatusInfo { status = StatusKind::open; } }\n}\n";
    const ix = await setup(src);
    const m = buildMatrix(ix, ix.findByQualifiedName("M")[0]!, () => true);
    expect(m.rows.find((r) => r.id === "M-13")!.status).toBe("open");
    expect(m.summary).toMatchObject({ total: 13, covered: 12, open: 1, notSatisfied: 0, percentCovered: 100 });
  });
  test("a definition of which every usage is open is open; with some usages open it is not; without usages it stays", async () => {
    const ix = await setup("package M { requirement def All; requirement def Some; requirement def None; requirement a : All { @StatusInfo { status = StatusKind::open; } } requirement b : All { @StatusInfo { status = StatusKind::open; } } requirement c : Some { @StatusInfo { status = StatusKind::open; } } requirement d : Some; }");
    const m = buildMatrix(ix, ix.findByQualifiedName("M")[0]!, () => true);
    const st = (qn: string) => m.rows.find((r) => r.qn === qn)!.status;
    expect([st("M::All"), st("M::Some"), st("M::None")]).toEqual(["open", "not satisfied", "not satisfied"]);
    expect(m.summary).toMatchObject({ open: 4, notSatisfied: 3, total: 7 });
  });
  test("an open definition is open everywhere, with what it owns; a declared status wins; a cycle is not open", async () => {
    const o = "{ @StatusInfo { status = StatusKind::open; } }";
    const ix = await setup(`package M { requirement def All { requirement part1; } requirement def Outer { requirement inner : All; } requirement a : All ${o} requirement b : Outer ${o}
      requirement def Built { @StatusInfo { status = StatusKind::done; } } requirement c : Built ${o} requirement def Loop { requirement l : Loop; } }`);
    const s = buildState(ix, { kind: "package", qualifiedName: "M" });
    const word = new Map<string, [string | undefined, string | undefined, string | undefined]>();
    const walk = (bs: readonly BlockVM[]) => { for (const b of bs) if (b.kind === "item") { word.set(b.qn, [b.planning?.status, b.status, b.trace]); walk(b.children); } };
    walk(s.document!.blocks);
    const open = ["open", "open", "Open: not counted as a gap"];
    for (const qn of ["M::All", "M::All::part1", "M::Outer", "M::Outer::inner", "M::a"]) expect([qn, ...word.get(qn)!]).toEqual([qn, ...open]);
    expect(word.get("M::Built")).toEqual([undefined, "not satisfied", "Not satisfied yet · Not verified yet"]);
    expect(word.get("M::Loop")).toEqual([undefined, "not satisfied", "Not satisfied yet · Not verified yet"]);
  });
  test("the status comes from the nearest owner that has one", async () => {
    const ix = await setup("package M { package Planned { @StatusInfo { status = StatusKind::open; } requirement <'M-1'> A; requirement <'M-2'> B { @StatusInfo { status = StatusKind::done; } } } }");
    const m = buildMatrix(ix, ix.findByQualifiedName("M")[0]!, () => true);
    expect(m.rows.filter((r) => r.kind === "requirement").map((r) => [r.id, r.status])).toEqual([["M-1", "open"], ["M-2", "not satisfied"]]);
  });
  test("the page gets the status, reasons, attributes, files and the status of a scenario", async () => {
    const ix = await setup();
    const s = buildState(ix, { kind: "package", qualifiedName: "Pl" } as never, () => true) as { document?: { blocks: { kind: string; qn?: string; planning?: unknown; artifacts?: unknown; attributes?: unknown; scenarios?: { planning?: unknown }[]; status?: string }[] } };
    const it = s.document!.blocks.find((b) => b.qn === "Pl::New")!;
    expect(it.planning).toEqual({ status: "open", rationale: ['Because "x" and a \\ slash.', "Second reason."], issue: ["Who decides?"] });
    expect(it.artifacts).toEqual([{ qn: "Pl::sch", name: "sch", role: "contract", status: "waits for approval", path: "a/b.json" }]);
    expect(it.attributes).toEqual([["risk", "high"]]);
    expect(it.status).toBe("open");
    expect(it.scenarios![0]!.planning).toEqual({ rationale: ["not yet"] });
  });
});

describe("where an artifact is opened from", () => {
  const roots = ["file:///w"];
  test("the path starts at the folder of the SysML file", () => {
    expect(resolveArtifactPath("file:///w/arch/cli.sysml", "cli/x.schema.json", roots)).toEqual({ uri: "file:///w/arch/cli/x.schema.json", html: false });
    expect(resolveArtifactPath("file:///w/arch/cli.sysml", "../docs/m.html", roots)).toEqual({ uri: "file:///w/docs/m.html", html: true });
  });
  test("a path outside the workspace, absolute, or with a scheme is refused", () => {
    for (const p of ["../../etc/passwd", "\\\\server\\share", "..\\..\\a", "c:/a.txt", "file:///etc/passwd", "//host/a", "vscode://x/y", "../../w2/a.html", "/etc/passwd", "https://x.test/a.html", "C:\\a.txt", "a/../../../b", ""]) {
      expect(resolveArtifactPath("file:///w/arch/cli.sysml", p, roots), p).toHaveProperty("error");
    }
  });
  test("the path is a name, not a URL: an escaped step up is a folder of that name", () => {
    expect(resolveArtifactPath("file:///w/arch/cli.sysml", "%2e%2e/%2e%2e/a b#1?.html", roots)).toEqual({ uri: "file:///w/arch/%252e%252e/%252e%252e/a%20b%231%3F.html", html: true });
  });
  test("two spellings of a Windows drive are one, and each folder of a workspace counts", () => {
    expect(resolveArtifactPath("file:///C:/w/a.sysml", "b.json", ["file:///c%3A/w"])).toEqual({ uri: "file:///c%3A/w/b.json", html: false });
    expect(resolveArtifactPath("file:///v/x/a.sysml", "../../w/b.json", ["file:///v", "file:///w"])).toEqual({ uri: "file:///w/b.json", html: false });
    expect(resolveArtifactPath("vscode-remote://ssh/w/a.sysml", "b.json", ["file:///w"])).toHaveProperty("error");
  });
  test.skipIf(process.platform === "win32")("a link that leaves the folders is found; a folder reached through a link is not one", async () => {
    const dir = await mkdtemp(join(tmpdir(), "art-"));
    await mkdir(join(dir, "w")); await mkdir(join(dir, "out"));
    await writeFile(join(dir, "w/in.html"), "x"); await writeFile(join(dir, "out/secret.html"), "x"); await writeFile(join(dir, "w/..name"), "x");
    await symlink(join(dir, "out/secret.html"), join(dir, "w/link.html")); await symlink(join(dir, "out"), join(dir, "w/sub")); await symlink(join(dir, "w"), join(dir, "ws"));
    const roots = [join(dir, "ws")];
    expect(await leavesByLink(join(dir, "ws/in.html"), roots)).toBe(false);
    expect(await leavesByLink(join(dir, "ws/..name"), roots)).toBe(false);
    expect(await leavesByLink(join(dir, "ws/link.html"), roots)).toBe(true);
    expect(await leavesByLink(join(dir, "ws/sub/secret.html"), roots)).toBe(true);
    expect(Buffer.from((await readInside(join(dir, "ws/in.html"), roots))!).toString()).toBe("x");
    expect(await readInside(join(dir, "ws/link.html"), roots)).toBeUndefined();
    expect(await readInside(join(dir, "ws/sub/secret.html"), roots)).toBeUndefined();
    await rm(dir, { recursive: true });
  });
});

// The same models as `VALUES` and `CAPABILITY` in crates/sysml-core/tests/tools_service.rs.
const VALUES = `package V {
    private import ScalarValues::*;
    enum def Level { low; high; }
    metadata def Note { attribute text : String; attribute symbol : String; attribute n : Real; attribute 'my key' : String; }
    item def Artifact { attribute path : String; attribute role : String; }
    part def Route { attribute path; attribute role : String; }
    attribute way = 3;
    part x {
        /* a comment */ @Note /* another } */ {
            text = "a \\"quoted\\" text\\nof two lines; with } and = and // no comment";
            :>> symbol = "crates::core::check";
            attribute :>> n : Real = 5 [kg];
            'my key' = "k";
        }
        metadata note : Note { text = ("a", "b::c"); n = 2 * (3 + 4); }
        @StatusInfo { status = StatusKind::tbc; }
        attribute level : Level = Level::high;
        attribute quoted = "Level::high";
        attribute mass = 1.5 [kg];
        attribute sum = 1 + 2 * 3;
        attribute empty : String;
    }
    part 'a b' { @StatusInfo { status = StatusKind::open; } part inner { part deep; } }
    metadata Rationale about 'a b'::inner, x { text = "for two"; }
    item f : Artifact { attribute :>> path = "a.json"; attribute :>> role = "contract"; }
    item g : Artifact { attribute :>> path = "b.html"; attribute :>> role = "design"; @StatusInfo { status = StatusKind::done; } }
    part road : Route { attribute :>> path = way; attribute :>> role = "x"; }
    requirement r1;
    requirement r2;
    requirement r3;
    dependency from r1, r2 to f, g;
    dependency 'to do' from r3 to road;
}
`;
const CAPABILITY = `package C {
    requirement def Cap {
        requirement a;
        requirement b { @StatusInfo { status = StatusKind::open; } }
    }
    requirement group { requirement c : Limit; requirement d : Limit { @StatusInfo { status = StatusKind::open; } } }
    requirement def Limit;
    requirement planned { requirement e { @StatusInfo { status = StatusKind::open; } } }
    part p;
    satisfy Cap::a by p;
    satisfy group::c by p;
    satisfy planned::e by p;
}
`;

describe("the page and the tools read the same", () => {
  test("each kind of value", async () => {
    const ix = await setup(VALUES);
    const x = ix.findByQualifiedName("V::x")[0]!;
    expect(annotations(ix, x).map((a) => [a.name, a.about, Object.fromEntries(a.values)])).toEqual([
      ["Note", false, { text: 'a "quoted" text\nof two lines; with } and = and // no comment', symbol: "crates::core::check", n: "5 [kg]", "my key": "k" }],
      ["Note", false, { text: '("a", "b::c")', n: "2 * (3 + 4)" }],
      ["StatusInfo", false, { status: "tbc" }],
      ["Rationale", true, { text: "for two" }],
    ]);
    expect(Object.fromEntries(ownAttributeValues(ix, x))).toEqual({ level: "high", quoted: "Level::high", mass: "1.5 [kg]", sum: "1 + 2 * 3" });
    expect(effectiveStatus(ix, ix.findByQualifiedName("V::'a b'::inner::deep")[0]!)).toBe("open");
    expect(planned(ix, ix.findByQualifiedName("V::'a b'::inner")[0]!).rationale).toEqual(["for two"]);
  });
  test("the files of every client of a dependency, and no ordinary part whose path is not a text", async () => {
    const ix = await setup(VALUES);
    const files = (qn: string) => artifactsOf(ix, ix.findByQualifiedName(qn)[0]!).map((a) => [a.qualifiedName, a.role, a.path, a.status]);
    for (const r of ["V::r1", "V::r2"]) expect(files(r)).toEqual([["V::f", "contract", "a.json", undefined], ["V::g", "design", "b.html", "done"]]);
    expect(files("V::r3")).toEqual([]);
  });
  test("an open requirement does not leave its owner or its definition partly satisfied", async () => {
    const ix = await setup(CAPABILITY);
    const m = buildMatrix(ix, ix.findByQualifiedName("C")[0]!, () => true);
    expect(m.rows.map((r) => [r.qn, r.kind === "requirement" && r.status])).toEqual([
      ["C::Cap", "no verification"], ["C::Cap::a", "no verification"], ["C::Cap::b", "open"],
      ["C::group", "no verification"], ["C::group::c", "no verification"], ["C::group::d", "open"], ["C::Limit", "no verification"],
      ["C::planned", "not satisfied"], ["C::planned::e", "open"],
    ]);
  });
  test("the state the page tests draw is that of its model, with one status in document and matrix", async () => {
    const dir = resolve(import.meta.dirname, "../../test/page/fixtures");
    const ix = await modelOf({ "file:///w/spec.sysml": await readFile(join(dir, "planned.sysml"), "utf8") });
    const s = buildState(ix, { kind: "package", qualifiedName: "Spec" });
    const file = join(dir, "requirements-planned.json");
    if (process.env["UPDATE_FIXTURE"]) await writeFile(file, JSON.stringify(s, null, 1) + "\n");
    expect(JSON.parse(JSON.stringify(s))).toEqual(JSON.parse(await readFile(file, "utf8")));
    const open = s.matrix!.rows.flatMap((r) => (r.kind === "requirement" && r.status === "open" ? [r.qn] : []));
    const inDocument: string[] = [];
    const walk = (bs: readonly unknown[]) => { for (const b of bs as { kind: string; qn: string; planning?: { status?: string }; children?: unknown[] }[]) if (b.kind === "item") { if (b.planning?.status === "open") inDocument.push(b.qn); walk(b.children ?? []); } };
    walk(s.document!.blocks); s.document!.sections.forEach((x) => walk(x.blocks));
    // `Planned` is open only because its one usage (Alpha) is.
    expect(open).toEqual(["Spec::Planned", "Spec::Calls::Alpha", "Spec::Calls::Alpha::Child"]);
    expect(inDocument).toEqual(open);
  });
});
