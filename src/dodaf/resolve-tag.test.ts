import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { type ServerIndex } from "../client/server-index.js";
import { annotationNames, resolveTag, selectByMetadata } from "./library.js";

/** A prefix `#Tag` resolved against the server model. */

const DODAF = readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8");

async function both(model: string): Promise<{ server: ServerIndex }> {
  return { server: await modelOf({ "file:///w/DoDAF.sysml": DODAF, "file:///w/Model.sysml": model }) };
}

const tagOf = (ix: ServerIndex, qn: string): string | undefined => {
  const el = ix.findByQualifiedName(qn)[0]!;
  const name = annotationNames(ix, el)[0]!;
  return resolveTag(ix, name, el)?.qualifiedName;
};

describe("resolveTag", () => {
  it("resolves a prefix tag through the file's import of DoDAF with the server's model", async () => {
    const { server } = await both("package P {\n  private import DoDAF::*;\n  #Capability part def Rescue;\n}\n");
    expect(tagOf(server, "P::Rescue")).toBe("DoDAF::Capability");
    expect(selectByMetadata(server, "Capability").map((e) => e.qualifiedName)).toEqual(["P::Rescue"]);
  });

  it("resolves a metadata member of the package that imports DoDAF (`@ArchitectureDescription`)", async () => {
    const { server } = await both("package P {\n  private import DoDAF::*;\n  @ArchitectureDescription;\n}\n");
    expect(tagOf(server, "P")).toBe("DoDAF::ArchitectureDescription");
  });

  it("leaves a tag unresolved when the file does not import DoDAF (the AV-2 gap still fires)", async () => {
    const { server } = await both("package P {\n  #Capability part def Rescue;\n}\n");
    expect(tagOf(server, "P::Rescue")).toBeUndefined();
  });

  it("prefers a metadata definition of the enclosing package over an imported DoDAF one", async () => {
    const { server } = await both("package P {\n  private import DoDAF::*;\n  metadata def Capability;\n  #Capability part def Rescue;\n}\n");
    expect(tagOf(server, "P::Rescue")).toBe("P::Capability");
  });
});
