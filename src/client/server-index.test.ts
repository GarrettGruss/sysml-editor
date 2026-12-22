import { describe, expect, it } from "vitest";
import { SERVER_NOT_READY, ServerIndex, type DocumentsResult, type ServerDocumentDto, type ServerElementDto } from "./server-index.js";
import type { ModelChanged } from "./model-requests.js";
import { rootNodes, childNodes, nodeInfo, resolveNode } from "../tree/tree-model.js";
import { inheritedMembers } from "../shared/model/inherited.js";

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

describe("ServerIndex expected files", () => {
  const extra: ServerDocumentDto = { ...a(), uri: "file:///w/new.sysml" };
  it("settled waits until a created file is in the server's model, and a removed one is gone", async () => {
    let docs = [lib, a()];
    const f = fake(() => docs);
    const ix = new ServerIndex(f.source, opts);
    await ix.ready;
    ix.expectFiles(["file:///w/new.sysml"], []);
    let done = false;
    const s = ix.settled().then(() => (done = true));
    await new Promise((r) => setTimeout(r, 80));
    expect(done).toBe(false);
    // The server learns of the file (its watcher) and announces it.
    docs = [lib, a(), extra];
    f.fire({ revision: 2, changed: ["file:///w/new.sysml"], affected: [] });
    await s;
    expect(ix.getDocument("file:///w/new.sysml")).toBeDefined();
    ix.expectFiles([], ["file:///w/new.sysml"]);
    docs = [lib, a()];
    let gone = false;
    const s2 = ix.settled().then(() => (gone = true));
    await new Promise((r) => setTimeout(r, 60));
    expect(gone).toBe(false);
    f.fire({ revision: 3, changed: ["file:///w/new.sysml"], affected: [] });
    await s2;
    expect(ix.getDocument("file:///w/new.sysml")).toBeUndefined();
  });

  it("gives up after the timeout so an edit is never blocked", async () => {
    const f = fake(() => [lib, a()]);
    const ix = new ServerIndex(f.source, opts);
    await ix.ready;
    ix.expectFiles(["file:///w/never.sysml"], []);
    await ix.settled(100);
    await ix.settled(100);
  });
});

describe("ServerIndex disk check", () => {
  it("settled(verifyDisk) waits for the server to hold a file changed on disk that no watcher reported", async () => {
    let docs = [lib, a()];
    const f = fake(() => docs);
    let disk = "package A { }";
    const ix = new ServerIndex(f.source, { ...opts, readDisk: async () => disk });
    await ix.ready;
    let done = false;
    const s = ix.settled(2000, true).then(() => (done = true));
    await new Promise((r) => setTimeout(r, 80));
    expect(done).toBe(false);
    docs = [lib, { ...a(), text: disk }];
    f.fire({ revision: 2, changed: ["file:///w/a.sysml"], affected: [] });
    await s;
    expect(ix.getDocument("file:///w/a.sysml")!.text).toBe(disk);
  });
});

describe("ServerIndex editor texts", () => {
  it("settled waits until the server's model holds the text the editors hold", async () => {
    let docs = [lib, a()];
    const f = fake(() => docs);
    let editor = "package A";
    const ix = new ServerIndex(f.source, { ...opts, editorTexts: () => new Map([["file:///w/a.sysml", editor]]) });
    await ix.ready;
    editor = "package A { }";
    let done = false;
    const s = ix.settled().then(() => (done = true));
    await new Promise((r) => setTimeout(r, 80));
    expect(done).toBe(false);
    docs = [lib, { ...a(), text: editor }];
    f.fire({ revision: 2, changed: ["file:///w/a.sysml"], affected: [] });
    await s;
    expect(ix.getDocument("file:///w/a.sysml")!.text).toBe(editor);
  });

  it("does not wait for a document the server does not know", async () => {
    const f = fake(() => [lib, a()]);
    const ix = new ServerIndex(f.source, { ...opts, editorTexts: () => new Map([["file:///w/unknown.sysml", "x"]]) });
    await ix.ready;
    const t = Date.now();
    await ix.settled(2000);
    expect(Date.now() - t).toBeLessThan(500);
  });
});

const referencesTo = (ix: ServerIndex) => ix.referencesInto("file:///w/a.sysml");

