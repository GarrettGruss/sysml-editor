import { describe, expect, it } from "vitest";
import { ServerIndex, type DocumentsResult, type ServerDocumentDto, type ServerElementDto } from "./server-index.js";
import type { ModelChanged } from "./model-requests.js";
import { rootNodes, childNodes, nodeInfo, resolveNode } from "../tree/tree-model.js";
import { inheritedMembers } from "../model/index.js";

const r = (a: number, b: number) => ({ start: { offset: a, line: 0, column: a }, end: { offset: b, line: 0, column: b } });
function el(p: Partial<ServerElementDto> & { kind: string }): ServerElementDto {
  return {
    isDefinition: p.kind.endsWith(" def"), isUsage: !p.kind.endsWith(" def") && p.kind !== "package", isReference: false, name: null, shortName: null, nameImplicit: false,
    qualifiedName: null, owner: null, members: [], types: [], typeNames: [], typeConjugated: [], payloadTypes: [], specializes: [], subsets: [], redefines: [], references: [],
    ends: [], multiplicity: null, direction: null, visibility: null, aliasFor: null, importInfo: null, documentation: null, range: r(0, 1), nameRange: null, shortNameRange: null,
    bodyRange: null, expressionRefs: [], scopeNames: [], resolved: {}, ...p,
  };
}

const lib: ServerDocumentDto = { uri: "sysml-library:///Base.sysml", library: true, text: null, errors: [], roots: [0], elements: [
  el({ kind: "package", name: "Base", qualifiedName: "Base", members: [1] }),
  el({ kind: "part def", name: "Thing", qualifiedName: "Base::Thing", owner: 0, members: [2] }),
  el({ kind: "attribute", name: "mass", qualifiedName: "Base::Thing::mass", owner: 1 }),
] };
const a = (extra = ""): ServerDocumentDto => ({ uri: "file:///w/a.sysml", library: false, text: `package A${extra}`, errors: [], roots: [0], elements: [
  el({ kind: "package", name: "A", qualifiedName: "A", members: [1, 2] }),
  el({ kind: "part def", name: "Car", qualifiedName: "A::Car", owner: 0, members: [3], specializes: ["Base::Thing"], resolved: { "Base::Thing": ["sysml-library:///Base.sysml", 1] } }),
  el({ kind: "part", name: "c", qualifiedName: "A::c", owner: 0, types: ["Car"], typeNames: ["Car"], typeConjugated: [false], resolved: { Car: ["file:///w/a.sysml", 1] } }),
  el({ kind: "attribute", name: "speed", qualifiedName: "A::Car::speed", owner: 1 }),
] });

function fake(docs: () => ServerDocumentDto[]) {
  const listeners = new Set<(e: ModelChanged) => void>();
  const calls: unknown[] = [];
  return {
    calls,
    fire: (e: ModelChanged) => listeners.forEach((l) => l(e)),
    source: {
      request: <T>(_m: string, params: unknown): Promise<T> => {
        calls.push(params);
        const p = params as { uris?: string[]; library?: boolean };
        const all = docs().filter((d) => (p.uris ? p.uris.includes(d.uri) : !d.library || p.library));
        const missing = (p.uris ?? []).filter((u) => !all.some((d) => d.uri === u));
        return Promise.resolve({ revision: 1, documents: all, missing } satisfies DocumentsResult as T);
      },
      onChanged: (l: (e: ModelChanged) => void) => (listeners.add(l), () => listeners.delete(l)),
    },
  };
}

const opts = { key: (u: string) => u, include: (k: string) => !k.includes("/ignored/") };

describe("ServerIndex", () => {
  it("mirrors the server's documents as Elements the tree reads", async () => {
    const f = fake(() => [lib, a(), { ...a(), uri: "file:///w/ignored/x.sysml" }]);
    const ix = new ServerIndex(f.source, opts);
    await ix.ready;
    expect(ix.uris().sort()).toEqual(["file:///w/a.sysml", "sysml-library:///Base.sysml"]);
    const roots = rootNodes(ix);
    expect(roots.map((n) => nodeInfo(ix, n)?.label)).toEqual(["A"]);
    const kids = childNodes(ix, roots[0]!);
    expect(kids.map((n) => resolveNode(ix, n)?.name)).toEqual(["Car", "c"]);
    const car = resolveNode(ix, kids[0]!)!;
    expect(car.owner?.name).toBe("A");
    expect(ix.resolve("Base::Thing", car)?.qualifiedName).toBe("Base::Thing");
    expect(inheritedMembers(ix, resolveNode(ix, kids[1]!)!).map((m) => m.member.name)).toEqual(["speed"]);
    expect(ix.findByQualifiedName("A::c")[0]?.types).toEqual(["Car"]);
    expect(ix.isReadOnly("sysml-library:///Base.sysml")).toBe(true);
  });

  it("refetches changed documents on model/changed, keeps the last good model on syntax errors, drops missing ones", async () => {
    let cur = a();
    const f = fake(() => [lib, cur]);
    const ix = new ServerIndex(f.source, opts);
    await ix.ready;
    const seen: string[][] = [];
    ix.onDidChange((e) => seen.push(e.uris));
    const rev = ix.revision;
    cur = { ...a(" {"), roots: [], elements: [], errors: [{ line: 0, column: 9, message: "boom" }] };
    f.fire({ revision: 2, changed: ["file:///w/a.sysml"], affected: [] });
    await ix.settled();
    expect(seen).toEqual([["file:///w/a.sysml"]]);
    expect(ix.revision).toBe(rev + 1);
    const d = ix.getDocument("file:///w/a.sysml")!;
    expect(d.errors).toHaveLength(1);
    expect(d.stale).toBe(true);
    expect(d.text).toBe("package A {");
    expect(d.model.roots.map((x) => x.name)).toEqual(["A"]);
    f.fire({ revision: 3, changed: ["file:///w/gone.sysml"], affected: [] });
    await ix.settled();
    cur = { ...cur, uri: "file:///w/other.sysml" };
    f.fire({ revision: 4, changed: ["file:///w/a.sysml"], affected: [] });
    await ix.settled();
    expect(ix.getDocument("file:///w/a.sysml")).toBeUndefined();
  });

  it("a document that never parsed cleanly has an empty model", async () => {
    const f = fake(() => [{ ...a(), roots: [0], errors: [{ line: 1, column: 2, message: "x" }] }]);
    const ix = new ServerIndex(f.source, opts);
    await ix.ready;
    expect(ix.getDocument("file:///w/a.sysml")!.model.roots).toEqual([]);
    expect(ix.getDocument("file:///w/a.sysml")!.everParsedCleanly).toBe(false);
  });
});
