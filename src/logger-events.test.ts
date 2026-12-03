import { describe, expect, it } from "vitest";
import { formatEvent, logEvent, newId, noopLogger, relPath, startTimer } from "./logger";

describe("structured events", () => {
  const rec = () => {
    const lines: string[] = [];
    const l = { ...noopLogger, info: (m: string) => lines.push(m), debug: (m: string) => lines.push(m), trace: (m: string) => lines.push(m) };
    return { l, lines };
  };
  it("formats name id key=value and quotes values with spaces", () => {
    expect(formatEvent("diagram.open", { file: "a b.sysmld", nodes: 3, x: undefined, files: ["a.sysml", "b.sysml"] }, "d1")).toBe('diagram.open id=d1 file="a b.sysmld" nodes=3 files=a.sysml,b.sysml');
  });
  it("logs at the chosen level", () => {
    const { l, lines } = rec();
    logEvent(l, "trace", "diagram.hover", { el: "x" });
    expect(lines).toEqual(["diagram.hover el=x"]);
  });
  it("makes distinct ids", () => {
    expect(newId("d")).not.toBe(newId("d"));
  });
  it("relativizes paths", () => {
    expect(relPath("file:///w/proj/src/a%20b.sysml", ["file:///w/proj"])).toBe("src/a b.sysml");
    expect(relPath("file:///other/a.sysml", ["file:///w/proj"])).toBe("/other/a.sysml");
  });
  it("timer logs ms at end", () => {
    const { l, lines } = rec();
    let t = 100;
    const timer = startTimer(l, "info", "model.index", { files: 2 }, undefined, () => t);
    t = 142;
    expect(timer.lap()).toBe(42);
    timer.end({ done: true });
    expect(lines).toEqual(["model.index files=2 done=true ms=42"]);
  });
});
