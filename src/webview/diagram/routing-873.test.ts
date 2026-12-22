import { describe, expect, it } from "vitest";
import type { Box, Pt } from "./geometry.js";
import { spreadEnds, type SpreadItem } from "./routing.js";

/** #873: a line ends perpendicular to the side it ends on, also where its end lies on a corner of the box. */
describe("spreadEnds at a corner (issue 873)", () => {
  const tgt: Box = { x: 267, y: 723, w: 150, h: 68 };
  const src = (x: number): Box => ({ x, y: 498, w: 120, h: 68 });
  const item = (x: number, sx: number): SpreadItem => ({ pts: [{ x, y: 566 }, { x, y: 723 }], src: src(sx), tgt });
  it("keeps a line that ends on the top-left corner vertical, ending on the top side", () => {
    const items = [item(267, 254), item(267, 230)];
    spreadEnds(items);
    for (const it of items) {
      const last = it.pts[it.pts.length - 1]!, prev = it.pts[it.pts.length - 2]!;
      expect(last.y).toBe(723);
      expect(prev.x).toBe(last.x);
      expect(prev.y).toBeLessThan(last.y);
    }
  });
  it("a lone line ending on the corner is left alone", () => {
    const items = [item(267, 254)];
    const before: Pt[] = items[0]!.pts.map((p) => ({ ...p }));
    spreadEnds(items);
    expect(items[0]!.pts).toEqual(before);
  });
});

import { portLabelPlace } from "./svg.js";

describe("port and pin labels keep off lines and nodes (issue 873)", () => {
  const owner: Box = { x: 100, y: 100, w: 300, h: 150 };
  const port: Box = { x: 93, y: 170, w: 14, h: 14 };
  it("a port label goes inside the owner, beside the port", () => {
    const p = portLabelPlace(false, port, owner, 60);
    expect(p.anchor).toBe("start");
    expect(p.box.x).toBeGreaterThanOrEqual(port.x + port.w);
  });
  it("a binding line along the port's height moves the label outside the owner", () => {
    const line: Pt[] = [{ x: 107, y: 177 }, { x: 300, y: 177 }];
    const p = portLabelPlace(false, port, owner, 60, [line]);
    expect(p.anchor).toBe("end");
    expect(p.box.x + p.box.w).toBeLessThanOrEqual(port.x);
  });
  it("a pin label goes outside first, off the owner's own text", () => {
    const p = portLabelPlace(true, port, owner, 40);
    expect(p.anchor).toBe("end");
  });
  it("a node on the outer side sends a pin label back inside", () => {
    const p = portLabelPlace(true, port, owner, 40, [], [{ x: 20, y: 160, w: 60, h: 40 }]);
    expect(p.anchor).toBe("start");
  });
});

import { pickSides } from "./snap.js";

describe("snap sides never face away from the other end (issue 873)", () => {
  it("five lines to nodes on the right and above share facing points instead of leaving by the left side", () => {
    const box: Box = { x: 20, y: 300, w: 280, h: 100 };
    const ends = [{ x: 700, y: 80 }, { x: 420, y: 200 }, { x: 420, y: 300 }, { x: 900, y: 360 }, { x: 800, y: 380 }].map((toward, i) => ({ id: `e${i}`, outgoing: true, toward }));
    const sides = pickSides("ellipse", box, ends);
    expect([...sides.values()]).not.toContain("L");
  });
});
