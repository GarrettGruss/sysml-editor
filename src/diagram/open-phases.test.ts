import { describe, expect, it } from "vitest";
import { formatEvent, noopLogger } from "../logger.js";
import { OpenPhases } from "./open-phases.js";

describe("open phases", () => {
  it("splits the open into phases that sum to total_ms", () => {
    let t = 1000;
    const p = new OpenPhases(() => t);
    t = 1010; p.mark("model");
    t = 1030; p.mark("resolved");
    t = 1031; p.mark("posted");
    t = 1450;
    const f = p.fields();
    expect(f).toEqual({ model_ms: 10, resolve_ms: 20, post_ms: 1, webview_ms: 419, total_ms: 450 });
    expect(Number(f.model_ms) + Number(f.resolve_ms) + Number(f.post_ms) + Number(f.webview_ms)).toBe(f.total_ms);
  });
  it("ignores a milestone reached after ready, and a repeated one", () => {
    let t = 0;
    const p = new OpenPhases(() => t);
    t = 5; p.mark("model"); t = 9; p.mark("model");
    t = 20;
    const f = p.fields();
    t = 30; p.mark("resolved");
    expect(f).toEqual({ model_ms: 5, resolve_ms: 0, post_ms: 0, webview_ms: 15, total_ms: 20 });
  });
  it("is logged as one line with the breakdown and total_ms", () => {
    let t = 0;
    const p = new OpenPhases(() => t);
    t = 4; p.mark("model"); t = 7;
    expect(formatEvent("diagram.open webview-ready", { file: "d.sysmld", ...p.fields() }, "d1")).toBe(
      "diagram.open webview-ready id=d1 file=d.sysmld model_ms=4 resolve_ms=0 post_ms=0 webview_ms=3 total_ms=7");
    void noopLogger;
  });
});

describe("open phases lag", () => {
  it("reports lag_ms only when the event loop is monitored", async () => {
    const p = new OpenPhases(undefined, true);
    const end = performance.now() + 120;
    while (performance.now() < end) { /* block the loop */ }
    await new Promise((r) => setTimeout(r, 60));
    expect(Number(p.fields().lag_ms)).toBeGreaterThanOrEqual(80);
    expect(new OpenPhases(() => 0).fields()).not.toHaveProperty("lag_ms");
  });
});
