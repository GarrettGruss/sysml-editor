import { describe, expect, it } from "vitest";
import { ModelIndex } from "../model/index.js";
import { ServerIndex, type DocumentsResult, type ServerDocumentDto, type ServerElementDto } from "../client/server-index.js";
import { rootCandidates } from "./command-flow.js";

const r = { start: { offset: 0, line: 0, column: 0 }, end: { offset: 1, line: 0, column: 1 } };
const el = (p: Partial<ServerElementDto> & { kind: string }): ServerElementDto => ({
  isDefinition: false, isUsage: false, isReference: false, name: null, shortName: null, nameImplicit: false, qualifiedName: null, owner: null, members: [], types: [], typeNames: [],
  typeConjugated: [], payloadTypes: [], specializes: [], subsets: [], redefines: [], references: [], ends: [], multiplicity: null, direction: null, visibility: null, aliasFor: null,
  importInfo: null, documentation: null, range: r, nameRange: null, shortNameRange: null, bodyRange: null, expressionRefs: [], scopeNames: [], resolved: {}, ...p,
});

const lib: ServerDocumentDto = { uri: "sysml-library:///Base.sysml", library: true, text: null, errors: [], roots: [0], elements: [el({ kind: "package", name: "Base", qualifiedName: "Base" })] };
const doc = (uri: string, names: string[]): ServerDocumentDto => ({ uri, library: false, text: names.map((n) => `package ${n} {}`).join("\n"), errors: [], roots: names.map((_, i) => i), elements: names.map((n) => el({ kind: "package", name: n, qualifiedName: n })) });

describe("DoDAF root picker reads either model", () => {
  it("lists the same non-library packages from the server's model as from the TypeScript index", async () => {
    const ts = new ModelIndex();
    ts.setDocument("file:///w/a.sysml", "package Zed {}\npackage Alpha {}");
    ts.setDocument("file:///w/b.sysml", "package Mid {}");
    const docs = [lib, doc("file:///w/a.sysml", ["Zed", "Alpha"]), doc("file:///w/b.sysml", ["Mid"])];
    const server = new ServerIndex({ request: <T>() => Promise.resolve({ revision: 1, documents: docs, missing: [] } satisfies DocumentsResult as T), onChanged: () => () => {} }, { key: (u) => u, include: () => true });
    await server.ready;
    expect(rootCandidates(server)).toEqual(rootCandidates(ts));
    expect(rootCandidates(server)).toEqual(["Alpha", "Mid", "Zed"]);
  });
});
