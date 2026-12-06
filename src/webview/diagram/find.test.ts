import { describe, expect, it } from "vitest";
import { centreOn, findKeyAction, findMatches, findStatus, stepMatch } from "./find.js";

const nodes = [
  { id: "a", label: "Vehicle" },
  { id: "b", label: "engine", keyword: "«part»" },
  { id: "c", label: "Engine2" },
  { id: "d", label: "wheel" },
];

describe("find in diagram", () => {
  it("matches labels ignoring case, in diagram order", () => {
    expect(findMatches(nodes, "engine")).toEqual(["b", "c"]);
    expect(findMatches(nodes, "  ENGINE ")).toEqual(["b", "c"]);
    expect(findMatches(nodes, "zzz")).toEqual([]);
    expect(findMatches(nodes, "")).toEqual([]);
  });
  it("does not match the keyword", () => {
    expect(findMatches(nodes, "part")).toEqual([]);
  });
  it("steps next and previous with wrap-around", () => {
    expect(stepMatch(2, -1, 1)).toBe(0);
    expect(stepMatch(2, 0, 1)).toBe(1);
    expect(stepMatch(2, 1, 1)).toBe(0);
    expect(stepMatch(2, 0, -1)).toBe(1);
    expect(stepMatch(2, -1, -1)).toBe(1);
    expect(stepMatch(0, -1, 1)).toBe(-1);
  });
  it("Enter twice reaches the second match; Shift+Enter goes back; Escape closes", () => {
    const m = findMatches(nodes, "engine");
    let cur = -1;
    for (let i = 0; i < 2; i++) if (findKeyAction({ key: "Enter" }) === "next") cur = stepMatch(m.length, cur, 1);
    expect(m[cur]).toBe("c");
    expect(findKeyAction({ key: "Enter", shiftKey: true })).toBe("previous");
    expect(findKeyAction({ key: "Escape" })).toBe("close");
    expect(findKeyAction({ key: "a" })).toBeUndefined();
  });
  it("centres a box at the centre of the canvas, keeping the zoom", () => {
    const v = centreOn({ x: 100, y: 50, w: 40, h: 20 }, { w: 800, h: 600 }, 2);
    expect(v).toEqual({ k: 2, x: 400 - 120 * 2, y: 300 - 60 * 2 });
  });
  it("reports the position", () => {
    expect(findStatus(3, 1, "x")).toBe("2 of 3");
    expect(findStatus(0, -1, "x")).toBe("No matches");
    expect(findStatus(0, -1, " ")).toBe("");
  });
});

describe("find among drawn nodes", () => {
  it("counts only the nodes it is given, so hidden nodes are left out by the caller", () => {
    const all = [{ id: "a", label: "engine" }, { id: "b", label: "engine hidden" }, { id: "c", label: "Engine2" }];
    const drawn = all.filter((n) => n.id !== "b");
    expect(findMatches(drawn, "engine")).toEqual(["a", "c"]);
  });
});
