import { describe, expect, it } from "vitest";
import type { Box, Pt } from "./geometry.js";
import { endsAlongSide, separateEndLegs, spreadEnds, squareEnds, type SpreadItem } from "./routing.js";
import { putEnd } from "./snap.js";
import { portLabelPlace } from "./svg.js";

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

describe("port and pin labels keep off lines, text and nodes (issue 873)", () => {
  const owner: Box = { x: 100, y: 100, w: 300, h: 150 };
  const port: Box = { x: 93, y: 170, w: 14, h: 14 };
  const line: Pt[] = [{ x: 107, y: 177 }, { x: 300, y: 177 }];
  it("a label goes inside the owner, beside the port", () => {
    const p = portLabelPlace(port, owner, 60);
    expect(p.anchor).toBe("start");
    expect(p.box.x).toBeGreaterThanOrEqual(port.x + port.w);
  });
  it("a line at the port's height, or the owner's text, moves the label outside", () => {
    for (const p of [portLabelPlace(port, owner, 60, [line]), portLabelPlace(port, owner, 60, [], [{ x: 110, y: 170, w: 120, h: 13 }])]) {
      expect(p.anchor).toBe("end");
      expect(p.box.x + p.box.w).toBeLessThanOrEqual(port.x);
    }
  });
  it("with a line inside and a node outside the label sits inside, off the line's height", () => {
    const p = portLabelPlace(port, owner, 60, [line], [{ x: 20, y: 160, w: 60, h: 40 }]);
    expect(p.anchor).toBe("start");
    expect(p.box.y > 177 || p.box.y + p.box.h < 177).toBe(true);
  });
});

describe("a line meets its node square to the side (issue 873)", () => {
  const tgt: Box = { x: 180, y: 723, w: 174, h: 68 };
  it("a straight line whose start moves to the vertex of a diamond still enters the target from above", () => {
    const r = putEnd([{ x: 267, y: 566 }, { x: 267, y: 723 }], true, { x: 254, y: 546 }, "L");
    expect(r[r.length - 1]).toEqual({ x: 267, y: 723 });
    expect(r[r.length - 2]!.x).toBe(267);
    expect(endsAlongSide(r, { x: 254, y: 526, w: 40, h: 40 }, tgt)).toBe(false);
  });
  it("squareEnds moves a last leg off the side it runs along", () => {
    const src: Box = { x: 81, y: 110, w: 121, h: 46 }, t: Box = { x: 58, y: 420, w: 138, h: 46 };
    const pts = [{ x: 81, y: 154 }, { x: 58, y: 154 }, { x: 58, y: 459 }];
    expect(endsAlongSide(pts, src, t)).toBe(true);
    squareEnds([{ pts, src, tgt: t, ok: () => true }]);
    expect(pts).toEqual([{ x: 81, y: 154 }, { x: 42, y: 154 }, { x: 42, y: 459 }, { x: 58, y: 459 }]);
  });
  it("a vertical line on a corner is square", () => {
    expect(endsAlongSide([{ x: 180, y: 600 }, { x: 180, y: 723 }], { x: 100, y: 500, w: 200, h: 100 }, tgt)).toBe(false);
  });
});

describe("lines from rows that face each other (issue 873)", () => {
  const items = () => [
    { pts: [{ x: 548, y: 222 }, { x: 743, y: 222 }, { x: 743, y: 164 }, { x: 937, y: 164 }], ok: () => true },
    { pts: [{ x: 937, y: 222 }, { x: 609, y: 222 }, { x: 609, y: 565 }, { x: 281, y: 565 }], ok: () => true },
  ];
  it("one bends before the other begins", () => {
    const its = items();
    separateEndLegs(its);
    expect(its[0]!.pts[1]!.x).toBeLessThan(its[1]!.pts[1]!.x);
    expect(its.map((i) => i.pts[0])).toEqual(items().map((i) => i.pts[0]));
  });
  it("a locked line stays", () => {
    const its = items().map((i) => ({ ...i, locked: true }));
    separateEndLegs(its);
    expect(its.map((i) => i.pts)).toEqual(items().map((i) => i.pts));
  });
});
