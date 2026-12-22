import { afterEach, describe, expect, it } from "vitest";
import { resolveDiagram } from "../diagram/resolve.js";
import { buildViewModel } from "../diagram/view-model.js";
import { parseDiagram } from "../shared/diagram-format.js";
import { LiveIndex } from "../../test/support/live-index.js";

/** #886: the open editor's index, fed by the real server's notifications, against a fresh load after each change. */
describe("ServerIndex over the real server: references across files", () => {
  let live: LiveIndex | undefined;
  afterEach(() => live?.dispose());

  const model = (useCases: string, more = "") => `package Dispatch {
  private import Tags::*;
${more}  part def Caller;
  part def Dispatcher;
  part def System;
${useCases}}
`;
  const cases = (body: string) => `package UseCases {
${body}    use case def Report {
      subject system : System;
      actor caller : Caller;
      actor dispatcher : Dispatcher;
    }
  }
`;
  const tags = "package Tags { metadata def Mark; }\n";
  /** The types of the actors and the subject of `Report`. */
  const types = (ix: LiveIndex["index"], report: string) =>
    ["system", "caller", "dispatcher"].map((n) => {
      const e = ix.findByQualifiedName(`${report}::${n}`)[0]!;
      return ix.resolve(e.typeNames[0]!, e)?.qualifiedName;
    });
  const all = ["Dispatch::System", "Dispatch::Caller", "Dispatch::Dispatcher"];

  it("a package moved to its own file, then edits of the other file, in either order of the notifications", async () => {
    const l = (live = new LiveIndex({ "model.sysml": model(cases("")), "tags.sysml": tags }));
    await l.index.ready;
    expect(types(l.index, "Dispatch::UseCases::Report")).toEqual(all);
    const moved = cases("    private import Dispatch::*;\n");
    // The new file first (its names are still declared in the other file as well), then the old one.
    await l.write({ "usecases.sysml": moved });
    expect(await l.differences()).toEqual([]);
    await l.write({ "model.sysml": model("") });
    expect(types(l.index, "UseCases::Report")).toEqual(all);
    expect(await l.differences()).toEqual([]);
    // Edits that the server lists no other document for: text only, inside a body, an element inserted above.
    for (const text of [model("  // note\n"), model("", "  part def Extra;\n"), model("  #Mark part unit { part radio; }\n", "  part def Extra;\n")]) {
      l.changes.length = 0;
      await l.write({ "model.sysml": text });
      expect(l.changes.some((c) => c.affected.some((u) => u.endsWith("usecases.sysml")))).toBe(false);
      expect(types(l.index, "UseCases::Report")).toEqual(all);
      expect(await l.differences()).toEqual([]);
    }
    // The target's file goes away and comes back.
    await l.write({ "model.sysml": null });
    expect(types(l.index, "UseCases::Report")).toEqual([undefined, undefined, undefined]);
    await l.write({ "model.sysml": model("") });
    expect(types(l.index, "UseCases::Report")).toEqual(all);
    expect(await l.differences()).toEqual([]);
  });

  it("a use case diagram over two files keeps its lines after the other file changes", async () => {
    // The files of the integration scenario in test/integration/use-case.ts.
    const xa = (more = "", note = "") => `package XA {\n${more}  part def Driver;\n  part def Passenger;\n  part def Car;\n${note}}\n`;
    const l = (live = new LiveIndex({
      "xa.sysml": xa(),
      "xb.sysml": "package XB {\n  private import XA::*;\n  use case def Park;\n  use case def Drive {\n    subject car : Car;\n    actor driver : Driver;\n    actor passenger : Passenger;\n    include use case park : Park;\n  }\n}\n",
    }));
    await l.index.ready;
    const refs = { Drive: "XB::Drive", Park: "XB::Park", Driver: "XA::Driver", Passenger: "XA::Passenger", Car: "XA::Car" };
    const parsed = parseDiagram(JSON.stringify({ version: 1, kind: "general", root: "XB::Drive", sources: ["xa.sysml", "xb.sysml"], nodes: Object.entries(refs).map(([id, ref]) => ({ id, ref })), edges: [] }));
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.problems));
    const lines = () => buildViewModel(parsed.doc, resolveDiagram(parsed.doc, l.index), l.index).edges.map((e) => `${e.style} ${e.source} -> ${e.target}`).sort();
    const expected = ["association Drive -> Car", "association Drive -> Driver", "association Drive -> Passenger", "include Drive -> Park"];
    expect(lines()).toEqual(expected);
    for (const text of [xa("", "  // note\n"), xa("  part def Extra;\n"), xa()]) {
      await l.write({ "xa.sysml": text });
      expect(lines()).toEqual(expected);
    }
  });

  it("references that did not resolve when their file was read resolve once the target exists", async () => {
    const l = (live = new LiveIndex({ "usecases.sysml": cases("    private import Hub::*;\n"), "marked.sysml": "package Marked { private import Tags::*; #Mark part x; }\n" }));
    await l.index.ready;
    expect(types(l.index, "UseCases::Report")).toEqual([undefined, undefined, undefined]);
    await l.write({ "hub.sysml": "package Hub { public import Inner::*; }\n" });
    // Inner re-exports: usecases.sysml names neither Inner nor Dispatch.
    await l.write({ "model.sysml": model("") });
    await l.write({ "inner.sysml": "package Inner { public import Dispatch::*; }\n" });
    expect(types(l.index, "UseCases::Report")).toEqual(all);
    await l.write({ "tags.sysml": "package Tags;\n" });
    await l.write({ "tags.sysml": tags });
    const x = l.index.findByQualifiedName("Marked::x")[0]!;
    expect(l.index.resolve("Mark", x)?.qualifiedName).toBe("Tags::Mark");
    expect(await l.differences()).toEqual([]);
  });

  it("edits in quick succession end in the same model as a fresh load", async () => {
    const l = (live = new LiveIndex({ "model.sysml": model(""), "usecases.sysml": cases("    private import Dispatch::*;\n"), "tags.sysml": tags }));
    await l.index.ready;
    // The answer to the first change is made after the second one: its indices are ahead of the model.sysml held here.
    for (let i = 0; i < 10; i++)
      await Promise.all([
        l.write({ "usecases.sysml": cases(`    private import Dispatch::*;\n    // ${i}\n`) }),
        l.write({ "model.sysml": model("", "  part def Extra;\n".repeat(i % 3)) }),
      ]);
    expect(types(l.index, "UseCases::Report")).toEqual(all);
    expect(await l.differences()).toEqual([]);
  });
});
