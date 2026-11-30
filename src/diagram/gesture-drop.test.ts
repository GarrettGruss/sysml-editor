import { describe, expect, it } from "vitest";
import { runGestureReportingDrops } from "./gesture-drop";

describe("runGestureReportingDrops", () => {
  it("resolves when no model edit was dropped", async () => {
    await expect(runGestureReportingDrops("drop", () => 0, async () => ({}))).resolves.toBeUndefined();
  });
  it("throws when a model edit was dropped during the gesture", async () => {
    let n = 0;
    await expect(runGestureReportingDrops("drop", () => n, async () => { n++; return {}; })).rejects.toThrow(/not applied/);
  });
  it("throws the webview error", async () => {
    await expect(runGestureReportingDrops("drop", () => 0, async () => ({ error: "x" }))).rejects.toThrow(/failed in the webview: x/);
  });
});
