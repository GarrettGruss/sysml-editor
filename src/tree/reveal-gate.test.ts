import { describe, expect, it } from "vitest";
import { RevealGate } from "./reveal-gate.js";

describe("RevealGate", () => {
  it("a newer reveal makes the older one stale", () => {
    const g = new RevealGate();
    const a = g.begin();
    expect(a.current()).toBe(true);
    const b = g.begin();
    expect(a.current()).toBe(false);
    expect(b.current()).toBe(true);
  });

  it("a user selection cancels every running reveal", () => {
    const g = new RevealGate();
    const a = g.begin();
    g.cancel();
    expect(a.current()).toBe(false);
  });

  it("the generation moves on every reveal and cancel", () => {
    const g = new RevealGate();
    const at = g.generation;
    g.cancel();
    expect(g.generation).not.toBe(at);
  });

  it("a reveal moves the generation by exactly one, so a sequence can tell whether anything came between", () => {
    const g = new RevealGate();
    const at = g.generation;
    g.begin();
    expect(g.generation).toBe(at + 1);
    g.cancel();
    expect(g.generation).not.toBe(at + 1);
  });

  it("tracks running reveals, ending each once", () => {
    const g = new RevealGate();
    const a = g.begin();
    const b = g.begin();
    expect(g.busy).toBe(true);
    a.end();
    a.end();
    expect(g.busy).toBe(true);
    b.end();
    expect(g.busy).toBe(false);
  });
});
