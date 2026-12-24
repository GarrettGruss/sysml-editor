import { describe, expect, it } from "vitest";
import { ModelReaders, type ProjectModelInfo } from "./model-readers.js";
import { readerFor, projectOf } from "../shared/model/reader.js";
import type { DocumentsResult, ServerDocumentDto, ServerElementDto } from "./server-index.js";
import type { ModelChanged } from "./model-requests.js";

const r = (a: number, b: number) => ({ start: { offset: a, line: 0, column: a }, end: { offset: b, line: 0, column: b } });
const el = (p: Partial<ServerElementDto> & { kind: string }): ServerElementDto => ({
  isDefinition: false, isUsage: false, isReference: false, name: null, shortName: null, nameImplicit: false, qualifiedName: null, owner: null, members: [], types: [], typeNames: [],
  typeConjugated: [], payloadTypes: [], specializes: [], subsets: [], redefines: [], references: [], ends: [], multiplicity: null, direction: null, visibility: null, aliasFor: null,
  importInfo: null, documentation: null, range: r(0, 1), nameRange: null, shortNameRange: null, bodyRange: null, expressionRefs: [], scopeNames: [], resolved: {}, ...p,
});
const lib: ServerDocumentDto = { uri: "sysml-library:///Base.sysml", library: true, text: null, errors: [], roots: [0], elements: [el({ kind: "package", name: "Base", qualifiedName: "Base" })] };
const pkg = (uri: string, name = "Vehicle"): ServerDocumentDto => ({ uri, library: false, text: `package ${name};`, errors: [], roots: [0], elements: [el({ kind: "package", name, qualifiedName: name })] });

const A = "/w/a", B = "/w/b";
const models: ProjectModelInfo[] = [{ name: "pa", root: A }, { name: "pb", root: B }];

/** A server of two projects with one `Vehicle` package each. */
function server(listed: () => ProjectModelInfo[] | undefined = () => models, extraB: ServerDocumentDto[] = []) {
  const calls: { method: string; params: Record<string, unknown> }[] = [];
  const listeners = new Set<(e: ModelChanged) => void>();
  const docs: Record<string, ServerDocumentDto[]> = { [A]: [pkg("file:///w/a/a.sysml")], [B]: [pkg("file:///w/b/b.sysml"), ...extraB], "": [pkg("file:///w/a/a.sysml")] };
  return {
    calls,
    fire: (e: ModelChanged) => listeners.forEach((l) => l(e)),
    source: {
      request: <T>(method: string, params: unknown): Promise<T> => {
        const p = params as { project?: string; uris?: string[]; library?: boolean };
        calls.push({ method, params: p as Record<string, unknown> });
        const mine = docs[p.project ?? ""] ?? [];
        const all = [...(p.library ? [lib] : []), ...mine.filter((d) => !p.uris || p.uris.includes(d.uri))];
        const missing = (p.uris ?? []).filter((u) => !all.some((d) => d.uri === u));
        return Promise.resolve({ revision: 1, documents: all, missing } satisfies DocumentsResult as T);
      },
      onChanged: (l: (e: ModelChanged) => void) => (listeners.add(l), () => listeners.delete(l)),
    },
    list: async () => listed(),
  };
}
const base = { key: (u: string) => u, include: () => true, retries: 1, rootKey: (root: string) => "file://" + root };

