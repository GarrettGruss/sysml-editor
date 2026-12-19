import { existsSync, readFileSync, readdirSync } from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { ModelIndex } from "../model/index.js";
import { ServerIndex, type DocumentsResult } from "../client/server-index.js";
import { parseDiagram } from "../shared/diagram-format.js";
import { DiagramState, refresh } from "./session.js";
import { lintDiagram } from "./lint.js";
import { shownIn } from "./shown-in.js";
import { makeSourceMapper } from "./resolve.js";
import { relatedElements, displayRelated, memberChoices, missingRelated, type RelatedKind } from "./related.js";
import { createDiagram, addElements } from "./create.js";
import { defaultNameFor } from "./naming.js";
import { fileRoots } from "./new-diagram.js";
import { relationshipKinds, stateActionOf } from "../edit/index.js";
import { typeCandidates, nameProblem } from "../model-service/support.js";
import type { Element } from "../shared/model/types.js";

/**
 * Diagrams on the server's model (#618): the view model of every `workspace-basic` diagram, built from a `ServerIndex` that is fed
 * the Rust server's own `model/documents` answer, equals the one the TypeScript index gives. The answer is the committed snapshot
 * `rust-documents.snapshot.json`, written by the `documents_snapshot_for_the_diagram_tests` test of `crates/sysml-ls`
 * (`UPDATE_DOCUMENTS_SNAPSHOT=1 cargo test -p sysml-ls --test model documents_snapshot`).
 */

const dir = path.resolve(import.meta.dirname, "../../test/fixtures/workspace-basic");
const snapshot = path.resolve(import.meta.dirname, "rust-documents.snapshot.json");
const WS = "file:///ws";

const ts = new ModelIndex();
for (const f of readdirSync(dir).filter((n) => n.endsWith(".sysml"))) ts.setDocument(`${WS}/${f}`, readFileSync(path.join(dir, f), "utf8"));

if (!existsSync(snapshot)) throw new Error(`missing ${snapshot}: run UPDATE_DOCUMENTS_SNAPSHOT=1 cargo test -p sysml-ls --test model documents_snapshot`);
const snap = JSON.parse(readFileSync(snapshot, "utf8")) as DocumentsResult;

async function serverIndex(): Promise<ServerIndex> {
  const s = new ServerIndex({ request: <T>() => Promise.resolve(snap as unknown as T), onChanged: () => () => {} }, { key: (u) => u, include: () => true });
  await s.ready;
  return s;
}

