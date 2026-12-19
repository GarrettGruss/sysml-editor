import { readFileSync, readdirSync } from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { ModelIndex } from "../model/index.js";
import { type Element } from "../shared/model/types.js";
import { ServerIndex, type DocumentsResult, type ServerDocumentDto, type ServerElementDto } from "../client/server-index.js";
import { resolveLinkedDiagram, type LinkContext } from "./resolve.js";

/** Preview output (#622): the view model a Markdown link resolves to against the server's model mirror equals the TypeScript index's. */

const dir = path.resolve(import.meta.dirname, "../../test/fixtures/workspace-basic");
const file = (n: string) => path.join(dir, n);
const ts = new ModelIndex();
for (const f of readdirSync(dir).filter((n) => n.endsWith(".sysml"))) ts.setDocument(`file://${file(f)}`, readFileSync(file(f), "utf8"));

const range = (r: Element["range"]) => ({ start: { ...r.start }, end: { ...r.end } });

/** What the server answers for `model/documents`, derived from the TypeScript index (resolutions included). */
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
      const names = [...e.types, ...e.typeNames, ...e.specializes, ...e.subsets, ...e.redefines, ...e.references, ...e.ends, ...(e.payloadTypes ?? []), ...(e.aliasFor ? [e.aliasFor] : []), ...(e.importInfo ? [e.importInfo.target] : []), ...(e.expressionRefs ?? []).map((r) => r.name)];
      const resolved: Record<string, [string, number]> = {};
      for (const n of names) { const hit = idx.resolve(n, e); if (hit && at.has(hit)) resolved[n] = [hit.uri, at.get(hit)!]; }
      return {
        kind: e.kind, isDefinition: e.isDefinition, isUsage: e.isUsage, isReference: e.isReference ?? false, name: e.name ?? null, shortName: e.shortName ?? null,
        nameImplicit: e.nameImplicit ?? false, qualifiedName: e.qualifiedName ?? null, owner: e.owner ? at.get(e.owner)! : null, members: e.members.map((m) => at.get(m)!),
        types: [...e.types], typeNames: [...e.typeNames], typeConjugated: [...e.typeConjugated], payloadTypes: [...(e.payloadTypes ?? [])], specializes: [...e.specializes],
        subsets: [...e.subsets], redefines: [...e.redefines], references: [...e.references], ends: [...e.ends], multiplicity: e.multiplicity ?? null, direction: e.direction ?? null,
        visibility: e.visibility ?? null, aliasFor: e.aliasFor ?? null, importInfo: e.importInfo ? { all: false, ...e.importInfo } as ServerElementDto["importInfo"] : null,
        documentation: e.documentation ?? null, range: range(e.range), nameRange: e.nameRange ? range(e.nameRange) : null, shortNameRange: e.shortNameRange ? range(e.shortNameRange) : null,
        bodyRange: e.bodyRange ? range(e.bodyRange) : null, expressionRefs: (e.expressionRefs ?? []).map((r) => ({ name: r.name, range: range(r.range) })),
        scopeNames: [...(e.scopeNames ?? [])], resolved,
      };
    });
    return { uri, library: uri.startsWith("sysml-library:"), text: d.text, errors: [...d.errors], roots: d.model.roots.map((r) => at.get(r)!), elements };
  });
}

describe("Markdown preview against the server's model (sysml.core rust)", () => {
  it("resolves every linked diagram to the same view model as the TypeScript index", async () => {
    const docs = documentsOf(ts);
    const server = new ServerIndex(
      { request: <T>() => Promise.resolve({ revision: 1, documents: docs, missing: [] } satisfies DocumentsResult as T), onChanged: () => () => {} },
      { key: (u) => u, include: () => true },
    );
    await server.ready;
    const ctx = (index: LinkContext["index"]): LinkContext => ({
      markdownPath: file("notes/readme.md"), index, modelReady: true, rootUri: `file://${dir}`, roots: [dir],
      readFile: (f) => { try { return readFileSync(f, "utf8"); } catch { return undefined; } }, toUri: (f) => `file://${f}`,
    });
    const diagrams = readdirSync(dir).filter((n) => n.endsWith(".sysmld"));
    let shown = 0;
    for (const d of diagrams) {
      const want = resolveLinkedDiagram(`../${d}`, ctx(ts));
      const got = resolveLinkedDiagram(`../${d}`, ctx(server));
      expect(got, d).toEqual(want);
      if (want.ok) shown++;
    }
    expect(resolveLinkedDiagram("../ports-general.sysmld", ctx(server)).ok).toBe(true);
    expect(shown).toBeGreaterThan(0);
  });
});