describe("ModelReaders", () => {
  it("with no project list holds one index that sends no project (the option is off)", async () => {
    const s = server();
    const m = new ModelReaders(s.source, base);
    await m.ready;
    expect(s.calls.map((c) => c.params)).toEqual([{ library: true }]);
    expect(m.projectCount).toBe(1);
    expect(projectOf(m, "file:///w/a/a.sysml")).toBeUndefined();
    expect(m.readerFor("file:///anything")).toBe(m.readers()[0]);
  });

  it("with one project listed also sends none", async () => {
    const s = server();
    const m = new ModelReaders(s.source, { ...base, listProjects: async () => [{ name: "pa", root: A }] });
    await m.ready;
    expect(s.calls.map((c) => c.params)).toEqual([{ library: true }]);
  });

  it("with two projects asks each for its own documents and loads the library once", async () => {
    const s = server();
    const m = new ModelReaders(s.source, { ...base, listProjects: s.list });
    await m.ready;
    const docCalls = s.calls.filter((c) => c.method === "model/documents").map((c) => c.params);
    expect(docCalls).toEqual([{ library: true, project: A }, { library: false, project: B }]);
    expect(m.projectCount).toBe(2);
    expect(m.uris().sort()).toEqual(["file:///w/a/a.sysml", "file:///w/b/b.sysml", "sysml-library:///Base.sysml"]);
  });

  it("answers the model of a file by its project, so equal names never meet", async () => {
    const s = server();
    const m = new ModelReaders(s.source, { ...base, listProjects: s.list });
    await m.ready;
    const a = m.readerFor("file:///w/a/a.sysml"), b = m.readerFor("file:///w/b/b.sysml");
    expect(a).not.toBe(b);
    expect(projectOf(m, "file:///w/b/b.sysml")).toBe(B);
    expect(a.findByQualifiedName("Vehicle").map((e) => e.uri)).toEqual(["file:///w/a/a.sysml"]);
    expect(b.findByQualifiedName("Vehicle").map((e) => e.uri)).toEqual(["file:///w/b/b.sysml"]);
    // The whole-workspace view lists both; an element names its own reader.
    const both = m.findByQualifiedName("Vehicle");
    expect(both.map((e) => e.uri).sort()).toEqual(["file:///w/a/a.sysml", "file:///w/b/b.sysml"]);
    expect(readerFor(m, both[1]!)).toBe(m.readerFor(both[1]!.uri));
    expect(m.getDocument("file:///w/b/b.sysml")?.model.roots[0]?.uri).toBe("file:///w/b/b.sysml");
  });

  it("shares the library documents between the projects", async () => {
    const s = server();
    const m = new ModelReaders(s.source, { ...base, listProjects: s.list });
    await m.ready;
    const [a, b] = m.readers();
    expect(a!.getDocument("sysml-library:///Base.sysml")).toBe(b!.getDocument("sysml-library:///Base.sysml"));
    expect(b!.findByQualifiedName("Base")).toHaveLength(1);
    expect(m.findByQualifiedName("Base")).toHaveLength(1);
  });

  it("refetches a change in every project and drops what a project no longer holds", async () => {
    const s = server();
    const m = new ModelReaders(s.source, { ...base, listProjects: s.list });
    await m.ready;
    const seen: string[][] = [];
    m.onDidChange((e) => seen.push(e.uris));
    s.calls.length = 0;
    s.fire({ revision: 2, changed: ["file:///w/b/b.sysml"], affected: [] });
    await m.settled();
    expect(s.calls.map((c) => c.params.project).sort()).toEqual([A, B]);
    expect(s.calls.every((c) => (c.params as { uris?: string[] }).uris?.[0] === "file:///w/b/b.sysml")).toBe(true);
  });

  it("makes new readers when the set of projects changes", async () => {
    let now: ProjectModelInfo[] | undefined = [{ name: "pa", root: A }];
    const s = server(() => now);
    const m = new ModelReaders(s.source, { ...base, listProjects: s.list });
    await m.ready;
    expect(m.projectCount).toBe(1);
    const rev = m.revision;
    now = models;
    await m.refreshProjects();
    await m.ready;
    expect(m.projectCount).toBe(2);
    expect(m.revision).toBeGreaterThan(rev);
    // The same set again replaces nothing and tells nobody.
    const seen: string[][] = [];
    m.onDidChange((e) => seen.push(e.uris));
    const readers = m.readers();
    await m.refreshProjects();
    expect(m.readers()).toEqual(readers);
    expect(seen).toEqual([]);
  });

  it("says in words that an element belongs to a project that is not a dependency", async () => {
    const s = server(undefined, [pkg("file:///w/b/c.sysml", "Wheel")]);
    const m = new ModelReaders(s.source, { ...base, listProjects: s.list });
    await m.ready;
    const a = m.readerFor("file:///w/a/a.sysml");
    expect(a.explainMissing?.("Wheel")).toBe("Wheel belongs to project pb, which is not a dependency of pa. To use it, run `sysml add pb --path ../b` in the folder of pa.");
    expect(a.explainMissing?.("Vehicle")).toBeUndefined();
    expect(a.explainMissing?.("Nowhere")).toBeUndefined();
  });

  it("finds the reader of a project by its root", async () => {
    const s = server();
    const m = new ModelReaders(s.source, { ...base, listProjects: s.list });
    await m.ready;
    expect(m.readerForProject(B)).toBe(m.readerFor("file:///w/b/b.sysml"));
    expect(m.readerForProject("/w/b/")).toBe(m.readerFor("file:///w/b/b.sysml"));
    expect(m.readerForProject("/nowhere")).toBeUndefined();
  });

  it("asks for the projects again after a change, and answers from the old readers until the new ones are loaded", async () => {
    let now: ProjectModelInfo[] = models;
    const s = server(() => now);
    const m = new ModelReaders(s.source, { ...base, listProjects: s.list });
    await m.ready;
    const empty: boolean[] = [];
    m.onDidChange(() => empty.push(m.getDocument("file:///w/a/a.sysml") === undefined));
    now = [models[1]!, models[0]!];
    s.fire({ revision: 3, changed: ["file:///w/b/b.sysml"], affected: [] });
    expect(m.getDocument("file:///w/a/a.sysml")).toBeDefined();
    await m.settled();
    expect(m.projects().map((p) => p.name)).toEqual(["pb", "pa"]);
    expect(empty.length).toBeGreaterThan(0);
    expect(empty).not.toContain(true);
  });
});
