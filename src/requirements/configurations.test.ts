import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { RequirementsController } from "./controller.js";
import { buildConfigurations } from "./configurations.js";
import { buildState } from "./view-model.js";
import { parseIntent } from "./intent-guard.js";

const URI = "file:///w/m.sysml";
const MODEL = `package P {
    attribute def Mass;
    part def Cylinder;
    part def Engine { part cylinder : Cylinder[4]; attribute mass : Mass = 120; }
    variation part def Choices :> Engine { variant part four; variant part six; }
    part def Vehicle { part engine : Engine; }
    abstract part family : Vehicle {
        variation part :>> engine : Choices;
        variation part gearbox { variant part manual; variant part automatic; }
    }
    part config :> family;
    part chosen :> family { part :>> engine = engine::six; }
}
`;
const editable = () => true;
const ix = await modelOf({ [URI]: MODEL }, { library: false });
const releaseText = readFileSync(new URL("../../fixtures/sysml-v2-release/sysml/src/examples/Variability Examples/VehicleVariabilityModel.sysml", import.meta.url), "utf8");
const releaseModel = await modelOf({ "file:///w/v.sysml": releaseText });
function setup() {
  return { ix, q: (qn: string) => ix.findByQualifiedName(qn)[0]! };
}

describe("buildConfigurations", () => {
  test("one row per feature path of a usage, variation points with their variants", () => {
    const { ix, q } = setup();
    const t = buildConfigurations(ix, q("P::config"), editable);
    const paths = t.rows.map((r) => r.path);
    expect(paths).toEqual(expect.arrayContaining(["engine", "gearbox", "engine.cylinder", "engine.mass"]));
    expect(new Set(paths).size).toBe(paths.length);
    const engine = t.rows.find((r) => r.path === "engine")!;
    expect(engine).toMatchObject({ variation: true, variants: ["four", "six"], canChoose: true });
    expect(engine.choice).toBeUndefined();
    expect(t.rows.find((r) => r.path === "gearbox")).toMatchObject({ variation: true, variants: ["manual", "automatic"] });
    expect(t.rows.find((r) => r.path === "engine.mass")).toMatchObject({ kind: "attribute", value: "120", variation: false });
    expect(t.variations).toBe(2);
    expect(t.isUsage).toBe(true);
  });
  test("shows the variant the root chooses", () => {
    const { ix, q } = setup();
    const t = buildConfigurations(ix, q("P::chosen"), editable);
    expect(t.rows.find((r) => r.path === "engine")).toMatchObject({ choice: "six", canChoose: true });
    expect(t.rows.find((r) => r.path === "gearbox")!.choice).toBeUndefined();
  });
  test("a definition lists its variation points but cannot choose", () => {
    const { ix, q } = setup();
    const t = buildConfigurations(ix, q("P::Vehicle"), editable);
    expect(t.isUsage).toBe(false);
    expect(t.rows.map((r) => r.path)).toContain("engine");
    expect(t.rows.every((r) => !r.canChoose)).toBe(true);
    const f = buildConfigurations(ix, q("P::family"), editable);
    expect(f.rows.find((r) => r.path === "gearbox")).toMatchObject({ variation: true, canChoose: true });
  });
  test("a read-only file cannot choose", () => {
    const { ix, q } = setup();
    const t = buildConfigurations(ix, q("P::config"), () => false);
    expect(t.editable).toBe(false);
    expect(t.rows.filter((r) => r.variation).every((r) => !r.canChoose && r.reason)).toBe(true);
  });
  test("reads the example model of the release", () => {
    const ix = releaseModel;
    const root = ix.findByQualifiedName("VehicleVariabilityModel::'100% Model'::vehicle4Cyl")[0];
    expect(root, "vehicle4Cyl").toBeDefined();
    const t = buildConfigurations(ix, root!, editable);
    expect(t.rows.find((r) => r.path === "engine")).toMatchObject({ variation: true, choice: "'4cylEngine'".replace(/'/g, "") });
    expect(t.rows.find((r) => r.path === "transmission")).toMatchObject({ variation: true, choice: "manualTransmission" });
  });
});

describe("the setVariant intent", () => {
  async function controller() {
    const host = new FakeHost();
    await host.addDocument(URI, MODEL);
    const service = new ModelService(host);
    const ui = { confirm: async () => true, pickOne: async () => undefined, pickMany: async () => undefined, pickVerification: async () => undefined, inputName: async () => undefined, report: () => {} };
    const ctl = new RequirementsController(service, host.index, ui, { revealInTree: () => {}, goToText: () => {}, showInDiagram: () => {}, openArtifact: async () => undefined }, () => "P::config");
    const row = (path: string) => buildState(host.index, { kind: "configurations", qualifiedName: "P::config" }).configurations!.rows.find((r) => r.path === path)!;
    return { host, ctl, row };
  }
  test("choosing and clearing a variant is a model edit, saved at once", async () => {
    const { host, ctl, row } = await controller();
    expect((await ctl.handle({ type: "setVariant", rootQn: "P::config", point: "engine", variant: "four" })).ok).toBe(true);
    expect(host.disk.get(URI)).toContain("part config :> family");
    expect(host.disk.get(URI)).toContain(":>> engine = engine::four");
    expect(row("engine").choice).toBe("four");
    expect(host.applied).toHaveLength(1);
    expect((await ctl.handle({ type: "setVariant", rootQn: "P::config", point: "engine" })).ok).toBe(true);
    expect(row("engine").choice).toBeUndefined();
  });
  test("refuses a variant that is not one, a point that is not a variation and a definition", async () => {
    const { host, ctl } = await controller();
    expect((await ctl.handle({ type: "setVariant", rootQn: "P::config", point: "engine", variant: "nine" })).ok).toBe(false);
    expect((await ctl.handle({ type: "setVariant", rootQn: "P::config", point: "engine.cylinder", variant: "x" })).ok).toBe(false);
    expect((await ctl.handle({ type: "setVariant", rootQn: "P::Vehicle", point: "engine", variant: "four" })).ok).toBe(false);
    expect(host.applied).toHaveLength(0);
    expect(host.disk.get(URI)).toBe(MODEL);
  });
  test("the intent is shape-checked", () => {
    expect(parseIntent({ type: "setVariant", rootQn: "P::config", point: "engine", variant: "four" }).ok).toBe(true);
    expect(parseIntent({ type: "setVariant", rootQn: "P::config" }).ok).toBe(false);
    expect(parseIntent({ type: "setVariant", rootQn: "P::config", point: "e", variant: 3 }).ok).toBe(false);
  });
});
