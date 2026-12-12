import { existsSync, readFileSync, readdirSync } from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { ModelIndex, loadLibrary } from "../model/index.js";
import { ServerIndex, type DocumentsResult } from "../client/server-index.js";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { RequirementsController } from "./controller.js";
import { allDerivations } from "./relations.js";
import { matrixToCsv, matrixToMarkdown } from "./matrix.js";
import { buildState, scopeRoot } from "./view-model.js";
import type { RequirementsScope } from "./protocol.js";

/**
 * The requirements editor on the server's model (#620): the document, matrix and table of every `test/fixtures/requirements` model,
 * built from a `ServerIndex` that is fed the Rust server's own `model/documents` answer, equal the ones the TypeScript index gives.
 * The answer is the committed snapshot `rust-documents.snapshot.json`, written by the `documents_snapshot_for_the_requirements_tests`
 * test of `crates/sysml-ls` (`UPDATE_DOCUMENTS_SNAPSHOT=1 cargo test -p sysml-ls --test model documents_snapshot_for_the_requirements`).
 */

const dirs = [path.resolve(import.meta.dirname, "../../test/fixtures/requirements"), path.resolve(import.meta.dirname, "testdata")];
const snapshot = path.resolve(import.meta.dirname, "rust-documents.snapshot.json");
const WS = "file:///ws";
const sources = dirs.flatMap((d) => readdirSync(d).filter((n) => n.endsWith(".sysml")).map((n) => path.join(d, n)));
const files = sources.map((p) => path.basename(p));

const ts = new ModelIndex();
loadLibrary(ts, path.resolve(import.meta.dirname, "../../fixtures/sysml-v2-release/sysml.library"));
ts.setDocument("sysml-library:///DocumentAnnotations.sysml", readFileSync(path.join(import.meta.dirname, "DocumentAnnotations.sysml"), "utf8"));
for (const p of sources) ts.setDocument(`${WS}/${path.basename(p)}`, readFileSync(p, "utf8"));

if (!existsSync(snapshot)) throw new Error(`missing ${snapshot}: run UPDATE_DOCUMENTS_SNAPSHOT=1 cargo test -p sysml-ls --test model documents_snapshot_for_the_requirements`);
const snap = JSON.parse(readFileSync(snapshot, "utf8")) as DocumentsResult;

async function serverIndex(): Promise<ServerIndex> {
  const s = new ServerIndex({ request: <T>() => Promise.resolve(snap as unknown as T), onChanged: () => () => {} }, { key: (u) => u, include: () => true });
  await s.ready;
  return s;
}

describe("requirements views on the server's model (sysml.core rust)", () => {
  it("document, matrix and table equal the TypeScript index's for every requirements fixture, by file and by package", async () => {
    const server = await serverIndex();
    const scopes: RequirementsScope[] = [];
    for (const f of files) {
      scopes.push({ kind: "file", uri: `${WS}/${f}` });
      for (const r of ts.getDocument(`${WS}/${f}`)!.model.roots) if (r.kind === "package" && r.qualifiedName) scopes.push({ kind: "package", qualifiedName: r.qualifiedName });
    }
    let requirements = 0, rows = 0, sections = 0;
    for (const scope of scopes) {
      const want = buildState(ts, scope);
      const got = buildState(server, scope);
      expect(got, JSON.stringify(scope)).toEqual(want);
      requirements += want.table.rows.length;
      rows += want.matrix?.rows.length ?? 0;
      sections += want.document?.sections.length ?? 0;
      if (want.matrix) {
        const cols = want.matrix.attributeColumns ?? [];
        expect(matrixToCsv(got.matrix!.rows, cols)).toBe(matrixToCsv(want.matrix.rows, cols));
        expect(matrixToMarkdown(got.matrix!.rows, cols)).toBe(matrixToMarkdown(want.matrix.rows, cols));
      }
    }
    expect(requirements).toBeGreaterThan(10);
    expect(rows).toBeGreaterThan(10);
    expect(sections).toBeGreaterThan(3);
    // Satisfy, verify and verification-method links are among what was compared.
    const all = JSON.stringify(scopes.map((s) => buildState(server, s).matrix?.rows));
    expect(all).toContain("verifiedBy");
    expect(all).toContain("satisfiedBy");
  });

  it("derivations resolve alike: named and crossed ends, imports, aliases and paths", async () => {
    const server = await serverIndex();
    const pairs = (ix: ModelIndex | ServerIndex) =>
      allDerivations(ix, [`${WS}/derivation-ends.sysml`]).map((d) => [d.original?.target?.qualifiedName, d.derived.map((x) => x.target?.qualifiedName)]);
    const want = pairs(ts);
    expect(want).toEqual([
      ["DerivationEnds::Named::r1", ["DerivationEnds::Named::r2"]],
      ["DerivationEnds::Crossed::a", ["DerivationEnds::Crossed::b"]],
      ["DerivationEnds::Base::baseReq", ["DerivationEnds::Reached::local"]],
      ["DerivationEnds::Base::otherReq", ["DerivationEnds::Reached::local"]],
      ["DerivationEnds::Base::baseReq", ["DerivationEnds::Named::r2"]],
    ]);
    expect(pairs(server)).toEqual(want);
  });

  it("the scope root is the same element by qualified name", async () => {
    const server = await serverIndex();
    const scope: RequirementsScope = { kind: "package", qualifiedName: "VehicleSpec" };
    expect(scopeRoot(server, scope)?.qualifiedName).toBe(scopeRoot(ts, scope)?.qualifiedName);
  });
});

describe("the requirements controller without a reader (sysml.core default)", () => {
  it("edits against the TypeScript index alone", async () => {
    const host = new FakeHost();
    host.addDocument("file:///w/spec.sysml", "package Spec {\n  requirement <'R1'> massLimit {\n    doc /* The mass shall be small. */\n  }\n}\n");
    const ctl = new RequirementsController(
      new ModelService(host),
      host.index,
      { confirm: async () => true, pickOne: async () => undefined, pickMany: async () => undefined, pickVerification: async () => undefined, inputName: async () => undefined, report: () => {} },
      { revealInTree: () => {}, goToText: () => {}, showInDiagram: () => {} },
      () => "Spec",
    );
    const r = await ctl.handle({ type: "setCell", qn: "Spec::massLimit", field: "name", value: "massCap", expected: "massLimit" });
    expect(r.ok).toBe(true);
    expect(buildState(host.index, { kind: "package", qualifiedName: "Spec" }).table.rows.map((x) => x.name)).toEqual(["massCap"]);
  });
});
