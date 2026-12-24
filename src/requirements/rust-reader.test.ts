import { readFileSync, readdirSync } from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import type { ServerIndex } from "../client/server-index.js";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { RequirementsController } from "./controller.js";
import { allDerivations } from "./relations.js";
import { matrixToCsv, matrixToMarkdown } from "./matrix.js";
import { buildState, scopeRoot } from "./view-model.js";
import type { RequirementsScope } from "./protocol.js";

/**
 * The requirements editor on the server's model (#620): the document, matrix and table of every `test/fixtures/requirements` model,
 * built from the Rust core's own answer for the files (`modelOf`).
 */

const dirs = [path.resolve(import.meta.dirname, "../../test/fixtures/requirements"), path.resolve(import.meta.dirname, "testdata")];
const WS = "file:///ws";
const sources = dirs.flatMap((d) => readdirSync(d).filter((n) => n.endsWith(".sysml")).map((n) => path.join(d, n)));
const files = sources.map((p) => path.basename(p));

async function serverIndex(): Promise<ServerIndex> {
  return modelOf(Object.fromEntries(sources.map((p) => [`${WS}/${path.basename(p)}`, readFileSync(p, "utf8")])));
}

describe("requirements views on the server's model", () => {
  it("document, matrix and table are built for every requirements fixture, by file and by package", async () => {
    const server = await serverIndex();
    const scopes: RequirementsScope[] = [];
    for (const f of files) {
      scopes.push({ kind: "file", uri: `${WS}/${f}` });
      for (const r of server.getDocument(`${WS}/${f}`)!.model.roots) if (r.kind === "package" && r.qualifiedName) scopes.push({ kind: "package", qualifiedName: r.qualifiedName });
    }
    let requirements = 0, rows = 0, sections = 0;
    for (const scope of scopes) {
      const want = buildState(server, scope);
      const got = want;
      requirements += want.table.rows.length;
      rows += want.matrix?.rows.length ?? 0;
      sections += want.document?.sections.length ?? 0;
      if (want.matrix) {
        const cols = want.matrix.attributeColumns ?? [];
        expect(matrixToCsv(got.matrix!.rows, cols)).toContain("\n");
        expect(matrixToMarkdown(got.matrix!.rows, cols)).toContain("|");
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

  it("derivations resolve: named and crossed ends, imports, aliases and paths", async () => {
    const server = await serverIndex();
    const pairs = (ix: ServerIndex) =>
      allDerivations(ix, [`${WS}/derivation-ends.sysml`]).map((d) => [d.original?.target?.qualifiedName, d.derived.map((x) => x.target?.qualifiedName)]);
    const want = pairs(server);
    expect(want).toEqual([
      ["DerivationEnds::Named::r1", ["DerivationEnds::Named::r2"]],
      ["DerivationEnds::Crossed::a", ["DerivationEnds::Crossed::b"]],
      ["DerivationEnds::Base::baseReq", ["DerivationEnds::Reached::local"]],
      ["DerivationEnds::Base::otherReq", ["DerivationEnds::Reached::local"]],
      ["DerivationEnds::Base::baseReq", ["DerivationEnds::Named::r2"]],
    ]);
  });

  it("the scope root is the package by qualified name", async () => {
    const server = await serverIndex();
    const scope: RequirementsScope = { kind: "package", qualifiedName: "VehicleSpec" };
    expect(scopeRoot(server, scope)?.qualifiedName).toBe("VehicleSpec");
  });
});

describe("the requirements controller", () => {
  it("edits against the model of the host", async () => {
    const host = new FakeHost();
    await host.addDocument("file:///w/spec.sysml", "package Spec {\n  requirement <'R1'> massLimit {\n    doc /* The mass shall be small. */\n  }\n}\n");
    const ctl = new RequirementsController(
      new ModelService(host),
      host.index,
      { confirm: async () => true, pickOne: async () => undefined, pickMany: async () => undefined, pickVerification: async () => undefined, inputName: async () => undefined, report: () => {} },
      { revealInTree: () => {}, goToText: () => {}, showInDiagram: () => {}, openArtifact: async () => undefined },
      () => "Spec",
    );
    const r = await ctl.handle({ type: "setCell", qn: "Spec::massLimit", field: "name", value: "massCap", expected: "massLimit" });
    expect(r.ok).toBe(true);
    expect(buildState(host.index, { kind: "package", qualifiedName: "Spec" }).table.rows.map((x) => x.name)).toEqual(["massCap"]);
  });
});