describe("diagram view models on the server's model (sysml.core rust)", () => {
  it("equal the TypeScript index's for every workspace-basic diagram", async () => {
    const server = await serverIndex();
    const sourceOf = makeSourceMapper(WS);
    const kinds = new Set<string>();
    let drawn = 0, edges = 0;
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".sysmld"))) {
      const text = readFileSync(path.join(dir, f), "utf8");
      const [a, b] = [new DiagramState(text), new DiagramState(text)];
      if (!a.doc) continue;
      const opts = { sourceOf, diagramUri: `${WS}/${f}` };
      const want = refresh(a, ts, opts);
      const got = refresh(b, server, opts);
      expect(got?.viewModel, f).toEqual(want?.viewModel);
      expect(got?.updates ?? [], f).toEqual(want?.updates ?? []);
      expect(got?.vanished ?? [], f).toEqual(want?.vanished ?? []);
      kinds.add(a.doc.kind);
      drawn += want!.viewModel.nodes.filter((n) => n.resolved).length;
      edges += want!.viewModel.edges.length;
    }
    // Structure (general, interconnection), behaviour (state transition, action flow) and sequence diagrams are among them.
    for (const k of ["general", "interconnection", "stateTransition", "actionFlow", "sequence"]) expect([...kinds], k).toContain(k);
    expect(drawn).toBeGreaterThan(20);
    expect(edges).toBeGreaterThan(5);
  });

  it("lint results (diagram diagnostics) equal the TypeScript index's for every workspace-basic diagram", async () => {
    const server = await serverIndex();
    let diagrams = 0, warnings = 0;
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".sysmld"))) {
      const r = parseDiagram(readFileSync(path.join(dir, f), "utf8"));
      if (!r.ok) continue;
      for (const options of [{}, { maxElements: 2 }]) {
        const want = lintDiagram(r.doc, ts, makeSourceMapper(WS, `${WS}/${f}`), options);
        expect(lintDiagram(r.doc, server, makeSourceMapper(WS, `${WS}/${f}`), options), f).toEqual(want);
        warnings += want.length;
      }
      diagrams++;
    }
    expect(diagrams).toBeGreaterThan(3);
    expect(warnings).toBeGreaterThan(0);
  });

  it("shown-in agrees", async () => {
    const server = await serverIndex();
    const sourceOf = makeSourceMapper(WS);
    const entries = readdirSync(dir).filter((n) => n.endsWith(".sysmld")).flatMap((f) => {
      const r = parseDiagram(readFileSync(path.join(dir, f), "utf8"));
      return r.ok ? [{ key: `${WS}/${f}`, doc: r.doc, sourceOf }] : [];
    });
    let compared = 0, shown = 0;
    for (const w of ts.uris().flatMap((u) => ts.getDocument(u)!.model.roots.flatMap((r) => [r, ...r.members]))) {
      if (!w.qualifiedName) continue;
      const g = server.findByQualifiedName(w.qualifiedName).find((e) => e.uri === w.uri && e.kind === w.kind);
      if (!g) continue;
      const want = shownIn(ts, w, entries);
      expect(shownIn(server, g, entries), w.qualifiedName).toEqual(want);
      compared++;
      shown += want.length;
    }
    expect(compared).toBeGreaterThan(10);
    expect(shown).toBeGreaterThan(0);
  });

  // The gesture helpers (related, create, add, naming, candidates) read the same answers from the server's model.
  describe("gestures", () => {
    const qn = (e: Element | undefined) => (e ? `${e.uri.slice(e.uri.lastIndexOf("/") + 1)}:${e.qualifiedName}` : undefined);
    const workspace = (ix: ModelIndex | ServerIndex): Element[] =>
      ix.uris().filter((u) => u.startsWith(WS)).flatMap((u) => {
        const walk = (e: Element): Element[] => [e, ...e.members.flatMap(walk)];
        return ix.getDocument(u)!.model.roots.flatMap(walk);
      }).filter((e) => e.qualifiedName !== undefined);
    const twin = (server: ServerIndex, w: Element): Element | undefined => server.findByQualifiedName(w.qualifiedName!).find((e) => e.uri === w.uri && e.kind === w.kind);

    it("related elements, names, candidates, relationship kinds and state actions agree", async () => {
      const server = await serverIndex();
      let related = 0, states = 0, pairs = 0;
      const els = workspace(ts);
      for (const w of els) {
        const g = twin(server, w);
        if (!g) continue;
        const items = (ix: ModelIndex | ServerIndex, e: Element) => relatedElements(ix, e).map((i) => [i.kind, qn(i.element), qn(i.relation)]);
        expect(items(server, g), w.qualifiedName).toEqual(items(ts, w));
        related += items(ts, w).length;
        if (w.owner && w.owner.qualifiedName) {
          const o = twin(server, w.owner)!;
          expect(defaultNameFor(server, o, "part"), w.qualifiedName).toBe(defaultNameFor(ts, w.owner, "part"));
          expect(nameProblem(w.name ?? "x", o, undefined, server)).toBe(nameProblem(w.name ?? "x", w.owner, undefined, ts));
        }
        const cands = (ix: ModelIndex | ServerIndex, e: Element) => typeCandidates(ix, e, "").map((c) => c.qualifiedName).sort();
        expect(cands(server, g)).toEqual(cands(ts, w));
        if (w.kind.startsWith("state")) {
          for (const k of ["entry", "do", "exit"] as const) expect(stateActionOf(server, g, k), w.qualifiedName).toBe(stateActionOf(ts, w, k));
          states++;
        }
      }
      for (const a of els.slice(0, 40)) for (const b of els.slice(0, 40)) {
        const [ga, gb] = [twin(server, a), twin(server, b)];
        if (!ga || !gb) continue;
        const kinds = (ix: ModelIndex | ServerIndex, x: Element, y: Element) => relationshipKinds(ix, x, y, { deep: true }).map((k) => [k.kind, k.valid, k.reason]);
        expect(kinds(server, ga, gb)).toEqual(kinds(ts, a, b));
        pairs++;
      }
      expect(related).toBeGreaterThan(20);
      expect(states).toBeGreaterThan(0);
      expect(pairs).toBeGreaterThan(100);
    });

    it("fileRoots agree", async () => {
      const server = await serverIndex();
      for (const f of readdirSync(dir).filter((n) => n.endsWith(".sysml"))) {
        const [a, b] = [fileRoots(ts, `${WS}/${f}`), fileRoots(server, `${WS}/${f}`)];
        expect(b.ok, f).toBe(a.ok);
        if (a.ok && b.ok) expect(b.roots.map(qn), f).toEqual(a.roots.map(qn));
      }
    });

    it("creating a diagram and adding elements give the same documents", async () => {
      const server = await serverIndex();
      const sourceOf = makeSourceMapper(WS);
      let made = 0;
      for (const w of workspace(ts)) {
        if (w.owner || !w.qualifiedName) continue;
        for (const kind of ["general", "interconnection", "stateTransition", "actionFlow", "requirements"] as const) {
          const run = (ix: ModelIndex | ServerIndex) => { try { return createDiagram(ix, w.qualifiedName!, kind, { sourceOf }); } catch (e) { return String(e); } };
          const want = run(ts);
          expect(run(server), `${w.qualifiedName} ${kind}`).toEqual(want);
          if (typeof want !== "string") made++;
        }
      }
      expect(made).toBeGreaterThan(0);
      const some = workspace(ts).filter((e) => e.owner && e.name).slice(0, 15);
      const base = createDiagram(ts, workspace(ts).find((e) => !e.owner)!.qualifiedName!, "general", { sourceOf });
      const want = addElements(base, ts, some, { sourceOf });
      const got = addElements(base, server, some.map((e) => twin(server, e)!), { sourceOf });
      expect(got.doc).toEqual(want.doc);
    });

    it("show related and member choices on every node of every diagram agree", async () => {
      const server = await serverIndex();
      const sourceOf = makeSourceMapper(WS);
      const all = new Set<RelatedKind>(["specialization", "typing", "ownership", "connection", "flow", "satisfy", "verify", "derivation"]);
      let nodes = 0, added = 0;
      for (const f of readdirSync(dir).filter((n) => n.endsWith(".sysmld"))) {
        const r = parseDiagram(readFileSync(path.join(dir, f), "utf8"));
        if (!r.ok) continue;
        const opts = { sourceOf, diagramUri: `${WS}/${f}` };
        for (const n of r.doc.nodes) {
          const names = (ix: ModelIndex | ServerIndex) => missingRelated(r.doc, ix, n.id, opts).map((i) => [i.kind, qn(i.element)]);
          expect(names(server), `${f} ${n.id}`).toEqual(names(ts));
          const rel = [displayRelated(r.doc, ts, n.id, all, opts), displayRelated(r.doc, server, n.id, all, opts)] as const;
          expect(rel[1], `${f} ${n.id}`).toEqual(rel[0]);
          const choices = (ix: ModelIndex | ServerIndex) => memberChoices(r.doc, ix, n.id, opts).map(({ element, ...c }) => ({ ...c, el: qn(element) }));
          expect(choices(server), `${f} ${n.id}`).toEqual(choices(ts));
          nodes++;
          added += rel[0].added;
        }
      }
      expect(nodes).toBeGreaterThan(10);
      expect(added).toBeGreaterThan(0);
    });
  });
});
