import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { modelOf } from "../../test/support/model.js";
import { buildAv2, buildOv5a } from "./tables/index.js";
import { renderMarkdown } from "./render.js";
import { cleanTitle } from "./generate.js";
import { writeDocument } from "./document.js";
import { messageLabel } from "../diagram/view-model.js";

const LIB = readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8");
const load = async (src: string) => {
  const ix = await modelOf({ ["file:///DoDAF.sysml"]: LIB, ["file:///M.sysml"]: src });
  return { ix, root: ix.findByQualifiedName("M")[0]! };
};

describe("AV-2 content (#578, #584, #587)", () => {
  it("lists a data item's attributes", async () => {
    const { ix, root } = await load(`package M { item def Call { doc /* A call. */ attribute caller : String; attribute number; } }`);
    const t = buildAv2(ix, root);
    expect(t.columns).toEqual(["Name", "Kind", "Definition", "Attributes"]);
    expect(t.rows.find((r) => r[0] === "Call")).toEqual(["Call", "Data item", "A call.", "caller : String\nnumber"]);
    expect(renderMarkdown(t)).toContain("caller : String<br>number");
  });
  it("lists an untagged flow owned by a part, not one owned by an action", async () => {
    const { ix, root } = await load(`package M { item def X; part def P { part a; part b; flow f1 of X from a to b; } action def A { action s; action t; flow f2 of X from s to t; } }`);
    const rows = buildAv2(ix, root).rows;
    expect(rows.find((r) => r[0] === "f1")?.[1]).toBe("Flow");
    expect(rows.map((r) => r[0])).not.toContain("f2");
  });
  it("a usage without documentation uses its definition's, with no gap", async () => {
    const { ix, root } = await load(`package M { private import DoDAF::*; #System part def S { doc /* The S. */ } #System part s : S; }`);
    const t = buildAv2(ix, root);
    expect(t.rows.find((r) => r[0] === "s")?.[2]).toBe("The S.");
    expect(t.gaps).toEqual([]);
  });
  it("OV-5a falls back to the definition's documentation", async () => {
    const { ix, root } = await load(`package M { private import DoDAF::*; action def Do { doc /* Does it. */ } #OperationalActivity action top { action x : Do; } }`);
    expect(buildOv5a(ix, root).gaps.filter((g) => g.element?.endsWith("::x"))).toEqual([]);
  });
});

describe("document title (#601)", () => {
  it("folds line breaks and escapes a leading #", async () => {
    expect(cleanTitle("A\r\nB\n\nC")).toBe("A B C");
    expect(writeDocument(cleanTitle("# Hack\n## More"), [])).toBe("# \\# Hack ## More\n");
  });
  it("writeDocument uses the title it is given", async () => {
    expect(writeDocument("My Title", [])).toMatch(/^# My Title\n/);
  });
});

describe("sequence message labels (#585)", () => {
  it("shows the exact name and the payload type", async () => {
    expect(messageLabel("callDataMsg", "EmergencyCall")).toBe("callDataMsg : EmergencyCall");
    expect(messageLabel("reportIncident", "CallData")).toBe("reportIncident : CallData");
    expect(messageLabel("ping", undefined)).toBe("ping");
    expect(messageLabel("Msg", "T")).toBe("Msg : T");
  });
});
