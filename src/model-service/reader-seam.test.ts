import { describe, expect, test } from "vitest";
import { ModelIndex } from "../model/index.js";
import { type ModelReader } from "../shared/model/reader.js";
import { browserLevel } from "./browser.js";
import { nameProblem } from "./support.js";
import { redefinePathProblem, resolveRedefinePath } from "../edit/index.js";
import { SurfaceTracker } from "../agent-tools/editor-surfaces.js";

const URI = "file:///w/m.sysml";
const TEXT = "package P {\n  part def Engine { attribute power; }\n  part def Car { part engine : Engine; }\n}\n";

/** A reader that offers only what `ModelReader` names, as the server's model (`ServerIndex`) does: no setDocument, no planning. */
function readerOf(ix: ModelIndex): ModelReader {
  return {
    uris: () => ix.uris(),
    getDocument: (u) => ix.getDocument(u),
    onDidChange: (l) => ix.onDidChange(l),
    resolve: (n, from) => ix.resolve(n, from),
    resolveAll: (n, from) => ix.resolveAll(n, from),
    findByQualifiedName: (q) => ix.findByQualifiedName(q),
    isReadOnly: (u) => ix.isReadOnly(u),
    settled: () => ix.settled(),
    pendingDetails: () => ix.pendingDetails(),
    get revision() {
      return ix.revision;
    },
  };
}

describe("the reader seam of the edit helpers", () => {
  const ix = new ModelIndex();
  ix.setDocument(URI, TEXT);
  const reader = readerOf(ix);
  const el = (q: string) => reader.findByQualifiedName(q)[0]!;

  test("the model browser, name checks and redefinition checks run on a reader alone", () => {
    expect(browserLevel(reader, undefined, { accept: (e) => e.kind === "part def" }).map((r) => r.label)).toEqual(["$(chevron-right) P"]);
    expect(nameProblem("Car", el("P"), undefined, reader)).toMatch(/already has a member/);
    expect(nameProblem("Free", el("P"), undefined, reader)).toBeUndefined();
    const engine = el("P::Car::engine");
    expect(typeof resolveRedefinePath(reader, engine, "nothing")).toBe("string");
    expect(redefinePathProblem(reader, engine, el("P::Engine::power"), "power")).toBeUndefined();
  });

  test("the surface tracker asks the reader whether a name still resolves", () => {
    const t = new SurfaceTracker((q) => reader.findByQualifiedName(q).length > 0);
    t.setTree(["P::Car", "P::Gone"]);
    expect(t.snapshot().tree).toEqual(["P::Car"]);
  });
});
