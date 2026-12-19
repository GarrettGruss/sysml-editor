import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import type { ServerIndex } from "../client/server-index.js";
import type { DiagramDocument } from "../shared/diagram-format.js";
import { resolveDiagram } from "./resolve.js";
import { buildViewModel } from "./view-model.js";
import { visibilityCommand, type VisibilityHost } from "./visibility-commands.js";

const ix = await modelOf({ ["file:///w/m.sysml"]: "package M { package A { part def X; part def Y; } package B { part def Z; } }" });
// X and Y are owned by package A but drawn flat; Z is owned by B.
const doc: DiagramDocument = { version: 1, kind: "general", root: "M", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "M::A::X" }, { id: "n2", ref: "M::A::Y" }, { id: "n3", ref: "M::B::Z" }], edges: [] };

describe("selection modes", () => {
  const run = async (command: "selectSameOwner" | "selectSameKind", selected: string[]) => {
    const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
    let picked: string[] = [];
    const h: VisibilityHost = { ui: { notify: () => {}, pick: async () => undefined, input: async () => undefined }, index: ix, opts: {}, doc, vm, selected, now: () => doc, edit: () => {}, select: (ids) => { picked = ids; } };
    await visibilityCommand(h, command);
    return picked;
  };
  it("same owner compares the model owner, not the diagram nesting", async () => {
    expect(await run("selectSameOwner", ["n1"])).toEqual(["n1", "n2"]);
    expect(await run("selectSameOwner", ["n3"])).toEqual(["n3"]);
  });
  it("same kind selects every node of the kind", async () => {
    expect(await run("selectSameKind", ["n1"])).toEqual(["n1", "n2", "n3"]);
  });
});