describe("ServerIndex resolution", () => {
  const b = (target: [string, number] | undefined): ServerDocumentDto => ({ uri: "file:///w/b.sysml", library: false, text: "package B", errors: [], roots: [0], elements: [
    el({ kind: "package", name: "B", qualifiedName: "B", members: [1] }),
    el({ kind: "part", name: "p", qualifiedName: "B::p", owner: 0, types: ["A::Car"], typeNames: ["A::Car"], typeConjugated: [false], resolved: target ? { "A::Car": target, A: ["file:///w/a.sysml", 0] } : {} }),
  ] });

  it("answers only from the server's resolutions: no guess by qualified name, shadowing as the server decided", async () => {
    const f = fake(() => [a(), b(["file:///w/a.sysml", 1])]);
    const ix = new ServerIndex(f.source, opts);
    await ix.ready;
    const p = ix.findByQualifiedName("B::p")[0]!;
    expect(ix.resolve("A::Car", p)?.qualifiedName).toBe("A::Car");
    expect(ix.resolve("A", p)?.qualifiedName).toBe("A");
    // Not in the server's table: nothing, although `A::c` exists.
    expect(ix.resolve("A::c", p)).toBeUndefined();
    // A member's names resolve from its owner (the reference scan's scope).
    expect(ix.resolve("A::Car", p.owner!)?.qualifiedName).toBe("A::Car");
    // Shadowing: whatever the server picked for the text is the answer.
    const g = fake(() => [a(), b(["file:///w/a.sysml", 2])]);
    const ix2 = new ServerIndex(g.source, opts);
    await ix2.ready;
    expect(ix2.resolve("A::Car", ix2.findByQualifiedName("B::p")[0]!)?.qualifiedName).toBe("A::c");
  });

  it("a document with syntax errors: resolutions into it give the server's current element or nothing, never a wrong one", async () => {
    let cur = a();
    let bt = b(["file:///w/a.sysml", 1]);
    const f = fake(() => [cur, bt]);
    const ix = new ServerIndex(f.source, opts);
    await ix.ready;
    // a.sysml breaks: the server's recovered parse differs (Car is now element 2).
    cur = { ...a(" {"), errors: [{ line: 0, column: 1, message: "x" }], roots: [0], elements: [
      el({ kind: "package", name: "A", qualifiedName: "A", members: [2] }),
      el({ kind: "comment" }),
      el({ kind: "part def", name: "Car", qualifiedName: "A::Car", owner: 0 }),
    ] };
    f.fire({ revision: 2, changed: ["file:///w/a.sysml"], affected: [] });
    await ix.settled();
    // Shown: the last good model.
    expect(ix.getDocument("file:///w/a.sysml")!.model.roots[0]!.members).toHaveLength(2);
    // (b's table is found again by the qualified name it had: the server's current Car, never the element now at index 1.)
    expect(ix.resolve("A::Car", ix.findByQualifiedName("B::p")[0]!)?.kind).toBe("part def");
    // b refetched against the new parse: its index is into the current parse and answers that element.
    bt = b(["file:///w/a.sysml", 2]);
    f.fire({ revision: 3, changed: [], affected: ["file:///w/b.sysml"] });
    await ix.settled();
    const t = ix.resolve("A::Car", ix.getDocument("file:///w/b.sysml")!.model.roots[0]!.members[0]!);
    expect(t?.qualifiedName).toBe("A::Car");
    expect(t?.kind).toBe("part def");
  });

  it("#886: a reference across files survives a reload of the target's file the server did not list b for", async () => {
    let at = a();
    const f = fake(() => [at, b(["file:///w/a.sysml", 1])]);
    const ix = new ServerIndex(f.source, opts);
    await ix.ready;
    const p = () => ix.findByQualifiedName("B::p")[0]!;
    const car = () => ix.resolve("A::Car", p())?.qualifiedName;
    expect(car()).toBe("A::Car");
    // A harmless edit: only a.sysml is announced.
    at = a(" // x");
    f.fire({ revision: 2, changed: ["file:///w/a.sysml"], affected: [] });
    await ix.settled();
    expect(car()).toBe("A::Car");
    expect(referencesTo(ix)).toEqual([{ uri: "file:///w/b.sysml", count: 1 }]);
    // The target moves (an element inserted above it).
    const shifted = a(" ");
    shifted.elements = [shifted.elements[0]!, el({ kind: "part def", name: "New", qualifiedName: "A::New", owner: 0 }), ...shifted.elements.slice(1)].map((e, i) =>
      i === 0 ? { ...e, members: [1, 2, 3] } : i >= 2 ? { ...e, owner: e.owner === 0 ? 0 : 2, members: e.members.map((m) => m + 1) } : e);
    at = shifted;
    f.fire({ revision: 3, changed: ["file:///w/a.sysml"], affected: [] });
    await ix.settled();
    expect(car()).toBe("A::Car");
    expect(ix.resolve("A::Car", p())).toBe(ix.findByQualifiedName("A::Car")[0]);
    // The target is removed (b is not told), then restored: b resolves again without being refetched.
    const kept = at;
    at = { ...a(" "), elements: [el({ kind: "package", name: "A", qualifiedName: "A" })] };
    f.fire({ revision: 4, changed: ["file:///w/a.sysml"], affected: [] });
    await ix.settled();
    expect(ix.resolve("A::Car", p())).toBeUndefined();
    at = kept;
    f.fire({ revision: 5, changed: ["file:///w/a.sysml"], affected: [] });
    await ix.settled();
    expect(car()).toBe("A::Car");
  });

  // `b` as the server writes it now: the target's name with its index.
  const named = (idx: number, qn: string): ServerDocumentDto => {
    const d = b(["file:///w/a.sysml", idx]);
    d.elements[1]!.resolved["A::Car"] = ["file:///w/a.sysml", idx, qn];
    return d;
  };
  const holding = (text: string, ...names: string[]): ServerDocumentDto => ({ uri: "file:///w/a.sysml", library: false, text, errors: [], roots: [0], elements: [
    el({ kind: "package", name: "A", qualifiedName: "A", members: names.map((_, i) => i + 1) }),
    ...names.map((n) => el({ kind: "part def", name: n, qualifiedName: `A::${n}`, owner: 0 })),
  ] });

  it("#886: an answer ahead of the target document held here never gives the element at the old index", async () => {
    let at = holding("1", "Bus", "Car");
    let bt = named(2, "A::Car");
    const f = fake(() => [at, bt]);
    const ix = new ServerIndex(f.source, opts);
    await ix.ready;
    const car = () => ix.resolve("A::Car", ix.findByQualifiedName("B::p")[0]!)?.qualifiedName;
    // b is answered after a second edit put an element above Car in a.sysml, whose own notification is still to come.
    bt = { ...named(3, "A::Car"), text: "package B " };
    f.fire({ revision: 2, changed: ["file:///w/b.sysml"], affected: [] });
    await ix.settled();
    expect(car()).toBe("A::Car");
    at = holding("2", "New", "Bus", "Car");
    f.fire({ revision: 3, changed: ["file:///w/a.sysml"], affected: [] });
    await ix.settled();
    expect(car()).toBe("A::Car");
    // The same for a target the document held here does not have yet: nothing until it comes, then the target.
    bt = { ...named(1, "A::Van"), text: "package B  " };
    f.fire({ revision: 4, changed: ["file:///w/b.sysml"], affected: [] });
    await ix.settled();
    expect(car()).toBeUndefined();
    at = holding("3", "Van", "New", "Bus", "Car");
    f.fire({ revision: 5, changed: ["file:///w/a.sysml"], affected: [] });
    await ix.settled();
    expect(car()).toBe("A::Van");
  });

  it("#886: of several elements with one name, the one the server chose is found after they move, and none when their number changed", async () => {
    let at = holding("1", "Car", "Car");
    const f = fake(() => [at, named(2, "A::Car")]);
    const ix = new ServerIndex(f.source, opts);
    await ix.ready;
    const hit = () => ix.resolve("A::Car", ix.findByQualifiedName("B::p")[0]!);
    const cars = () => ix.findByQualifiedName("A::Car");
    expect(hit()).toBe(cars()[1]);
    at = holding("2", "New", "Car", "Car");
    f.fire({ revision: 2, changed: ["file:///w/a.sysml"], affected: [] });
    await ix.settled();
    expect(hit()).toBe(cars()[1]);
    at = holding("3", "Car", "Car", "Car");
    f.fire({ revision: 3, changed: ["file:///w/a.sysml"], affected: [] });
    await ix.settled();
    expect(hit()).toBeUndefined();
  });

  it("a refetch that changes only resolutions is announced; an identical one is not", async () => {
    let bt = b(["file:///w/a.sysml", 1]);
    const f = fake(() => [a(), bt]);
    const ix = new ServerIndex(f.source, opts);
    await ix.ready;
    const seen: string[][] = [];
    ix.onDidChange((e) => seen.push(e.uris));
    f.fire({ revision: 2, changed: [], affected: ["file:///w/b.sysml"] });
    await ix.settled();
    expect(seen).toEqual([]);
    bt = b(["file:///w/a.sysml", 2]);
    f.fire({ revision: 3, changed: [], affected: ["file:///w/b.sysml"] });
    await ix.settled();
    expect(seen).toEqual([["file:///w/b.sysml"]]);
  });

  it("a document whose resolutions only moved with their target (an element inserted above) is not announced and keeps its elements", async () => {
    let at = a();
    let bt = b(["file:///w/a.sysml", 1]);
    const f = fake(() => [at, bt]);
    const ix = new ServerIndex(f.source, opts);
    await ix.ready;
    const before = ix.findByQualifiedName("B::p")[0];
    const seen: string[][] = [];
    ix.onDidChange((e) => seen.push(e.uris));
    // A new element first in A: Car moves from index 1 to 2, and B's resolution follows it.
    const shifted = a(" ");
    shifted.elements = [shifted.elements[0]!, el({ kind: "part def", name: "New", qualifiedName: "A::New", owner: 0 }), ...shifted.elements.slice(1)].map((e, i) =>
      i === 0 ? { ...e, members: [1, 2, 3] }
      : i >= 2 ? { ...e, owner: e.owner === 0 ? 0 : 2, members: e.members.map((m) => m + 1), resolved: Object.fromEntries(Object.entries(e.resolved).map(([k, [u, x]]) => [k, [u, u.includes("a.sysml") ? x + 1 : x]])) as Record<string, [string, number]> }
      : e);
    at = shifted;
    bt = b(["file:///w/a.sysml", 2]);
    f.fire({ revision: 2, changed: ["file:///w/a.sysml"], affected: ["file:///w/b.sysml"] });
    await ix.settled();
    expect(seen).toEqual([["file:///w/a.sysml"]]);
    expect(ix.findByQualifiedName("B::p")[0]).toBe(before);
    expect(ix.resolve("A::Car", before!)?.qualifiedName).toBe("A::Car");
  });

  it("recovers when the server comes up after the first load gave up", async () => {
    let up = false;
    const f = fake(() => [lib, a()]);
    const source = { ...f.source, request: <T>(m: string, p: unknown): Promise<T> => (up ? f.source.request<T>(m, p) : Promise.reject(new Error("connection refused"))) };
    const ix = new ServerIndex(source, { ...opts, retries: 3, retryDelayMs: 1 });
    await expect(ix.whenReady()).rejects.toThrow(SERVER_NOT_READY);
    await expect(ix.ready).rejects.toThrow(SERVER_NOT_READY);
    expect(ix.uris()).toEqual([]);
    up = true;
    f.fire({ revision: 1, changed: ["file:///w/a.sysml"], affected: [] } as ModelChanged);
    await ix.whenReady();
    expect(rootNodes(ix).map((n) => nodeInfo(ix, n)?.label)).toEqual(["A"]);
    // Without a notification: the next call after recovery loads by itself.
    const g = fake(() => [lib, a()]);
    let up2 = false;
    const ix2 = new ServerIndex({ ...g.source, request: <T>(m: string, p: unknown): Promise<T> => (up2 ? g.source.request<T>(m, p) : Promise.reject(new Error("down"))) }, { ...opts, retries: 2, retryDelayMs: 1 });
    await expect(ix2.whenReady()).rejects.toThrow(SERVER_NOT_READY);
    up2 = true;
    await ix2.whenReady();
    expect(ix2.uris().length).toBe(2);
  });
});
