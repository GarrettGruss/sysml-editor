import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ModelIndex } from "../model/index.js";
import { buildAv2, buildOv4, buildSv5a } from "./tables/index.js";

const dir = join(__dirname, "../../test/fixtures/dodaf-run20");
const index = new ModelIndex();
index.setDocument("file:///w/DoDAF.sysml", readFileSync(join(dir, "DoDAF.sysml"), "utf8"));
index.setDocument("file:///w/model.sysml", readFileSync(join(dir, "model.sysml"), "utf8"));
const root = index.findByQualifiedName("Model")[0]!;

describe("run 20 (#264)", () => {
  it("SV-5a counts allocations to untagged steps of a tagged container", () => {
    const t = buildSv5a(index, root);
    expect(t.gaps.filter((g) => g.view === "SV-5a" && g.message.includes("allocated"))).toEqual([]);
    expect(t.rows.map((r) => r[0]).join(" ")).toContain("answerCall");
  });
  it("AV-2 rows are sorted by name", () => {
    const names = buildAv2(index, root).rows.map((r) => r[0]!);
    expect(names).toEqual(["CadSystem","callData","CallHandling","CallSystem","CallTaker","CreateIncident","DeliverOrder","Dispatcher","DispatchOrder","DispatchWithinSixtySeconds","EmergencyCall","EmergencyResponse","EmergencySystem","FieldServices","HandleEmergency","incidentData","IncidentReport","MobileTerminal","Model","Model::DispatchSystems::orderData","Model::DispatchSystems::statusData","Model::OperationalNodes::orderData","Model::OperationalNodes::statusData","NenaI3","Psap","ReceiveCallData","RecommendUnit","Responder","ResponderDispatch","StatusUpdate"]);
  });
  it("OV-4 shows usage : Type", () => {
    expect(buildOv4(index, root).rows.map((r) => r[1]).some((n) => /\w+ : \w+/.test(n!))).toBe(true);
  });
});
