import { existsSync, readFileSync, readdirSync } from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { ModelIndex } from "../model/index.js";
import { ServerIndex, type DocumentsResult } from "../client/server-index.js";
import { parseDiagram } from "./format.js";
import { DiagramState, refresh } from "./session.js";
import { shownIn } from "./shown-in.js";
import { makeSourceMapper } from "./resolve.js";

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
});
