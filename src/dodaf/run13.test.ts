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
  it("AV-2 omits wiring-only part defs but lists their untagged system-level flows (#584)", () => {
    const names = buildAv2(index, root).rows.map((r) => r[0]);
    expect(names).not.toContain("Model::DispatchSystems");
    expect(names).not.toContain("Model::OperationalNodes");
    expect(names.filter((n) => /callData$/.test(n!)).length).toBeGreaterThan(0);
    expect(names).toContain("reportEmergency");
  });
});

describe("#228 review cases", () => {
  const load = (src: string) => {
    const ix = new ModelIndex();
    ix.setDocument("file:///w/DoDAF.sysml", readFileSync(join(dir, "DoDAF.sysml"), "utf8"));
    ix.setDocument("file:///w/M.sysml", src);
    return { ix, root: ix.findByQualifiedName("M")[0]! };
  };
  it("SV-5a keeps usage rows when a def has several usages, and gaps per usage", () => {
    const { ix, root: r } = load(`package M { private import DoDAF::*;
      #OperationalActivity action def OpAct { } #SystemFunction action def Fn { }
      action p { #OperationalActivity action a1 : OpAct; #OperationalActivity action a2 : OpAct; #SystemFunction action f : Fn; }
      allocate p.f to p.a1; }`);
    const t = buildSv5a(ix, r);
    expect(t.rows.map((x) => x[0])).toEqual(["OpAct (a1)", "OpAct (a2)"]);
    expect(t.gaps.map((g) => g.element)).toEqual([expect.stringContaining("a2")]);
  });
  it("SV-5a drops a usage whose definition is a container", () => {
    const { ix, root: r } = load(`package M { private import DoDAF::*;
      #OperationalActivity action def D { #OperationalActivity action sub; }
      #SystemFunction action fn; action p { #OperationalActivity action top : D; }
      allocate fn to D::sub; }`);
    expect(buildSv5a(ix, r).rows.map((x) => x[0])).not.toContain("D (top)");
  });
  it("AV-2 keeps a part def that has attributes", () => {
    const { ix, root: r } = load(`package M { private import DoDAF::*;
      #System part def S { }
      part def Vehicle { attribute mass : Real; part s : S; connect s to s; } }`);
    expect(buildAv2(ix, r).rows.map((x) => x[0])).toContain("Vehicle");
  });
});
