import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ModelIndex } from "../model/index.js";
import { type Element } from "../shared/model/types.js";
import { ServerIndex, type DocumentsResult, type ServerDocumentDto, type ServerElementDto } from "../client/server-index.js";
import { annotationNames, resolveTag, selectByMetadata } from "./library.js";

/** A prefix `#Tag` with the server's model (which does not resolve it) and with the TypeScript index. */

const DODAF = readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8");
const range = (r: Element["range"]) => ({ start: { ...r.start }, end: { ...r.end } });

/** What the server answers for `model/documents`: resolutions of the names an element writes (not its prefix tags). */
function documentsOf(idx: ModelIndex): ServerDocumentDto[] {
  const flat = new Map<string, Element[]>();
  const at = new Map<Element, number>();
  for (const uri of idx.uris()) {
    const list: Element[] = [];
    const walk = (e: Element): void => { at.set(e, list.length); list.push(e); e.members.forEach(walk); };
    idx.getDocument(uri)!.model.roots.forEach(walk);
    flat.set(uri, list);
  }
  return idx.uris().map((uri) => {
    const d = idx.getDocument(uri)!;
    const elements = flat.get(uri)!.map((e): ServerElementDto => {
      const names = [...e.types, ...e.typeNames, ...e.specializes, ...e.subsets, ...e.redefines, ...e.references, ...e.ends, ...(e.importInfo ? [e.importInfo.target] : [])];
      const resolved: Record<string, [string, number]> = {};
      for (const n of names) { const hit = idx.resolve(n, e); if (hit && at.has(hit)) resolved[n] = [hit.uri, at.get(hit)!]; }
      return {
        kind: e.kind, isDefinition: e.isDefinition, isUsage: e.isUsage, isReference: e.isReference ?? false, name: e.name ?? null, shortName: e.shortName ?? null,
        nameImplicit: e.nameImplicit ?? false, qualifiedName: e.qualifiedName ?? null, owner: e.owner ? at.get(e.owner)! : null, members: e.members.map((m) => at.get(m)!),
        types: [...e.types], typeNames: [...e.typeNames], typeConjugated: [...e.typeConjugated], payloadTypes: [...(e.payloadTypes ?? [])], specializes: [...e.specializes],
        subsets: [...e.subsets], redefines: [...e.redefines], references: [...e.references], ends: [...e.ends], multiplicity: e.multiplicity ?? null, direction: e.direction ?? null,
        visibility: e.visibility ?? null, aliasFor: e.aliasFor ?? null, importInfo: e.importInfo ? { all: false, ...e.importInfo } as ServerElementDto["importInfo"] : null,
        documentation: e.documentation ?? null, range: range(e.range), nameRange: e.nameRange ? range(e.nameRange) : null, shortNameRange: e.shortNameRange ? range(e.shortNameRange) : null,
        bodyRange: e.bodyRange ? range(e.bodyRange) : null, expressionRefs: [], scopeNames: [...(e.scopeNames ?? [])], resolved,
      };
    });
    return { uri, library: false, text: d.text, errors: [...d.errors], roots: d.model.roots.map((r) => at.get(r)!), elements };
  });
}

async function both(model: string): Promise<{ ts: ModelIndex; server: ServerIndex }> {
  const ts = new ModelIndex();
  ts.setDocument("file:///w/DoDAF.sysml", DODAF);
  ts.setDocument("file:///w/Model.sysml", model);
  await ts.settled();
  const docs = documentsOf(ts);
  const server = new ServerIndex(
    { request: <T>() => Promise.resolve({ revision: 1, documents: docs, missing: [] } satisfies DocumentsResult as T), onChanged: () => () => {} },
    { key: (u) => u, include: () => true },
  );
  await server.ready;
  return { ts, server };
}

const tagOf = (ix: ModelIndex | ServerIndex, qn: string): string | undefined => {
  const el = ix.findByQualifiedName(qn)[0]!;
  const name = annotationNames(ix, el)[0]!;
  return resolveTag(ix, name, el)?.qualifiedName;
};

describe("resolveTag", () => {
  it("resolves a prefix tag through the file's import of DoDAF with the server's model, as the TypeScript index does", async () => {
    const { ts, server } = await both("package P {\n  private import DoDAF::*;\n  #Capability part def Rescue;\n}\n");
    expect(tagOf(ts, "P::Rescue")).toBe("DoDAF::Capability");
    expect(tagOf(server, "P::Rescue")).toBe("DoDAF::Capability");
    expect(selectByMetadata(server, "Capability").map((e) => e.qualifiedName)).toEqual(["P::Rescue"]);
  });

  it("resolves a metadata member of the package that imports DoDAF (`@ArchitectureDescription`)", async () => {
    const { ts, server } = await both("package P {\n  private import DoDAF::*;\n  @ArchitectureDescription;\n}\n");
    expect(tagOf(ts, "P")).toBe("DoDAF::ArchitectureDescription");
    expect(tagOf(server, "P")).toBe("DoDAF::ArchitectureDescription");
  });

  it("leaves a tag unresolved when the file does not import DoDAF (the AV-2 gap still fires)", async () => {
    const { ts, server } = await both("package P {\n  #Capability part def Rescue;\n}\n");
    expect(tagOf(ts, "P::Rescue")).toBeUndefined();
    expect(tagOf(server, "P::Rescue")).toBeUndefined();
  });

  it("prefers a metadata definition of the enclosing package over an imported DoDAF one", async () => {
    const { ts, server } = await both("package P {\n  private import DoDAF::*;\n  metadata def Capability;\n  #Capability part def Rescue;\n}\n");
    expect(tagOf(ts, "P::Rescue")).toBe("P::Capability");
    expect(tagOf(server, "P::Rescue")).toBe("P::Capability");
  });
});
