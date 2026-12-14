import { describe, expect, it } from "vitest";
import { generalizationTree, separateHeads, type TreeItem } from "./routing.js";

const parent = { x: 800, y: 120, w: 250, h: 100 };
const child = (y: number, h = 60): TreeItem => {
  const src = { x: 480, y, w: 240, h };
  return { src, pts: [{ x: 720, y: y + h / 2 }, { x: 800, y: 170 }] };
};

describe("separateHeads (#566, #586)", () => {
  it("gives each specialisation its own head and a lane of its own, with no shared segment", () => {
    const items = [child(20), child(130), child(260)];
    expect(separateHeads(items, parent)).toBe(true);
    const heads = items.map((it) => it.pts.at(-1)!);
    expect(new Set(heads.map((h) => h.y)).size).toBe(3);
    for (let i = 1; i < heads.length; i++) expect(Math.abs(heads[i]!.y - heads[i - 1]!.y)).toBeGreaterThanOrEqual(16);
    for (const it of items) {
      expect(it.pts.at(-1)!.x).toBe(800);
      it.pts.slice(1).forEach((q, i) => expect(q.x === it.pts[i]!.x || q.y === it.pts[i]!.y).toBe(true));
    }
    // No vertical segment of one line overlaps a vertical segment of another at the same x.
    const verts = items.flatMap((it, n) => it.pts.slice(1).map((q, i) => ({ n, x: q.x, p: it.pts[i]!, a: Math.min(q.y, it.pts[i]!.y), b: Math.max(q.y, it.pts[i]!.y) })).filter((s) => s.a !== s.b && s.p.x === s.x));
    for (const u of verts) for (const v of verts) if (u.n < v.n && u.x === v.x) expect(u.b <= v.a || v.b <= u.a).toBe(true);
  });

  it("runs a child straight across when its head meets its face", () => {
    const items = [child(130, 80), child(20)];
    expect(separateHeads(items, parent)).toBe(true);
    expect(items.some((it) => it.pts.length === 2)).toBe(true);
  });

  it("leaves children above or below the parent to the tree", () => {
    const items = [child(20), child(130)];
    items.forEach((it) => { it.src.x = 820; });
    expect(separateHeads(items, parent)).toBe(false);
  });

  it("starts every line on the face of its child that looks at the parent", () => {
    const items = [child(20), child(130)];
    items[0]!.pts[0] = { x: 600, y: 50 };
    expect(separateHeads(items, parent)).toBe(true);
    items.forEach((it) => expect(it.pts[0]!.x).toBe(720));
  });

  it("never leaves two lines touching, even when a straight-across line meets another lane", () => {
    const items = [child(20, 30), child(-10, 400), child(300, 30)];
    if (separateHeads(items, parent)) {
      const segs = items.map((it) => it.pts.slice(1).map((q, i) => [it.pts[i]!, q] as const));
      for (let i = 0; i < 3; i++) for (let k = i + 1; k < 3; k++) for (const [a, b] of segs[i]!) for (const [c, d] of segs[k]!) {
        const touch = Math.max(Math.min(a.x, b.x), Math.min(c.x, d.x)) <= Math.min(Math.max(a.x, b.x), Math.max(c.x, d.x)) && Math.max(Math.min(a.y, b.y), Math.min(c.y, d.y)) <= Math.min(Math.max(a.y, b.y), Math.max(c.y, d.y));
        expect(touch).toBe(false);
      }
    }
  });

  it("falls back to a sideways tree when the children are too close for separate heads", () => {
    const items: TreeItem[] = [0, 1].map((k) => ({ src: { x: 524, y: 100 + 100 * k, w: 240, h: 60 }, pts: [{ x: 764, y: 130 + 100 * k }, { x: 800, y: 170 }] }));
    expect(separateHeads(items, parent)).toBe(false);
    expect(generalizationTree(items, parent, [], 22, true)).toBeDefined();
  });

  it("moves the heads off a divider instead of giving up", () => {
    const items = [child(20), child(130), child(260)];
    expect(separateHeads(items, parent, [170])).toBe(true);
    expect(new Set(items.map((it) => it.pts.at(-1)!.y)).size).toBe(3);
    items.forEach((it) => expect(Math.abs(it.pts.at(-1)!.y - 170)).toBeGreaterThanOrEqual(3));
  });
});
