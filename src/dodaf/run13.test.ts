import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ModelIndex } from "../model/index.js";
import { buildAv2, buildOv5a, buildSv5a } from "./tables/index.js";

const dir = join(__dirname, "../../test/fixtures/dodaf-run13");
const index = new ModelIndex();
index.setDocument("file:///w/DoDAF.sysml", readFileSync(join(dir, "DoDAF.sysml"), "utf8"));
index.setDocument("file:///w/Model.sysml", readFileSync(join(dir, "Model.sysml"), "utf8"));
const root = index.findByQualifiedName("Model")[0]!;

describe("#228 run 13 tables", () => {
  it("OV-5a shows the tagged definition, usage name in parentheses", () => {
    const levels = buildOv5a(index, root).rows.map((r) => r[1]);
    expect(levels).toEqual(["HandleEmergency", "  AnswerCall (answer)", "  CaptureIncidentDetails (capture)", "  SelectResponder (select)", "  DispatchResponder (dispatch)", "  TrackResponse (track)"]);
  });
  it("SV-5a rows are the tagged definitions", () => {
    const t = buildSv5a(index, root);
    expect(t.rows.map((r) => r[0])).toEqual(["AnswerCall", "CaptureIncidentDetails", "DispatchResponder", "SelectResponder", "TrackResponse"]);
    expect(t.gaps).toEqual([]);
  });
  it("AV-2 omits wiring-only part defs and their flows", () => {
    const names = buildAv2(index, root).rows.map((r) => r[0]);
    expect(names).not.toContain("Model::DispatchSystems");
    expect(names).not.toContain("Model::OperationalNodes");
    expect(names).not.toContain("Model::DispatchSystems::callData");
    expect(names).toContain("Model::OperationalNodes::reportEmergency");
  });
});
